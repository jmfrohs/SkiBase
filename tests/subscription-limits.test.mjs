import assert from "node:assert/strict";
import test from "node:test";
import {
  countLogEntriesForDay,
  countWaxEntriesForDay,
  getCachedSubscription,
  getSubscription,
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

test("free premium mode grants unlimited Pro entitlements to signed-out users", async () => {
  const previousFetch = globalThis.fetch;
  const previousLocation = globalThis.location;
  const previousLocalStorage = globalThis.localStorage;
  globalThis.location = { origin: "https://skibase.example" };
  globalThis.localStorage = { getItem: () => null };
  globalThis.fetch = async (url) => {
    if (url === "/api/auth/me") {
      return { status: 401, ok: false };
    }
    if (url === "/api/auth/config") {
      return {
        ok: true,
        json: async () => ({ freePremiumMode: true }),
      };
    }
    throw new Error(`Unexpected request: ${url}`);
  };

  try {
    const subscription = await getSubscription({ refresh: true });
    assert.equal(subscription.plan, "pro");
    assert.equal(subscription.freePremiumMode, true);
    assert.equal(subscription.entitlements.maxSkis, Infinity);
    assert.equal(subscription.entitlements.maxLogEntriesPerDay, Infinity);
    assert.equal(subscription.entitlements.maxWaxEntriesPerDay, Infinity);
    assert.equal(subscription.entitlements.maxWaxRecommendations, Infinity);
  } finally {
    if (previousFetch === undefined) delete globalThis.fetch;
    else globalThis.fetch = previousFetch;
    if (previousLocation === undefined) delete globalThis.location;
    else globalThis.location = previousLocation;
    if (previousLocalStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousLocalStorage;
  }
});
