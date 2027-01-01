/*
MIT License

Copyright (c) 2027 jmfrohs & lBader44

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

const crypto = require("crypto");
const express = require("express");
const nodemailer = require("nodemailer");
const {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} = require("@simplewebauthn/server");
const store = require("../auth-store");
const Stripe = require("stripe");
const { createBilling, BillingError } = require("../billing");
const {
  mergeCategoryData,
  validateDeletions,
  validateItems,
} = require("../data-sync");

const router = express.Router();
const challenges = new Map();
const emailCodeChallenges = new Map();
const loginAttempts = new Map();
const oauthStates = new Map();

const COOKIE_NAME = "skibase_session";
const OAUTH_COOKIE_NAME = "skibase_oauth_state";
const EMAIL_CODE_COOKIE_NAME = "skibase_email_code";
const EMAIL_CODE_HASH_KEY = crypto.randomBytes(32);
const SESSION_MAX_AGE = 8 * 60 * 60 * 1000;
const REMEMBER_MAX_AGE = 30 * 24 * 60 * 60 * 1000;
const RECENT_AUTHENTICATION_MAX_AGE = 5 * 60 * 1000;
const EMAIL_CODE_TTL = 5 * 60 * 1000;
const EMAIL_CODE_RESEND_DELAY = 30 * 1000;
const EMAIL_CODE_MAX_ATTEMPTS = 5;
const EMAIL_CODE_MAX_RESENDS = 3;
const TRIAL_DURATION_MS = 14 * 24 * 60 * 60 * 1000;
const appOrigin = process.env.APP_ORIGIN || "http://localhost:3001";
const rpID = process.env.WEBAUTHN_RP_ID || new URL(appOrigin).hostname;
const billing = createBilling({
  store,
  appOrigin,
  createClient: (key) => new Stripe(key),
});

function createEmailTransport() {
  const host = String(process.env.SMTP_HOST || "").trim();
  const portValue = String(process.env.SMTP_PORT || "").trim();
  const from = String(process.env.SMTP_FROM || "").trim();
  const user = String(process.env.SMTP_USER || "");
  const pass = String(process.env.SMTP_PASS || "");
  const secureValue = String(process.env.SMTP_SECURE || "").toLowerCase();
  if (!host && !portValue && !from && !user && !pass && !secureValue) {
    return null;
  }

  const port = Number(portValue);
  if (
    !host ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    !from ||
    Boolean(user) !== Boolean(pass) ||
    (secureValue && !["true", "false"].includes(secureValue))
  ) {
    throw new Error(
      "SMTP-Konfiguration unvollständig. Prüfe SMTP_HOST, SMTP_PORT, SMTP_FROM sowie SMTP_USER/SMTP_PASS und SMTP_SECURE.",
    );
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: secureValue ? secureValue === "true" : port === 465,
    ...(user ? { auth: { user, pass } } : {}),
  });
}

const emailTransport = createEmailTransport();

function subscriptionFor(user) {
  const isPro = user.subscription?.plan === "pro";
  const storedStart = Date.parse(user.subscription?.trialStartedAt);
  const trialStartedAt = Number.isFinite(storedStart)
    ? storedStart
    : Date.now();
  const trialEndsAt = trialStartedAt + TRIAL_DURATION_MS;
  return {
    plan: isPro
      ? "pro"
      : !user.subscription?.freeSelectedAt && Date.now() < trialEndsAt
        ? "trial"
        : "free",
    trialStartedAt: new Date(trialStartedAt).toISOString(),
    trialEndsAt: new Date(trialEndsAt).toISOString(),
    trialDaysRemaining:
      !isPro && !user.subscription?.freeSelectedAt && Date.now() < trialEndsAt
        ? Math.max(
            1,
            Math.ceil((trialEndsAt - Date.now()) / (24 * 60 * 60 * 1000)),
          )
        : 0,
    billing: billing.billingSummary(user.subscription?.billing),
    limits: isPro
      ? null
      : {
          maxSkis: 3,
          maxLogEntriesPerDay: 3,
          maxWaxEntriesPerDay: 3,
          maxWaxRecommendations: 1,
        },
  };
}

function ensureSubscription(user) {
  if (user.subscription?.trialStartedAt || user.subscription?.plan === "pro") {
    return user;
  }
  return store.update(user.id, {
    subscription: {
      plan: "free",
      trialStartedAt: new Date().toISOString(),
    },
  });
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    avatar: user.avatar || "",
    providers: (user.providers || []).map((account) => account.provider),
    hasPassword: Boolean(user.passwordHash),
    hasPasskey: Boolean(user.credentials?.length),
    hasEmailTwoFactor: Boolean(user.emailTwoFactorEnabled),
    createdAt: user.createdAt,
    subscription: subscriptionFor(user),
  };
}

function requireGiftCodeAdmin(req, res, next) {
  const configured = String(process.env.GIFT_CODE_ADMIN_SECRET || "");
  const supplied = String(req.get("x-skibase-admin-secret") || "");
  if (configured.length < 32) {
    return res.status(503).json({
      error:
        "Die Code-Erstellung ist deaktiviert. Setze GIFT_CODE_ADMIN_SECRET mit mindestens 32 Zeichen.",
    });
  }
  if (!safeEqual(configured, supplied)) {
    return res.status(403).json({ error: "Ungültiger Admin-Zugang." });
  }
  next();
}

function setOAuthState(res, provider, nonce) {
  const state = crypto.randomBytes(32).toString("base64url");
  oauthStates.set(state, {
    provider,
    nonce,
    expiresAt: Date.now() + 10 * 60 * 1000,
  });
  res.cookie(OAUTH_COOKIE_NAME, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: appOrigin.startsWith("https://"),
    maxAge: 10 * 60 * 1000,
    path: "/api/auth",
  });
  return state;
}

function consumeOAuthState(req, res, provider) {
  const cookies = parseCookies(req.headers.cookie);
  const stateFromCookie = cookies[OAUTH_COOKIE_NAME];
  const stateFromRequest = String(req.body?.state || req.query.state || "");
  const pending = oauthStates.get(stateFromRequest);
  oauthStates.delete(stateFromRequest);
  res.clearCookie(OAUTH_COOKIE_NAME, { path: "/api/auth" });
  if (
    !pending ||
    pending.provider !== provider ||
    stateFromCookie !== stateFromRequest ||
    pending.expiresAt <= Date.now()
  ) {
    throw new Error("Die Anmeldung wurde abgebrochen oder ist abgelaufen.");
  }
  return pending;
}

function oauthUser(provider, subject, email, firstName = "", lastName = "") {
  const providerUser = store.findByProvider(provider, subject);
  if (providerUser) return providerUser;

  const emailUser = store.findByEmail(email);
  if (emailUser) {
    if (emailUser.providers?.length) {
      throw new Error(
        "Dieses Konto ist bereits mit einem anderen Anmeldeanbieter verknüpft.",
      );
    }

    store.deleteUserSessions(emailUser.id);
    return store.update(emailUser.id, {
      passwordHash: null,
      providers: [{ provider, subject }],
      credentials: [],
    });
  }

  const now = new Date().toISOString();
  return store.create({
    id: crypto.randomUUID(),
    email,
    firstName,
    lastName,
    passwordHash: null,
    providers: [{ provider, subject }],
    credentials: [],
    subscription: {
      plan: "free",
      trialStartedAt: now,
    },
    createdAt: now,
    updatedAt: now,
  });
}

function parseCookies(header = "") {
  return Object.fromEntries(
    header
      .split(";")
      .map((part) => part.trim().split("="))
      .filter((parts) => parts.length === 2)
      .map(([key, value]) => [key, decodeURIComponent(value)]),
  );
}

function safeEqual(left, right) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return (
    leftBuffer.length === rightBuffer.length &&
    crypto.timingSafeEqual(leftBuffer, rightBuffer)
  );
}

function verifyPassword(password, encodedHash) {
  const [salt, hash] = String(encodedHash || "").split(":");
  if (!salt || !hash) return false;
  const actual = crypto.scryptSync(String(password), salt, 64);
  return safeEqual(actual, Buffer.from(hash, "hex"));
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function createSession(res, userId, remember) {
  const token = crypto.randomBytes(32).toString("base64url");
  const maxAge = remember ? REMEMBER_MAX_AGE : SESSION_MAX_AGE;
  store.addSession(
    hashSessionToken(token),
    userId,
    Date.now() + maxAge,
    Boolean(remember),
  );
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: appOrigin.startsWith("https://"),
    maxAge,
    path: "/",
  });
}

function emailCodeHash(code) {
  return crypto
    .createHmac("sha256", EMAIL_CODE_HASH_KEY)
    .update(code)
    .digest("base64url");
}

function maskEmail(email) {
  const [local, domain] = String(email).split("@");
  return `${local.slice(0, 1)}***@${domain}`;
}

function clearEmailCodeCookie(res) {
  res.clearCookie(EMAIL_CODE_COOKIE_NAME, { path: "/api/auth" });
}

async function sendEmailCode(user, code, purpose = "login") {
  if (!emailTransport) throw new Error("email-code-unavailable");
  const isShare = purpose.startsWith("share:");
  const subject = isShare
    ? "Dein SkiBase-Freigabecode"
    : "Dein SkiBase-Anmeldecode";
  const action = isShare
    ? "keine Ski-Freigabe annehmen möchtest"
    : "dich nicht anmelden möchtest";
  try {
    await emailTransport.sendMail({
      from: process.env.SMTP_FROM,
      to: user.email,
      subject,
      text: `Dein SkiBase-Code lautet: ${code}\n\nDer Code ist 5 Minuten gültig. Wenn du ${action}, kannst du diese E-Mail ignorieren.`,
      html: `<p>${subject} lautet:</p><p style="font-size:24px;font-weight:bold;letter-spacing:6px">${code}</p><p>Der Code ist 5 Minuten gültig. Wenn du ${action}, kannst du diese E-Mail ignorieren.</p>`,
    });
  } catch (error) {
    console.error(
      "SkiBase-Anmeldecode konnte nicht gesendet werden:",
      error.message,
    );
    throw new Error("email-code-delivery-failed");
  }
}

async function beginEmailCodeChallenge(res, user, purpose, remember = false) {
  if (!emailTransport) throw new Error("email-code-unavailable");
  clearEmailCodeCookie(res);

  const now = Date.now();
  for (const [id, challenge] of emailCodeChallenges) {
    if (
      challenge.expiresAt <= now ||
      (challenge.userId === user.id && challenge.purpose === purpose)
    ) {
      emailCodeChallenges.delete(id);
    }
  }

  const id = crypto.randomBytes(32).toString("base64url");
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  emailCodeChallenges.set(id, {
    userId: user.id,
    purpose,
    codeHash: emailCodeHash(code),
    remember: Boolean(remember),
    expiresAt: now + EMAIL_CODE_TTL,
    attempts: 0,
    resends: 0,
    lastSentAt: now,
  });

  try {
    await sendEmailCode(user, code, purpose);
  } catch (error) {
    emailCodeChallenges.delete(id);
    throw error;
  }

  res.cookie(EMAIL_CODE_COOKIE_NAME, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: appOrigin.startsWith("https://"),
    maxAge: EMAIL_CODE_TTL,
    path: "/api/auth",
  });
  return { requiresEmailCode: true, email: maskEmail(user.email) };
}

function emailCodeErrorMessage(error) {
  const messages = {
    "email-code-expired":
      "Der Code ist abgelaufen. Bitte fordere einen neuen Code an.",
    "email-code-invalid": "Der Code ist ungültig.",
    "email-code-locked":
      "Zu viele falsche Eingaben. Bitte starte die Anmeldung erneut.",
    "email-code-unavailable":
      "Der E-Mail-Versand ist auf diesem Server nicht eingerichtet.",
    "email-code-delivery-failed":
      "Der Code konnte nicht gesendet werden. Bitte versuche es später erneut.",
  };
  return messages[error.message] || "Die E-Mail-Prüfung ist fehlgeschlagen.";
}

function emailCodeErrorStatus(error) {
  return ["email-code-unavailable", "email-code-delivery-failed"].includes(
    error.message,
  )
    ? 503
    : 400;
}

function getEmailCodeChallenge(req, res, expectedPurpose) {
  const id = parseCookies(req.headers.cookie)[EMAIL_CODE_COOKIE_NAME];
  const pending = id && emailCodeChallenges.get(id);
  if (
    !pending ||
    pending.purpose !== expectedPurpose ||
    pending.expiresAt <= Date.now()
  ) {
    if (id) emailCodeChallenges.delete(id);
    clearEmailCodeCookie(res);
    throw new Error("email-code-expired");
  }
  return { id, pending };
}

async function resendEmailCode(req, res, expectedPurpose) {
  const { id, pending } = getEmailCodeChallenge(req, res, expectedPurpose);
  const now = Date.now();
  if (pending.resends >= EMAIL_CODE_MAX_RESENDS) {
    return res.status(429).json({
      error: "Du hast bereits zu viele neue Codes angefordert.",
    });
  }
  if (now - pending.lastSentAt < EMAIL_CODE_RESEND_DELAY) {
    return res.status(429).json({
      error: "Bitte warte kurz, bevor du einen neuen Code anforderst.",
    });
  }
  const user = store.findById(pending.userId);
  if (!user) {
    emailCodeChallenges.delete(id);
    clearEmailCodeCookie(res);
    return res.status(400).json({
      error: "Die E-Mail-Prüfung ist fehlgeschlagen.",
    });
  }

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  pending.lastSentAt = now;
  try {
    await sendEmailCode(user, code, pending.purpose);
  } catch (error) {
    return res.status(503).json({ error: emailCodeErrorMessage(error) });
  }

  pending.codeHash = emailCodeHash(code);
  pending.resends += 1;
  pending.expiresAt = Date.now() + EMAIL_CODE_TTL;
  res.cookie(EMAIL_CODE_COOKIE_NAME, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: appOrigin.startsWith("https://"),
    maxAge: EMAIL_CODE_TTL,
    path: "/api/auth",
  });
  res.json({ message: "Ein neuer Code wurde gesendet." });
}

async function completeLogin(res, user, remember) {
  if (user.emailTwoFactorEnabled) {
    return beginEmailCodeChallenge(res, user, "login", remember);
  }
  createSession(res, user.id, remember);
  return { user: publicUser(user) };
}

function verifyEmailCode(req, res, expectedPurpose) {
  const { id, pending } = getEmailCodeChallenge(req, res, expectedPurpose);

  const code = String(req.body?.code || "");
  const matches =
    /^\d{6}$/.test(code) && safeEqual(emailCodeHash(code), pending.codeHash);
  if (!matches) {
    pending.attempts += 1;
    if (pending.attempts >= EMAIL_CODE_MAX_ATTEMPTS) {
      emailCodeChallenges.delete(id);
      clearEmailCodeCookie(res);
      throw new Error("email-code-locked");
    }
    throw new Error("email-code-invalid");
  }

  emailCodeChallenges.delete(id);
  clearEmailCodeCookie(res);
  return pending;
}

function hashSessionToken(token) {
  return crypto.createHash("sha256").update(token).digest("base64url");
}

function getSession(req) {
  const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
  if (!token) return null;
  const session = store.findSession(hashSessionToken(token));
  return session ? { token, ...session } : null;
}

function getUserFromRequest(req) {
  const session = getSession(req);
  return session ? store.findById(session.userId) : null;
}

function requireUser(req, res, next) {
  const session = getSession(req);
  const user = session && store.findById(session.userId);
  if (!user)
    return res.status(401).json({ error: "Bitte melde dich zuerst an." });
  req.authUser = user;
  req.authSession = session;
  next();
}

function requireSameOrigin(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();

  const fetchSite = req.get("sec-fetch-site");
  if (fetchSite === "cross-site") {
    return res
      .status(403)
      .json({ error: "Die Anfrage stammt von einer fremden Seite." });
  }

  const origin = req.get("origin");
  if (origin) {
    try {
      const expectedOrigin = process.env.APP_ORIGIN
        ? new URL(appOrigin).origin
        : `${req.protocol}://${req.get("host")}`;
      if (new URL(origin).origin !== new URL(expectedOrigin).origin) {
        return res
          .status(403)
          .json({ error: "Die Anfrage stammt von einer fremden Seite." });
      }
    } catch {
      return res.status(403).json({ error: "Ungültige Anfrageherkunft." });
    }
  }
  next();
}

function requireSensitiveConfirmation(req, res, next) {
  const password = String(req.body?.currentPassword || "");
  if (req.authUser.passwordHash) {
    if (!verifyPassword(password, req.authUser.passwordHash)) {
      return res.status(403).json({
        error: "Bitte bestätige die Änderung mit deinem aktuellen Passwort.",
      });
    }
  } else if (
    !req.authSession.createdAt ||
    Date.now() - req.authSession.createdAt > RECENT_AUTHENTICATION_MAX_AGE
  ) {
    return res.status(403).json({
      error:
        "Bitte melde dich erneut mit deinem Anbieter oder Passkey an und wiederhole die Änderung.",
    });
  }
  next();
}

function checkRateLimit(req, res, next) {
  const key = `${req.ip}:${req.path}`;
  const now = Date.now();
  const attempts = (loginAttempts.get(key) || []).filter(
    (time) => now - time < 15 * 60 * 1000,
  );
  if (attempts.length >= 20) {
    return res
      .status(429)
      .json({ error: "Zu viele Versuche. Bitte warte 15 Minuten." });
  }
  attempts.push(now);
  loginAttempts.set(key, attempts);
  next();
}

function consumeChallenge(key) {
  const pending = challenges.get(key);
  challenges.delete(key);
  if (!pending || pending.expiresAt <= Date.now()) {
    throw new Error(
      "Die Sicherheitsprüfung ist abgelaufen. Bitte versuche es erneut.",
    );
  }
  return pending;
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

function cleanText(value, maxLength) {
  return String(value || "")
    .trim()
    .slice(0, maxLength);
}

function validateProfile(req, res, next) {
  const email = store.normalizeEmail(req.body.email);
  if (!validateEmail(email))
    return res
      .status(400)
      .json({ error: "Bitte gib eine gültige E-Mail-Adresse ein." });
  req.validProfile = {
    email,
    firstName: cleanText(req.body.firstName, 80),
    lastName: cleanText(req.body.lastName, 80),
  };
  next();
}

function validateAvatar(value) {
  const match =
    /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(
      String(value || ""),
    );
  if (!match) return null;
  const bytes = Buffer.from(match[2], "base64");
  if (
    bytes.length === 0 ||
    bytes.length > 1024 * 1024 ||
    bytes.toString("base64") !== match[2]
  ) {
    return null;
  }

  const isJpeg =
    bytes.length >= 4 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;
  const isPng =
    bytes.length >= 8 &&
    bytes
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp =
    bytes.length >= 12 &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP";
  if (
    (match[1] === "jpeg" && !isJpeg) ||
    (match[1] === "png" && !isPng) ||
    (match[1] === "webp" && !isWebp)
  ) {
    return null;
  }
  return value;
}

router.use(requireSameOrigin);

router.get("/config", async (req, res) => {
  res.json({
    googleEnabled: Boolean(
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
    ),
    passkeysEnabled: true,
    emailOtpAvailable: Boolean(emailTransport),
    billing: {
      enabled: billing.isEnabled(),
      plans: await billing.publicPlans(),
    },
  });
});

router.get("/me", requireUser, (req, res) => {
  req.authUser = ensureSubscription(req.authUser);
  res.json({ user: publicUser(req.authUser) });
});

function userDataSync(user) {
  return (
    user.dataSync || {
      preferences: { skis: true, logbook: true },
      data: { skis: [], logbook: [] },
      deleted: { skis: [], logbook: [] },
    }
  );
}

function syncRevision(value) {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(value))
    .digest("hex");
}

function syncRevisions(sync) {
  const result = { skis: Object.create(null), logbook: Object.create(null) };
  for (const category of ["skis", "logbook"]) {
    for (const item of [...sync.data[category], ...sync.deleted[category]]) {
      result[category][String(item.id)] = syncRevision(item);
    }
  }
  return result;
}

function protectedSyncIds(user, sync) {
  const shares = (user.skiShares || []).filter(
    (share) => share.status === "accepted" && share.permission === "edit",
  );
  const skiIds = new Set(shares.map((share) => share.skiId));
  const logSkiIds = new Set(
    shares.filter((share) => share.includeLogbook).map((share) => share.skiId),
  );
  for (const id of user.sharedSyncProtected?.skis || []) skiIds.add(id);
  const logIds = new Set(user.sharedSyncProtected?.logbook || []);
  for (const entry of [...sync.data.logbook, ...sync.deleted.logbook]) {
    if (logSkiIds.has(String(entry.skiId))) logIds.add(String(entry.id));
  }
  return {
    skis: [...skiIds],
    logbook: [...logIds],
  };
}

function publicDataSync(sync, user) {
  return {
    accountId: user.id,
    revisions: syncRevisions(sync),
    protectedIds: protectedSyncIds(user, sync),
    preferences: sync.preferences,
    data: {
      skis: sync.preferences.skis ? sync.data.skis : [],
      logbook: sync.preferences.logbook ? sync.data.logbook : [],
    },
    deleted: {
      skis: sync.preferences.skis ? sync.deleted.skis : [],
      logbook: sync.preferences.logbook ? sync.deleted.logbook : [],
    },
  };
}

router.get("/sync", requireUser, (req, res) => {
  res.json(publicDataSync(userDataSync(req.authUser), req.authUser));
});

router.put("/sync", requireUser, (req, res) => {
  const preferences = req.body?.preferences;
  const data = req.body?.data;
  const deleted = req.body?.deleted || {};
  if (
    !preferences ||
    typeof preferences.skis !== "boolean" ||
    typeof preferences.logbook !== "boolean"
  ) {
    return res
      .status(400)
      .json({ error: "Ungültige Synchronisierungsauswahl." });
  }

  const current = userDataSync(req.authUser);
  const revisions = syncRevisions(current);
  const protectedIds = protectedSyncIds(req.authUser, current);
  const next = {
    preferences,
    data: {},
    deleted: {},
  };
  for (const category of ["skis", "logbook"]) {
    if (!preferences[category]) {
      next.data[category] = [];
      next.deleted[category] = [];
      continue;
    }
    if (
      !validateItems(data?.[category]) ||
      !validateDeletions(deleted[category] || [])
    ) {
      return res
        .status(400)
        .json({ error: "Ungültige Synchronisierungsdaten." });
    }
    const protectedSet = new Set(protectedIds[category]);
    for (const item of [...data[category], ...(deleted[category] || [])]) {
      const id = String(item.id);
      if (!protectedSet.has(id) || !revisions[category][id]) continue;
      if (syncRevision(item) === revisions[category][id]) continue;
      if (
        req.body?.baseRevisions?.[category]?.[id] !== revisions[category][id]
      ) {
        return res.status(409).json({
          code: "shared-sync-conflict",
          error:
            "Geteilte Daten wurden zwischenzeitlich geändert. Bitte synchronisiere erneut.",
        });
      }
    }

    const serializedSize = Buffer.byteLength(
      JSON.stringify({
        items: data[category],
        deleted: deleted[category] || [],
      }),
    );
    if (serializedSize > 4 * 1024 * 1024) {
      return res.status(413).json({
        error: "Die Synchronisierungsdaten überschreiten die zulässige Größe.",
      });
    }

    const merged = mergeCategoryData(
      current.data[category] || [],
      current.deleted[category] || [],
      data[category].map((item) => ({ ...item, id: String(item.id) })),
      deleted[category] || [],
    );
    next.data[category] = merged.items;
    next.deleted[category] = merged.deleted;
  }

  const skiIds = new Set(next.data.skis.map((ski) => String(ski.id)));
  const skiSharesList = (req.authUser.skiShares || []).filter((share) =>
    skiIds.has(share.skiId),
  );
  const user = store.update(req.authUser.id, {
    dataSync: next,
    skiShares: skiSharesList,
  });
  skiShares.notifySyncUpdate(req.authUser, user);
  res.json(publicDataSync(user.dataSync, user));
});

const skiShares = require("../ski-shares")(router, {
  store,
  requireUser,
  checkRateLimit,
});

function sendBillingError(res, error) {
  if (error instanceof BillingError) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error("Stripe-Anfrage fehlgeschlagen:", error.message);
  res.status(502).json({
    error:
      "Der Zahlungsanbieter ist gerade nicht erreichbar. Bitte versuche es später erneut.",
  });
}

router.post(
  "/billing/checkout",
  requireUser,
  checkRateLimit,
  async (req, res) => {
    try {
      const url = await billing.createCheckoutSession(
        req.authUser,
        String(req.body?.interval || ""),
      );
      res.json({ url });
    } catch (error) {
      sendBillingError(res, error);
    }
  },
);

router.post(
  "/billing/portal",
  requireUser,
  checkRateLimit,
  async (req, res) => {
    try {
      res.json({ url: await billing.createPortalSession(req.authUser) });
    } catch (error) {
      sendBillingError(res, error);
    }
  },
);

router.post("/subscription/free", requireUser, (req, res) => {
  if (req.authUser.subscription?.plan === "pro") {
    return res.status(400).json({
      error: "Ein dauerhaftes Pro-Geschenk kann nicht herabgestuft werden.",
    });
  }
  const updated = store.update(req.authUser.id, {
    subscription: {
      ...(req.authUser.subscription || {}),
      plan: "free",
      trialStartedAt:
        req.authUser.subscription?.trialStartedAt ||
        new Date(Date.now() - TRIAL_DURATION_MS).toISOString(),
      freeSelectedAt: new Date().toISOString(),
    },
  });
  res.json({ user: publicUser(updated) });
});

router.post(
  "/subscription/gift-codes",
  checkRateLimit,
  requireGiftCodeAdmin,
  (req, res) => {
    const giftCode = store.createGiftCode(req.body?.note);
    res.status(201).json({ giftCode });
  },
);

router.get(
  "/subscription/gift-codes",
  checkRateLimit,
  requireGiftCodeAdmin,
  (req, res) => {
    res.json({ giftCodes: store.listGiftCodes() });
  },
);

router.delete(
  "/subscription/gift-codes/:id",
  checkRateLimit,
  requireGiftCodeAdmin,
  (req, res) => {
    if (!store.removeGiftCode(req.params.id)) {
      return res
        .status(404)
        .json({ error: "Der Pro-Code wurde nicht gefunden." });
    }
    res.status(204).end();
  },
);

router.post("/subscription/redeem", requireUser, checkRateLimit, (req, res) => {
  if (req.authUser.subscription?.plan === "pro") {
    return res
      .status(409)
      .json({ error: "Für dieses Konto ist Pro bereits aktiv." });
  }
  const code = String(req.body?.code || "");
  if (!code || code.length > 64) {
    return res
      .status(400)
      .json({ error: "Bitte gib einen gültigen Code ein." });
  }
  try {
    const updated = store.redeemGiftCode(code, req.authUser.id);
    res.json({ user: publicUser(updated) });
  } catch (error) {
    const messages = {
      "gift-code-invalid": "Der Pro-Code ist ungültig.",
      "gift-code-used": "Dieser Pro-Code wurde bereits verwendet.",
      "gift-code-expired": "Dieser Pro-Code ist abgelaufen.",
    };
    res.status(400).json({
      error:
        messages[error.message] ||
        "Der Pro-Code konnte nicht eingelöst werden.",
    });
  }
});

router.post("/register", checkRateLimit, validateProfile, (req, res) => {
  const password = String(req.body.password || "");
  if (password.length < 10 || password.length > 128) {
    return res
      .status(400)
      .json({ error: "Das Passwort muss mindestens 10 Zeichen lang sein." });
  }
  if (store.findByEmail(req.validProfile.email)) {
    hashPassword(password);
    return res.status(202).json({
      message:
        "Wenn die E-Mail-Adresse verfügbar ist, wurde dein Konto erstellt.",
    });
  }

  const now = new Date().toISOString();
  store.create({
    id: crypto.randomUUID(),
    ...req.validProfile,
    passwordHash: hashPassword(password),
    providers: [],
    credentials: [],
    subscription: {
      plan: "free",
      trialStartedAt: now,
    },
    createdAt: now,
    updatedAt: now,
  });
  res.status(202).json({
    message:
      "Wenn die E-Mail-Adresse verfügbar ist, wurde dein Konto erstellt.",
  });
});

router.post("/login", checkRateLimit, async (req, res, next) => {
  const user = store.findByEmail(req.body.email);
  if (!user || !verifyPassword(req.body.password, user.passwordHash)) {
    return res
      .status(401)
      .json({ error: "E-Mail-Adresse oder Passwort ist falsch." });
  }
  try {
    res.json(await completeLogin(res, user, Boolean(req.body.remember)));
  } catch (error) {
    if (
      ["email-code-unavailable", "email-code-delivery-failed"].includes(
        error.message,
      )
    ) {
      return res.status(503).json({ error: emailCodeErrorMessage(error) });
    }
    next(error);
  }
});

router.post("/email-2fa/verify-login", checkRateLimit, (req, res) => {
  let pending;
  try {
    pending = verifyEmailCode(req, res, "login");
  } catch (error) {
    res.status(400).json({ error: emailCodeErrorMessage(error) });
    return;
  }
  const user = store.findById(pending.userId);
  if (!user || !user.emailTwoFactorEnabled) {
    return res.status(401).json({
      error: "Die Anmeldung ist nicht mehr gültig. Bitte starte sie erneut.",
    });
  }
  createSession(res, user.id, pending.remember);
  res.json({ user: publicUser(user) });
});

router.post("/email-2fa/resend-login", checkRateLimit, async (req, res) => {
  try {
    await resendEmailCode(req, res, "login");
  } catch (error) {
    res
      .status(emailCodeErrorStatus(error))
      .json({ error: emailCodeErrorMessage(error) });
  }
});

router.post("/email-2fa/cancel-login", (req, res) => {
  const id = parseCookies(req.headers.cookie)[EMAIL_CODE_COOKIE_NAME];
  if (id) emailCodeChallenges.delete(id);
  clearEmailCodeCookie(res);
  res.status(204).end();
});

router.post(
  "/email-2fa/enable",
  requireUser,
  checkRateLimit,
  requireSensitiveConfirmation,
  async (req, res) => {
    if (req.authUser.emailTwoFactorEnabled) {
      return res.status(409).json({ error: "E-Mail-2FA ist bereits aktiv." });
    }
    try {
      res.json(await beginEmailCodeChallenge(res, req.authUser, "enable"));
    } catch (error) {
      res
        .status(emailCodeErrorStatus(error))
        .json({ error: emailCodeErrorMessage(error) });
    }
  },
);

router.post(
  "/email-2fa/enable/verify",
  requireUser,
  checkRateLimit,
  (req, res) => {
    let pending;
    try {
      pending = verifyEmailCode(req, res, "enable");
    } catch (error) {
      res
        .status(emailCodeErrorStatus(error))
        .json({ error: emailCodeErrorMessage(error) });
      return;
    }
    if (pending.userId !== req.authUser.id) {
      return res.status(400).json({
        error: "Die E-Mail-Prüfung ist fehlgeschlagen.",
      });
    }
    const updated = store.update(req.authUser.id, {
      emailTwoFactorEnabled: true,
    });
    res.json({ enabled: true, user: publicUser(updated) });
  },
);

router.post(
  "/email-2fa/enable/resend",
  requireUser,
  checkRateLimit,
  async (req, res) => {
    try {
      const { pending } = getEmailCodeChallenge(req, res, "enable");
      if (pending.userId !== req.authUser.id) {
        return res.status(400).json({
          error: "Die E-Mail-Prüfung ist fehlgeschlagen.",
        });
      }
      await resendEmailCode(req, res, "enable");
    } catch (error) {
      res
        .status(emailCodeErrorStatus(error))
        .json({ error: emailCodeErrorMessage(error) });
    }
  },
);

router.post(
  "/email-2fa/disable",
  requireUser,
  checkRateLimit,
  requireSensitiveConfirmation,
  (req, res) => {
    if (!req.authUser.emailTwoFactorEnabled) {
      return res.status(400).json({ error: "E-Mail-2FA ist nicht aktiv." });
    }
    for (const [id, challenge] of emailCodeChallenges) {
      if (challenge.userId === req.authUser.id) emailCodeChallenges.delete(id);
    }
    const updated = store.update(req.authUser.id, {
      emailTwoFactorEnabled: false,
    });
    res.json({ enabled: false, user: publicUser(updated) });
  },
);

router.post("/email-2fa/enable/cancel", requireUser, (req, res) => {
  const id = parseCookies(req.headers.cookie)[EMAIL_CODE_COOKIE_NAME];
  const pending = id && emailCodeChallenges.get(id);
  if (pending?.userId === req.authUser.id) emailCodeChallenges.delete(id);
  clearEmailCodeCookie(res);
  res.status(204).end();
});

router.post("/logout", requireUser, (req, res) => {
  store.deleteSession(hashSessionToken(req.authSession.token));
  res.clearCookie(COOKIE_NAME, { path: "/" });
  res.status(204).end();
});

router.get("/google", (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.redirect("/login.html?oauth=unavailable");
  }
  const state = setOAuthState(res, "google");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: `${appOrigin}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  }).toString();
  res.redirect(url.toString());
});

router.get("/google/callback", async (req, res) => {
  try {
    consumeOAuthState(req, res, "google");
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: String(req.query.code || ""),
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${appOrigin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenResponse.ok)
      throw new Error("Google hat die Anmeldung nicht bestätigt.");
    const token = await tokenResponse.json();
    const userResponse = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { authorization: `Bearer ${token.access_token}` },
      },
    );
    if (!userResponse.ok)
      throw new Error("Das Google-Profil konnte nicht geladen werden.");
    const profile = await userResponse.json();
    if (!profile.email || profile.email_verified !== true) {
      throw new Error("Die Google-E-Mail-Adresse ist nicht bestätigt.");
    }
    const user = oauthUser(
      "google",
      profile.sub,
      store.normalizeEmail(profile.email),
      profile.given_name,
      profile.family_name,
    );
    const login = await completeLogin(res, user, true);
    res.redirect(
      login.requiresEmailCode
        ? "/login.html?email2fa=required"
        : "/profile.html",
    );
  } catch (error) {
    console.error("Google-Anmeldung fehlgeschlagen:", error.message);
    res.redirect(
      error.message.startsWith("email-code-")
        ? "/login.html?email2fa=unavailable"
        : "/login.html?oauth=failed",
    );
  }
});

function requireProfileConfirmation(req, res, next) {
  if (req.validProfile.email === req.authUser.email && !req.body.password)
    return next();
  requireSensitiveConfirmation(req, res, next);
}

router.patch(
  "/profile",
  requireUser,
  checkRateLimit,
  validateProfile,
  requireProfileConfirmation,
  (req, res) => {
    if (req.body.password && String(req.body.password).length < 10) {
      return res.status(400).json({
        error: "Das neue Passwort muss mindestens 10 Zeichen lang sein.",
      });
    }
    const otherUser = store.findByEmail(req.validProfile.email);
    if (otherUser && otherUser.id !== req.authUser.id) {
      return res
        .status(409)
        .json({ error: "Diese E-Mail-Adresse wird bereits verwendet." });
    }

    const sensitiveChange =
      req.validProfile.email !== req.authUser.email ||
      Boolean(req.body.password);
    if (
      req.validProfile.email !== req.authUser.email &&
      req.authUser.emailTwoFactorEnabled
    ) {
      return res.status(409).json({
        error:
          "Bitte deaktiviere die E-Mail-Zwei-Faktor-Authentifizierung, bevor du deine E-Mail-Adresse änderst.",
      });
    }
    const updated = store.update(req.authUser.id, {
      ...req.validProfile,
      ...(req.body.password
        ? { passwordHash: hashPassword(req.body.password) }
        : {}),
    });
    if (sensitiveChange) {
      store.deleteUserSessions(req.authUser.id);
      createSession(res, req.authUser.id, Boolean(req.authSession.remember));
    }
    res.json({ user: publicUser(updated) });
  },
);

router.patch("/avatar", requireUser, (req, res) => {
  const avatar = validateAvatar(req.body.avatar);
  if (!avatar) {
    return res.status(400).json({
      error: "Das Profilbild ist ungültig oder größer als 1 MB.",
    });
  }
  const updated = store.update(req.authUser.id, { avatar });
  res.json({ user: publicUser(updated) });
});

router.delete("/avatar", requireUser, (req, res) => {
  const updated = store.update(req.authUser.id, { avatar: "" });
  res.json({ user: publicUser(updated) });
});

router.delete(
  "/account",
  requireUser,
  checkRateLimit,
  requireSensitiveConfirmation,
  async (req, res) => {
    try {
      await billing.cancelSubscriptionForDeletion(req.authUser);
    } catch (error) {
      return sendBillingError(res, error);
    }
    store.deleteUserSessions(req.authUser.id);
    store.delete(req.authUser.id);
    res.clearCookie(COOKIE_NAME, { path: "/" });
    res.status(204).end();
  },
);

router.post(
  "/webauthn/register/options",
  requireUser,
  checkRateLimit,
  requireSensitiveConfirmation,
  async (req, res, next) => {
    try {
      const options = await generateRegistrationOptions({
        rpName: "SkiBase",
        rpID,
        userID: Buffer.from(req.authUser.id),
        userName: req.authUser.email,
        userDisplayName:
          `${req.authUser.firstName || ""} ${req.authUser.lastName || ""}`.trim() ||
          req.authUser.email,
        authenticatorSelection: {
          residentKey: "required",
          userVerification: "required",
        },
        preferredAuthenticatorType: "localDevice",
        excludeCredentials: (req.authUser.credentials || []).map(
          (credential) => ({
            id: credential.id,
            transports: credential.transports,
          }),
        ),
      });
      challenges.set(`register:${req.authUser.id}`, {
        challenge: options.challenge,
        expiresAt: Date.now() + 5 * 60 * 1000,
      });
      res.json(options);
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  "/webauthn/register/verify",
  requireUser,
  async (req, res, next) => {
    try {
      const pending = consumeChallenge(`register:${req.authUser.id}`);
      const verification = await verifyRegistrationResponse({
        response: req.body,
        expectedChallenge: pending.challenge,
        expectedOrigin: appOrigin,
        expectedRPID: rpID,
        requireUserVerification: true,
      });
      if (!verification.verified)
        throw new Error("Passkey konnte nicht verifiziert werden.");

      const { credential } = verification.registrationInfo;
      store.update(req.authUser.id, {
        credentials: [
          ...(req.authUser.credentials || []),
          {
            id: credential.id,
            publicKey: Buffer.from(credential.publicKey).toString("base64url"),
            counter: credential.counter,
            transports: credential.transports || [],
          },
        ],
      });
      res.json({ verified: true });
    } catch (error) {
      res.status(400).json({
        error: error.message || "Passkey konnte nicht gespeichert werden.",
      });
    }
  },
);

router.post(
  "/webauthn/login/options",
  checkRateLimit,
  async (req, res, next) => {
    try {
      const normalizedEmail = store.normalizeEmail(req.body.email);
      const options = await generateAuthenticationOptions({
        rpID,
        userVerification: "required",
      });
      challenges.set(`login:${normalizedEmail}`, {
        challenge: options.challenge,
        expiresAt: Date.now() + 5 * 60 * 1000,
      });
      res.json(options);
    } catch (error) {
      next(error);
    }
  },
);

router.post("/webauthn/login/verify", checkRateLimit, async (req, res) => {
  try {
    const user = store.findByEmail(req.body.email);
    if (!user || !user.credentials?.length)
      throw new Error("Passkey-Anmeldung fehlgeschlagen.");
    const pending = consumeChallenge(
      `login:${store.normalizeEmail(req.body.email)}`,
    );
    const credential = user.credentials.find(
      (item) => item.id === req.body.response?.id,
    );
    if (!credential) throw new Error("Passkey-Anmeldung fehlgeschlagen.");

    const verification = await verifyAuthenticationResponse({
      response: req.body.response,
      expectedChallenge: pending.challenge,
      expectedOrigin: appOrigin,
      expectedRPID: rpID,
      requireUserVerification: true,
      credential: {
        id: credential.id,
        publicKey: Buffer.from(credential.publicKey, "base64url"),
        counter: credential.counter,
        transports: credential.transports,
      },
    });
    if (!verification.verified)
      throw new Error("Passkey-Anmeldung fehlgeschlagen.");

    credential.counter = verification.authenticationInfo.newCounter;
    store.update(user.id, { credentials: user.credentials });
    const login = await completeLogin(res, user, Boolean(req.body.remember));
    res.json({ verified: true, ...login });
  } catch (error) {
    if (error.message.startsWith("email-code-")) {
      return res.status(503).json({ error: emailCodeErrorMessage(error) });
    }
    res.status(400).json({
      error: "Passkey-Anmeldung fehlgeschlagen.",
    });
  }
});

module.exports = router;
module.exports.requireUser = requireUser;
module.exports.requireSameOrigin = requireSameOrigin;
module.exports.getUserFromRequest = getUserFromRequest;
module.exports.oauthUser = oauthUser;
module.exports.billing = billing;
