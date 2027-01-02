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

import {
  getDataSyncState,
  initializeDataSync,
  syncNow,
} from "./account-sync.js";
import { apiUrl, isNativeApp } from "../utils/api-url.js";

const API = apiUrl("/api/auth/shares");
const shared = new Map();
const outgoingSkiIds = new Set();
const eventListeners = new Set();
let initialization;
let pending = Promise.resolve();
let mutationVersion = 0;
let activeMutations = 0;
let refreshInProgress;
let eventSource;

export async function shareRequest(path = "", options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: options.body ? { "content-type": "application/json" } : {},
    cache: "no-store",
  });
  if (!response.ok) {
    const body = await response.json();
    const error = new Error(
      body.error || "Freigabe konnte nicht geladen werden.",
    );
    error.status = response.status;
    throw error;
  }
  return response.status === 204 ? null : response.json();
}

export function subscribeShareEvents(listener) {
  eventListeners.add(listener);
  if (!eventSource && typeof EventSource === "function" && !isNativeApp()) {
    eventSource = new EventSource(`${API}/events`);
    eventSource.addEventListener("shares-changed", () => {
      for (const cb of eventListeners) cb();
    });
  }
  return () => {
    eventListeners.delete(listener);
    if (eventListeners.size === 0 && eventSource) {
      eventSource.close();
      eventSource = null;
    }
  };
}

function handleRemoteShareChange() {
  const state = getDataSyncState();
  if (!initialization || !state.signedIn) return;
  if (
    /\/(?:new-ski|new-wax-entry|new-log-entry)\.html$/.test(
      window.location?.pathname || "",
    )
  )
    return;
  if (state.preferences.skis || state.preferences.logbook) {
    syncNow();
    return;
  }
  refreshSharedSkis().catch((error) => {
    console.error("Geteilte Ski konnten nicht aktualisiert werden:", error);
  });
}

export function initializeSharedSkis() {
  if (!initialization) {
    initialization = (async () => {
      await initializeDataSync();
      if (!getDataSyncState().signedIn) return;
      subscribeShareEvents(handleRemoteShareChange);
      await refreshSharedSkis();
    })();
  }
  return initialization;
}

async function refreshSharedSkis() {
  if (refreshInProgress) return refreshInProgress;
  const version = mutationVersion;
  refreshInProgress = (async () => {
    const { incoming, outgoing } = await shareRequest();
    const accepted = incoming.filter((item) => item.status === "accepted");
    const records = await Promise.all(
      accepted.map(async (item) => {
        try {
          return await shareRequest(`/${encodeURIComponent(item.id)}`);
        } catch (error) {
          if (error.status === 404) return null;
          throw error;
        }
      }),
    );
    if (version !== mutationVersion || activeMutations) return;
    outgoingSkiIds.clear();
    for (const share of outgoing) outgoingSkiIds.add(String(share.skiId));
    const ids = new Set(
      records.filter(Boolean).map((record) => record.share.id),
    );
    for (const id of shared.keys()) {
      if (!ids.has(id)) shared.delete(id);
    }
    for (const record of records.filter(Boolean)) {
      const current = shared.get(record.share.id);
      if (current) Object.assign(current, record);
      else shared.set(record.share.id, record);
    }
    if (typeof window !== "undefined")
      window.dispatchEvent(new CustomEvent("skibase:shared-updated"));
  })().finally(() => {
    refreshInProgress = null;
  });
  return refreshInProgress;
}

if (
  typeof window !== "undefined" &&
  typeof window.addEventListener === "function"
) {
  window.addEventListener("skibase:sync-updated", () => {
    if (!initialization || !getDataSyncState().signedIn) return;
    if (
      /\/(?:new-ski|new-wax-entry|new-log-entry)\.html$/.test(
        window.location?.pathname || "",
      )
    )
      return;
    refreshSharedSkis().catch((error) => {
      shared.clear();
      outgoingSkiIds.clear();
      window.dispatchEvent(new CustomEvent("skibase:shared-updated"));
      console.error("Geteilte Ski konnten nicht aktualisiert werden:", error);
      window.alert(
        "Geteilte Ski konnten nicht aktualisiert werden. Bitte überprüfe deine Verbindung.",
      );
    });
  });
  window.addEventListener("skibase:sync-state-changed", () => {
    const state = getDataSyncState();
    if (
      state.initialized &&
      (!state.signedIn || state.error) &&
      (shared.size || outgoingSkiIds.size)
    ) {
      shared.clear();
      outgoingSkiIds.clear();
      window.dispatchEvent(new CustomEvent("skibase:shared-updated"));
      if (state.error)
        window.alert("Geteilte Ski sind ohne Verbindung nicht verfügbar.");
    }
  });
  if (
    typeof document !== "undefined" &&
    typeof document.addEventListener === "function"
  ) {
    document.addEventListener("visibilitychange", () => {
      const state = getDataSyncState();
      if (
        document.visibilityState === "visible" &&
        initialization &&
        state.signedIn &&
        !state.preferences.skis &&
        !state.preferences.logbook
      ) {
        handleRemoteShareChange();
      }
    });
  }
}

export function sharedSkiId(shareId) {
  return `shared:${shareId}`;
}

function sharedLogId(shareId, entryId) {
  return `shared-log:${shareId}:${entryId}`;
}

export function getSharedSkis() {
  return [...shared.values()].map(({ share, ski }) => ({
    ...structuredClone(ski),
    id: sharedSkiId(share.id),
    sharedInfo: share,
  }));
}

export function getSharedLogEntries() {
  return [...shared.values()].flatMap(({ share, logbook }) =>
    logbook.map(({ entry }) => ({
      ...structuredClone(entry),
      id: sharedLogId(share.id, entry.id),
      skiId: sharedSkiId(share.id),
      sharedInfo: share,
    })),
  );
}

export function isSharedSkiId(id) {
  return [...shared.keys()].some(
    (shareId) => sharedSkiId(shareId) === String(id),
  );
}

export function isSharedByMe(id) {
  return outgoingSkiIds.has(String(id));
}

export function isSharedLogId(id) {
  return [...shared.values()].some(({ share, logbook }) =>
    logbook.some(({ entry }) => sharedLogId(share.id, entry.id) === String(id)),
  );
}

export function makeSharedLogId(skiId, entryId) {
  const record = [...shared.values()].find(
    ({ share }) => sharedSkiId(share.id) === String(skiId),
  );
  return record ? sharedLogId(record.share.id, entryId) : entryId;
}

function enqueue(operation) {
  mutationVersion += 1;
  activeMutations += 1;
  pending = pending.then(operation).finally(() => {
    activeMutations -= 1;
  });
}

export async function flushSharedChanges() {
  const operation = pending;
  try {
    await operation;
  } finally {
    if (pending === operation) pending = Promise.resolve();
  }
}

export function updateSharedSki(ski) {
  const record = [...shared.values()].find(
    ({ share }) => sharedSkiId(share.id) === String(ski.id),
  );
  if (!record) throw new Error("Geteilter Ski nicht verfügbar.");
  const { sharedInfo, ...copy } = ski;
  copy.id = record.ski.id;
  if (JSON.stringify(copy) === JSON.stringify(record.ski)) return;
  if (record.share.permission !== "edit")
    throw new Error("Dieser Ski ist nur zum Ansehen freigegeben.");
  enqueue(async () => {
    const result = await shareRequest(
      `/${encodeURIComponent(record.share.id)}/ski`,
      {
        method: "PUT",
        body: JSON.stringify({ ski: copy, baseRevision: record.skiRevision }),
      },
    );
    record.ski = result.ski;
    record.skiRevision = result.skiRevision;
  });
}

export function updateSharedLog(entry) {
  const record = [...shared.values()].find(
    ({ share }) => sharedSkiId(share.id) === String(entry.skiId),
  );
  if (!record) {
    throw new Error("Dieser Logbucheintrag kann nicht bearbeitet werden.");
  }
  const prefix = `shared-log:${record.share.id}:`;
  if (!String(entry.id).startsWith(prefix))
    throw new Error("Ungültiger geteilter Logbucheintrag.");
  const id = String(entry.id).slice(prefix.length);
  const { sharedInfo, ...copy } = entry;
  const existing = record.logbook.find((item) => String(item.entry.id) === id);
  copy.id = existing ? existing.entry.id : id;
  copy.skiId = existing ? existing.entry.skiId : record.ski.id;
  if (existing && JSON.stringify(copy) === JSON.stringify(existing.entry))
    return;
  if (record.share.permission !== "edit" || !record.share.includeLogbook) {
    throw new Error("Dieser Logbucheintrag kann nicht bearbeitet werden.");
  }
  enqueue(async () => {
    const current = record.logbook.find((item) => String(item.entry.id) === id);
    const result = await shareRequest(
      `/${encodeURIComponent(record.share.id)}/logbook/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify({
          entry: copy,
          baseRevision: current?.revision || null,
        }),
      },
    );
    if (current) Object.assign(current, result);
    else record.logbook.push(result);
  });
}

export function deleteSharedLog(id) {
  const record = [...shared.values()].find(({ share, logbook }) =>
    logbook.some(({ entry }) => sharedLogId(share.id, entry.id) === String(id)),
  );
  if (
    !record ||
    record.share.permission !== "edit" ||
    !record.share.includeLogbook
  ) {
    throw new Error("Dieser Logbucheintrag kann nicht gelöscht werden.");
  }
  const entry = record.logbook.find(
    (item) => sharedLogId(record.share.id, item.entry.id) === String(id),
  );
  enqueue(async () => {
    await shareRequest(
      `/${encodeURIComponent(record.share.id)}/logbook/${encodeURIComponent(entry.entry.id)}`,
      {
        method: "DELETE",
        body: JSON.stringify({ baseRevision: entry.revision }),
      },
    );
    record.logbook = record.logbook.filter((item) => item !== entry);
  });
}
