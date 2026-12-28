/*
MIT License

Copyright (c) 2026 jmfrohs & lBader44

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

import { WAX_CATALOG } from "./wax-catalog.js";
import { getOwnedWaxIds } from "./wax-library-storage.js";

export function parseWaxTemperatureRange(tempRange) {
  const values = String(tempRange || "")
    .match(/[+-]?\d+(?:[.,]\d+)?/g)
    ?.map((value) => Number(value.replace(",", ".")));

  if (
    !values ||
    values.length < 1 ||
    values.some((value) => !Number.isFinite(value))
  ) {
    return null;
  }

  return {
    min: Math.min(...values.slice(0, 2)),
    max: Math.max(...values.slice(0, 2)),
  };
}

export function calculateRecentWeatherTrend(daily, currentTime, maxDays = 3) {
  if (
    !daily ||
    !Array.isArray(daily.time) ||
    !Array.isArray(daily.temperature_2m_mean) ||
    !Number.isInteger(maxDays) ||
    maxDays < 1
  ) {
    return null;
  }

  const currentDate = String(currentTime || "").slice(0, 10);
  const days = daily.time
    .map((date, index) => ({
      date: String(date || ""),
      temperature: Number(daily.temperature_2m_mean[index]),
      snowfall: Number(daily.snowfall_sum?.[index]),
    }))
    .filter(
      (day) =>
        day.date &&
        (!currentDate || day.date < currentDate) &&
        Number.isFinite(day.temperature),
    )
    .slice(-maxDays);

  if (!days.length) return null;

  const weightTotal = (days.length * (days.length + 1)) / 2;
  const weightedTemperature =
    days.reduce((sum, day, index) => sum + day.temperature * (index + 1), 0) /
    weightTotal;
  const temperatureChange =
    days.length > 1
      ? days[days.length - 1].temperature - days[0].temperature
      : 0;
  const snowfall = days.reduce(
    (sum, day) => sum + (Number.isFinite(day.snowfall) ? day.snowfall : 0),
    0,
  );

  return {
    days: days.length,
    weightedTemperature,
    temperatureChange,
    snowfall,
  };
}

export function applyWeatherTrendToAirEstimate(
  airTemperature,
  trend,
  historyWeight = 0.25,
) {
  const temperature = Number(airTemperature);
  if (
    !Number.isFinite(temperature) ||
    !trend ||
    !Number.isFinite(trend.weightedTemperature)
  ) {
    return temperature;
  }

  const weight = Math.min(0.5, Math.max(0, Number(historyWeight)));
  const recentDifference = Math.min(
    8,
    Math.max(-8, trend.weightedTemperature - temperature),
  );
  return Math.round((temperature + recentDifference * weight) * 10) / 10;
}

export function applyWaxConditionsToTemperature(
  snowTemperature,
  { snowType = "", precipitation = "", trackCondition = "" } = {},
) {
  const temperature = Number(snowTemperature);
  if (!Number.isFinite(temperature)) return temperature;

  let adjustment = 0;
  if (
    [
      "Grober nasser Pulverschnee",
      "Wechselschnee",
      "Nasser Schnee",
      "Grober und nasser Schnee",
    ].includes(snowType)
  ) {
    adjustment += 1;
  }
  if (["Übergang zu faulem Schnee", "Sehr fauler Schnee"].includes(snowType)) {
    adjustment += 1.5;
  }
  if (["Polar- / Kaltschnee", "Eisig"].includes(snowType)) {
    adjustment -= 0.5;
  }

  if (precipitation === "Regen") adjustment += 1.5;
  else if (
    ["Mäßiger Niederschlag", "Starker Niederschlag"].includes(precipitation)
  ) {
    adjustment += 0.5;
  }

  if (
    ["Feucht bis nasse Strecke", "Schmutzige Strecke"].includes(trackCondition)
  ) {
    adjustment += 1;
  } else if (trackCondition === "Sehr schlechte und schmutzige Strecke") {
    adjustment += 1.5;
  } else if (trackCondition === "Hart oder vereiste Strecke") {
    adjustment -= 0.5;
  }

  return (
    Math.round((temperature + Math.min(3, Math.max(-1, adjustment))) * 10) / 10
  );
}

export function getWaxRecommendations(
  snowTemperature,
  limit = 3,
  categories = ["glide"],
  ownedWaxIds = getOwnedWaxIds(),
  allowNearest = false,
) {
  const interval =
    snowTemperature && typeof snowTemperature === "object"
      ? snowTemperature
      : { min: Number(snowTemperature), max: Number(snowTemperature) };
  const temperature = (interval.min + interval.max) / 2;
  if (
    !Number.isFinite(interval.min) ||
    !Number.isFinite(interval.max) ||
    interval.min > interval.max ||
    !Number.isFinite(temperature) ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    !Array.isArray(categories) ||
    categories.length === 0
  ) {
    return [];
  }

  const candidates = WAX_CATALOG.map((wax, index) => ({
    wax,
    index,
    range: parseWaxTemperatureRange(wax.tempRange),
  })).filter(
    ({ wax, range }) =>
      categories.includes(wax.category) &&
      (ownedWaxIds === null || ownedWaxIds.includes(wax.id)) &&
      range &&
      !/cleaner|reinigungs|base prep|base binder/i.test(wax.name),
  );
  const exactMatches = candidates.filter(
    ({ range }) => interval.max >= range.min && interval.min <= range.max,
  );
  const matches =
    exactMatches.length || !allowNearest ? exactMatches : candidates;

  return matches
    .sort(
      (a, b) =>
        Math.max(0, a.range.min - interval.max, interval.min - a.range.max) -
          Math.max(0, b.range.min - interval.max, interval.min - b.range.max) ||
        Number(b.range.min <= interval.min && b.range.max >= interval.max) -
          Number(a.range.min <= interval.min && a.range.max >= interval.max) ||
        Math.max(
          0,
          Math.min(b.range.max, interval.max) -
            Math.max(b.range.min, interval.min),
        ) -
          Math.max(
            0,
            Math.min(a.range.max, interval.max) -
              Math.max(a.range.min, interval.min),
          ) ||
        Math.abs(temperature - (a.range.min + a.range.max) / 2) -
          Math.abs(temperature - (b.range.min + b.range.max) / 2) ||
        a.range.max - a.range.min - (b.range.max - b.range.min) ||
        a.index - b.index,
    )
    .slice(0, limit)
    .map(({ wax }) => wax);
}

export function getWaxRecommendationSets(
  snowTemperature,
  {
    classic = false,
    preferredGripCategory = "grip",
    limit = 4,
    ownedWaxIds = getOwnedWaxIds(),
    allowNearest = false,
  } = {},
) {
  const glideWaxes = getWaxRecommendations(
    snowTemperature,
    limit,
    ["glide", "liquid"],
    ownedWaxIds,
    allowNearest,
  );
  if (!classic) {
    return { glideWaxes, gripWaxes: [] };
  }

  const gripWaxes = getWaxRecommendations(
    snowTemperature,
    50,
    ["grip", "klister"],
    ownedWaxIds,
    allowNearest,
  )
    .sort(
      (a, b) =>
        Number(b.category === preferredGripCategory) -
        Number(a.category === preferredGripCategory),
    )
    .slice(0, limit);

  return { glideWaxes, gripWaxes };
}

export function groupEquivalentWaxRecommendations(waxes) {
  const groups = new Map();

  waxes.forEach((wax) => {
    const code = String(wax.name || "").match(/\b[A-Z]{1,4}(\d+)[A-Z0-9]*\b/i);
    const range = parseWaxTemperatureRange(wax.tempRange);
    const key = code
      ? [wax.brand, code[1], range?.min, range?.max].join(":")
      : wax.id;

    if (!groups.has(key)) {
      groups.set(key, { ...wax, variants: [] });
    }
    groups.get(key).variants.push(wax);
  });

  return [...groups.values()];
}
