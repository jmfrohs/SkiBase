import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const serverRequire = createRequire(new URL("../server/package.json", import.meta.url));
const dataDir = mkdtempSync(path.join(tmpdir(), "skibase-shares-"));
process.env.AUTH_DATA_DIR = dataDir;
const express = serverRequire("express");
const store = require("../server/auth-store.js");
const authRouter = require("../server/routes/auth.js");

test("ski shares enforce acceptance, permissions, revocation and revisions", async (t) => {
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  const users = ["owner", "editor", "viewer", "stranger"].map((id) => {
    const user = store.create({
      id, email: `${id}@example.com`, providers: [], credentials: [],
      createdAt: new Date().toISOString(),
    });
    store.addSession(createHash("sha256").update(id).digest("base64url"), id, Date.now() + 60_000);
    return user;
  });
  const [owner] = users;
  store.update(owner.id, { dataSync: {
    preferences: { skis: true, logbook: true },
    data: {
      skis: [{ id: "ski-1", name: "Test", waxHistory: [{ id: "wax-1" }] }],
      logbook: [{ id: "log-1", skiId: "ski-1", notes: "private" }, { id: "other", skiId: "ski-2" }],
    },
    deleted: { skis: [], logbook: [] },
  } });
  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRouter);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const url = `http://127.0.0.1:${server.address().port}/api/auth/shares`;
  async function request(user, suffix = "", method = "GET", body) {
    const result = await fetch(url + suffix, {
      method,
      headers: { cookie: `skibase_session=${user}`, "content-type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: result.status, body: result.status === 204 ? null : await result.json() };
  }
  assert.equal((await request("owner", "", "POST", {
    skiId: "ski-1", emails: ["editor@example.com"], permission: "edit", includeLogbook: true,
  })).status, 201);
  assert.equal((await request("owner", "", "POST", {
    skiId: "ski-1", emails: ["viewer@example.com"], permission: "view", includeLogbook: false,
  })).status, 201);
  const editorShare = (await request("editor")).body.incoming[0].id;
  const viewerShare = (await request("viewer")).body.incoming[0].id;
  assert.equal((await request("stranger", `/${editorShare}`)).status, 404);
  assert.equal((await request("editor", `/${editorShare}`)).status, 403);
  async function accept(user, shareId) {
    assert.equal((await request(user, `/${shareId}/accept`, "POST")).status, 200);
  }
  const controller = new AbortController();
  const eventsResponse = await fetch(`${url}/events`, {
    headers: { cookie: "skibase_session=owner" },
    signal: controller.signal,
  });
  assert.equal(eventsResponse.status, 200);
  const reader = eventsResponse.body.getReader();
  const decoder = new TextDecoder();
  let eventBuffer = "";
  const readUntilEvent = async () => {
    while (!eventBuffer.includes("event: shares-changed")) {
      const { value, done } = await reader.read();
      if (done) break;
      eventBuffer += decoder.decode(value, { stream: true });
    }
    return eventBuffer;
  };
  await accept("editor", editorShare);
  assert.match(await readUntilEvent(), /event: shares-changed/);
  controller.abort();
  await accept("viewer", viewerShare);
  const editorData = (await request("editor", `/${editorShare}`)).body;
  const viewerData = (await request("viewer", `/${viewerShare}`)).body;
  assert.equal(editorData.logbook.length, 1);
  assert.equal(viewerData.logbook.length, 0);
  assert.equal((await request("viewer", `/${viewerShare}/ski`, "PUT", {
    ski: viewerData.ski, baseRevision: viewerData.skiRevision,
  })).status, 403);
  assert.equal((await request("viewer", `/${viewerShare}/logbook/log-1`, "DELETE", {
    baseRevision: editorData.logbook[0].revision,
  })).status, 403);
  assert.equal((await request("editor", `/${editorShare}/logbook/other`, "PUT", {
    entry: { id: "other", skiId: "ski-1" }, baseRevision: null,
  })).status, 409);
  assert.equal((await request("editor", `/${editorShare}/logbook/new-log`, "PUT", {
    entry: { id: "new-log", skiId: "ski-1", notes: "new" }, baseRevision: null,
  })).status, 200);
  assert.equal((await request("editor", `/${editorShare}/ski`, "PUT", {
    ski: { ...editorData.ski, name: "Updated" }, baseRevision: editorData.skiRevision,
  })).status, 200);
  const staleSync = await fetch(url.replace(/\/shares$/, "/sync"), {
    method: "PUT",
    headers: { cookie: "skibase_session=owner", "content-type": "application/json" },
    body: JSON.stringify({
      preferences: { skis: true, logbook: true },
      data: { skis: [{ ...editorData.ski, name: "Stale owner edit", updatedAt: "2099-01-01T00:00:00.000Z" }], logbook: [] },
      deleted: {},
      baseRevisions: { skis: { "ski-1": createHash("sha256").update(JSON.stringify(editorData.ski)).digest("hex") }, logbook: {} },
    }),
  });
  assert.equal(staleSync.status, 409);
  assert.equal(store.findById("owner").dataSync.data.skis[0].name, "Updated");
  assert.equal((await request("editor", `/${editorShare}/ski`, "PUT", {
    ski: editorData.ski, baseRevision: editorData.skiRevision,
  })).status, 409);
  assert.equal((await request("editor", `/${editorShare}/logbook/log-1`, "DELETE", {
    baseRevision: editorData.logbook[0].revision,
  })).status, 204);
  assert.equal(store.findById("owner").dataSync.deleted.logbook[0].id, "log-1");
  assert.equal((await request("owner", `/${editorShare}`, "DELETE")).status, 204);
  assert.equal((await request("editor", `/${editorShare}`)).status, 404);
  const staleAfterRevoke = await fetch(url.replace(/\/shares$/, "/sync"), {
    method: "PUT",
    headers: { cookie: "skibase_session=owner", "content-type": "application/json" },
    body: JSON.stringify({
      preferences: { skis: true, logbook: true },
      data: { skis: [{ ...editorData.ski, name: "Stale owner edit", updatedAt: "2099-01-01T00:00:00.000Z" }], logbook: [] },
      deleted: {},
    }),
  });
  assert.equal(staleAfterRevoke.status, 409);
  const syncResponse = await fetch(url.replace(/\/shares$/, "/sync"), {
    method: "PUT",
    headers: { cookie: "skibase_session=owner", "content-type": "application/json" },
    body: JSON.stringify({ preferences: { skis: false, logbook: true }, data: { logbook: [] }, deleted: {} }),
  });
  assert.equal(syncResponse.status, 200);
  assert.equal((await request("viewer", `/${viewerShare}`)).status, 404);
  assert.equal(store.findById("owner").skiShares.length, 0);
});
