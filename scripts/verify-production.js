const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, "..", "server", ".env");
const env = {};
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
    if (match) env[match[1]] = match[2].replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1");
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

if (!present("GIFT_CODE_ADMIN_SECRET") || env.GIFT_CODE_ADMIN_SECRET.length < 32) {
  errors.push("GIFT_CODE_ADMIN_SECRET muss mindestens 32 Zeichen lang sein.");
}

const smtp = ["SMTP_HOST", "SMTP_PORT", "SMTP_FROM"];
if (smtp.some((name) => !present(name))) {
  errors.push("SMTP-Konfiguration ist unvollständig: SMTP_HOST, SMTP_PORT und SMTP_FROM sind erforderlich.");
}

if (!present("WEBAUTHN_RP_ID")) {
  errors.push("WEBAUTHN_RP_ID fehlt.");
} else if (/^https?:\/\//i.test(env.WEBAUTHN_RP_ID)) {
  errors.push("WEBAUTHN_RP_ID darf nur den Domainnamen enthalten, keine URL.");
}

const googlePair = [present("GOOGLE_CLIENT_ID"), present("GOOGLE_CLIENT_SECRET")];
if (googlePair.includes(true) && googlePair.includes(false)) {
  errors.push("Google OAuth ist unvollständig: CLIENT_ID und CLIENT_SECRET gehören zusammen.");
}
if (!googlePair.every(Boolean)) warnings.push("Google OAuth ist deaktiviert.");

const appleValues = [
  "APPLE_CLIENT_ID",
  "APPLE_TEAM_ID",
  "APPLE_KEY_ID",
  "APPLE_PRIVATE_KEY",
];
const applePair = appleValues.map(present);
if (applePair.includes(true) && applePair.includes(false)) {
  errors.push("Apple OAuth ist unvollständig: alle APPLE_*-Werte werden benötigt.");
}
if (!applePair.every(Boolean)) warnings.push("Apple OAuth ist deaktiviert.");

if (errors.length) {
  console.error("Produktionsprüfung fehlgeschlagen:");
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log("Produktionskonfiguration ist vollständig.");
}

for (const warning of warnings) console.warn(`Hinweis: ${warning}`);
