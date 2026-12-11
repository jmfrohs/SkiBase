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

import { getGrindTemperatureRange } from "./ski-configuration-storage.js";

function normalizeText(value) {
  return String(value || "")
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function includesAny(value, needles) {
  return needles.some((needle) => value.includes(needle));
}

export function getSkiConditionProfile(
  temperature,
  { snowType = "", precipitation = "", trackCondition = "" } = {},
) {
  const snow = normalizeText(snowType);
  const rain = normalizeText(precipitation);
  const track = normalizeText(trackCondition);
  const numericTemperature = Number(temperature);

  if (
    includesAny(snow, [
      "nass",
      "faul",
      "faulem",
      "wechselschnee",
      "grob",
      "wet",
      "slush",
    ]) ||
    rain.includes("regen") ||
    rain.includes("rain") ||
    includesAny(track, ["nass", "schmutzig", "wet", "dirty"]) ||
    (Number.isFinite(numericTemperature) && numericTemperature >= 0)
  ) {
    return "wet";
  }

  if (
    includesAny(snow, [
      "polar",
      "kaltschnee",
      "pulver",
      "neuschnee",
      "powder",
      "cold",
    ]) ||
    (Number.isFinite(numericTemperature) && numericTemperature <= -8)
  ) {
    return "cold";
  }

  return "universal";
}

function getSkiScore(
  ski,
  profile,
  temperature,
  { preferredType = "" } = {},
) {
  const type = normalizeText(ski.type || ski.category);
  const grind = normalizeText(ski.grind);
  const condition = normalizeText(ski.condition);
  const tags = normalizeText(
    Array.isArray(ski.tags) ? ski.tags.join(" ") : ski.tags,
  );
  const model = normalizeText(
    [ski.brand, ski.model, ski.name, ski.notes].filter(Boolean).join(" "),
  );
  const description = `${condition} ${tags} ${model}`;
  let score = 0;
  const temperatureRange = getGrindTemperatureRange(ski.grind);
  const numericTemperature = Number(temperature);

  if (preferredType && type !== normalizeText(preferredType)) return -Infinity;

  if (temperatureRange && Number.isFinite(numericTemperature)) {
    if (
      numericTemperature >= temperatureRange.min &&
      numericTemperature <= temperatureRange.max
    ) {
      score += 12;
    } else {
      const distance = Math.max(
        temperatureRange.min - numericTemperature,
        numericTemperature - temperatureRange.max,
        0,
      );
      score -= Math.min(12, distance);
    }
  }

  if (profile === "wet") {
    if (
      grind.includes("k2") ||
      includesAny(description, ["nass", "wet", "warm", "plus"])
    ) {
      score += 6;
    }
    if (includesAny(description, ["altschnee", "universal", "allround"]))
      score += 2;
  } else if (profile === "cold") {
    if (
      grind.includes("c1") ||
      includesAny(description, ["cold", "kalt", "pulver", "powder"])
    ) {
      score += 6;
    }
    if (includesAny(description, ["altschnee", "universal", "allround"]))
      score += 2;
  } else {
    if (grind.includes("am6") || grind.includes("un1")) score += 6;
    if (includesAny(description, ["universal", "allround", "altschnee"]))
      score += 3;
  }

  if (
    (profile === "wet" && condition === "nass") ||
    (profile === "cold" && condition === "neuschnee") ||
    (profile === "universal" && condition === "altschnee")
  ) {
    score += 8;
  }

  if (grind.includes("custom") || !grind) score -= 1;
  return score;
}

export function getSkiRecommendations(
  skis,
  temperature,
  conditions = {},
  { preferredType = "", limit = 1 } = {},
) {
  if (!Array.isArray(skis) || !Number.isInteger(limit) || limit < 1) return [];

  const profile = getSkiConditionProfile(temperature, conditions);
  return skis
    .map((ski, index) => ({
      ski,
      index,
      profile,
      score: getSkiScore(ski, profile, temperature, { preferredType }),
    }))
    .filter(({ score }) => score > -Infinity)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit);
}
