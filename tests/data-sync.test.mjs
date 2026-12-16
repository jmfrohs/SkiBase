import assert from "node:assert/strict";
import test from "node:test";
import {
  mergeCategoryData,
  validateDeletions,
  validateItems,
} from "../server/data-sync.js";

test("sync merge keeps distinct records and chooses the most recent version", () => {
  const merged = mergeCategoryData(
    [
      { id: "shared", updatedAt: "2026-01-01T00:00:00.000Z", value: "old" },
      { id: "server-only", value: "server" },
    ],
    [],
    [
      { id: "shared", updatedAt: "2026-01-02T00:00:00.000Z", value: "new" },
      { id: "device-only", value: "device" },
    ],
    [],
  );

  assert.deepEqual(merged.items, [
    { id: "shared", updatedAt: "2026-01-02T00:00:00.000Z", value: "new" },
    { id: "server-only", value: "server" },
    { id: "device-only", value: "device" },
  ]);
});

test("sync merge applies deletions without discarding newer records", () => {
  const merged = mergeCategoryData(
    [
      { id: "remove", updatedAt: "2026-01-01T00:00:00.000Z" },
      { id: "restore", updatedAt: "2026-01-03T00:00:00.000Z" },
    ],
    [],
    [],
    [
      { id: "remove", deletedAt: "2026-01-02T00:00:00.000Z" },
      { id: "restore", deletedAt: "2026-01-02T00:00:00.000Z" },
    ],
  );

  assert.deepEqual(merged.items, [
    { id: "restore", updatedAt: "2026-01-03T00:00:00.000Z" },
  ]);
  assert.deepEqual(merged.deleted, [
    { id: "remove", deletedAt: "2026-01-02T00:00:00.000Z" },
  ]);
});

test("sync payload validation rejects malformed or oversized collections", () => {
  assert.equal(validateItems([{ id: "ski-1" }]), true);
  assert.equal(validateItems([{ id: 42 }]), true);
  assert.equal(validateItems([{ id: "" }]), false);
  assert.equal(validateItems({ id: "ski-1" }), false);
  assert.equal(validateDeletions([{ id: "ski-1", deletedAt: "not-a-date" }]), false);
});
