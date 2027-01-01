import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";

test("privacy policy is publicly readable, downloadable and linked from the app", async (t) => {
  const reservation = createServer();
  await new Promise((resolve) => reservation.listen(0, "127.0.0.1", resolve));
  const port = reservation.address().port;
  await new Promise((resolve, reject) =>
    reservation.close((error) => (error ? reject(error) : resolve())),
  );

  const dataDir = mkdtempSync(path.join(tmpdir(), "skibase-privacy-"));
  const server = fork("server/index.js", [], {
    env: {
      ...process.env,
      HOST: "127.0.0.1",
      PORT: String(port),
      SKIBASE_SERVER_WORKER: "1",
      AUTH_DATA_DIR: dataDir,
      AUTH_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString("base64"),
      SMTP_HOST: "",
      SMTP_PORT: "",
      SMTP_FROM: "",
      SMTP_USER: "",
      SMTP_PASS: "",
      SMTP_SECURE: "",
    },
    stdio: ["ignore", "pipe", "pipe", "ipc"],
  });

  t.after(async () => {
    if (server.exitCode === null && server.signalCode === null) {
      const exited = new Promise((resolve) => server.once("exit", resolve));
      server.kill();
      await exited;
    }
    rmSync(dataDir, { recursive: true, force: true });
  });

  await new Promise((resolve, reject) => {
    server.once("message", resolve);
    server.once("error", reject);
    server.once("exit", (code) => reject(new Error(`Server exited: ${code}`)));
  });

  const base = `http://127.0.0.1:${port}`;
  const policy = await fetch(`${base}/privacy.html`);
  assert.equal(policy.status, 200);
  assert.match(policy.headers.get("content-type"), /text\/html/);
  assert.doesNotMatch(
    policy.headers.get("content-disposition") || "",
    /attachment/,
  );
  const html = await policy.text();
  assert.match(html, /SkiBase – Datenschutzerklärung/);
  assert.match(html, /SkiBase – Privacy Policy/);
  assert.match(
    html,
    /href="privacy\.html"\s+download="SkiBase-Datenschutzerklaerung\.html"/,
  );
  assert.match(html, /id="account-deletion"/);
  assert.match(html, /mailto:jmfrohs@gmail\.com/);

  for (const page of ["about.html", "login.html"]) {
    const response = await fetch(`${base}/${page}`);
    assert.equal(response.status, 200);
    assert.match(await response.text(), /href="privacy\.html"/);
  }
});

test("the installed app can open the privacy policy offline", async () => {
  const handlers = {};
  const cached = new Map();
  const policy = readFileSync("src/privacy.html", "utf8");
  const cache = {
    async addAll(paths) {
      if (paths.includes("/privacy.html")) cached.set("/privacy.html", policy);
    },
    async put() {},
  };
  const self = {
    location: { origin: "https://example.test" },
    addEventListener(type, handler) {
      handlers[type] = handler;
    },
    skipWaiting() {},
  };
  const caches = {
    async open() {
      return cache;
    },
    async match(request) {
      return cached.get(
        new URL(request.url || request, self.location.origin).pathname,
      );
    },
  };
  vm.runInNewContext(readFileSync("src/sw.js", "utf8"), {
    self,
    caches,
    URL,
    fetch: async () => {
      throw new Error("offline");
    },
  });
  let installation;
  handlers.install({ waitUntil: (promise) => (installation = promise) });
  await installation;

  let response;
  handlers.fetch({
    request: { method: "GET", url: "https://example.test/privacy.html" },
    respondWith: (promise) => (response = promise),
  });
  assert.equal(await response, policy);
});
