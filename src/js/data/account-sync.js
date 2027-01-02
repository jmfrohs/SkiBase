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

import { apiUrl } from "../utils/api-url.js";

const API_PATH = apiUrl("/api/auth/sync");
const SKIS_KEY = "skibase_skis";
const LOGBOOK_KEY = "skibase_logbook";
const SYNC_DELETIONS_KEY = "skibase_sync_deletions_";
const SYNC_REVISIONS_KEY = "skibase_sync_revisions_";
const CATEGORIES = ["skis", "logbook"];

let initialized = false;
let signedIn = false;
let loginRequired = false;
let preferences = { skis: true, logbook: true };
let syncError = null;
let syncTimer = null;
let initialization;
let activeSync = Promise.resolve();
let syncAccountId = null;

function categoryKey(category) {
  return category === "skis" ? SKIS_KEY : LOGBOOK_KEY;
}

function readArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch (error) {
    console.error(
      `Synchronisierungsdaten konnten nicht gelesen werden (${key}):`,
      error,
    );
    return [];
  }
}

function readDeletions(category) {
  return readArray(`${SYNC_DELETIONS_KEY}${category}`);
}

function timestamp(item) {
  return Date.parse(item.updatedAt || item.createdAt || "") || 0;
}

function reportSyncError(error) {
  if (syncError === error) return;
  syncError = error;
  if (error.status === 401) {
    signedIn = false;
    loginRequired = true;
  }
  if (
    typeof window !== "undefined" &&
    typeof window.dispatchEvent === "function"
  ) {
    window.dispatchEvent(new CustomEvent("skibase:sync-state-changed"));
  }
  if (
    error.code === "shared-sync-conflict" &&
    typeof window !== "undefined" &&
    typeof window.alert === "function"
  ) {
    window.alert(error.message);
  }
}

function mergeCategory(category, remoteItems, remoteDeletions) {
  const deletionsById = new Map();
  for (const deletion of [...remoteDeletions, ...readDeletions(category)]) {
    const id = String(deletion.id);
    const previous = deletionsById.get(id);
    if (
      !previous ||
      Date.parse(deletion.deletedAt) >= Date.parse(previous.deletedAt)
    ) {
      deletionsById.set(id, deletion);
    }
  }
  const itemsById = new Map();
  const remoteById = new Map(
    remoteItems.map((item) => [String(item.id), item]),
  );
  const localItems = readArray(categoryKey(category));

  for (const item of remoteItems) itemsById.set(String(item.id), item);
  for (const item of localItems) {
    const id = String(item.id);
    const remote = remoteById.get(id);
    if (!remote || timestamp(item) >= timestamp(remote)) {
      itemsById.set(id, item);
    }
  }

  const mergedItems = [
    ...localItems.map((item) => itemsById.get(String(item.id))).filter(Boolean),
    ...[...itemsById.values()].filter(
      (item) =>
        !localItems.some((local) => String(local.id) === String(item.id)),
    ),
  ].filter((item) => {
    const deletion = deletionsById.get(String(item.id));
    return !deletion || Date.parse(deletion.deletedAt) < timestamp(item);
  });
  const mergedDeletions = [...deletionsById.values()].filter((item) => {
    const current = itemsById.get(String(item.id));
    return !current || Date.parse(item.deletedAt) >= timestamp(current);
  });

  localStorage.setItem(categoryKey(category), JSON.stringify(mergedItems));
  localStorage.setItem(
    `${SYNC_DELETIONS_KEY}${category}`,
    JSON.stringify(mergedDeletions),
  );
  return { items: mergedItems, deleted: mergedDeletions };
}

async function request(method = "GET", body) {
  const response = await fetch(API_PATH, {
    method,
    headers: body ? { "content-type": "application/json" } : {},
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const payload = await response.json();
  if (!response.ok) {
    const error = new Error(
      payload.error || "Synchronisierung fehlgeschlagen.",
    );
    error.status = response.status;
    error.code = payload.code;
    throw error;
  }
  return payload;
}

function readRevisions(accountId) {
  const raw = localStorage.getItem(`${SYNC_REVISIONS_KEY}${accountId}`);
  return raw ? JSON.parse(raw) : { skis: {}, logbook: {} };
}

async function localRevision(record) {
  if (!record) return null;
  const bytes = new TextEncoder().encode(
    JSON.stringify({ ...record, id: String(record.id) }),
  );
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function applyRemote(payload) {
  if (payload.accountId && payload.revisions && payload.protectedIds) {
    const base = readRevisions(payload.accountId);
    const snapshot = CATEGORIES.flatMap((category) => [
      localStorage.getItem(categoryKey(category)),
      localStorage.getItem(`${SYNC_DELETIONS_KEY}${category}`),
    ]);
    for (const category of CATEGORIES) {
      const local = new Map(
        [...readArray(categoryKey(category)), ...readDeletions(category)].map(
          (item) => [String(item.id), item],
        ),
      );
      for (const id of payload.protectedIds[category] || []) {
        const remote = payload.revisions[category]?.[id] || null;
        const previous = base[category]?.[id] || null;
        const localHash = await localRevision(local.get(id));
        if (
          localHash &&
          remote &&
          localHash !== remote &&
          (!previous || (localHash !== previous && remote !== previous))
        ) {
          const error = new Error(
            "Geteilte Daten wurden auf mehreren Geräten geändert. Deine lokalen Daten bleiben erhalten; bitte kläre den Konflikt vor der nächsten Synchronisierung.",
          );
          error.code = "shared-sync-conflict";
          throw error;
        }
      }
      const currentSnapshot = CATEGORIES.flatMap((category) => [
        localStorage.getItem(categoryKey(category)),
        localStorage.getItem(`${SYNC_DELETIONS_KEY}${category}`),
      ]);
      if (snapshot.some((value, index) => value !== currentSnapshot[index])) {
        throw new Error(
          "Lokale Daten wurden während der Synchronisierung geändert. Bitte versuche es erneut.",
        );
      }
    }
    localStorage.setItem(
      `${SYNC_REVISIONS_KEY}${payload.accountId}`,
      JSON.stringify(payload.revisions),
    );
    syncAccountId = payload.accountId;
  }
  preferences = payload.preferences;
  for (const category of CATEGORIES) {
    mergeCategory(
      category,
      payload.data?.[category] || [],
      payload.deleted?.[category] || [],
    );
  }
  if (typeof window.dispatchEvent === "function") {
    window.dispatchEvent(new CustomEvent("skibase:sync-updated"));
  }
}

async function synchronize(nextPreferences = preferences, retry = true) {
  if (!signedIn) return;
  const data = {};
  const deleted = {};
  for (const category of CATEGORIES) {
    if (!nextPreferences[category]) continue;
    data[category] = readArray(categoryKey(category));
    deleted[category] = readDeletions(category);
  }
  let result;
  try {
    result = await request("PUT", {
      preferences: nextPreferences,
      data,
      deleted,
      ...(syncAccountId ? { baseRevisions: readRevisions(syncAccountId) } : {}),
    });
  } catch (error) {
    if (
      retry &&
      error.status === 409 &&
      error.code === "shared-sync-conflict"
    ) {
      await applyRemote(await request());
      return synchronize(nextPreferences, false);
    }
    throw error;
  }
  syncError = null;
  await applyRemote(result);
}

export function initializeDataSync() {
  if (!initialization) {
    initialization = (async () => {
      try {
        const result = await request();
        signedIn = true;
        loginRequired = false;
        await applyRemote(result);
        if (preferences.skis || preferences.logbook) {
          await synchronize();
        }
      } catch (error) {
        if (error.status === 401) {
          loginRequired = true;
        } else {
          syncError = error;
          console.error(
            "Kontosynchronisierung konnte nicht geladen werden:",
            error,
          );
          if (
            error.code === "shared-sync-conflict" &&
            typeof window !== "undefined" &&
            typeof window.alert === "function"
          ) {
            window.alert(error.message);
          }
        }
      } finally {
        initialized = true;
        if (typeof window.dispatchEvent === "function") {
          window.dispatchEvent(new CustomEvent("skibase:sync-state-changed"));
        }
      }
    })();
  }
  return initialization;
}

export function getDataSyncState() {
  return {
    initialized,
    signedIn,
    loginRequired,
    preferences: { ...preferences },
    error: syncError,
  };
}

export async function setDataSyncPreferences(nextPreferences) {
  await initializeDataSync();
  if (!signedIn) throw new Error("Bitte melde dich zuerst an.");
  if (
    typeof nextPreferences?.skis !== "boolean" ||
    typeof nextPreferences?.logbook !== "boolean"
  ) {
    throw new Error("Ungültige Synchronisierungsauswahl.");
  }
  clearTimeout(syncTimer);
  const operation = activeSync.then(() => synchronize(nextPreferences));
  activeSync = operation.catch(reportSyncError);
  try {
    await operation;
  } catch (error) {
    reportSyncError(error);
    throw error;
  }
  return getDataSyncState();
}

export function notifyDataChanged(category, deletedIds = []) {
  if (!CATEGORIES.includes(category)) return;
  if (deletedIds.length) {
    const existing = readDeletions(category);
    const byId = new Map(existing.map((item) => [String(item.id), item]));
    const deletedAt = new Date().toISOString();
    deletedIds.forEach((id) =>
      byId.set(String(id), { id: String(id), deletedAt }),
    );
    localStorage.setItem(
      `${SYNC_DELETIONS_KEY}${category}`,
      JSON.stringify([...byId.values()]),
    );
  }

  if (!initialized || !signedIn || !preferences[category]) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    activeSync = activeSync
      .then(() => synchronize())
      .catch((error) => {
        reportSyncError(error);
        console.error("Kontosynchronisierung fehlgeschlagen:", error);
      });
  }, 400);
}

export function syncNow() {
  if (
    !initialized ||
    !signedIn ||
    (!preferences.skis && !preferences.logbook)
  ) {
    return Promise.resolve();
  }
  activeSync = activeSync
    .then(() => synchronize())
    .catch((error) => {
      reportSyncError(error);
      console.error("Kontosynchronisierung fehlgeschlagen:", error);
    });
  return activeSync;
}

if (
  typeof window !== "undefined" &&
  typeof window.addEventListener === "function"
) {
  window.addEventListener("skibase:sync-updated", () => {
    window.dispatchEvent(new CustomEvent("skibase:sync-state-changed"));
  });
  window.addEventListener("focus", syncNow);
  if (
    typeof document !== "undefined" &&
    typeof document.addEventListener === "function"
  ) {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") syncNow();
    });
  }
  if (typeof window.setInterval === "function") {
    window.setInterval(syncNow, 60000);
  }
}
