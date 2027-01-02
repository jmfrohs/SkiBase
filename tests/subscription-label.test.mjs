import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("main page headers include a subscription label alongside the translated name", async () => {
  for (const page of ["index", "logbook", "wax-status", "wax-suggestions", "menu"]) {
    const html = await readFile(new URL(`../src/${page}.html`, import.meta.url), "utf8");
    assert.match(html, /<span data-i18n="app\.name">SkiBase<\/span><span data-subscription-label><\/span>/);
    assert.match(html, /src="js\/components\/subscription-label\.js"/);
  }
});

test("displays the current plan and refreshes it when returning to a cached page", async () => {
  const saved = {
    document: globalThis.document,
    window: globalThis.window,
    location: globalThis.location,
    localStorage: globalThis.localStorage,
    fetch: globalThis.fetch,
  };
  const label = { textContent: "" };
  const listeners = {};
  let subscription = { plan: "pro" };
  let unauthorized = false;
  globalThis.document = {
    querySelectorAll: (selector) => selector === "[data-subscription-label]" ? [label] : [],
  };
  globalThis.window = {
    addEventListener: (name, listener) => { listeners[name] = listener; },
  };
  globalThis.location = { origin: "https://skibase.example" };
  globalThis.localStorage = { getItem: () => null };
  globalThis.fetch = async () => unauthorized
    ? { status: 401 }
    : { ok: true, json: async () => ({ user: { subscription } }) };

  try {
    await import("../src/js/components/subscription-label.js");
    await waitFor(() => label.textContent === " Premium");

    subscription = { plan: "pro", freePremiumMode: true };
    listeners.pageshow({ persisted: true });
    await waitFor(() => label.textContent === "");

    subscription = { plan: "free" };
    listeners.pageshow({ persisted: true });
    await waitFor(() => label.textContent === " Free");

    subscription = { plan: "trial", trialEndsAt: new Date(Date.now() + 86400000).toISOString() };
    label.textContent = "";
    listeners.pageshow({ persisted: true });
    await waitFor(() => label.textContent === " Free");

    unauthorized = true;
    label.textContent = "";
    listeners.pageshow({ persisted: true });
    await waitFor(() => label.textContent === " Free");
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
});

async function waitFor(predicate) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (predicate()) return;
    await new Promise((resolve) => setImmediate(resolve));
  }
  assert.fail("timed out waiting for subscription label");
}
