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

const { spawnSync } = require("child_process");

if (process.platform !== "linux") {
  console.error("Dieses Skript ist für einen Linux-Systemd-Service gedacht.");
  process.exit(1);
}

const result = spawnSync("systemctl", ["restart", "skibase"], {
  stdio: "inherit",
});

if (result.status !== 0) process.exit(result.status || 1);

const active = spawnSync("systemctl", ["is-active", "--quiet", "skibase"]);
if (active.status !== 0) {
  console.error("SkiBase läuft nach dem Neustart nicht.");
  process.exit(active.status || 1);
}

const health = spawnSync(
  "curl",
  [
    "-fsS",
    "--retry",
    "10",
    "--retry-delay",
    "1",
    "--retry-all-errors",
    "http://127.0.0.1:3001/api/health",
  ],
  { stdio: "inherit" },
);
if (health.status !== 0) {
  console.error("SkiBase ist aktiv, aber der Health-Endpoint antwortet nicht.");
  process.exit(health.status || 1);
}
console.log("SkiBase-Neustart und Health-Check erfolgreich.");
