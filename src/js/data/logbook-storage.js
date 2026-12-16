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

import { initializeDataSync, notifyDataChanged } from './account-sync.js';

export const LOGBOOK_STORAGE_KEY = 'skibase_logbook';

if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
  await initializeDataSync();
}

export function getLogEntries() {
  try { const data = JSON.parse(localStorage.getItem(LOGBOOK_STORAGE_KEY) || '[]'); return Array.isArray(data) ? data : []; }
  catch { return []; }
}
function save(entries) {
  const previous = getLogEntries();
  const previousById = new Map(previous.map((entry) => [String(entry.id), entry]));
  const now = new Date().toISOString();
  const updatedEntries = entries.map((entry) => {
    const old = previousById.get(String(entry.id));
    const { updatedAt: oldUpdatedAt, ...oldFields } = old || {};
    const { updatedAt, ...newFields } = entry;
    const changed = !old || JSON.stringify(oldFields) !== JSON.stringify(newFields);
    const savedUpdatedAt = changed ? now : updatedAt || oldUpdatedAt;
    return {
      ...entry,
      ...(savedUpdatedAt ? { updatedAt: savedUpdatedAt } : {}),
    };
  });
  const currentIds = new Set(updatedEntries.map((entry) => String(entry.id)));
  const deletedIds = previous
    .filter((entry) => !currentIds.has(String(entry.id)))
    .map((entry) => String(entry.id));
  localStorage.setItem(LOGBOOK_STORAGE_KEY, JSON.stringify(updatedEntries));
  notifyDataChanged('logbook', deletedIds);
}
export function getLogEntryById(id) { return getLogEntries().find((entry) => String(entry.id) === String(id)) || null; }
export function addLogEntry(entry) {
  const now = new Date();
  const saved = { id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, createdAt: now.toISOString(), date: now.toISOString().slice(0, 10), time: '', sessionType: 'training', location: '', conditions: { snowTypes: [] }, performance: {}, ...entry };
  const entries = getLogEntries(); entries.push(saved); save(entries); return saved;
}
export function updateLogEntry(id, patch) { const entries = getLogEntries(); const index = entries.findIndex((entry) => String(entry.id) === String(id)); if (index < 0) return null; entries[index] = { ...entries[index], ...patch, conditions: { ...entries[index].conditions, ...patch.conditions }, performance: { ...entries[index].performance, ...patch.performance } }; save(entries); return entries[index]; }
export function deleteLogEntry(id) { const entries = getLogEntries().filter((entry) => String(entry.id) !== String(id)); save(entries); return entries; }
export function getLogStatsForSki(skiId) { const entries = getLogEntries().filter((entry) => String(entry.skiId) === String(skiId)); const ratings = entries.map((entry) => Number(entry.performance?.glideRating)).filter((rating) => rating > 0); return { totalKm: entries.reduce((sum, entry) => sum + (Number(entry.performance?.distanceKm) || 0), 0), sessionCount: entries.length, averageGlideRating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null }; }
export function getUniqueLocations() { return [...new Set(getLogEntries().map((entry) => String(entry.location || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b)); }
