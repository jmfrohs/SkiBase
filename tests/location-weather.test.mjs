import assert from "node:assert/strict";
import test from "node:test";
import {
  fetchLocationTemperatures,
  getForecastPrecipitation,
} from "../src/js/data/location-weather.js";

test("maps forecast precipitation to logbook values", () => {
  assert.equal(
    getForecastPrecipitation({
      precipitation: 0,
      snowfall: 0,
      weather_code: 0,
    }),
    "Kein Niederschlag",
  );
  assert.equal(
    getForecastPrecipitation({
      precipitation: 2,
      snowfall: 0,
      weather_code: 61,
    }),
    "Regen",
  );
  assert.equal(
    getForecastPrecipitation({
      precipitation: 1.5,
      snowfall: 0.2,
      weather_code: 71,
    }),
    "Mäßiger Niederschlag",
  );
});

function mockFetch(responses) {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url) => {
    requests.push(new URL(url));
    const response = responses.shift();
    return {
      ok: response.ok !== false,
      status: response.status || 200,
      json: async () => response.body,
    };
  };
  return {
    requests,
    restore() {
      globalThis.fetch = originalFetch;
    },
  };
}

test("loads temperatures for the selected location and hour", async () => {
  const fetchMock = mockFetch([
    {
      body: {
        results: [{ name: "Oberhof", latitude: 50, longitude: 10 }],
      },
    },
    {
      body: {
        current: { time: "2026-12-20T10:00", temperature_2m: -2 },
        hourly: {
          time: ["2026-12-20T10:00", "2026-12-20T11:00"],
          temperature_2m: [-2, 1.4],
        },
        daily: {
          time: ["2026-12-19", "2026-12-20"],
          temperature_2m_mean: [-4, 0],
          snowfall_sum: [0, 0],
        },
      },
    },
  ]);
  try {
    const result = await fetchLocationTemperatures(
      "Oberhof",
      "2026-12-20",
      "11:30",
    );

    assert.deepEqual(result, {
      airTemperature: 1.4,
      snowTemperature: 0,
      snowTemperatureRange: null,
      precipitation: "",
    });
    assert.match(fetchMock.requests[0].hostname, /geocoding-api/);
    assert.match(fetchMock.requests[1].hostname, /api\.open-meteo/);
  } finally {
    fetchMock.restore();
  }
});

test("returns null when the location cannot be resolved", async () => {
  const fetchMock = mockFetch([{ body: { results: [] } }]);
  try {
    assert.equal(
      await fetchLocationTemperatures("Not a real place", "2026-12-20", ""),
      null,
    );
    assert.equal(fetchMock.requests.length, 1);
  } finally {
    fetchMock.restore();
  }
});

test("uses a selected suggestion's coordinates without geocoding it again", async () => {
  const fetchMock = mockFetch([
    {
      body: {
        current: { time: "2026-12-20T10:00", temperature_2m: -2 },
        hourly: {
          time: ["2026-12-20T10:00"],
          temperature_2m: [-2],
        },
        daily: {},
      },
    },
  ]);
  try {
    const result = await fetchLocationTemperatures(
      {
        display_name: "Oberhof, Thuringia, Germany",
        latitude: 50,
        longitude: 10,
      },
      "2026-12-20",
      "10:00",
    );

    assert.deepEqual(result, {
      airTemperature: -2,
      snowTemperature: -2,
      snowTemperatureRange: null,
      precipitation: "",
    });
    assert.equal(fetchMock.requests.length, 1);
    assert.equal(fetchMock.requests[0].hostname, "api.open-meteo.com");
  } finally {
    fetchMock.restore();
  }
});

test("uses the modelled range midpoint for the requested hour", async () => {
  const start = Date.UTC(2026, 11, 18, 11);
  const time = Array.from({ length: 50 }, (_, index) =>
    new Date(start + index * 3600000).toISOString().slice(0, 16),
  );
  const fetchMock = mockFetch([
    {
      body: {
        current: { time: "2026-12-20T10:00", temperature_2m: -2 },
        hourly: {
          time,
          temperature_2m: time.map(() => -5),
          relative_humidity_2m: time.map(() => 75),
          wind_speed_10m: time.map(() => 2),
          shortwave_radiation: time.map(() => 100),
          cloud_cover: time.map(() => 30),
          snowfall: time.map(() => 0),
          snow_depth: time.map(() => 0.2),
        },
        daily: {},
      },
    },
  ]);
  try {
    const result = await fetchLocationTemperatures(
      { latitude: 50, longitude: 10 },
      "2026-12-20",
      "11:30",
    );
    assert.ok(result.snowTemperatureRange);
    assert.equal(
      result.snowTemperature,
      Math.round(
        (result.snowTemperatureRange.min + result.snowTemperatureRange.max) * 5,
      ) / 10,
    );
    assert.equal(result.airTemperature, -5);
    assert.match(fetchMock.requests[0].searchParams.get("hourly"), /shortwave_radiation/);
    assert.equal(fetchMock.requests[0].searchParams.get("wind_speed_unit"), "ms");
  } finally {
    fetchMock.restore();
  }
});

test("does not substitute current weather for an unavailable requested hour", async () => {
  const fetchMock = mockFetch([
    {
      body: {
        results: [{ name: "Oberhof", latitude: 50, longitude: 10 }],
      },
    },
    {
      body: {
        current: { time: "2026-12-20T10:00", temperature_2m: -2 },
        hourly: { time: [], temperature_2m: [] },
        daily: {},
      },
    },
  ]);
  try {
    await assert.rejects(
      fetchLocationTemperatures("Oberhof", "2026-12-20", "12:00"),
      /Weather data is unavailable/,
    );
  } finally {
    fetchMock.restore();
  }
});
