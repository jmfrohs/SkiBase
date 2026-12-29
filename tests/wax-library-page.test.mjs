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
