/*
MIT License

Copyright (c) 2026 jmfrohs & lBader44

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

const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, "..", "server", ".env");
const env = {};
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
    if (match)
      env[match[1]] = match[2]
        .replace(/^"(.*)"$/, "$1")
        .replace(/^'(.*)'$/, "$1");
  }
}

const errors = [];
const warnings = [];

function present(name) {
  return typeof env[name] === "string" && env[name].trim().length > 0;
}

if (!present("APP_ORIGIN") || !/^https:\/\//i.test(env.APP_ORIGIN)) {
  errors.push("APP_ORIGIN muss eine öffentliche HTTPS-URL sein.");
}

if (!present("AUTH_ENCRYPTION_KEY")) {
  errors.push("AUTH_ENCRYPTION_KEY fehlt.");
} else {
  try {
    if (Buffer.from(env.AUTH_ENCRYPTION_KEY, "base64").length !== 32) {
      errors.push("AUTH_ENCRYPTION_KEY muss exakt 32 Bytes enthalten.");
    }
  } catch {
    errors.push("AUTH_ENCRYPTION_KEY ist kein gültiger Base64-Wert.");
  }
}

if (
  !present("GIFT_CODE_ADMIN_SECRET") ||
  env.GIFT_CODE_ADMIN_SECRET.length < 32
) {
  errors.push("GIFT_CODE_ADMIN_SECRET muss mindestens 32 Zeichen lang sein.");
}

const smtp = ["SMTP_HOST", "SMTP_PORT", "SMTP_FROM"];
if (smtp.some((name) => !present(name))) {
  errors.push(
    "SMTP-Konfiguration ist unvollständig: SMTP_HOST, SMTP_PORT und SMTP_FROM sind erforderlich.",
  );
}

if (!present("WEBAUTHN_RP_ID")) {
  errors.push("WEBAUTHN_RP_ID fehlt.");
} else if (/^https?:\/\//i.test(env.WEBAUTHN_RP_ID)) {
  errors.push("WEBAUTHN_RP_ID darf nur den Domainnamen enthalten, keine URL.");
}

const googlePair = [
  present("GOOGLE_CLIENT_ID"),
  present("GOOGLE_CLIENT_SECRET"),
];
if (googlePair.includes(true) && googlePair.includes(false)) {
  errors.push(
    "Google OAuth ist unvollständig: CLIENT_ID und CLIENT_SECRET gehören zusammen.",
  );
}
if (!googlePair.every(Boolean)) warnings.push("Google OAuth ist deaktiviert.");

const stripeCore = [
  present("STRIPE_SECRET_KEY"),
  present("STRIPE_WEBHOOK_SECRET"),
];
const stripePrices = [
  present("STRIPE_PRICE_MONTHLY"),
  present("STRIPE_PRICE_YEARLY"),
];
if (stripeCore.includes(true) || stripePrices.includes(true)) {
  if (!stripeCore.every(Boolean) || !stripePrices.includes(true)) {
    errors.push(
      "Stripe ist unvollständig: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET und mindestens ein STRIPE_PRICE_* werden benötigt.",
    );
  }
  if (
    present("STRIPE_SECRET_KEY") &&
    !/^(sk|rk)_(live|test)_/.test(env.STRIPE_SECRET_KEY)
  ) {
    errors.push(
      "STRIPE_SECRET_KEY hat kein gültiges Format (sk_live_… oder sk_test_…).",
    );
  }
  if (
    present("STRIPE_SECRET_KEY") &&
    env.STRIPE_SECRET_KEY.includes("_test_")
  ) {
    warnings.push("Stripe läuft im Testmodus.");
  }
} else {
  warnings.push("Stripe-Bezahlung ist deaktiviert.");
}

if (errors.length) {
  console.error("Produktionsprüfung fehlgeschlagen:");
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log("Produktionskonfiguration ist vollständig.");
}

for (const warning of warnings) console.warn(`Hinweis: ${warning}`);
