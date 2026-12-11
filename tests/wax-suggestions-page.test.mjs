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
  "recommendationConditionsModal",
  "closeConditionsModalBtn",
  "applyConditionsBtn",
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

  dispatch(type) {
    for (const listener of this.listeners[type] || [])
      listener({ preventDefault() {} });
  }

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
          ? JSON.stringify(["swix-ps6", "swix-ps7", "swix-ps8", "swix-hs7"])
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
              current: { temperature_2m: -3, time: "2026-01-01T10:00" },
              hourly: { time: ["2026-01-01T10:00"] },
              daily: {
                time: ["2025-12-29", "2025-12-30", "2025-12-31", "2026-01-01"],
                temperature_2m_mean: [-9, -7, -5, -3],
                snowfall_sum: [1, 0, 2, 0],
              },
            },
    };
  };

  await import("../src/js/wax-suggestions.js");
  for (const listener of documentListeners.DOMContentLoaded) listener();

  const snowInput = elements.get("entrySnowTemp");
  const airInput = elements.get("entryAirTemp");
  airInput.value = "-3";
  airInput.dispatch("input");
  assert.match(elements.get("recommendationList").innerHTML, /Swix|Toko/);
  assert.match(
    elements.get("recommendationList").innerHTML,
    /temperature-chart/,
  );
  assert.match(
    elements.get("recommendationList").innerHTML,
    /temperature-current-label/,
  );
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

  mapListeners.click({ latlng: { lat: 50.7, lng: 10.7 } });
  await waitFor(() =>
    elements.get("locationStatus").textContent.includes("Kartenpunkt"),
  );
  assert.match(
    elements.get("recommendationList").innerHTML,
    /temperature-chart/,
  );
  const weatherRequest = requests.find((url) =>
    url.includes("api.open-meteo.com"),
  );
  assert.match(weatherRequest, /past_days=3/);
  assert.match(weatherRequest, /daily=temperature_2m_mean/);
  assert.match(elements.get("locationStatus").textContent, /Kartenpunkt/);
});

async function waitFor(predicate) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (predicate()) return;
    await new Promise((resolve) => setImmediate(resolve));
  }
  assert.fail("timed out waiting for asynchronous page update");
}
