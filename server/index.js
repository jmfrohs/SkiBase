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

const noLogs =
  process.argv.includes("--no-logs") || process.env.npm_config_logs === "";
const isWorker = process.env.SKIBASE_SERVER_WORKER === "1";

// Interactive terminal: run a small supervisor that handles the "stop" and
// "restart" commands and starts the actual server as a child process.
if (!isWorker && process.stdin.isTTY) {
  require("./supervisor").run({ script: __filename, noLogs });
  return;
}

if (noLogs) {
  for (const method of ["debug", "info", "log", "warn", "error"]) {
    console[method] = () => {};
  }
}

const path = require("path");
const os = require("os");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const http = require("http");
const { initSocket } = require("./socket-handler");

const app = express();
const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || "0.0.0.0";

app.disable("x-powered-by");
const WAX_SUGGESTIONS_CONNECT_SOURCES = [
  "https://nominatim.openstreetmap.org",
  "https://api.open-meteo.com",
  "https://geocoding-api.open-meteo.com",
  "https://api.brightsky.dev",
  "https://dataset.api.hub.geosphere.at",
  "https://data.geo.admin.ch",
  "https://ovp.dresel.systems",
  "https://overpass.private.coffee",
].join(" ");
const LOG_ENTRY_CONNECT_SOURCES = [
  "https://geocoding-api.open-meteo.com",
  "https://api.open-meteo.com",
].join(" ");

app.use((req, res, next) => {
  const isWaxSuggestionsPage =
    req.path.toLowerCase() === "/wax-suggestions.html";
  const isNewLogEntryPage = req.path.toLowerCase() === "/new-log-entry.html";
  const connectSrc = [
    "'self' ws: wss:",
    isWaxSuggestionsPage ? WAX_SUGGESTIONS_CONNECT_SOURCES : "",
    isNewLogEntryPage ? LOG_ENTRY_CONNECT_SOURCES : "",
  ]
    .filter(Boolean)
    .join(" ");
  const imgSrc = isWaxSuggestionsPage
    ? "'self' data: blob: https://*.tile.openstreetmap.org"
    : "'self' data: blob:";
  res.set({
    "Content-Security-Policy": `default-src 'self'; base-uri 'self'; connect-src ${connectSrc}; font-src 'self' https://fonts.gstatic.com; form-action 'self'; frame-ancestors 'none'; img-src ${imgSrc}; object-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
    "Permissions-Policy": `camera=(), geolocation=${isWaxSuggestionsPage ? "(self)" : "()"}, microphone=()`,
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
  });
  if (req.secure) {
    res.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

// Middleware
// Stripe prüft die Signatur über den unveränderten Request-Body.
app.post(
  "/api/stripe/webhook",
  express.raw({ type: "application/json", limit: "1mb" }),
  (req, res) => require("./routes/auth").billing.webhookHandler(req, res),
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: false }));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "src", "index.html"));
});

// Connection logger
const connectedIps = new Map();

app.use((req, res, next) => {
  if (!req.path.startsWith("/api/") || req.path === "/api/health")
    return next();
  const ip =
    req.headers["x-forwarded-for"]?.split(",")[0].trim() ||
    req.socket.remoteAddress ||
    "?";
  const cleanIp = ip.replace("::ffff:", "");
  const now = new Date();
  const time = now.toLocaleTimeString("de", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const method = req.method.padEnd(6);
  const isNew = !connectedIps.has(cleanIp);
  connectedIps.set(cleanIp, { lastSeen: now });
  if (isNew) console.log(`  [NEW] [${time}] Connection: ${cleanIp}`);
  console.log(`  [${time}] ${method} ${req.path}  <- ${cleanIp}`);
  next();
});

// Server frontend static files
app.use(express.static(path.join(__dirname, "..", "src")));

// API Routes
const apiRouter = require("./routes");
app.use("/api", apiRouter);
app.use("/api/auth", require("./routes/auth"));

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Start server
const server = http.createServer(app);
const io = initSocket(server);
let shutdownInProgress = false;

function shutdown() {
  if (shutdownInProgress) return;
  shutdownInProgress = true;

  // Open keep-alive/socket connections would otherwise keep the server alive.
  setTimeout(() => process.exit(0), 3000).unref();
  io.close(() => process.exit(0));
  if (typeof server.closeAllConnections === "function") {
    server.closeAllConnections();
  }
}

process.on("message", (message) => {
  if (message && message.type === "shutdown") shutdown();
});

server.listen(PORT, HOST, () => {
  const ifaces = os.networkInterfaces();
  const localIp =
    Object.values(ifaces)
      .flat()
      .find((i) => i.family === "IPv4" && !i.internal)?.address || "localhost";
  console.log(`\n  SkiBase Server running`);
  console.log(`  Local:   http://localhost:${PORT}`);
  if (HOST === "0.0.0.0") console.log(`  Network: http://${localIp}:${PORT}`);
  else console.log(`  Bind:    http://${HOST}:${PORT}`);
  console.log();
  if (process.send) process.send({ type: "ready", port: PORT });
});

process.on("SIGINT", () => {
  if (!isWorker) console.log("\nShutting down server...");
  shutdown();
});
process.on("SIGTERM", shutdown);
