import assert from "node:assert/strict";
import test from "node:test";
import { showConfirm, showSavedScreen } from "../src/js/utils/feedback.js";
import { t } from "../src/js/lang/lang.js";

test("delete confirmation has translated labels in both languages", () => {
  assert.equal(t("common.delete", {}, "de"), "Löschen");
  assert.equal(t("common.delete", {}, "en"), "Delete");
});

test("confirmation handles cancel, confirm, backdrop and keyboard dismissal", async () => {
  const previousDocument = globalThis.document;
  const listeners = new Map();
  const originalFocus = { isConnected: true, focus() { document.activeElement = this; } };
  class Element {
    constructor() {
      this.events = {};
      this.attributes = {};
    }
    setAttribute(name, value) { this.attributes[name] = value; }
    addEventListener(name, callback) { this.events[name] = callback; }
    focus() { document.activeElement = this; }
    remove() { this.removed = true; }
    querySelector(selector) {
      return selector.includes("cancel") ? this.cancel : this.confirm;
    }
  }
  const body = { appendChild(element) { this.lastChild = element; } };
  globalThis.document = {
    body,
    activeElement: originalFocus,
    createElement() {
      const backdrop = new Element();
      backdrop.cancel = new Element();
      backdrop.confirm = new Element();
      return backdrop;
    },
    addEventListener(name, callback) { listeners.set(name, callback); },
    removeEventListener(name, callback) {
      if (listeners.get(name) === callback) listeners.delete(name);
    },
  };

  try {
    for (const action of ["cancel", "confirm", "backdrop", "escape"]) {
      const result = showConfirm("<Ski>", { confirmText: "Delete & continue" });
      const backdrop = body.lastChild;
      assert.match(backdrop.innerHTML, /&lt;Ski&gt;/);
      assert.match(backdrop.innerHTML, /Delete &amp; continue/);
      assert.equal(document.activeElement, backdrop.cancel);
      if (action === "backdrop") {
        backdrop.events.click({ target: backdrop });
      } else if (action === "escape") {
        listeners.get("keydown")({ key: "Escape", preventDefault() {}, stopPropagation() {} });
      } else {
        backdrop[action].events.click();
      }
      assert.equal(await result, action === "confirm");
      assert.equal(backdrop.removed, true);
      assert.equal(document.activeElement, originalFocus);
      assert.equal(listeners.has("keydown"), false);
    }
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test("shows a loading spinner first, then a black Saved screen with a green check", async () => {
  const previousDocument = globalThis.document;
  const previousWindow = globalThis.window;
  const timers = [];

  class Element {
    constructor() {
      this.style = {};
      this.attributes = {};
      this.children = [];
      this.removed = false;
    }

    append(...children) {
      this.children.push(...children);
    }

    appendChild(child) {
      this.children.push(child);
    }

    setAttribute(name, value) {
      this.attributes[name] = value;
    }

    remove() {
      this.removed = true;
    }
  }

  const body = new Element();
  globalThis.document = {
    body,
    createElement: () => new Element(),
  };
  globalThis.window = {
    location: { href: "" },
    setTimeout(callback, duration) {
      timers.push({ callback, duration });
    },
  };

  try {
    const saved = showSavedScreen();
    const [overlay] = body.children;
    assert.match(overlay.style.cssText, /background:#000/);
    assert.equal(overlay.attributes.role, "status");
    const [circle, label] = overlay.children;
    assert.match(circle.style.cssText, /background:transparent/);
    assert.match(circle.innerHTML, /<animateTransform/);
    assert.equal(label.textContent, "Saving...");
    assert.equal(timers[0].duration, 650);

    timers[0].callback();
    assert.match(circle.style.cssText, /background:#22c55e/);
    assert.match(circle.innerHTML, /<svg/);
    assert.equal(label.textContent, "Saved");
    assert.equal(timers[1].duration, 1150);

    timers[1].callback();
    await saved;
    assert.equal(overlay.removed, true);

    const navigationSaved = showSavedScreen({ navigateTo: "ski-detail.html" });
    const navigationOverlay = body.children[1];
    timers[2].callback();
    timers[3].callback();
    await navigationSaved;
    assert.equal(window.location.href, "ski-detail.html");
    assert.equal(navigationOverlay.removed, false);

    globalThis.document.documentElement = { dataset: { theme: "light" } };
    const lightSaved = showSavedScreen();
    const lightOverlay = body.children[2];
    assert.match(lightOverlay.style.cssText, /background:#f1f5f9/);
    assert.match(lightOverlay.style.cssText, /color:#0f172a/);
    assert.match(lightOverlay.children[0].innerHTML, /rgba\(15,23,42,0\.14\)/);
    timers[4].callback();
    timers[5].callback();
    await lightSaved;
    assert.equal(lightOverlay.removed, true);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});
