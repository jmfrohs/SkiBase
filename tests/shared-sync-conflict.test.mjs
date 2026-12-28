import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";

test("sync preserves local edits when a shared ski also changed remotely", async () => {
  const original = { id: "ski-1", name: "Original", updatedAt: "2026-01-01T00:00:00.000Z" };
  let remote = original;
  const storage = new Map([["skibase_skis", JSON.stringify([original])]]);
  globalThis.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
  };
  globalThis.window = { dispatchEvent() {}, addEventListener() {}, alert() {} };
  globalThis.CustomEvent = class { constructor(type) { this.type = type; } };
  let rejectWrites = 0;
  globalThis.fetch = async (_url, options = {}) => {
    if (options.method === "PUT" && rejectWrites) {
      rejectWrites -= 1;
      return Response.json({ code: "shared-sync-conflict", error: "Conflict" }, { status: 409 });
    }
    return Response.json({
      accountId: "owner",
      preferences: { skis: true, logbook: true },
      data: { skis: [remote], logbook: [] },
      deleted: { skis: [], logbook: [] },
      revisions: { skis: { "ski-1": createHash("sha256").update(JSON.stringify(remote)).digest("hex") }, logbook: {} },
      protectedIds: { skis: ["ski-1"], logbook: [] },
    });
  };
  const sync = await import("../src/js/data/account-sync.js");
  await sync.initializeDataSync();
  remote = { ...original, name: "Remote edit", updatedAt: "2026-01-02T00:00:00.000Z" };
  rejectWrites = 1;
  await sync.setDataSyncPreferences({ skis: true, logbook: true });
  assert.deepEqual(JSON.parse(storage.get("skibase_skis")), [remote]);
  const local = { ...remote, name: "Local edit", updatedAt: "2026-01-03T00:00:00.000Z" };
  storage.set("skibase_skis", JSON.stringify([local]));
  remote = { ...remote, name: "Another remote edit", updatedAt: "2026-01-04T00:00:00.000Z" };
  rejectWrites = 1;
  await assert.rejects(sync.setDataSyncPreferences({ skis: true, logbook: true }), /mehreren Geräten geändert/);
  assert.deepEqual(JSON.parse(storage.get("skibase_skis")), [local]);
});
