import assert from "node:assert/strict";
import test from "node:test";
import { searchPlaces, searchSimilarPlaces } from "../src/js/data/place-search.js";

test("returns concise, valid location options from geocoding results", async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl;
  globalThis.fetch = async (url) => {
    requestUrl = new URL(url);
    return {
      ok: true,
      json: async () => ({
        results: [
          {
            name: "Oberhof",
            admin1: "Thuringia",
            country: "Germany",
            latitude: 50.7,
            longitude: 10.7,
          },
          {
            name: "Invalid",
            latitude: "invalid",
            longitude: 10,
          },
        ],
      }),
    };
  };
  try {
    assert.deepEqual(await searchPlaces("Ober", "en"), [
      {
        display_name: "Oberhof, Thuringia, Germany",
        latitude: 50.7,
        longitude: 10.7,
      },
    ]);
    assert.equal(requestUrl.searchParams.get("name"), "Ober");
    assert.equal(requestUrl.searchParams.get("language"), "en");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("reports geocoding service errors", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, status: 503 });
  try {
    await assert.rejects(searchPlaces("Ober"), /HTTP 503/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("suggests and ranks similar names after searching broader prefixes", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url) => {
    const params = new URL(url).searchParams;
    requests.push(params.get("name"));
    assert.equal(params.get("count"), "100");
    return {
      ok: true,
      json: async () => ({
        results: params.get("name") === "Obe"
          ? [
              { name: "Oberhofen", latitude: 47, longitude: 7 },
              { name: "Oberhof", latitude: 50, longitude: 10 },
              { name: "Oberhausen", latitude: 51, longitude: 6 },
            ]
          : [],
      }),
    };
  };
  try {
    const places = await searchSimilarPlaces("Oberfho", "de");
    assert.deepEqual(requests.slice(0, 2), ["Oberf", "Obe"]);
    assert.ok(requests.length <= 10);
    assert.deepEqual(places.map((place) => place.display_name), ["Oberhof"]);
    assert.equal(places[0].latitude, 50);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("finds a typo near the start and stops obsolete or too-short searches", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url) => {
    const name = new URL(url).searchParams.get("name");
    requests.push(name);
    return {
      ok: true,
      json: async () => ({
        results: name === "Obe"
          ? [{ name: "Oberhof", country: "Schweiz", latitude: 47, longitude: 8 }]
          : name === "Oberhof"
            ? [{ name: "Oberhof", admin1: "Thüringen", latitude: 50, longitude: 10 }]
            : [],
      }),
    };
  };
  try {
    const places = await searchSimilarPlaces("Obrehof");
    assert.ok(places.some((place) => place.display_name === "Oberhof, Thüringen"));
    assert.ok(requests.includes("Obe"));
    requests.length = 0;
    assert.deepEqual(await searchSimilarPlaces("Ob"), []);
    assert.deepEqual(await searchSimilarPlaces("Oberfho", "de", () => requests.length === 0), []);
    assert.equal(requests.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
