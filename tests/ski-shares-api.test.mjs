import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { createServer } from "node:net";
import path from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const serverRequire = createRequire(new URL("../server/package.json", import.meta.url));
const dataDir = mkdtempSync(path.join(tmpdir(), "skibase-shares-"));
const messages = [];
const smtp = createServer((socket) => {
  let buffer = "";
  let message = "";
  let reading = false;
  socket.write("220 skibase.test ESMTP\r\n");
  socket.on("data", (chunk) => {
    buffer += chunk.toString("utf8");
    let end;
    while ((end = buffer.indexOf("\r\n")) !== -1) {
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      if (reading && line === ".") {
        reading = false;
        messages.push(message);
        message = "";
        socket.write("250 OK\r\n");
      } else if (reading) {
        message += `${line}\n`;
      } else if (/^DATA$/i.test(line)) {
        reading = true;
        socket.write("354 Send data\r\n");
      } else if (/^QUIT$/i.test(line)) {
        socket.write("221 Bye\r\n");
        socket.end();
      } else {
        socket.write("250 OK\r\n");
      }
    }
  });
});
await new Promise((resolve) => smtp.listen(0, "127.0.0.1", resolve));
process.env.AUTH_DATA_DIR = dataDir;
process.env.SMTP_HOST = "127.0.0.1";
process.env.SMTP_PORT = String(smtp.address().port);
process.env.SMTP_SECURE = "false";
process.env.SMTP_FROM = "noreply@skibase.test";
const express = serverRequire("express");
const store = require("../server/auth-store.js");
const authRouter = require("../server/routes/auth.js");

test("ski shares enforce acceptance, permissions, revocation and revisions", async (t) => {
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  t.after(() => new Promise((resolve) => smtp.close(resolve)));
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
    const response = await fetch(`${url}/${shareId}/accept`, {
      method: "POST", headers: { cookie: `skibase_session=${user}` },
    });
    assert.equal(response.status, 200);
    const codeCookie = response.headers.getSetCookie().find((item) => /^skibase_email_code=[^;]+;/.test(item)).split(";")[0];
    const code = messages.at(-1).match(/Dein SkiBase-Code lautet:\s*(\d{6})/)[1];
    assert.equal((await request(user, `/${shareId}`)).status, 403);
    const verify = await fetch(`${url}/${shareId}/verify`, {
      method: "POST",
      headers: { cookie: `skibase_session=${user}; ${codeCookie}`, "content-type": "application/json" },
      body: JSON.stringify({ code }),
    });
    assert.equal(verify.status, 200, await verify.text());
  }
  await accept("editor", editorShare);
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
