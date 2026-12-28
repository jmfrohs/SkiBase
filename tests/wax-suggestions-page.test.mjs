import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const requiredElementIds = [
  "placeSearchForm",
  "placeSearchInput",
  "placeSearchResults",
  "useCurrentLocationBtn",
  "locationMap",
  "mapStatus",
  "locationStatus",
  "locationLoader",
  "applyLocationSelectionBtn",
  "weatherDate",
  "weatherTime",
  "recommendationConditionsModal",
  "closeConditionsModalBtn",
  "applyConditionsBtn",
  "waxDetailsDialog",
  "waxDetailsContent",
  "closeWaxDetailsBtn",
];

class FakeClassList {
  constructor() {
    this.classes = new Set();
  }

  add(name) {
    this.classes.add(name);
  }

  remove(name) {
    this.classes.delete(name);
  }

  contains(name) {
    return this.classes.has(name);
  }

  toggle(name, force) {
    const shouldAdd = force ?? !this.classes.has(name);
    if (shouldAdd) this.classes.add(name);
    else this.classes.delete(name);
    return shouldAdd;
  }
}

class FakeElement {
  constructor() {
    this.value = "";
    this.textContent = "";
    this.innerHTML = "";
    this.listeners = {};
    this.classList = new FakeClassList();
    this.dataset = {};
  }

  get options() {
    return [...this.innerHTML.matchAll(/<option[^>]+value="([^"]*)"/g)].map(
      (match) => ({ value: match[1] }),
    );
  }

  addEventListener(type, listener) {
    (this.listeners[type] ||= []).push(listener);
  }

  dispatch(type, event = {}) {
    for (const listener of this.listeners[type] || [])
      listener({ preventDefault() {}, ...event });
  }

  showModal() { this.open = true; }
  close() { this.open = false; this.dispatch("close"); }
  focus() { this.focused = true; }

  querySelectorAll() {
    return [];
  }

  scrollIntoView() {}

  setAttribute(name, value) {
    this[name] = String(value);
  }

  removeAttribute(name) {
    delete this[name];
  }
}

test("wax suggestions page provides all controls expected by its module", async () => {
  const html = await readFile(
    new URL("../src/wax-suggestions.html", import.meta.url),
    "utf8",
  );

  for (const id of requiredElementIds) {
    assert.match(html, new RegExp(`\\bid="${id}"`), `missing #${id}`);
  }
  assert.match(html, /<script[^>]+src="vendor\/leaflet\/leaflet\.js"/);
  assert.match(html, /href="vendor\/leaflet\/leaflet\.css"/);
  assert.doesNotMatch(html, /id="recommendationUncertainty"/);
  assert.doesNotMatch(html, /id="recommendationBasis"/);
  assert.doesNotMatch(html, /id="recommendWaxesBtn"/);
  assert.doesNotMatch(html, /id="weatherSummary"/);
  assert.doesNotMatch(html, /id="weatherUpdatedAt"/);
  assert.match(html, /id="recommendationList"/);
  assert.match(html, /class="location-loader-spinner"/);
  assert.match(
    html,
    /<main[^>]*class="relative[^"]*"[\s\S]*?id="locationLoader"[\s\S]*?<\/main>/,
  );
  assert.match(
    html,
    /id="toggleDetailsBtn"[^>]+aria-controls="recommendationConditionsModal"/s,
  );
  assert.match(html, /id="recommendationConditionsModal"[^>]+role="dialog"/s);
  assert.match(
    html,
    /id="closeLocationPanelBtn"[\s\S]*id="applyLocationSelectionBtn"/,
  );
  assert.match(html, /id="applyLocationSelectionBtn"[^>]+class="hidden flex/);
  assert.doesNotMatch(html, /id="entryConditionNote"/);
});

test("uses manual snow first and labels air-only recommendations as estimates", async () => {
  const html = await readFile(
    new URL("../src/wax-suggestions.html", import.meta.url),
    "utf8",
  );
  const elements = new Map(
    [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => [
      match[1],
      new FakeElement(),
    ]),
  );
  const documentListeners = {};
  const mapListeners = {};
  const tileListeners = {};
  const requests = [];
  const polylineOptions = [];
  let releaseTrailSearch;
  const trailSearch = new Promise((resolve) => {
    releaseTrailSearch = resolve;
  });
  const map = {
    setView() {
      return this;
    },
    on(type, listener) {
      mapListeners[type] = listener;
      return this;
    },
    fitBounds() {
      return this;
    },
  };
  const layer = () => ({
    addTo() {
      return this;
    },
    bindPopup() {
      return this;
    },
    bindTooltip() {
      return this;
    },
    on(type, listener) {
      if (listener) tileListeners[type] = listener;
      return this;
    },
    clearLayers() {},
    getBounds() {
      return {
        isValid: () => true,
        pad() {
          return this;
        },
      };
    },
  });

  globalThis.document = {
    readyState: "loading",
    documentElement: { lang: "de" },
    getElementById: (id) => elements.get(id) || null,
    querySelectorAll: () => [],
    addEventListener(type, listener) {
      (documentListeners[type] ||= []).push(listener);
    },
  };
  globalThis.window = {
    setTimeout,
    clearTimeout,
    addEventListener() {},
    L: {
      map: () => map,
      tileLayer: layer,
      featureGroup: layer,
      marker: layer,
      polyline: (_points, options) => {
        polylineOptions.push(options);
        return layer();
      },
    },
  };
  globalThis.localStorage = {
    getItem: (key) =>
      key === "skibase_owned_waxes_version"
        ? "2"
        : key === "skibase_owned_waxes"
          ? JSON.stringify([
              "swix-ps6",
              "swix-ps7",
              "swix-ps8",
              "swix-hs7",
              "swix-v30",
              "swix-kx30",
            ])
          : key === "skibase_skis"
            ? JSON.stringify([
                {
                  id: "wet-ski",
                  brand: "Test",
                  model: "Wet Ski",
                  grind: "K2",
                  condition: "nass",
                  type: "skating",
                },
                {
                  id: "cold-ski",
                  brand: "Test",
                  model: "Cold Ski",
                  grind: "C1-1",
                  condition: "neuschnee",
                  type: "classic",
                },
              ])
            : null,
    removeItem() {},
    setItem() {},
  };
  globalThis.fetch = async (url) => {
    requests.push(String(url));
    if (String(url).includes("ovp.dresel.systems")) {
      await trailSearch;
      return {
        ok: true,
        headers: new Headers({ "Content-Type": "application/json" }),
        json: async () => ({ remark: "query timed out", elements: [] }),
      };
    }
    return {
      ok: true,
      headers: new Headers({ "Content-Type": "application/json" }),
      json: async () =>
        String(url).includes("overpass.private.coffee")
          ? {
              osm3s: { timestamp_osm_base: "2026-01-01T09:00:00Z" },
              elements: [
                {
                  type: "way",
                  id: 1,
                  tags: { name: "Testloipe" },
                  geometry: [
                    { lat: 50.7, lon: 10.7 },
                    { lat: 50.71, lon: 10.71 },
                  ],
                },
                {
                  type: "way",
                  id: 2,
                  tags: { name: "Testloipe" },
                  geometry: [
                    { lat: 50.71, lon: 10.71 },
                    { lat: 50.72, lon: 10.72 },
                  ],
                },
                {
                  type: "way",
                  id: 3,
                  tags: {},
                  geometry: [
                    { lat: 50.72, lon: 10.72 },
                    { lat: 50.725, lon: 10.73 },
                  ],
                },
                {
                  type: "way",
                  id: 4,
                  tags: { name: "Andere Runde" },
                  geometry: [
                    { lat: 50.8, lon: 10.9 },
                    { lat: 50.81, lon: 10.91 },
                  ],
                },
                {
                  type: "way",
                  id: 5,
                  tags: { name: "Kurze Loipe" },
                  geometry: [
                    { lat: 50.7, lon: 10.7 },
                    { lat: 50.704, lon: 10.704 },
                  ],
                },
              ],
            }
          : {
              current: { temperature_2m: -3, time: "2026-01-01T10:30" },
              hourly: {
                time: ["2026-01-01T10:00", "2026-01-01T11:00", "2026-01-02T00:00"],
                temperature_2m: [-1, -2, -3],
                precipitation: [2, 0, 0],
                snowfall: [0, 0, 0],
                snow_depth: [0.2, 0.2, 0.2],
                precipitation_probability: [0, 0, 0],
                weather_code: [61, 0, 0],
              },
              daily: {
                time: ["2025-12-29", "2025-12-30", "2025-12-31", "2026-01-01"],
                temperature_2m_mean: [-1, -1, -1, -1],
                snowfall_sum: [1, 0, 2, 0],
              },
            },
    };
  };

  await import("../src/js/wax-suggestions.js");
  for (const listener of documentListeners.DOMContentLoaded) listener();

  const applyLocationSelectionBtn = elements.get("applyLocationSelectionBtn");
  assert.equal(applyLocationSelectionBtn.classList.contains("hidden"), true);
  mapListeners.click({ latlng: { lat: 50.7, lng: 10.7 } });
  await waitFor(() =>
    elements.get("locationStatus").textContent.includes("Kartenpunkt"),
  );
  assert.equal(elements.get("weatherDate").value, "2026-01-01");
  assert.equal(elements.get("weatherTime").value, "11:00");
  assert.match(
    elements.get("recommendationList").innerHTML,
    /Vorhersage für 2026-01-01 11:00/,
  );
  elements.get("weatherDate").value = "2026-01-01";
  elements.get("weatherTime").value = "10:00";
  elements.get("weatherDate").dispatch("change");
  assert.equal(applyLocationSelectionBtn.classList.contains("hidden"), false);

  const snowInput = elements.get("entrySnowTemp");
  const airInput = elements.get("entryAirTemp");
  airInput.value = "-3";
  airInput.dispatch("input");
  assert.match(elements.get("recommendationList").innerHTML, /Swix/);
  assert.doesNotMatch(elements.get("recommendationList").innerHTML, /Toko/);
  assert.match(elements.get("recommendationList").innerHTML, /Empfohlener Ski/);
  assert.match(elements.get("recommendationList").innerHTML, /Wet Ski/);
  assert.match(
    elements.get("recommendationList").innerHTML,
    /temperature-chart/,
  );
  assert.match(
    elements.get("recommendationList").innerHTML,
    /temperature-current-label/,
  );
  const skiSelect = elements.get("skiSelect");
  skiSelect.value = "cold-ski";
  skiSelect.dispatch("change");
  assert.match(
    elements.get("recommendationList").innerHTML,
    /Ausgewählter Ski/,
  );
  assert.match(
    elements.get("recommendationList").innerHTML,
    /Steigwachs \/ Klister/,
  );
  snowInput.value = "-6";
  snowInput.dispatch("input");
  for (const [id, packageClass] of [
    ["swix-v30", "wax-canister--grip"],
    ["swix-kx30", "wax-canister--klister"],
  ]) {
    assert.match(elements.get("recommendationList").innerHTML, new RegExp(`data-wax-details="${id}"`));
    const trigger = new FakeElement();
    trigger.dataset.waxDetails = id;
    elements.get("recommendationList").dispatch("click", {
      target: { closest: () => trigger },
    });
    assert.equal(elements.get("waxDetailsDialog").open, true);
    assert.match(elements.get("waxDetailsContent").innerHTML, new RegExp(packageClass));
    elements.get("closeWaxDetailsBtn").dispatch("click");
    assert.equal(elements.get("waxDetailsDialog").open, false);
    assert.equal(trigger.focused, true);
  }
  assert.equal(
    elements.get("locationLoader").classList.contains("is-finished"),
    false,
  );

  airInput.value = "-3";
  airInput.dispatch("input");

  snowInput.value = "-6";
  snowInput.dispatch("input");
  assert.match(
    elements.get("recommendationList").innerHTML,
    /temperature-chart/,
  );

  snowInput.value = "";
  airInput.value = "";
  airInput.dispatch("input");

  assert.match(
    elements.get("recommendationList").innerHTML,
    /temperature-chart/,
  );
  const weatherRequest = requests.find((url) =>
    url.includes("api.open-meteo.com"),
  );
  assert.match(weatherRequest, /past_days=3/);
  assert.match(weatherRequest, /forecast_days=16/);
  assert.match(weatherRequest, /hourly=.*temperature_2m/);
  assert.match(weatherRequest, /daily=temperature_2m_mean/);
  assert.equal(elements.get("weatherDate").value, "2026-01-01");
  assert.equal(elements.get("weatherTime").value, "10:00");
  assert.match(
    elements.get("recommendationList").innerHTML,
    /Vorhersage für 2026-01-01 10:00 \(Ortszeit\)/,
  );
  assert.match(
    elements.get("recommendationList").innerHTML,
    /Luft -1.*Niederschlag 2.*Neuschnee 0/,
  );
  assert.match(
    elements.get("recommendationList").innerHTML,
    /temperature-current-label">0[,.]5°</,
  );
  assert.match(elements.get("locationStatus").textContent, /Kartenpunkt/);
  assert.equal(applyLocationSelectionBtn.classList.contains("hidden"), false);
  applyLocationSelectionBtn.dispatch("click");
  assert.equal(
    elements.get("locationPanel").classList.contains("hidden"),
    true,
  );

  elements.get("weatherTime").value = "10:30";
  elements.get("weatherTime").dispatch("change");
  assert.equal(elements.get("weatherTime").value, "11:00");
  assert.match(elements.get("recommendationList").innerHTML, /Luft -2/);

  elements.get("weatherTime").value = "10:29";
  elements.get("weatherTime").dispatch("change");
  assert.equal(elements.get("weatherTime").value, "10:00");
  assert.match(elements.get("recommendationList").innerHTML, /Luft -1/);

  elements.get("weatherTime").value = "23:45";
  elements.get("weatherTime").dispatch("change");
  assert.equal(elements.get("weatherDate").value, "2026-01-02");
  assert.equal(elements.get("weatherTime").value, "00:00");
  assert.match(elements.get("recommendationList").innerHTML, /Luft -3/);

  elements.get("weatherDate").value = "2026-01-03";
  elements.get("weatherDate").dispatch("change");
  assert.match(
    elements.get("recommendationList").innerHTML,
    /keine stündliche Vorhersage verfügbar/,
  );
});

async function waitFor(predicate) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (predicate()) return;
    await new Promise((resolve) => setImmediate(resolve));
  }
  assert.fail("timed out waiting for asynchronous page update");
}
