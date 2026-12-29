import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const serverRequire = createRequire(
  new URL("../server/package.json", import.meta.url),
);
const authDataDir = mkdtempSync(path.join(tmpdir(), "skibase-sync-"));
process.env.AUTH_DATA_DIR = authDataDir;
const express = serverRequire("express");
const store = require("../server/auth-store.js");
const authRouter = require("../server/routes/auth.js");

test("authenticated sync API persists selected data and removes it when disabled", async (t) => {
  t.after(() => rmSync(authDataDir, { recursive: true, force: true }));
  const token = "test-sync-session";
  const user = store.create({
    id: "sync-user",
    email: "sync@example.com",
    providers: [],
    credentials: [],
    createdAt: new Date().toISOString(),
  });
  store.addSession(
    createHash("sha256").update(token).digest("base64url"),
    user.id,
    Date.now() + 60_000,
  );

  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRouter);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));
  const url = `http://127.0.0.1:${server.address().port}/api/auth/sync`;
  const headers = {
    cookie: `skibase_session=${token}`,
    "content-type": "application/json",
  };

  const unauthorized = await fetch(url);
  assert.equal(unauthorized.status, 401);

  const defaults = await fetch(url, { headers });
  assert.equal(defaults.status, 200);
  assert.deepEqual((await defaults.json()).preferences, {
    skis: true,
    logbook: true,
  });

  const enabled = await fetch(url, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      preferences: { skis: true, logbook: false },
      data: {
        skis: [
          { id: "ski-1", name: "Racing ski" },
          { id: 42, name: "Legacy ski" },
        ],
      },
      deleted: { skis: [] },
    }),
  });
  assert.equal(enabled.status, 200);
  assert.deepEqual((await enabled.json()).data.skis, [
    { id: "ski-1", name: "Racing ski" },
    { id: "42", name: "Legacy ski" },
  ]);

  const disabled = await fetch(url, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      preferences: { skis: false, logbook: false },
      data: {},
      deleted: {},
    }),
  });
  assert.equal(disabled.status, 200);
  const result = await disabled.json();
  assert.deepEqual(result.preferences, { skis: false, logbook: false });
  assert.deepEqual(result.data.skis, []);
});
