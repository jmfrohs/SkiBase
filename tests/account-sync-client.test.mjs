import assert from "node:assert/strict";
import test from "node:test";

test("client sync merges server and local data and persists the opt-out", async (t) => {
  const previous = {
    fetch: globalThis.fetch,
    localStorage: globalThis.localStorage,
    window: globalThis.window,
    CustomEvent: globalThis.CustomEvent,
  };
  const storage = new Map([
    [
      "skibase_skis",
      JSON.stringify([
        {
          id: "shared",
          updatedAt: "2026-01-01T00:00:00.000Z",
          name: "Old local ski",
        },
        { id: "local-only", name: "Local ski" },
      ]),
    ],
  ]);
  const listeners = new Map();
  const requests = [];
  let serverData = {
    skis: [
      {
        id: "shared",
        updatedAt: "2026-01-02T00:00:00.000Z",
        name: "New server ski",
      },
      { id: "server-only", name: "Server ski" },
    ],
    logbook: [],
  };
  let serverPreferences = { skis: true, logbook: true };

  globalThis.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
  };
  globalThis.CustomEvent = class {
    constructor(type) {
      this.type = type;
    }
  };
  globalThis.window = {
    addEventListener: (type, listener) => {
      listeners.set(type, listener);
    },
    dispatchEvent: () => true,
  };
  globalThis.fetch = async (_url, options = {}) => {
    if (options.method === "PUT") {
      const body = JSON.parse(options.body);
      requests.push(body);
      serverPreferences = body.preferences;
      serverData = {
        skis: body.data.skis || [],
        logbook: body.data.logbook || [],
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        preferences: serverPreferences,
        data: serverData,
        deleted: { skis: [], logbook: [] },
      }),
    };
  };
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  });

  const sync = await import("../src/js/data/account-sync.js");
  await sync.initializeDataSync();

  const merged = JSON.parse(storage.get("skibase_skis"));
  assert.deepEqual(merged.map((ski) => ski.id), [
    "shared",
    "local-only",
    "server-only",
  ]);
  assert.equal(merged[0].name, "New server ski");
  assert.deepEqual(requests[0].preferences, { skis: true, logbook: true });
  assert.equal(requests[0].data.skis.length, 3);
  assert.deepEqual(requests[0].data.logbook, []);

  await sync.setDataSyncPreferences({ skis: false, logbook: false });
  assert.deepEqual(requests[1].preferences, { skis: false, logbook: false });
  assert.deepEqual(requests[1].data, {});
  assert.deepEqual(serverData.skis, []);
});
