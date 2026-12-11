import assert from "node:assert/strict";
import test from "node:test";
import {
  applyWeatherTrendToAirEstimate,
  applyWaxConditionsToTemperature,
  calculateRecentWeatherTrend,
  getWaxRecommendationSets,
  getWaxRecommendations,
  groupEquivalentWaxRecommendations,
  parseWaxTemperatureRange,
} from "../src/js/data/wax-recommendations.js";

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
