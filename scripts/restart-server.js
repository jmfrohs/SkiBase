const { spawnSync } = require("child_process");

if (process.platform !== "linux") {
  console.error("Dieses Skript ist für einen Linux-Systemd-Service gedacht.");
  process.exit(1);
}

const result = spawnSync("systemctl", ["restart", "skibase"], { stdio: "inherit" });

if (result.status !== 0) process.exit(result.status || 1);

const active = spawnSync("systemctl", ["is-active", "--quiet", "skibase"]);
if (active.status !== 0) {
  console.error("SkiBase läuft nach dem Neustart nicht.");
  process.exit(active.status || 1);
}

const health = spawnSync(
  "curl",
  ["-fsS", "--retry", "10", "--retry-delay", "1", "--retry-all-errors", "http://127.0.0.1:3001/api/health"],
  { stdio: "inherit" },
);
if (health.status !== 0) {
  console.error("SkiBase ist aktiv, aber der Health-Endpoint antwortet nicht.");
  process.exit(health.status || 1);
}
console.log("SkiBase-Neustart und Health-Check erfolgreich.");
