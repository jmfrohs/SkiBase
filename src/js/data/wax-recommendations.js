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

export function getWaxRecommendations(
  snowTemperature,
  limit = 3,
  categories = ["glide"],
  ownedWaxIds = getOwnedWaxIds(),
) {
  const temperature = Number(snowTemperature);
  if (
    !Number.isFinite(temperature) ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    !Array.isArray(categories) ||
    categories.length === 0
  ) {
    return [];
  }

  return WAX_CATALOG.map((wax, index) => ({
    wax,
    index,
    range: parseWaxTemperatureRange(wax.tempRange),
  }))
    .filter(
      ({ wax, range }) =>
        categories.includes(wax.category) &&
        (ownedWaxIds === null || ownedWaxIds.includes(wax.id)) &&
        range &&
        temperature >= range.min &&
        temperature <= range.max &&
        !/cleaner|reinigungs|base prep|base binder/i.test(wax.name),
    )
    .sort(
      (a, b) =>
        a.range.max - a.range.min - (b.range.max - b.range.min) ||
        Math.abs(temperature - (a.range.min + a.range.max) / 2) -
          Math.abs(temperature - (b.range.min + b.range.max) / 2) ||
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
  } = {},
) {
  const glideWaxes = getWaxRecommendations(
    snowTemperature,
    limit,
    ["glide", "liquid"],
    ownedWaxIds,
  );
  if (!classic) {
    return { glideWaxes, gripWaxes: [] };
  }

  const gripWaxes = getWaxRecommendations(
    snowTemperature,
    50,
    ["grip", "klister"],
    ownedWaxIds,
  )
    .sort(
      (a, b) =>
        Number(b.category === preferredGripCategory) -
        Number(a.category === preferredGripCategory),
    )
    .slice(0, limit);

  return { glideWaxes, gripWaxes };
}
