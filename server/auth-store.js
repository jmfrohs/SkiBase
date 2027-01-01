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
const fs = require("fs");
const path = require("path");
const { PRO_STATUSES } = require("./billing");

const DATA_DIR = process.env.AUTH_DATA_DIR
  ? path.resolve(process.env.AUTH_DATA_DIR)
  : path.join(__dirname, "data");
const STORE_PATH = path.join(DATA_DIR, "users.enc.json");
const KEY_PATH = path.join(DATA_DIR, ".auth-key");

function loadEncryptionKey() {
  if (process.env.AUTH_ENCRYPTION_KEY) {
    const key = Buffer.from(process.env.AUTH_ENCRYPTION_KEY, "base64");
    if (key.length !== 32) {
      throw new Error(
        "AUTH_ENCRYPTION_KEY must be a base64-encoded 32-byte key.",
      );
    }
    return key;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  if (!fs.existsSync(KEY_PATH)) {
    fs.writeFileSync(KEY_PATH, crypto.randomBytes(32).toString("base64"), {
      encoding: "utf8",
      mode: 0o600,
      flag: "wx",
    });
  }

  const key = Buffer.from(fs.readFileSync(KEY_PATH, "utf8").trim(), "base64");
  if (key.length !== 32) {
    throw new Error("The local authentication key is invalid.");
  }
  return key;
}

function encryptStore(users, key) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(users), "utf8");
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return JSON.stringify({
    version: 1,
    iv: iv.toString("base64"),
    tag: authTag.toString("base64"),
    ciphertext: ciphertext.toString("base64"),
  });
}

function decryptStore(raw, key) {
  const payload = JSON.parse(raw);
  if (payload.version !== 1)
    throw new Error("Unsupported authentication store version.");

  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(payload.iv, "base64"),
  );
  decipher.setAuthTag(Buffer.from(payload.tag, "base64"));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, "base64")),
    decipher.final(),
  ]);
  const data = JSON.parse(plaintext.toString("utf8"));
  if (Array.isArray(data)) return { users: data, sessions: [], giftCodes: [] };
  return {
    users: Array.isArray(data.users) ? data.users : [],
    sessions: Array.isArray(data.sessions) ? data.sessions : [],
    giftCodes: Array.isArray(data.giftCodes) ? data.giftCodes : [],
  };
}

class AuthStore {
  constructor() {
    this.key = loadEncryptionKey();
    const data = fs.existsSync(STORE_PATH)
      ? decryptStore(fs.readFileSync(STORE_PATH, "utf8"), this.key)
      : { users: [], sessions: [], giftCodes: [] };
    this.users = data.users;
    this.sessions = data.sessions;
    this.giftCodes = data.giftCodes;
  }

  persist() {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    const temporaryPath = `${STORE_PATH}.${process.pid}.tmp`;
    fs.writeFileSync(
      temporaryPath,
      encryptStore(
        {
          users: this.users,
          sessions: this.sessions,
          giftCodes: this.giftCodes,
        },
        this.key,
      ),
      {
        encoding: "utf8",
        mode: 0o600,
      },
    );
    fs.renameSync(temporaryPath, STORE_PATH);
  }

  normalizeEmail(email) {
    return String(email || "")
      .trim()
      .toLowerCase();
  }

  findByEmail(email) {
    const normalized = this.normalizeEmail(email);
    return this.users.find((user) => user.email === normalized);
  }

  findById(id) {
    return this.users.find((user) => user.id === id);
  }

  findByStripeCustomer(customerId) {
    if (!customerId) return undefined;
    return this.users.find(
      (user) => user.subscription?.billing?.customerId === customerId,
    );
  }

  findByProvider(provider, subject) {
    return this.users.find((user) =>
      user.providers?.some(
        (account) =>
          account.provider === provider && account.subject === subject,
      ),
    );
  }

  create(user) {
    this.users.push(user);
    this.persist();
    return user;
  }

  update(id, changes) {
    const user = this.findById(id);
    if (!user) return null;
    Object.assign(user, changes);
    user.updatedAt = new Date().toISOString();
    this.persist();
    return user;
  }

  normalizeGiftCode(code) {
    return String(code || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
  }

  hashGiftCode(code) {
    const normalized = this.normalizeGiftCode(code);
    return normalized
      ? crypto.createHash("sha256").update(normalized).digest("hex")
      : "";
  }

  createGiftCode(note = "", now = Date.now()) {
    let code = "";
    let codeHash = "";
    do {
      const random = crypto.randomBytes(6).toString("hex").toUpperCase();
      code = `SKB-${random.slice(0, 4)}-${random.slice(4, 8)}-${random.slice(8)}`;
      codeHash = this.hashGiftCode(code);
    } while (this.giftCodes.some((item) => item.codeHash === codeHash));

    const giftCode = {
      id: crypto.randomUUID(),
      codeHash,
      note: String(note || "")
        .trim()
        .slice(0, 120),
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
      redeemedAt: null,
      redeemedBy: null,
    };
    this.giftCodes.push(giftCode);
    this.persist();
    return { code, ...giftCode, codeHash: undefined };
  }

  listGiftCodes() {
    const now = Date.now();
    return this.giftCodes
      .map(({ codeHash, ...giftCode }) => ({
        ...giftCode,
        status: giftCode.redeemedAt
          ? "redeemed"
          : Date.parse(giftCode.expiresAt) <= now
            ? "expired"
            : "active",
      }))
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }

  removeGiftCode(id) {
    const giftCode = this.giftCodes.find((item) => item.id === id);
    const user = this.users.find(
      (item) =>
        item.subscription?.plan === "pro" &&
        item.subscription?.source === "gift-code" &&
        item.subscription?.giftCodeId === id,
    );
    if (!giftCode && !user) return false;

    if (user) {
      const { giftedAt, giftCodeId, ...subscription } = user.subscription;
      const hasActiveBilling = PRO_STATUSES.has(subscription.billing?.status);
      const now = new Date().toISOString();
      user.subscription = {
        ...subscription,
        plan: hasActiveBilling ? "pro" : "free",
        source: hasActiveBilling ? "stripe" : undefined,
        ...(hasActiveBilling
          ? {}
          : {
              trialStartedAt: subscription.trialStartedAt || now,
              freeSelectedAt: subscription.freeSelectedAt || now,
            }),
      };
      user.updatedAt = now;
    }
    this.giftCodes = this.giftCodes.filter((item) => item.id !== id);
    this.persist();
    return true;
  }

  redeemGiftCode(rawCode, userId) {
    const codeHash = this.hashGiftCode(rawCode);
    const giftCode = this.giftCodes.find((item) => item.codeHash === codeHash);
    if (!giftCode) throw new Error("gift-code-invalid");
    if (giftCode.redeemedAt) throw new Error("gift-code-used");
    if (Date.parse(giftCode.expiresAt) <= Date.now())
      throw new Error("gift-code-expired");

    const user = this.findById(userId);
    if (!user) throw new Error("gift-code-user-missing");
    giftCode.redeemedAt = new Date().toISOString();
    giftCode.redeemedBy = userId;
    user.subscription = {
      ...(user.subscription || {}),
      plan: "pro",
      source: "gift-code",
      giftedAt: giftCode.redeemedAt,
      giftCodeId: giftCode.id,
    };
    user.updatedAt = giftCode.redeemedAt;
    this.persist();
    return user;
  }

  delete(id) {
    const user = this.findById(id);
    const previousLength = this.users.length;
    this.users = this.users.filter((user) => user.id !== id);
    if (this.users.length !== previousLength) {
      for (const owner of this.users) {
        if (owner.skiShares) {
          owner.skiShares = owner.skiShares.filter(
            (share) =>
              share.recipientId !== id &&
              !(
                share.status === "pending" &&
                share.recipientEmail === user.email
              ),
          );
        }
      }
      this.persist();
    }
    return this.users.length !== previousLength;
  }

  findSession(tokenHash) {
    const session = this.sessions.find(
      (item) => item.tokenHash === tokenHash && item.expiresAt > Date.now(),
    );
    if (session) return session;
    if (this.sessions.some((item) => item.tokenHash === tokenHash)) {
      this.sessions = this.sessions.filter(
        (item) => item.tokenHash !== tokenHash && item.expiresAt > Date.now(),
      );
      this.persist();
    }
    return null;
  }

  addSession(tokenHash, userId, expiresAt, remember = false) {
    this.sessions = this.sessions.filter(
      (session) => session.expiresAt > Date.now(),
    );
    this.sessions.push({
      tokenHash,
      userId,
      expiresAt,
      remember,
      createdAt: Date.now(),
    });
    this.persist();
  }

  deleteSession(tokenHash) {
    const previousLength = this.sessions.length;
    this.sessions = this.sessions.filter(
      (session) => session.tokenHash !== tokenHash,
    );
    if (this.sessions.length !== previousLength) this.persist();
  }

  deleteUserSessions(userId) {
    this.sessions = this.sessions.filter(
      (session) => session.userId !== userId,
    );
    this.persist();
  }
}

module.exports = new AuthStore();
