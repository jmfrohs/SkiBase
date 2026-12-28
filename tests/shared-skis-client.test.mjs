import assert from "node:assert/strict";
import test from "node:test";

test("shared skis and logs stay out of personal storage and edits use the share API", async () => {
  const storage = new Map([
    ["skibase_skis", JSON.stringify([{ id: "own", name: "Own" }])],
    ["skibase_logbook", JSON.stringify([])],
  ]);
  globalThis.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
  };
  globalThis.window = { dispatchEvent() {}, addEventListener() {} };
  globalThis.CustomEvent = class { constructor(type) { this.type = type; } };
  const sync = {
    preferences: { skis: true, logbook: true },
    data: { skis: [], logbook: [] },
    deleted: { skis: [], logbook: [] },
  };
  const incoming = [
    { id: "edit-share", permission: "edit", includeLogbook: true, status: "accepted" },
    { id: "view-share", permission: "view", includeLogbook: true, status: "accepted" },
  ];
  const records = new Map(incoming.map((share) => [share.id, {
    share,
    ski: { id: `ski-${share.id}`, name: share.id, waxHistory: [] },
    skiRevision: "ski-revision",
    logbook: [{ entry: { id: "log-1", skiId: `ski-${share.id}`, notes: "original" }, revision: "log-revision" }],
  }]));
  const writes = [];
  globalThis.fetch = async (url, options = {}) => {
    if (url === "/api/auth/sync") return Response.json(sync);
    if (url === "/api/auth/shares") return Response.json({ incoming, outgoing: [] });
    const match = /^\/api\/auth\/shares\/([^/]+)(.*)$/.exec(url);
    if (!match) throw new Error(`Unexpected request: ${url}`);
    const [, id, suffix] = match;
    if (!suffix) return Response.json(records.get(id));
    const body = JSON.parse(options.body);
    writes.push({ id, suffix, method: options.method, body });
    if (suffix === "/ski") return Response.json({ ski: body.ski, skiRevision: "next-ski-revision" });
    if (options.method === "DELETE") return new Response(null, { status: 204 });
    return Response.json({ entry: body.entry, revision: "next-log-revision" });
  };
  const skis = await import("../src/js/data/ski-storage.js");
  const logs = await import("../src/js/data/logbook-storage.js");
  const { flushSharedChanges } = await import("../src/js/data/shared-skis.js");
  const editId = "shared:edit-share";
  const viewId = "shared:view-share";
  assert.equal(skis.getStoredSkis().length, 3);
  assert.equal(logs.getLogEntries().length, 2);
  skis.updateSkiById("own", { name: "Own updated" });
  assert.equal(writes.length, 0);
  assert.deepEqual(JSON.parse(storage.get("skibase_skis")).map((ski) => ski.id), ["own"]);
  skis.updateSkiById(editId, { name: "Edited" });
  await flushSharedChanges();
  assert.equal(writes[0].body.ski.id, "ski-edit-share");
  assert.equal(writes[0].body.baseRevision, "ski-revision");
  assert.equal(skis.getSkiById(editId).name, "Edited");
  assert.throws(() => skis.updateSkiById(viewId, { name: "Forbidden" }), /nur zum Ansehen/);
  const log = logs.getLogEntries().find((entry) => entry.skiId === editId);
  logs.updateLogEntry(log.id, { notes: "changed" });
  await flushSharedChanges();
  assert.equal(writes[1].body.entry.skiId, "ski-edit-share");
  assert.equal(writes[1].body.baseRevision, "log-revision");
  logs.deleteLogEntry(log.id);
  await flushSharedChanges();
  assert.equal(writes[2].body.baseRevision, "next-log-revision");
  assert.deepEqual(JSON.parse(storage.get("skibase_logbook")), []);
});
