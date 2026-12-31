import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("the header button opens and closes the wax library information", async () => {
  const html = await readFile(new URL("../src/wax-library.html", import.meta.url), "utf8");
  assert.match(html, /<header[\s\S]*id="waxInfoButton"[\s\S]*<\/header>/);
  assert.match(html, /id="waxInfoButton"[^>]*aria-controls="waxInfo"[^>]*aria-expanded="false"/);
  assert.match(html, /id="waxInfo" hidden/);

  const elements = new Map(
    [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => {
      const classes = new Set();
      return [match[1], {
        hidden: match[1] === "waxInfo",
        value: "",
        textContent: match[1] === "waxInfoIcon" ? "info" : "",
        listeners: {},
        attributes: match[1] === "waxInfoButton" ? { "aria-expanded": "false" } : {},
        classList: {
          toggle(name, force) {
            if (force) classes.add(name);
            else classes.delete(name);
          },
          contains: (name) => classes.has(name),
        },
        addEventListener(type, listener) { this.listeners[type] = listener; },
        setAttribute(name, value) { this.attributes[name] = value; },
        querySelectorAll() { return []; },
      }];
    }),
  );
  globalThis.document = {
    getElementById: (id) => elements.get(id),
    querySelectorAll: () => [],
  };
  globalThis.localStorage = {
    getItem: () => null,
    setItem() {},
    removeItem() {},
  };

  try {
    await import("../src/js/pages/wax-library.js");
    const button = elements.get("waxInfoButton");
    const info = elements.get("waxInfo");
    const icon = elements.get("waxInfoIcon");

    button.listeners.click();
    assert.equal(info.hidden, false);
    assert.equal(button.attributes["aria-expanded"], "true");
    assert.equal(icon.textContent, "check");
    assert.equal(icon.classList.contains("font-bold"), true);
    assert.equal(button.classList.contains("bg-emerald-400"), true);
    assert.equal(button.classList.contains("text-zinc-950"), true);
    assert.equal(button.classList.contains("bg-card-dark"), false);

    button.listeners.click();
    assert.equal(info.hidden, true);
    assert.equal(button.attributes["aria-expanded"], "false");
    assert.equal(icon.textContent, "info");
    assert.equal(icon.classList.contains("font-bold"), false);
    assert.equal(button.classList.contains("bg-emerald-400"), false);
    assert.equal(button.classList.contains("text-zinc-950"), false);
    assert.equal(button.classList.contains("bg-card-dark"), true);
  } finally {
    delete globalThis.document;
    delete globalThis.localStorage;
  }
});

test("all wax-library i18n keys exist in de and en translations", async () => {
  const [{ translations }, html, js] = await Promise.all([
    import("../src/js/lang/lang.js"),
    readFile(new URL("../src/wax-library.html", import.meta.url), "utf8"),
    readFile(new URL("../src/js/pages/wax-library.js", import.meta.url), "utf8"),
  ]);

  const htmlKeys = [...html.matchAll(/data-i18n(?:-[a-z-]+)?="([^"]+)"/g)].map(
    (match) => match[1],
  );
  const jsKeys = [...js.matchAll(/\bt\("([^"]+)"/g)].map((match) => match[1]);
  const allKeys = [...new Set([...htmlKeys, ...jsKeys])];

  assert.ok(allKeys.length > 0);
  for (const key of allKeys) {
    assert.ok(translations.de[key], `Missing de translation for ${key}`);
    assert.ok(translations.en[key], `Missing en translation for ${key}`);
  }
});

test("saveButton saves owned waxes and shows the saved animation even without changes or after selectAll/reset", async () => {
  const html = await readFile(new URL("../src/wax-library.html", import.meta.url), "utf8");
  const previousDocument = globalThis.document;
  const previousWindow = globalThis.window;
  const previousLocalStorage = globalThis.localStorage;

  class OverlayElement {
    constructor() {
      this.style = {};
      this.attributes = {};
      this.children = [];
      this.removed = false;
    }
    append(...children) { this.children.push(...children); }
    appendChild(child) { this.children.push(child); }
    setAttribute(name, value) { this.attributes[name] = value; }
    remove() { this.removed = true; }
  }

  const body = new OverlayElement();
  const timers = [];
  const storage = new Map();
  const elements = new Map(
    [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => {
      const classes = new Set();
      return [match[1], {
        hidden: match[1] === "waxInfo",
        value: "",
        textContent: match[1] === "waxInfoIcon" ? "info" : "",
        listeners: {},
        attributes: match[1] === "waxInfoButton" ? { "aria-expanded": "false" } : {},
        classList: {
          toggle(name, force) {
            if (force) classes.add(name);
            else classes.delete(name);
          },
          contains: (name) => classes.has(name),
        },
        addEventListener(type, listener) { this.listeners[type] = listener; },
        setAttribute(name, value) { this.attributes[name] = value; },
        querySelectorAll() { return []; },
      }];
    }),
  );

  globalThis.document = {
    body,
    getElementById: (id) => elements.get(id),
    querySelectorAll: () => [],
    createElement: () => new OverlayElement(),
  };
  globalThis.window = {
    addEventListener() {},
    setTimeout(callback, duration) {
      timers.push({ callback, duration });
    },
  };
  globalThis.localStorage = {
    getItem: (key) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  };

  try {
    await import(`../src/js/pages/wax-library.js?saveTest=${Date.now()}`);
    const saveButton = elements.get("saveButton");
    const selectAllButton = elements.get("selectAllButton");
    const resetButton = elements.get("resetButton");

    // 1. Initially empty: selectAll visible, reset hidden, footer only has saveButton
    assert.match(html, /<footer[^>]*>\s*<button id="saveButton"[\s\S]*<\/footer>/);
    assert.doesNotMatch(html, /<footer[\s\S]*id="resetButton"[\s\S]*<\/footer>/);
    assert.equal(selectAllButton.hidden, false);
    assert.equal(resetButton.hidden, true);

    // Clicking save without prior changes still shows the saved animation
    const firstSave = saveButton.listeners.click();
    assert.equal(body.children.length, 1);
    assert.equal(body.children[0].children[1].textContent, "Saving...");
    timers.shift().callback();
    assert.equal(body.children[0].children[1].textContent, "Saved");
    timers.shift().callback();
    await firstSave;
    assert.equal(body.children[0].removed, true);

    // 2. Clicking selectAll then save persists all waxes and shows the saved animation
    selectAllButton.listeners.click();
    assert.equal(selectAllButton.hidden, true);
    assert.equal(resetButton.hidden, false);
    const secondSave = saveButton.listeners.click();
    assert.equal(body.children.length, 2);
    assert.ok(JSON.parse(storage.get("skibase_owned_waxes")).length > 0);
    timers.shift().callback();
    timers.shift().callback();
    await secondSave;
    assert.equal(body.children[1].removed, true);

    // 3. Clicking reset then save clears selection and shows the saved animation
    resetButton.listeners.click();
    assert.equal(selectAllButton.hidden, false);
    assert.equal(resetButton.hidden, true);
    const thirdSave = saveButton.listeners.click();
    assert.equal(body.children.length, 3);
    assert.deepEqual(JSON.parse(storage.get("skibase_owned_waxes")), []);
    timers.shift().callback();
    timers.shift().callback();
    await thirdSave;
    assert.equal(body.children[2].removed, true);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    if (previousLocalStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousLocalStorage;
  }
});
