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

import { normalizeBindingSetting } from "../utils/binding-setting.js";
import { initializeDataSync, notifyDataChanged } from "./account-sync.js";
import {
  getSharedSkis,
  initializeSharedSkis,
  isSharedSkiId,
  updateSharedSki,
} from "./shared-skis.js";

export const STORAGE_KEY = "skibase_skis";

if (
  typeof window !== "undefined" &&
  typeof window.dispatchEvent === "function"
) {
  await initializeDataSync();
  try {
    await initializeSharedSkis();
  } catch (error) {
    console.error("Geteilte Ski konnten nicht geladen werden:", error);
    window.alert(
      "Geteilte Ski konnten nicht geladen werden. Bitte überprüfe deine Verbindung und lade die Seite erneut.",
    );
  }
}

/**
 * Retrieves all stored skis from localStorage.
 * @returns {Array<object>}
 */
export function getStoredSkis() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return [...(Array.isArray(parsed) ? parsed : []), ...getSharedSkis()];
  } catch (e) {
    console.error("Fehler beim Lesen aus localStorage:", e);
    return [];
  }
}

/**
 * Saves the given array of skis to localStorage.
 * @param {Array<object>} skis
 */
export function saveSkisToStorage(skis) {
  try {
    for (const ski of skis.filter((item) => isSharedSkiId(item.id))) {
      updateSharedSki(ski);
    }
    skis = skis.filter((item) => !isSharedSkiId(item.id));
    const previous = getStoredSkis().filter((item) => !isSharedSkiId(item.id));
    const previousById = new Map(
      previous.map((ski, index) => [String(ski.id), { ski, index }]),
    );
    const now = new Date().toISOString();
    const updatedSkis = skis.map((ski, index) => {
      const old = previousById.get(String(ski.id));
      const { updatedAt: oldUpdatedAt, ...oldFields } = old?.ski || {};
      const { updatedAt, ...newFields } = ski;
      const changed =
        !old ||
        old.index !== index ||
        JSON.stringify(oldFields) !== JSON.stringify(newFields);
      const savedUpdatedAt = changed ? now : updatedAt || oldUpdatedAt;
      return {
        ...ski,
        ...(savedUpdatedAt ? { updatedAt: savedUpdatedAt } : {}),
      };
    });
    const currentIds = new Set(updatedSkis.map((ski) => String(ski.id)));
    const deletedIds = previous
      .filter((ski) => !currentIds.has(String(ski.id)))
      .map((ski) => String(ski.id));
    if (JSON.stringify(previous) !== JSON.stringify(updatedSkis)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedSkis));
      notifyDataChanged("skis", deletedIds);
    }
  } catch (e) {
    console.error("Fehler beim Speichern in localStorage:", e);
    throw e;
  }
}

/**
 * Adds a new ski to localStorage and returns the updated array.
 * @param {object} ski
 * @returns {Array<object>}
 */
export function addSki(ski) {
  const currentSkis = getStoredSkis();
  currentSkis.push(ski);
  saveSkisToStorage(currentSkis);
  return currentSkis;
}

/**
 * Updates a ski by its ID while preserving fields not supplied in the patch.
 * @param {string} id
 * @param {object} updates
 * @returns {object|null} The updated ski object, or null if not found
 */
export function updateSkiById(id, updates) {
  if (!id || !updates) return null;

  const currentSkis = getStoredSkis();
  const idx = currentSkis.findIndex((ski) => String(ski.id) === String(id));
  if (idx === -1) return null;

  const updatedSki = {
    ...currentSkis[idx],
    ...updates,
    id: currentSkis[idx].id,
  };
  currentSkis[idx] = updatedSki;
  saveSkisToStorage(currentSkis);
  return updatedSki;
}

/**
 * Removes a ski by its ID and persists the updated list.
 * @param {string} id
 * @returns {Array<object>} The updated ski list
 */
export function deleteSkiById(id) {
  if (isSharedSkiId(id))
    throw new Error("Geteilte Ski können nicht gelöscht werden.");
  const currentSkis = getStoredSkis();
  const updatedSkis = currentSkis.filter((ski) => ski.id !== id);
  saveSkisToStorage(updatedSkis);
  return updatedSkis;
}

/**
 * Reorders stored skis according to an array of ski IDs and persists the list.
 * Any skis not present in orderedIds are appended at the end in their existing order.
 * @param {Array<string>} orderedIds
 * @returns {Array<object>}
 */
export function reorderSkisByIds(orderedIds) {
  const currentSkis = getStoredSkis();
  const skiMap = new Map(currentSkis.map((ski) => [String(ski.id), ski]));
  const reordered = [];

  orderedIds.forEach((id) => {
    const key = String(id);
    if (skiMap.has(key)) {
      reordered.push(skiMap.get(key));
      skiMap.delete(key);
    }
  });

  skiMap.forEach((ski) => reordered.push(ski));
  saveSkisToStorage(reordered);
  return reordered;
}

/**
 * Moves a ski from one index to another and persists the updated order.
 * @param {number} fromIndex
 * @param {number} toIndex
 * @returns {Array<object>}
 */
export function moveSki(fromIndex, toIndex) {
  const currentSkis = getStoredSkis();
  if (
    fromIndex < 0 ||
    fromIndex >= currentSkis.length ||
    toIndex < 0 ||
    toIndex >= currentSkis.length ||
    fromIndex === toIndex
  ) {
    return currentSkis;
  }

  const [moved] = currentSkis.splice(fromIndex, 1);
  currentSkis.splice(toIndex, 0, moved);
  saveSkisToStorage(currentSkis);
  return currentSkis;
}

/**
 * Retrieves a single ski by its ID.
 * @param {string} id
 * @returns {object|null}
 */
export function getSkiById(id) {
  if (!id) return null;
  const currentSkis = getStoredSkis();
  return currentSkis.find((ski) => String(ski.id) === String(id)) || null;
}

function resolveWaxHistoryIndex(history, entryId) {
  const id = String(entryId || "");
  const byId = history.findIndex((entry) => String(entry.id || "") === id);
  if (byId >= 0) return byId;

  if (id.startsWith("index:")) {
    const index = Number(id.slice(6));
    return Number.isInteger(index) && index >= 0 && index < history.length
      ? index
      : -1;
  }

  return -1;
}

function sortWaxHistory(history) {
  return history
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => {
      const aTime = Date.parse(a.entry.timestamp);
      const bTime = Date.parse(b.entry.timestamp);
      if (Number.isNaN(aTime) && Number.isNaN(bTime)) return a.index - b.index;
      if (Number.isNaN(aTime)) return 1;
      if (Number.isNaN(bTime)) return -1;
      return bTime - aTime || a.index - b.index;
    })
    .map(({ entry }) => entry);
}

function applyLatestWaxHistoryEntry(ski, history) {
  const latest = history[0];
  if (!latest) {
    return {
      ...ski,
      wax: "—",
      waxKey: "none",
      waxState: "dry",
      waxId: null,
      waxIds: [],
      waxLabel: "—",
      waxBrand: "",
      waxSeries: "",
      waxColor: "",
      waxColors: [],
      waxTempRange: "",
      gripWaxId: null,
      gripWaxIds: [],
      gripWaxLabel: "",
      gripWaxColor: "",
      gripWaxColors: [],
      handStructureId: null,
      handStructure: "",
      baseCleaningId: null,
      baseCleaning: "",
      bindingSetting: null,
      waxNote: "",
      waxUpdatedAt: null,
      waxHistory: history,
    };
  }

  const isDryState = latest.state === "dry";
  const waxIds = isDryState
    ? []
    : Array.isArray(latest.waxIds)
      ? latest.waxIds.filter(Boolean)
      : latest.waxId
        ? [latest.waxId]
        : [];
  const gripWaxIds = isDryState
    ? []
    : Array.isArray(latest.gripWaxIds)
      ? latest.gripWaxIds.filter(Boolean)
      : latest.gripWaxId
        ? [latest.gripWaxId]
        : [];

  return {
    ...ski,
    wax: isDryState ? "—" : latest.waxLabel || latest.wax || "—",
    waxKey: isDryState ? "none" : latest.waxId || "custom",
    waxState: latest.state,
    waxId: isDryState ? null : latest.waxId || waxIds[0] || null,
    waxIds,
    waxLabel: isDryState ? "—" : latest.waxLabel || latest.wax || "—",
    waxBrand: isDryState ? "" : latest.waxBrand || "",
    waxSeries: isDryState ? "" : latest.waxSeries || "",
    waxColor: isDryState ? "" : latest.waxColor || "",
    waxColors: isDryState
      ? []
      : Array.isArray(latest.waxColors)
        ? latest.waxColors.filter(Boolean)
        : latest.waxColor
          ? [latest.waxColor]
          : [],
    waxTempRange: isDryState ? "" : latest.waxTempRange || "",
    gripWaxId: isDryState ? null : latest.gripWaxId || gripWaxIds[0] || null,
    gripWaxIds,
    gripWaxLabel: isDryState ? "" : latest.gripWaxLabel || "",
    gripWaxColor: isDryState ? "" : latest.gripWaxColor || "",
    gripWaxColors: isDryState
      ? []
      : Array.isArray(latest.gripWaxColors)
        ? latest.gripWaxColors.filter(Boolean)
        : latest.gripWaxColor
          ? [latest.gripWaxColor]
          : [],
    handStructureId: latest.handStructureId || null,
    handStructure: latest.handStructure || "",
    baseCleaningId: latest.baseCleaningId || null,
    baseCleaning: latest.baseCleaning || "",
    bindingSetting: normalizeBindingSetting(latest.bindingSetting),
    waxNote: latest.note || "",
    waxUpdatedAt: latest.timestamp || null,
    waxHistory: history,
  };
}

export function getSkiWaxHistoryEntry(skiId, entryId) {
  const ski = getSkiById(skiId);
  if (!ski || !Array.isArray(ski.waxHistory)) return null;
  const index = resolveWaxHistoryIndex(ski.waxHistory, entryId);
  return index >= 0 ? ski.waxHistory[index] : null;
}

export function updateSkiWaxHistoryEntry(skiId, entryId, updates) {
  if (!skiId || !entryId || !updates) return null;
  const currentSkis = getStoredSkis();
  const skiIndex = currentSkis.findIndex(
    (ski) => String(ski.id) === String(skiId),
  );
  if (skiIndex < 0) return null;

  const ski = currentSkis[skiIndex];
  const history = Array.isArray(ski.waxHistory) ? [...ski.waxHistory] : [];
  const entryIndex = resolveWaxHistoryIndex(history, entryId);
  if (entryIndex < 0) return null;

  history[entryIndex] = {
    ...history[entryIndex],
    ...updates,
    id: history[entryIndex].id || updates.id || `wax-log-${Date.now()}`,
  };
  const updatedSki = applyLatestWaxHistoryEntry(
    ski,
    sortWaxHistory(history).slice(0, 30),
  );
  currentSkis[skiIndex] = updatedSki;
  saveSkisToStorage(currentSkis);
  return updatedSki;
}

export function deleteSkiWaxHistoryEntry(skiId, entryId) {
  if (!skiId || !entryId) return null;
  const currentSkis = getStoredSkis();
  const skiIndex = currentSkis.findIndex(
    (ski) => String(ski.id) === String(skiId),
  );
  if (skiIndex < 0) return null;

  const ski = currentSkis[skiIndex];
  const history = Array.isArray(ski.waxHistory) ? [...ski.waxHistory] : [];
  const entryIndex = resolveWaxHistoryIndex(history, entryId);
  if (entryIndex < 0) return null;

  history.splice(entryIndex, 1);
  const updatedSki = applyLatestWaxHistoryEntry(ski, sortWaxHistory(history));
  currentSkis[skiIndex] = updatedSki;
  saveSkisToStorage(currentSkis);
  return updatedSki;
}

/**
 * Updates the wax status of a ski and appends a new entry to its waxHistory.
 * Keeps `ski.wax` synchronized for display across all views and supports multiple
 * glide and grip waxes (`waxIds`, `gripWaxIds`) while preserving single-field compatibility.
 *
 * @param {string} id
 * @param {{
 *   state: 'fresh'|'waxed'|'scraped'|'used'|'dry',
 *   waxId?: string|null,
 *   waxIds?: Array<string>,
 *   waxLabel?: string,
 *   waxBrand?: string,
 *   waxSeries?: string,
 *   waxColor?: string,
 *   waxColors?: Array<string>,
 *   waxTempRange?: string,
 *   gripWaxId?: string|null,
 *   gripWaxIds?: Array<string>,
 *   gripWaxLabel?: string,
 *   gripWaxColor?: string,
 *   gripWaxColors?: Array<string>,
 *   handStructureId?: string|null,
 *   handStructure?: string,
 *   baseCleaningId?: string|null,
 *   baseCleaning?: string,
 *   note?: string,
 *   timestamp?: string
 * }} payload
 * @returns {object|null} The updated ski object, or null if not found
 */
export function updateSkiWaxStatus(id, payload) {
  if (!id || !payload || !payload.state) return null;

  const currentSkis = getStoredSkis();
  const idx = currentSkis.findIndex((ski) => String(ski.id) === String(id));
  if (idx === -1) return null;

  const target = currentSkis[idx];
  const timestamp = payload.timestamp || new Date().toISOString();
  const isDryState = payload.state === "dry";

  let resolvedWaxIds = [];
  if (!isDryState) {
    if (Array.isArray(payload.waxIds)) {
      resolvedWaxIds = payload.waxIds.filter(Boolean);
    } else if (payload.waxId !== undefined) {
      resolvedWaxIds = payload.waxId ? [payload.waxId] : [];
    } else if (Array.isArray(target.waxIds)) {
      resolvedWaxIds = target.waxIds.filter(Boolean);
    } else if (target.waxId) {
      resolvedWaxIds = [target.waxId];
    }
  }

  const resolvedWaxId = isDryState
    ? null
    : payload.waxId !== undefined
      ? payload.waxId
      : resolvedWaxIds[0] || null;

  const resolvedWaxLabel = isDryState
    ? "—"
    : payload.waxLabel !== undefined
      ? payload.waxLabel
      : target.waxLabel || target.wax || "—";

  const resolvedWaxBrand = isDryState
    ? ""
    : payload.waxBrand !== undefined
      ? payload.waxBrand
      : target.waxBrand || "";

  const resolvedWaxSeries = isDryState
    ? ""
    : payload.waxSeries !== undefined
      ? payload.waxSeries
      : target.waxSeries || "";

  const resolvedWaxColor = isDryState
    ? ""
    : payload.waxColor !== undefined
      ? payload.waxColor
      : target.waxColor || "";

  const resolvedWaxColors = isDryState
    ? []
    : Array.isArray(payload.waxColors)
      ? payload.waxColors.filter(Boolean)
      : payload.waxColor !== undefined
        ? payload.waxColor
          ? [payload.waxColor]
          : []
        : Array.isArray(target.waxColors)
          ? target.waxColors.filter(Boolean)
          : target.waxColor
            ? [target.waxColor]
            : [];

  const resolvedWaxTempRange = isDryState
    ? ""
    : payload.waxTempRange !== undefined
      ? payload.waxTempRange
      : target.waxTempRange || "";

  let resolvedGripWaxIds = [];
  if (!isDryState) {
    if (Array.isArray(payload.gripWaxIds)) {
      resolvedGripWaxIds = payload.gripWaxIds.filter(Boolean);
    } else if (payload.gripWaxId !== undefined) {
      resolvedGripWaxIds = payload.gripWaxId ? [payload.gripWaxId] : [];
    } else if (Array.isArray(target.gripWaxIds)) {
      resolvedGripWaxIds = target.gripWaxIds.filter(Boolean);
    } else if (target.gripWaxId) {
      resolvedGripWaxIds = [target.gripWaxId];
    }
  }

  const resolvedGripWaxId = isDryState
    ? null
    : payload.gripWaxId !== undefined
      ? payload.gripWaxId
      : resolvedGripWaxIds[0] || null;

  const resolvedGripWaxLabel = isDryState
    ? ""
    : payload.gripWaxLabel !== undefined
      ? payload.gripWaxLabel
      : target.gripWaxLabel || "";

  const resolvedGripWaxColor = isDryState
    ? ""
    : payload.gripWaxColor !== undefined
      ? payload.gripWaxColor
      : target.gripWaxColor || "";

  const resolvedGripWaxColors = isDryState
    ? []
    : Array.isArray(payload.gripWaxColors)
      ? payload.gripWaxColors.filter(Boolean)
      : payload.gripWaxColor !== undefined
        ? payload.gripWaxColor
          ? [payload.gripWaxColor]
          : []
        : Array.isArray(target.gripWaxColors)
          ? target.gripWaxColors.filter(Boolean)
          : target.gripWaxColor
            ? [target.gripWaxColor]
            : [];

  const hasHandStructurePayload =
    payload.handStructureId !== undefined ||
    payload.handStructure !== undefined;
  const resolvedHandStructureId = hasHandStructurePayload
    ? payload.handStructureId
      ? String(payload.handStructureId)
      : null
    : isDryState
      ? null
      : target.handStructureId || null;

  const resolvedHandStructure = hasHandStructurePayload
    ? String(payload.handStructure || "").trim()
    : isDryState
      ? ""
      : target.handStructure || "";

  const hasBaseCleaningPayload =
    payload.baseCleaningId !== undefined || payload.baseCleaning !== undefined;
  const resolvedBaseCleaningId = hasBaseCleaningPayload
    ? payload.baseCleaningId
      ? String(payload.baseCleaningId)
      : null
    : isDryState
      ? null
      : target.baseCleaningId || null;

  const resolvedBaseCleaning = hasBaseCleaningPayload
    ? String(payload.baseCleaning || "").trim()
    : isDryState
      ? ""
      : target.baseCleaning || "";

  const historyBaseCleaningId = hasBaseCleaningPayload
    ? resolvedBaseCleaningId
    : null;
  const historyBaseCleaning = hasBaseCleaningPayload
    ? resolvedBaseCleaning
    : "";

  const resolvedNote =
    payload.note !== undefined ? String(payload.note).trim() : "";
  const resolvedBindingSetting = normalizeBindingSetting(
    payload.bindingSetting !== undefined
      ? payload.bindingSetting
      : target.bindingSetting,
  );

  const historyEntry = {
    id: `wax-log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    state: payload.state,
    waxId: resolvedWaxId,
    waxIds: resolvedWaxIds,
    waxLabel: resolvedWaxLabel,
    waxBrand: resolvedWaxBrand,
    waxSeries: resolvedWaxSeries,
    waxColor: resolvedWaxColor,
    waxColors: resolvedWaxColors,
    waxTempRange: resolvedWaxTempRange,
    gripWaxId: resolvedGripWaxId,
    gripWaxIds: resolvedGripWaxIds,
    gripWaxLabel: resolvedGripWaxLabel,
    gripWaxColor: resolvedGripWaxColor,
    gripWaxColors: resolvedGripWaxColors,
    handStructureId: resolvedHandStructureId,
    handStructure: resolvedHandStructure,
    baseCleaningId: historyBaseCleaningId,
    baseCleaning: historyBaseCleaning,
    bindingSetting: resolvedBindingSetting,
    note: resolvedNote,
    timestamp,
  };

  const existingHistory = Array.isArray(target.waxHistory)
    ? target.waxHistory
    : [];
  const nextHistory = [historyEntry, ...existingHistory].slice(0, 30);

  const updatedSki = {
    ...target,
    wax: resolvedWaxLabel,
    waxKey: resolvedWaxId || (isDryState ? "none" : target.waxKey || "custom"),
    waxState: payload.state,
    waxId: resolvedWaxId,
    waxIds: resolvedWaxIds,
    waxLabel: resolvedWaxLabel,
    waxBrand: resolvedWaxBrand,
    waxSeries: resolvedWaxSeries,
    waxColor: resolvedWaxColor,
    waxColors: resolvedWaxColors,
    waxTempRange: resolvedWaxTempRange,
    gripWaxId: resolvedGripWaxId,
    gripWaxIds: resolvedGripWaxIds,
    gripWaxLabel: resolvedGripWaxLabel,
    gripWaxColor: resolvedGripWaxColor,
    gripWaxColors: resolvedGripWaxColors,
    handStructureId: resolvedHandStructureId,
    handStructure: resolvedHandStructure,
    baseCleaningId: resolvedBaseCleaningId,
    baseCleaning: resolvedBaseCleaning,
    bindingSetting: resolvedBindingSetting,
    waxNote: resolvedNote,
    waxUpdatedAt: timestamp,
    waxHistory: nextHistory,
  };

  currentSkis[idx] = updatedSki;
  saveSkisToStorage(currentSkis);
  return updatedSki;
}
