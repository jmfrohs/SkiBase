import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { estimateSnowTemperatureRange } from "../src/js/data/snow-temperature.js";

test("new log entry renders grouped track condition options", async () => {
  const html = await readFile(
    new URL("../src/new-log-entry.html", import.meta.url),
    "utf8",
  );
  const js = await readFile(
    new URL("../src/js/pages/new-log-entry.js", import.meta.url),
    "utf8",
  );

  assert.match(html, /id="trackConditionSelect"/);
  assert.match(html, /aria-describedby="snowTemperatureEstimate"/);
  assert.match(html, /id="entryLocationToggle"/);
  assert.doesNotMatch(html, /list="locations"/);
  assert.match(js, /TRACK_CONDITION_TYPES/);
  assert.match(js, /Array\.isArray\(item\.items\)/);
  assert.match(js, /group\.items\.map\(optionHtml\)/);
  assert.match(js, /savedEntry = addLogEntry\(entry\)/);
  assert.match(js, /log-detail\.html\?id=\$\{encodeURIComponent\(String\(savedEntry\.id\)\)\}/);
  assert.match(js, /showSavedScreen\(\{ navigateTo: detailHref \}\)/);
});

test("shows the model range, suggests its midpoint, and preserves manual values", async () => {
  const saved = {
    document: globalThis.document,
    window: globalThis.window,
    localStorage: globalThis.localStorage,
    fetch: globalThis.fetch,
  };
  class Element {
    constructor(value = "") {
      this.value = value;
      this.textContent = "";
      this.listeners = {};
      this.classList = { add() {}, remove() {}, toggle() {} };
    }

    addEventListener(type, listener) {
      (this.listeners[type] ||= []).push(listener);
    }

    dispatch(type) {
      for (const listener of this.listeners[type] || []) {
        listener({ currentTarget: this, target: this, preventDefault() {} });
      }
    }

    setAttribute() {}
  }

  const elements = new Map([
    ["entryLocation", new Element("Oberhof")],
    ["entryDate", new Element("2026-12-20")],
    ["entryTime", new Element("11:30")],
    ["weatherStatus", new Element()],
    ["snowTemperatureEstimate", new Element()],
    ["entryLocationSuggestions", new Element()],
  ]);
  const snow = new Element();
  const air = new Element();
  const form = new Element();
  form.elements = { snowTemp: snow, airTemp: air };
  elements.set("entryForm", form);
  const start = Date.UTC(2026, 11, 18, 11);
  const time = Array.from({ length: 49 }, (_, index) =>
    new Date(start + index * 3600000).toISOString().slice(0, 16),
  );
  const hourly = {
    time,
    temperature_2m: time.map(() => -5),
    relative_humidity_2m: time.map(() => 75),
    wind_speed_10m: time.map(() => 2),
    shortwave_radiation: time.map(() => 100),
    cloud_cover: time.map(() => 30),
    snowfall: time.map(() => 0),
    snow_depth: time.map(() => 0.2),
  };
  let useCompleteWeather = true;
  globalThis.document = {
    documentElement: { lang: "de" },
    getElementById: (id) => elements.get(id) || null,
    querySelectorAll: () => [],
  };
  globalThis.window = {
    location: { search: "" },
    addEventListener() {},
    setTimeout,
    clearTimeout,
  };
  globalThis.localStorage = { getItem: () => null };
  globalThis.fetch = async (url) => ({
    ok: true,
    json: async () => String(url).includes("geocoding-api")
      ? { results: [{ name: "Oberhof", latitude: 50, longitude: 10 }] }
      : {
          current: { time: "2026-12-20T10:00", temperature_2m: -2 },
          hourly: useCompleteWeather
            ? hourly
            : { time, temperature_2m: hourly.temperature_2m },
          daily: {},
        },
  });

  try {
    const { initNewLogEntryPage } = await import("../src/js/pages/new-log-entry.js");
    initNewLogEntryPage();
    elements.get("entryLocation").dispatch("change");
    await waitFor(() => elements.get("snowTemperatureEstimate").textContent.includes("Geschätzte Schneetemperatur"));
    assert.match(elements.get("snowTemperatureEstimate").textContent, /gespeichert wird nur der Feldwert/);
    const range = estimateSnowTemperatureRange(hourly, "2026-12-20T11:00");
    assert.ok(range);
    assert.equal(Number(snow.value), Math.round((range.min + range.max) * 5) / 10);
    assert.equal(air.value, "-5");

    snow.value = "-11";
    snow.dispatch("input");
    elements.get("entryTime").dispatch("change");
    await waitFor(() => elements.get("snowTemperatureEstimate").textContent.includes("Geschätzte Schneetemperatur"));
    assert.equal(snow.value, "-11");

    useCompleteWeather = false;
    elements.get("entryTime").dispatch("change");
    await waitFor(() => elements.get("weatherStatus").textContent.includes("Keine Schneetemperaturspanne"));
    assert.equal(elements.get("snowTemperatureEstimate").textContent, "");
    assert.equal(snow.value, "-11");

    elements.get("entryLocation").value = "";
    elements.get("entryLocation").dispatch("input");
    assert.equal(elements.get("weatherStatus").textContent, "");
    assert.equal(snow.value, "-11");
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
});

test("location toggle opens saved and searched places and closes pending searches", async () => {
  const saved = {
    document: globalThis.document,
    window: globalThis.window,
    localStorage: globalThis.localStorage,
    fetch: globalThis.fetch,
  };
  class Element {
    constructor(value = "") {
      this.value = value;
      this.textContent = "";
      this.listeners = {};
      this.attributes = {};
      const classes = new Set(["hidden"]);
      this.classList = {
        add: (name) => classes.add(name),
        remove: (name) => classes.delete(name),
        contains: (name) => classes.has(name),
      };
    }
    addEventListener(type, listener) {
      (this.listeners[type] ||= []).push(listener);
    }
    dispatch(type) {
      for (const listener of this.listeners[type] || []) {
        listener({ currentTarget: this, target: this, preventDefault() {} });
      }
    }
    setAttribute(name, value) {
      this.attributes[name] = value;
    }
    set textContent(value) {
      this.text = value;
      this.html = "";
      this.buttons = [];
    }
    get textContent() {
      return this.text;
    }
    set innerHTML(value) {
      this.html = value;
      this.buttons = [...value.matchAll(/data-location-index="(\d+)"/g)].map((match) => {
        const button = new Element();
        button.dataset = { locationIndex: match[1] };
        return button;
      });
    }
    querySelectorAll() {
      return this.buttons || [];
    }
  }
  const input = new Element();
  const toggle = new Element();
  const suggestions = new Element();
  const status = new Element();
  const elements = new Map([
    ["entryLocation", input],
    ["entryLocationToggle", toggle],
    ["entryLocationSuggestions", suggestions],
    ["weatherStatus", status],
  ]);
  let scheduled;
  let resolveSearch;
  let savedLocations = [{ location: "Oberhof" }, { location: "Ruhpolding" }];
  globalThis.document = {
    documentElement: { lang: "de" },
    getElementById: (id) => elements.get(id) || null,
    querySelectorAll: () => [],
  };
  globalThis.window = {
    location: { search: "" },
    addEventListener() {},
    setTimeout: (callback) => { scheduled = callback; return 1; },
    clearTimeout() {},
  };
  globalThis.localStorage = {
    getItem: (key) => key === "skibase_logbook"
      ? JSON.stringify(savedLocations)
      : null,
  };
  globalThis.fetch = (url) => String(url).includes("geocoding-api")
    ? new Promise((resolve) => { resolveSearch = resolve; })
    : Promise.resolve({
        ok: true,
        json: async () => ({ current: { time: "2026-12-20T12:00", temperature_2m: -2 }, hourly: {}, daily: {} }),
      });

  try {
    const { initNewLogEntryPage } = await import("../src/js/pages/new-log-entry.js");
    initNewLogEntryPage();
    toggle.dispatch("click");
    assert.equal(suggestions.classList.contains("hidden"), false);
    assert.match(suggestions.html, /Oberhof/);
    assert.match(suggestions.html, /Ruhpolding/);
    assert.equal(toggle.attributes["aria-expanded"], "true");
    toggle.dispatch("click");
    assert.equal(suggestions.classList.contains("hidden"), true);

    input.value = "Ober";
    input.dispatch("input");
    scheduled();
    resolveSearch({
      ok: true,
      json: async () => ({ results: [{ name: "Oberhof", latitude: 50, longitude: 10 }] }),
    });
    await waitFor(() => suggestions.html?.includes("Oberhof"));
    suggestions.buttons[0].dispatch("click");
    assert.equal(input.value, "Oberhof");
    assert.equal(suggestions.classList.contains("hidden"), true);
    toggle.dispatch("click");
    assert.equal(suggestions.buttons.length, 2);

    input.value = "Berlin";
    input.dispatch("input");
    scheduled();
    toggle.dispatch("click");
    resolveSearch({ ok: true, json: async () => ({ results: [{ name: "Berlin", latitude: 52, longitude: 13 }] }) });
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(suggestions.classList.contains("hidden"), true);
    savedLocations = [];
    toggle.dispatch("click");
    assert.match(suggestions.textContent, /Keine gespeicherten Orte/);

    const requests = [];
    globalThis.fetch = async (url) => {
      requests.push(String(url));
      const request = new URL(url);
      if (request.hostname === "geocoding-api.open-meteo.com") {
        return {
          ok: true,
          json: async () => ({
            results: request.searchParams.get("name") === "Obe"
              ? [{ name: "Oberhof", latitude: 50, longitude: 10 }]
              : [],
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          current: { time: "2026-12-20T12:00", temperature_2m: -2 },
          hourly: {},
          daily: {},
        }),
      };
    };
    input.value = "Oberfho";
    input.dispatch("input");
    scheduled();
    await waitFor(() => suggestions.html?.includes("Meintest du vielleicht"));
    assert.match(suggestions.html, /Oberhof/);
    suggestions.buttons[0].dispatch("click");
    assert.equal(input.value, "Oberhof");
    await waitFor(() => requests.some((url) => url.includes("api.open-meteo.com/v1/forecast")));
    assert.match(requests.at(-1), /latitude=50&longitude=10/);
    await waitFor(() => status.textContent !== "Wetterdaten werden geladen...");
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
  assert.fail("timed out waiting for weather update");
}
