import assert from "node:assert/strict";
import test from "node:test";
import {
  getWaxRecommendationSets,
  getWaxRecommendations,
  parseWaxTemperatureRange,
} from "../src/js/data/wax-recommendations.js";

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
  const recommendations = getWaxRecommendations(-6);

  assert.ok(recommendations.length > 0);
  assert.ok(recommendations.length <= 3);
  assert.ok(recommendations.every((wax) => wax.category === "glide"));
  assert.ok(
    recommendations.every((wax) => {
      const range = parseWaxTemperatureRange(wax.tempRange);
      return range && -6 >= range.min && -6 <= range.max;
    }),
  );
  assert.deepEqual(getWaxRecommendations(-50), []);
  assert.deepEqual(getWaxRecommendations(Number.NaN), []);
});

test("supports the selectable glide and grip catalog categories", () => {
  const glide = getWaxRecommendations(-5, 6, ["glide", "liquid"]);
  const grip = getWaxRecommendations(-5, 6, ["grip", "klister"]);

  assert.ok(glide.length > 0);
  assert.ok(glide.every((wax) => ["glide", "liquid"].includes(wax.category)));
  assert.ok(grip.length > 0);
  assert.ok(grip.every((wax) => ["grip", "klister"].includes(wax.category)));
  assert.ok(grip.every((wax) => !/base binder/i.test(wax.name)));
});

test("creates four glide cards for skating", () => {
  const { glideWaxes, gripWaxes } = getWaxRecommendationSets(-6);

  assert.equal(glideWaxes.length, 4);
  assert.ok(
    glideWaxes.every((wax) => ["glide", "liquid"].includes(wax.category)),
  );
  assert.deepEqual(gripWaxes, []);
});

test("pairs four glide and grip suggestions for classic skis", () => {
  const dry = getWaxRecommendationSets(-6, { classic: true });
  const wet = getWaxRecommendationSets(-6, {
    classic: true,
    preferredGripCategory: "klister",
  });

  assert.equal(dry.glideWaxes.length, 4);
  assert.equal(dry.gripWaxes.length, 4);
  assert.equal(wet.gripWaxes.length, 4);
  assert.equal(wet.gripWaxes[0].category, "klister");
});
