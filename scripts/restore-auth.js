const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawnSync } = require("child_process");

const archive = process.argv[2];
if (!archive) {
  console.error("Verwendung: npm run auth:restore -- <backup.tar.gz>");
  process.exit(1);
}

const absoluteArchive = path.resolve(archive);
if (!fs.existsSync(absoluteArchive)) {
  console.error(`Backup nicht gefunden: ${absoluteArchive}`);
  process.exit(1);
}

const checksumPath = `${absoluteArchive}.sha256`;
if (!fs.existsSync(checksumPath)) {
  console.error("Zurücksetzen abgebrochen: SHA-256-Prüfsumme fehlt.");
  process.exit(1);
}

const expected = fs
  .readFileSync(checksumPath, "utf8")
  .trim()
  .split(/\s+/)[0];
const actual = crypto
  .createHash("sha256")
  .update(fs.readFileSync(absoluteArchive))
  .digest("hex");

if (expected !== actual) {
  console.error("SHA-256-Prüfsumme stimmt nicht. Backup wurde nicht verändert.");
  process.exit(1);
}

const root = path.join(__dirname, "..");
const result = spawnSync(
  "tar",
  ["-xzf", absoluteArchive, "-C", root],
  { stdio: "inherit" },
);

if (result.status !== 0) {
  console.error("Backup konnte nicht wiederhergestellt werden.");
  process.exit(result.status || 1);
}

console.log("Authentifizierungsdaten wiederhergestellt.");
console.log("Server mit 'npm run auth:restart' neu starten.");
