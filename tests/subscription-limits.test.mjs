import assert from "node:assert/strict";
import test from "node:test";
import {
  countLogEntriesForDay,
  countWaxEntriesForDay,
  getCachedSubscription,
} from "../src/js/data/subscription.js";

test("counts only log entries created on the local calendar day", () => {
  const day = new Date(2026, 11, 14, 12);
  assert.equal(
    countLogEntriesForDay(
      [
        { createdAt: new Date(2026, 11, 14, 7).toISOString() },
        { createdAt: new Date(2026, 11, 14, 20).toISOString() },
        { createdAt: new Date(2026, 11, 13, 20).toISOString() },
      ],
      day,
    ),
    2,
  );
});

test("counts wax history entries but ignores automatic used-state entries", () => {
  const day = new Date(2026, 11, 14, 12);
  assert.equal(
    countWaxEntriesForDay(
      [
        {
          waxHistory: [
            {
              state: "waxed",
              timestamp: new Date(2026, 11, 14, 8).toISOString(),
            },
            {
              state: "used",
              timestamp: new Date(2026, 11, 14, 10).toISOString(),
            },
          ],
        },
        {
          waxHistory: [
            {
              state: "dry",
              timestamp: new Date(2026, 11, 13, 8).toISOString(),
            },
            {
              state: "fresh",
              timestamp: new Date(2026, 11, 14, 9).toISOString(),
            },
          ],
        },
      ],
      day,
    ),
    2,
  );
});

test("local usage stays on Free until an account is created", () => {
  const previousLocalStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: () =>
      JSON.stringify({
        plan: "free",
        trialStartedAt: new Date().toISOString(),
      }),
  };

  try {
    assert.equal(getCachedSubscription().plan, "free");
  } finally {
    if (previousLocalStorage === undefined) {
      delete globalThis.localStorage;
    } else {
      globalThis.localStorage = previousLocalStorage;
    }
  }
});
