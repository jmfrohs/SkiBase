import assert from "node:assert/strict";
import test from "node:test";
import {
  deleteSkiWaxHistoryEntry,
  getSkiById,
  STORAGE_KEY,
  updateSkiWaxHistoryEntry,
} from "../src/js/data/ski-storage.js";

function installStorage(ski) {
  const values = new Map([[STORAGE_KEY, JSON.stringify([ski])]]);
  globalThis.localStorage = {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
  };
}

function historySki() {
  return {
    id: "ski-1",
    waxState: "fresh",
    waxLabel: "New wax",
    waxHistory: [
      {
        id: "wax-new",
        state: "fresh",
        waxId: "new",
        waxIds: ["new"],
        waxLabel: "New wax",
        timestamp: "2026-12-09T10:00:00.000Z",
        note: "new",
      },
      {
        id: "wax-old",
        state: "waxed",
        waxId: "old",
        waxIds: ["old"],
        waxLabel: "Old wax",
        timestamp: "2026-12-08T10:00:00.000Z",
        note: "old",
      },
    ],
  };
}

test("updates the displayed wax state from the newest history entry", () => {
  installStorage(historySki());

  const result = updateSkiWaxHistoryEntry("ski-1", "wax-new", {
    state: "scraped",
    waxId: "edited",
    waxIds: ["edited"],
    waxLabel: "Edited wax",
    note: "edited",
  });

  assert.equal(result.waxState, "scraped");
  assert.equal(result.waxLabel, "Edited wax");
  assert.equal(result.waxNote, "edited");
  assert.equal(getSkiById("ski-1").waxId, "edited");
});

test("reorders edited history and makes a backdated entry historical", () => {
  installStorage(historySki());

  const result = updateSkiWaxHistoryEntry("ski-1", "wax-new", {
    timestamp: "2026-12-07T10:00:00.000Z",
  });

  assert.equal(result.waxHistory[0].id, "wax-old");
  assert.equal(result.waxHistory[2], undefined);
  assert.equal(result.waxLabel, "Old wax");
  assert.equal(result.waxState, "waxed");
});

test("deleting the newest entry restores the previous wax state", () => {
  installStorage(historySki());

  const result = deleteSkiWaxHistoryEntry("ski-1", "wax-new");

  assert.equal(result.waxHistory.length, 1);
  assert.equal(result.waxLabel, "Old wax");
  assert.equal(result.waxState, "waxed");
  assert.equal(result.waxUpdatedAt, "2026-12-08T10:00:00.000Z");
});

test("deleting the final entry clears the current wax status", () => {
  const ski = historySki();
  ski.waxHistory = [ski.waxHistory[0]];
  installStorage(ski);

  const result = deleteSkiWaxHistoryEntry("ski-1", "wax-new");

  assert.deepEqual(result.waxHistory, []);
  assert.equal(result.waxState, "dry");
  assert.equal(result.waxLabel, "—");
  assert.equal(result.waxUpdatedAt, null);
});
