import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import test from "node:test";

const source = await readFile(new URL("../src/js/theme.js", import.meta.url), "utf8");

function createPage({ desktop = false, preference = null } = {}) {
  const values = new Map(preference ? [["skibase_layout", preference]] : []);
  const listeners = new Map();
  const media = {
    matches: desktop,
    query: null,
    addEventListener(_type, callback) {
      this.onChange = callback;
    },
    change(matches) {
      this.matches = matches;
      this.onChange();
    },
  };
  const document = {
    documentElement: { dataset: {}, classList: { toggle() {}, add() {} } },
    querySelector: () => null,
    readyState: "complete",
  };
  const window = {
    matchMedia(query) {
      media.query = query;
      return media;
    },
    addEventListener(type, callback) {
      listeners.set(type, callback);
    },
    dispatchEvent(event) {
      listeners.get(event.type)?.(event);
    },
  };
  const localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  runInNewContext(source, {
    document,
    window,
    localStorage,
    sessionStorage: { getItem: () => "true" },
    Event: class { constructor(type) { this.type = type; } },
    console,
  });
  return { document, window, media, values };
}

test("automatically selects the layout and follows device changes", () => {
  const page = createPage();
  assert.equal(page.window.skiBaseLayout.getPreference(), "auto");
  assert.equal(page.window.skiBaseLayout.get(), "mobile");
  page.media.change(true);
  assert.equal(page.window.skiBaseLayout.get(), "desktop");
  page.media.change(false);
  assert.equal(page.window.skiBaseLayout.get(), "mobile");
  assert.equal(page.values.has("skibase_layout"), false);
});

test("automatically selects the desktop layout for tablet-sized screens", () => {
  const page = createPage({ desktop: true });
  assert.equal(page.media.query, "(min-width: 768px)");
  assert.equal(page.window.skiBaseLayout.get(), "desktop");
});

test("manual choice persists until automatic mode is restored", () => {
  const page = createPage({ desktop: true, preference: "mobile" });
  assert.equal(page.window.skiBaseLayout.get(), "mobile");
  page.media.change(false);
  page.media.change(true);
  assert.equal(page.window.skiBaseLayout.get(), "mobile");
  page.window.skiBaseLayout.set("desktop");
  assert.equal(page.values.get("skibase_layout"), "desktop");
  page.window.skiBaseLayout.set("auto");
  assert.equal(page.values.has("skibase_layout"), false);
  assert.equal(page.window.skiBaseLayout.getPreference(), "auto");
  assert.equal(page.window.skiBaseLayout.get(), "desktop");
  page.media.change(false);
  assert.equal(page.window.skiBaseLayout.get(), "mobile");
});

test("layout changes from another tab update the preference", () => {
  const page = createPage({ desktop: true });
  page.window.dispatchEvent({ type: "storage", key: "skibase_layout", newValue: "mobile" });
  assert.equal(page.window.skiBaseLayout.get(), "mobile");
  page.window.dispatchEvent({ type: "storage", key: "skibase_layout", newValue: null });
  assert.equal(page.window.skiBaseLayout.getPreference(), "auto");
  assert.equal(page.window.skiBaseLayout.get(), "desktop");
});
