import assert from "node:assert/strict";
import test from "node:test";
import {
  applyWeatherTrendToAirEstimate,
  applyWaxConditionsToTemperature,
  calculateRecentWeatherTrend,
  getGlideWaxConditionScore,
  getWaxRecommendationSets,
  getWaxRecommendations,
  groupEquivalentWaxRecommendations,
  parseWaxTemperatureRange,
} from "../src/js/data/wax-recommendations.js";
import {
  getSkiConditionProfile,
  getSkiRecommendations,
} from "../src/js/data/ski-recommendations.js";
import {
  addCustomGrind,
  getGrindTemperatureRange,
  updateCustomGrind,
} from "../src/js/data/ski-configuration-storage.js";
import {
  analyzeMultiModelSnow,
  analyzeSnowAvailability,
  estimateSnowTemperatureRange,
  normalizeMultiModelWeather,
  parseBrightSkySources,
  parseBrightSkyStations,
  parseBrightSkyWeatherSnowDepth,
  parseGeoSphereStations,
  parseMeteoSwissCsvMeasurement,
  parseMeteoSwissStacItems,
  selectNearestGeoSphereStations,
} from "../src/js/data/snow-temperature.js";

function hourlySnowWeather() {
  const start = Date.UTC(2026, 0, 1);
  const time = Array.from({ length: 49 }, (_, index) =>
    new Date(start + index * 3600000).toISOString().slice(0, 16),
  );
  return {
    time,
    temperature_2m: time.map(() => -5),
    relative_humidity_2m: time.map(() => 75),
    wind_speed_10m: time.map(() => 2),
    shortwave_radiation: time.map(() => 0),
    cloud_cover: time.map(() => 30),
    snowfall: time.map(() => 0),
    snow_depth: time.map(() => 0.2),
  };
}

test("estimates an ordered snow temperature range from consecutive hourly history", () => {
  const hourly = hourlySnowWeather();
  const target = hourly.time.at(-1);
  const dark = estimateSnowTemperatureRange(hourly, target);
  assert.ok(dark);
  assert.ok(dark.min < dark.max && dark.max <= 0);

  hourly.shortwave_radiation.fill(500);
  const sunny = estimateSnowTemperatureRange(hourly, target);
  assert.ok(sunny.min > dark.min);
  assert.ok(sunny.max <= 0);

  for (const [field, values] of Object.entries(hourly)) {
    values.push(field === "time" ? "2026-01-03T01:00" : 999);
  }
  assert.deepEqual(estimateSnowTemperatureRange(hourly, target), sunny);

  hourly.time[20] = "2026-01-01T22:00";
  assert.equal(estimateSnowTemperatureRange(hourly, target), null);
});

test("keeps the integration finite in strong wind and caps melting snow at zero", () => {
  const hourly = hourlySnowWeather();
  hourly.wind_speed_10m.fill(35);
  hourly.temperature_2m.fill(8);
  hourly.shortwave_radiation.fill(600);
  const estimate = estimateSnowTemperatureRange(hourly, hourly.time.at(-1));
  assert.ok(estimate);
  assert.ok(estimate.min >= -80 && estimate.max === 0);
});

test("requires complete weather history and modelled snow cover", () => {
  const hourly = hourlySnowWeather();
  const target = hourly.time.at(-1);
  assert.equal(estimateSnowTemperatureRange(hourly, hourly.time[47]), null);
  hourly.relative_humidity_2m[10] = null;
  assert.equal(estimateSnowTemperatureRange(hourly, target), null);
  hourly.relative_humidity_2m[10] = 75;
  hourly.snow_depth[10] = 0;
  assert.equal(estimateSnowTemperatureRange(hourly, target), null);
});

test("recommends a stored ski whose grind matches the snow profile", () => {
  const skis = [
    { id: "wet", model: "Wet Ski", grind: "K2", condition: "nass" },
    { id: "cold", model: "Cold Ski", grind: "C1-1", condition: "neuschnee" },
    {
      id: "universal",
      model: "Universal Ski",
      grind: "UN1",
      condition: "altschnee",
    },
  ];

  assert.equal(getSkiConditionProfile(-12), "cold");
  assert.equal(getSkiConditionProfile(2), "wet");
  assert.equal(getSkiRecommendations(skis, -12)[0].ski.id, "cold");
  assert.equal(
    getSkiRecommendations(skis, 2, { precipitation: "Regen" })[0].ski.id,
    "wet",
  );
  assert.deepEqual(
    getSkiRecommendations(skis, -4, {}, { preferredType: "classic" }),
    [],
  );
  assert.equal(getSkiRecommendations(skis, -4)[0].ski.id, "universal");
});

test("uses grind temperature ranges before descriptive condition tags", () => {
  const skis = [
    {
      id: "warm",
      model: "Warm Ski",
      grind: "K2",
      condition: "warm",
    },
    {
      id: "universal",
      model: "Universal Ski",
      grind: "UN1",
      condition: "altschnee",
    },
    {
      id: "cold",
      model: "Cold Ski",
      grind: "C1-1",
      condition: "neuschnee",
    },
  ];

  assert.equal(getSkiRecommendations(skis, -4)[0].ski.id, "universal");
  assert.equal(getSkiRecommendations(skis, -12)[0].ski.id, "cold");
  assert.equal(getSkiRecommendations(skis, 2)[0].ski.id, "warm");
});

test("custom grinds can store and update a temperature range", () => {
  const previousStorage = globalThis.localStorage;
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };

  try {
    const [grind] = addCustomGrind("P11-2", -10, 0);
    assert.deepEqual(getGrindTemperatureRange("P11-2"), {
      min: -10,
      max: 0,
    });

    updateCustomGrind(grind.id, "P11-2", -6, 1);
    assert.deepEqual(getGrindTemperatureRange("P11-2"), {
      min: -6,
      max: 1,
    });
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});

test("accepts either temperature order and rejects incomplete ranges", () => {
  const previousStorage = globalThis.localStorage;
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };

  try {
    const [grind] = addCustomGrind("P11-2", "1.2", "-8.7");
    assert.deepEqual(getGrindTemperatureRange("P11-2"), {
      min: -8.7,
      max: 1.2,
    });
    updateCustomGrind(grind.id, "P11-2", "0", "-6.3");
    assert.deepEqual(getGrindTemperatureRange("P11-2"), {
      min: -6.3,
      max: 0,
    });
    assert.throws(() => addCustomGrind("Incomplete", "", "-5"), /Invalid temperature range/);
    assert.throws(() => updateCustomGrind(grind.id, "P11-2", "-5", ""), /Invalid temperature range/);
    assert.deepEqual(getGrindTemperatureRange("P11-2"), {
      min: -6.3,
      max: 0,
    });
    updateCustomGrind(grind.id, "P11-2", "", "");
    assert.equal(getGrindTemperatureRange("P11-2"), null);
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});

test("calculates a weighted trend from recent complete weather days", () => {
  const trend = calculateRecentWeatherTrend(
    {
      time: ["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-04"],
      temperature_2m_mean: [-12, -8, -4, 1],
      snowfall_sum: [1, 2, 0.5, 4],
    },
    "2026-01-04T10:00",
  );

  assert.equal(trend.days, 3);
  assert.equal(trend.weightedTemperature, -20 / 3);
  assert.equal(trend.temperatureChange, 8);
  assert.equal(trend.snowfall, 3.5);
});

test("uses recent weather only for air estimates and limits its influence", () => {
  const trend = {
    weightedTemperature: -9,
  };

  assert.equal(applyWeatherTrendToAirEstimate(-3, trend), -4.5);
  assert.equal(
    applyWeatherTrendToAirEstimate(-3, {
      weightedTemperature: -30,
    }),
    -5,
  );
  assert.equal(applyWeatherTrendToAirEstimate(-3, null), -3);
  assert.ok(Number.isNaN(applyWeatherTrendToAirEstimate(Number.NaN, trend)));
});

test("adjusts recommendations only from wax-relevant structured conditions", () => {
  assert.equal(
    applyWaxConditionsToTemperature(-4, {
      snowType: "Nasser Schnee",
      precipitation: "Regen",
      trackCondition: "Schmutzige Strecke",
    }),
    -1,
  );
  assert.equal(
    applyWaxConditionsToTemperature(-4, {
      snowType: "Eisig",
      trackCondition: "Hart oder vereiste Strecke",
    }),
    -5,
  );
  assert.equal(
    applyWaxConditionsToTemperature(-4, {
      snowType: "",
      precipitation: "",
      trackCondition: "",
    }),
    -4,
  );
});

test("uses snow and track conditions when ranking glide waxes", () => {
  const wetRecommendations = getWaxRecommendationSets(5, {
    ownedWaxIds: null,
    conditions: {
      snowType: "Nasser Schnee",
      precipitation: "Regen",
      trackCondition: "Schmutzige Strecke",
    },
  }).glideWaxes;

  assert.ok(wetRecommendations.length > 0);
  assert.equal(wetRecommendations[0].category, "liquid");

  const coldWax = { name: "PS6 Blue", category: "glide", tempRange: "-6°C bis -12°C" };
  const warmWax = { name: "PS10 Yellow", category: "glide", tempRange: "0°C bis +10°C" };
  assert.ok(
    getGlideWaxConditionScore(coldWax, {
      snowType: "Eisig",
      trackCondition: "Hart oder vereiste Strecke",
    }) >
      getGlideWaxConditionScore(warmWax, {
        snowType: "Eisig",
        trackCondition: "Hart oder vereiste Strecke",
      }),
  );
});

test("parses temperature intervals independently of their written order", () => {
  assert.deepEqual(parseWaxTemperatureRange("-14°C bis -32°C"), {
    min: -32,
    max: -14,
  });
  assert.deepEqual(parseWaxTemperatureRange("+10°C bis -2°C"), {
    min: -2,
    max: 10,
  });
  assert.deepEqual(parseWaxTemperatureRange("0°C"), {
    min: 0,
    max: 0,
  });
});

test("ignores catalog entries without a numeric interval", () => {
  assert.equal(parseWaxTemperatureRange("Alle Temperaturen"), null);
  assert.equal(parseWaxTemperatureRange(""), null);
});

test("returns only glide waxes whose catalog interval covers the temperature", () => {
  const recommendations = getWaxRecommendations(-6, 3, ["glide"], null);

  assert.ok(recommendations.length > 0);
  assert.ok(recommendations.length <= 3);
  assert.ok(recommendations.every((wax) => wax.category === "glide"));
  assert.ok(
    recommendations.every((wax) => {
      const range = parseWaxTemperatureRange(wax.tempRange);
      return range && -6 >= range.min && -6 <= range.max;
    }),
  );
  assert.deepEqual(getWaxRecommendations(-50, 3, ["glide"], null), []);
  assert.deepEqual(getWaxRecommendations(Number.NaN, 3, ["glide"], null), []);
});

test("ranks waxes by how centrally the temperature sits in their range", () => {
  const recommendations = getWaxRecommendations(
    2.5,
    10,
    ["glide", "liquid"],
    null,
  );
  const midpointDistances = recommendations.map((wax) => {
    const range = parseWaxTemperatureRange(wax.tempRange);
    return Math.abs(2.5 - (range.min + range.max) / 2);
  });

  assert.ok(recommendations.length > 0);
  assert.deepEqual(
    midpointDistances,
    [...midpointDistances].sort((a, b) => a - b),
  );
  assert.ok(
    recommendations.every((wax) => {
      const range = parseWaxTemperatureRange(wax.tempRange);
      return range && 2.5 >= range.min && 2.5 <= range.max;
    }),
  );
});

test("falls back to the nearest owned wax only for uncertain estimates", () => {
  const ownedWaxIds = ["swix-ps6", "swix-ps8"];

  assert.deepEqual(getWaxRecommendations(-13, 2, ["glide"], ownedWaxIds), []);
  assert.deepEqual(
    getWaxRecommendations(-13, 2, ["glide"], ownedWaxIds, true).map(
      (wax) => wax.id,
    ),
    ["swix-ps6", "swix-ps8"],
  );
  assert.equal(
    getWaxRecommendationSets(-13, {
      ownedWaxIds,
      allowNearest: true,
    }).glideWaxes[0].id,
    "swix-ps6",
  );
});

test("prefers wax covering the full estimated range, then partial overlaps", () => {
  const owned = ["swix-ps6", "swix-ps7", "swix-ps8"];
  const interval = { min: -8, max: -4 };
  const recommendations = getWaxRecommendations(interval, 3, ["glide"], owned);
  assert.ok(recommendations.length > 1);
  const ranges = recommendations.map((wax) => parseWaxTemperatureRange(wax.tempRange));
  assert.ok(ranges[0].min <= interval.min && ranges[0].max >= interval.max);
  assert.ok(ranges.every((range) => range.min <= interval.max && range.max >= interval.min));
  assert.deepEqual(getWaxRecommendations({ min: 0, max: -5 }, 3, ["glide"], owned), []);
});

test("supports the selectable glide and grip catalog categories", () => {
  const glide = getWaxRecommendations(-5, 6, ["glide", "liquid"], null);
  const grip = getWaxRecommendations(-5, 6, ["grip", "klister"], null);

  assert.ok(glide.length > 0);
  assert.ok(glide.every((wax) => ["glide", "liquid"].includes(wax.category)));
  assert.ok(grip.length > 0);
  assert.ok(grip.every((wax) => ["grip", "klister"].includes(wax.category)));
  assert.ok(grip.every((wax) => !/base binder/i.test(wax.name)));
});

test("creates four glide cards for skating", () => {
  const { glideWaxes, gripWaxes } = getWaxRecommendationSets(-6, {
    ownedWaxIds: null,
  });

  test("groups equivalent PS, HS and TS wax numbers", () => {
    const recommendations = getWaxRecommendations(2.5, 30, ["glide"], null);
    const groups = groupEquivalentWaxRecommendations(recommendations);
    const redGroup = groups.find((group) =>
      group.variants.some((wax) => wax.name === "PS8 Red"),
    );

    assert.ok(redGroup);
    assert.ok(redGroup.variants.some((wax) => wax.name === "HS8 Red"));
    assert.ok(redGroup.variants.some((wax) => wax.name === "TS8 Red"));
    assert.ok(groups.length < recommendations.length);
  });

  assert.equal(glideWaxes.length, 4);
  assert.ok(
    glideWaxes.every((wax) => ["glide", "liquid"].includes(wax.category)),
  );
  assert.deepEqual(gripWaxes, []);
});

test("pairs four glide and grip suggestions for classic skis", () => {
  const dry = getWaxRecommendationSets(-6, {
    classic: true,
    ownedWaxIds: null,
  });
  const wet = getWaxRecommendationSets(-6, {
    classic: true,
    preferredGripCategory: "klister",
    ownedWaxIds: null,
  });

  assert.equal(dry.glideWaxes.length, 4);
  assert.equal(dry.gripWaxes.length, 4);
  assert.equal(wet.gripWaxes.length, 4);
  assert.equal(wet.gripWaxes[0].category, "klister");
});

test("analyzeSnowAvailability classifies present, uncertain, and absent snow over 10 days", () => {
  const start = Date.UTC(2026, 0, 1);
  const time = Array.from({ length: 241 }, (_, index) =>
    new Date(start + index * 3600000).toISOString().slice(0, 16),
  );
  const targetTime = time[240];

  const present = analyzeSnowAvailability(
    {
      hourly: {
        time,
        snow_depth: time.map(() => 0.15),
        snowfall: time.map(() => 0),
        temperature_2m: time.map(() => -3),
      },
    },
    targetTime,
  );
  assert.equal(present.status, "present");
  assert.equal(present.hoursAnalyzed, 241);

  const uncertainFromRecentSnow = analyzeSnowAvailability(
    {
      hourly: {
        time,
        snow_depth: time.map((_, i) => (i < 200 ? 0.08 : 0)),
        snowfall: time.map(() => 0),
        temperature_2m: time.map(() => 4),
      },
    },
    targetTime,
  );
  assert.equal(uncertainFromRecentSnow.status, "uncertain");
  assert.equal(uncertainFromRecentSnow.maxSnowDepth, 0.08);

  const uncertainFromFrost = analyzeSnowAvailability(
    {
      hourly: {
        time,
        snow_depth: time.map(() => 0),
        snowfall: time.map(() => 0),
        temperature_2m: time.map((_, i) => (i === 50 ? -1.5 : 3)),
      },
    },
    targetTime,
  );
  assert.equal(uncertainFromFrost.status, "uncertain");
  assert.equal(uncertainFromFrost.minTemperature, -1.5);

  const absent = analyzeSnowAvailability(
    {
      hourly: {
        time,
        snow_depth: time.map(() => 0),
        snowfall: time.map(() => 0),
        temperature_2m: time.map(() => 6.5),
      },
    },
    targetTime,
  );
  assert.equal(absent.status, "none");
  assert.equal(absent.minTemperature, 6.5);
  assert.equal(absent.maxSnowDepth, 0);

  assert.equal(analyzeSnowAvailability({ hourly: { time } }, targetTime), null);
});

test("normalizeMultiModelWeather, analyzeMultiModelSnow, and parseBrightSkyStations summarize multi-source data", () => {
  const start = Date.UTC(2026, 0, 1);
  const time = Array.from({ length: 49 }, (_, index) =>
    new Date(start + index * 3600000).toISOString().slice(0, 16),
  );
  const targetTime = time[48];

  const normalized = normalizeMultiModelWeather({
    hourly: {
      time,
      temperature_2m_best_match: time.map(() => -4),
      temperature_2m_icon_seamless: time.map(() => -5),
      temperature_2m_ecmwf_ifs025: time.map(() => -2),
      snow_depth_best_match: time.map(() => 0.12),
      snow_depth_icon_seamless: time.map(() => 0.18),
      snow_depth_ecmwf_ifs025: time.map(() => 0),
      snowfall_best_match: time.map(() => 0),
    },
  });

  assert.equal(normalized.hourly.temperature_2m[48], -4);
  assert.equal(normalized.hourly.snow_depth[48], 0.12);

  const consensus = analyzeMultiModelSnow(normalized, targetTime);
  assert.equal(consensus.modelCount, 3);
  assert.equal(consensus.presentCount, 2);
  assert.equal(consensus.uncertainCount, 1);
  assert.equal(consensus.maxSnowDepth, 0.18);
  assert.equal(consensus.minTemp, -5);
  assert.equal(consensus.maxTemp, -2);

  const stations = parseBrightSkyStations({
    weather: { source_id: 2, temperature: -3.4, snow_depth: 14 },
    sources: [
      { id: 1, station_name: "Forecast Only", height: 900, distance: 1000, observation_type: "forecast" },
      { id: 3, station_name: "Fichtelberg", height: 1213, distance: 12400, observation_type: "synop" },
      { id: 2, station_name: "Oberwiesenthal", height: 918, distance: 3200, observation_type: "current" },
    ],
  });

  assert.equal(stations.stations.length, 2);
  assert.equal(stations.stations[0].name, "Oberwiesenthal");
  assert.equal(stations.stations[0].distanceKm, 3.2);
  assert.equal(stations.measuredTemperature, -3.4);
  assert.equal(stations.measuredSnowDepthCm, 14);
});

test("GeoSphere Austria, MeteoSwiss STAC/CSV, and Bright Sky snow-sensor fallback parsers work", () => {
  assert.equal(
    parseBrightSkyWeatherSnowDepth({
      weather: [{ snow_depth: null }, { snow_depth: 11.4 }, { snow_depth: null }],
    }),
    11.4,
  );

  const selectedGeo = selectNearestGeoSphereStations(
    {
      stations: [
        { id: "11120", name: "Innsbruck", lat: 47.26, lon: 11.35, altitude: 578, is_active: true },
        { id: "11121", name: "Patscherkofel", lat: 47.21, lon: 11.46, altitude: 2251, is_active: true },
        { id: "99999", name: "Far Away", lat: 48.2, lon: 16.3, altitude: 200, is_active: true },
      ],
    },
    47.25,
    11.4,
    50,
    5,
  );
  assert.equal(selectedGeo.length, 2);
  assert.equal(selectedGeo[0].name, "Innsbruck");

  const geoResult = parseGeoSphereStations(
    {
      features: [
        {
          properties: {
            station: "11121",
            parameters: { TL: { data: [-6.2] }, SCHNEE: { data: [42] } },
          },
        },
      ],
    },
    selectedGeo,
  );
  assert.equal(geoResult.provider, "GeoSphere");
  assert.equal(geoResult.measuredTemperature, -6.2);
  assert.equal(geoResult.measuredSnowDepthCm, 42);

  const swiss = parseMeteoSwissStacItems(
    {
      features: [
        {
          id: "SAM",
          geometry: { coordinates: [9.88, 46.53, 1705] },
          properties: { station_name: "Samedan", elevation: 1705 },
          assets: {
            "ogd-smn_sam_t_now.csv": {
              href: "https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/sam/ogd-smn_sam_t_now.csv",
            },
          },
        },
      ],
    },
    46.5,
    9.85,
    50,
    5,
  );
  assert.equal(swiss.stations.length, 1);
  assert.equal(swiss.stations[0].name, "Samedan");
  assert.match(swiss.stations[0].csvUrl, /_t_now\.csv$/);

  const csv = parseMeteoSwissCsvMeasurement(
    "station_abbr;reference_timestamp;tre200s0;hto000s0\nSAM;202601011200;-4.5;28",
  );
  assert.equal(csv.measuredTemperature, -4.5);
  assert.equal(csv.measuredSnowDepthCm, 28);

  const mergedSources = parseBrightSkySources(
    {
      sources: [
        { id: 10, station_name: "Forecast", height: 500, distance: 500, observation_type: "forecast" },
        { id: 11, station_name: "Carlsfeld", height: 896, distance: 4100, observation_type: "historical" },
        { id: 12, station_name: "Oberwiesenthal", height: 918, distance: 3200, observation_type: "current" },
      ],
    },
    [{ id: 2, name: "Oberwiesenthal", height: 918, distanceKm: 3.2 }],
    10,
  );
  assert.equal(mergedSources.length, 2);
  assert.equal(mergedSources[0].name, "Oberwiesenthal");
  assert.equal(mergedSources[1].name, "Carlsfeld");
  assert.equal(mergedSources[1].distanceKm, 4.1);
});
