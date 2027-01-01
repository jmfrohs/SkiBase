import assert from "node:assert/strict";
import test from "node:test";
import { getSuitableSkiConditions } from "../src/js/data/ski-condition-insights.js";

test("groups detailed snow types and selects the best average score", () => {
  const entries = [
    {
      skiId: "ski-1",
      conditions: { snowTypes: ["Neuschnee"] },
      performance: { glideRating: 7 },
    },
    {
      skiId: "ski-1",
      conditions: { snowTypes: ["Polar- / Kaltschnee"] },
      performance: { glideRating: 9 },
    },
    {
      skiId: "ski-1",
      conditions: { snowTypes: ["Altschnee"] },
      performance: { glideRating: 7 },
    },
  ];

  assert.deepEqual(getSuitableSkiConditions(entries, "ski-1"), [
    {
      key: "logbook.snowGroupFresh",
      i18nKey: "logbook.snowGroupFresh",
      label: "",
      averageScore: 8,
      count: 2,
      order: 0,
    },
  ]);
});

test("keeps equally scoring generalized conditions and ignores other skis", () => {
  const entries = [
    {
      skiId: "ski-1",
      conditions: { snowTypes: ["Altschnee"] },
      performance: { glideRating: 9 },
    },
    {
      skiId: "ski-1",
      conditions: { snowTypes: ["Nasser Schnee"] },
      performance: { glideRating: 9 },
    },
    {
      skiId: "ski-2",
      conditions: { snowTypes: ["Feinkörnig"] },
      performance: { glideRating: 10 },
    },
  ];

  assert.deepEqual(
    getSuitableSkiConditions(entries, "ski-1").map(
      (condition) => condition.i18nKey,
    ),
    ["logbook.snowGroupHardIcy", "logbook.snowGroupWetRotten"],
  );
});

test("returns no derived conditions when scores or snow types are missing", () => {
  assert.deepEqual(
    getSuitableSkiConditions(
      [
        {
          skiId: "ski-1",
          conditions: { snowTypes: [] },
          performance: { glideRating: 10 },
        },
        {
          skiId: "ski-1",
          conditions: { snowTypes: ["Altschnee"] },
          performance: {},
        },
      ],
      "ski-1",
    ),
    [],
  );
});

test("ignores removed powder snow types from older entries", () => {
  assert.deepEqual(
    getSuitableSkiConditions(
      [
        {
          skiId: "ski-1",
          conditions: { snowTypes: ["Kalter Pulver"] },
          performance: { glideRating: 10 },
        },
        {
          skiId: "ski-1",
          conditions: { snowTypes: ["Pulverschnee"] },
          performance: { glideRating: 9 },
        },
        {
          skiId: "ski-1",
          conditions: { snowTypes: ["Grober nasser Pulverschnee"] },
          performance: { glideRating: 8 },
        },
      ],
      "ski-1",
    ),
    [],
  );
});
