/*
MIT License

Copyright (c) 2027 jmfrohs & lBader44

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

import { SNOW_TYPE_GROUPS } from "./conditions-catalog.js";

const SNOW_CONDITION_GROUPS = Object.fromEntries(
  SNOW_TYPE_GROUPS.flatMap((group, groupIndex) =>
    group.items.map((item) => [
      item.value,
      {
        key: group.groupKey,
        i18nKey: group.groupKey,
        order: groupIndex,
      },
    ]),
  ),
);

function getSnowConditionGroup(snowType) {
  const value = String(snowType || "").trim();
  const group = SNOW_CONDITION_GROUPS[value];

  return group
    ? { ...group }
    : {
        key: `custom:${value}`,
        label: value,
        i18nKey: null,
        order: Number.MAX_SAFE_INTEGER,
      };
}

/**
 * Returns the best-performing generalized snow conditions from log entries.
 * Scores are averaged per condition group so several detailed snow types count
 * toward the same broadly worded condition.
 */
export function getSuitableSkiConditions(entries, skiId) {
  const scoresByCondition = new Map();

  (Array.isArray(entries) ? entries : [])
    .filter((entry) => String(entry?.skiId) === String(skiId))
    .forEach((entry) => {
      const score = Number(entry?.performance?.glideRating);
      if (!Number.isFinite(score) || score <= 0) return;

      const groupsInEntry = new Map();
      (Array.isArray(entry?.conditions?.snowTypes)
        ? entry.conditions.snowTypes
        : []
      ).forEach((snowType) => {
        if (!SNOW_CONDITION_GROUPS[String(snowType || "").trim()]) return;
        const condition = getSnowConditionGroup(snowType);
        if (condition.key !== "custom:") {
          groupsInEntry.set(condition.key, condition);
        }
      });

      groupsInEntry.forEach((condition, key) => {
        const current = scoresByCondition.get(key) || {
          ...condition,
          totalScore: 0,
          count: 0,
        };
        current.totalScore += score;
        current.count += 1;
        scoresByCondition.set(key, current);
      });
    });

  const ranked = [...scoresByCondition.values()]
    .map((condition) => ({
      key: condition.key,
      i18nKey: condition.i18nKey,
      label: condition.label || "",
      averageScore: condition.totalScore / condition.count,
      count: condition.count,
      order: condition.order,
    }))
    .sort(
      (a, b) =>
        b.averageScore - a.averageScore ||
        b.count - a.count ||
        a.order - b.order ||
        a.label.localeCompare(b.label),
    );

  if (!ranked.length) return [];

  const bestScore = ranked[0].averageScore;
  return ranked.filter(
    (condition) => Math.abs(condition.averageScore - bestScore) < 1e-9,
  );
}
