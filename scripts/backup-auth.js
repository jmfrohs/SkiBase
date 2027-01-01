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

const root = path.join(__dirname, "..");
const dataDir = path.join(root, "server", "data");
const envPath = path.join(root, "server", ".env");
const backupRoot = path.join(root, "backups");

if (!fs.existsSync(dataDir) && !fs.existsSync(envPath)) {
  console.error("Keine Authentifizierungsdaten zum Sicherung gefunden.");
  process.exit(1);
}

fs.mkdirSync(backupRoot, { recursive: true, mode: 0o700 });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const archive = path.join(backupRoot, `skibase-auth-${stamp}.tar.gz`);
const files = [envPath, dataDir].filter(fs.existsSync);

const relativeFiles = files.map((file) =>
  path.relative(root, file).split(path.sep).join("/"),
);
const result = spawnSync("tar", ["-czf", archive, ...relativeFiles], {
  cwd: root,
  stdio: "inherit",
});

if (result.status !== 0) {
  console.error("Backup konnte nicht erstellt werden.");
  process.exit(result.status || 1);
}

const digest = crypto
  .createHash("sha256")
  .update(fs.readFileSync(archive))
  .digest("hex");
fs.writeFileSync(`${archive}.sha256`, `${digest}  ${path.basename(archive)}\n`);
console.log(`Backup erstellt: ${archive}`);
console.log(`SHA-256: ${digest}`);
