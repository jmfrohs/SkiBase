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

import { getLogEntries } from "./logbook-storage.js";
import { getStoredSkis } from "./ski-storage.js";
import { t } from "../lang/lang.js";
import { showPlanLimitNotice } from "../components/plan-limit-notice.js";
import { getCachedSubscription } from "./subscription-state.js";
export {
  getCachedSubscription,
  getSubscription,
} from "./subscription-state.js";

function localDateKey(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function countLogEntriesForDay(entries, day = new Date()) {
  const key = localDateKey(day);
  return entries.filter(
    (entry) => localDateKey(entry.createdAt || entry.date) === key,
  ).length;
}

export function countWaxEntriesForDay(skis, day = new Date()) {
  const key = localDateKey(day);
  return skis.reduce(
    (total, ski) =>
      total +
      (Array.isArray(ski.waxHistory) ? ski.waxHistory : []).filter(
        (entry) =>
          entry.state !== "used" &&
          localDateKey(entry.timestamp || entry.createdAt) === key,
      ).length,
    0,
  );
}

export function describeLimit(type) {
  if (type === "ski") return t("subscription.limitSki", { limit: 3 });
  if (type === "log") return t("subscription.limitLog", { limit: 3 });
  return t("subscription.limitWax", { limit: 3 });
}

export function showPlanLimit(type) {
  if (type === "ski" || type === "log") {
    showPlanLimitNotice(describeLimit(type), type);
    return;
  }
  const message = `${describeLimit(type)}\n\n${t("subscription.limitHint")}`;
  const openProfile = window.confirm(
    `${message}\n\n${t("subscription.openProfile")}`,
  );
  if (openProfile) window.location.href = "profile.html";
}

export function canAddSki() {
  const subscription = getCachedSubscription();
  return (
    getStoredSkis().filter((ski) => !ski.sharedInfo).length <
    subscription.entitlements.maxSkis
  );
}

export function canAddLogEntry() {
  const subscription = getCachedSubscription();
  return (
    countLogEntriesForDay(
      getLogEntries().filter((entry) => !entry.sharedInfo),
    ) < subscription.entitlements.maxLogEntriesPerDay
  );
}

export function canAddWaxEntry() {
  const subscription = getCachedSubscription();
  return (
    countWaxEntriesForDay(getStoredSkis().filter((ski) => !ski.sharedInfo)) <
    subscription.entitlements.maxWaxEntriesPerDay
  );
}
