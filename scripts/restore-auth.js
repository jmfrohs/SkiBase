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
