import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { initPlanLimitLinks } from "../src/js/components/plan-limit-links.js";
import { getSubscription, showPlanLimit } from "../src/js/data/subscription.js";

test("add actions are marked without marking edit actions", async () => {
  for (const [page, id, type] of [
    ["index", "addSkiHeaderBtn", "ski"],
    ["logbook", "newEntryBtn", "log"],
    ["ski-detail", "skiDetailActionLogBtn", "log"],
  ]) {
    const html = await readFile(new URL(`../src/${page}.html`, import.meta.url), "utf8");
    assert.match(html, new RegExp(`id="${id}"[^>]*data-plan-limit="${type}"`));
  }
  const html = await readFile(new URL("../src/log-detail.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /id="editLogEntryBtn"[^>]*data-plan-limit/);
});

test("add clicks show a plan-limit dialog or navigate when allowed", async () => {
  const saved = {
    document: globalThis.document,
    window: globalThis.window,
    localStorage: globalThis.localStorage,
    location: globalThis.location,
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
  };
  let notice = null;
  const listeners = {};
  const documentListeners = {};
  class Element {
    constructor() {
      this.children = [];
      this.attributes = {};
      this.listeners = {};
    }
    setAttribute(name, value) { this.attributes[name] = value; }
    append(...children) { this.children.push(...children); }
    addEventListener(name, callback) { this.listeners[name] = callback; }
    focus() {
      this.focused = true;
      globalThis.document.activeElement = this;
    }
    remove() { if (notice === this) notice = null; }
  }
  globalThis.document = {
    createElement: () => new Element(),
    addEventListener: (name, callback) => { listeners[name] = callback; },
    removeEventListener: (name) => { delete listeners[name]; },
    body: { append: (element) => { notice = element; } },
  };
  globalThis.window = { location: { href: "index.html" } };
  delete globalThis.location;
  const storage = new Map([
    ["skibase_local_subscription", JSON.stringify({ plan: "free" })],
    ["skibase_skis", JSON.stringify([{ id: 1 }, { id: 2 }, { id: 3 }])],
  ]);
  globalThis.localStorage = { getItem: (key) => storage.get(key) || null };

  async function click(type, href) {
    const link = { dataset: { planLimit: type }, href };
    const event = {
      target: { closest: () => link },
      button: 0,
      defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; },
    };
    await listeners.click(event);
    assert.equal(event.defaultPrevented, true);
  }
  function noticeText() {
    return notice.children[0].children[1].textContent;
  }

  try {
    initPlanLimitLinks();
    await click("ski", "new-ski.html");
    assert.equal(window.location.href, "index.html");
    assert.equal(notice.children[0].attributes.role, "dialog");
    assert.equal(notice.children[0].attributes["aria-modal"], "true");
    assert.equal(notice.children[0].children[0].children[0].src, "assets/logo.jpg");
    assert.equal(notice.children[0].children[0].children[1].children[0].textContent, "SkiBase");
    assert.match(noticeText(), /höchstens 3 Ski/);
    assert.equal(notice.children[0].children[0].children[1].children[1].textContent, "Deine Ski-Sammlung ist voll");
    assert.equal(notice.children[0].children[3].children[0].focused, true);
    assert.ok(notice);
    let tabPrevented = false;
    listeners.keydown({ key: "Tab", shiftKey: true, preventDefault() { tabPrevented = true; } });
    assert.equal(tabPrevented, true);
    assert.equal(notice.children[0].children[3].children[1].focused, true);
    await click("ski", "new-ski.html");
    const actions = notice.children[0].children[3];
    assert.equal(actions.children[0].href, "profile.html");
    actions.children[1].listeners.click();
    assert.equal(notice, null);

    storage.set("skibase_logbook", JSON.stringify(
      Array.from({ length: 3 }, (_, id) => ({ id, createdAt: new Date().toISOString() })),
    ));
    await click("log", "new-log-entry.html");
    assert.match(noticeText(), /tägliches Limit von 3/);
    assert.equal(window.location.href, "index.html");
    notice.listeners.click({ target: notice });
    assert.equal(notice, null);

    storage.set("skibase_logbook", JSON.stringify([{ createdAt: new Date().toISOString() }]));
    await click("log", "new-log-entry.html?skiId=1");
    assert.equal(window.location.href, "new-log-entry.html?skiId=1");

    storage.set("skibase_local_subscription", JSON.stringify({ plan: "pro" }));
    await getSubscription({ refresh: true });
    await click("ski", "new-ski.html");
    assert.equal(window.location.href, "new-ski.html");

    showPlanLimit("log");
    assert.match(noticeText(), /tägliches Limit von 3/);
    listeners.keydown({ key: "Escape" });
    assert.equal(notice, null);
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
});
