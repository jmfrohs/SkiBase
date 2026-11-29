export const LOGBOOK_STORAGE_KEY = 'skibase_logbook';
export function getLogEntries() {
  try { const data = JSON.parse(localStorage.getItem(LOGBOOK_STORAGE_KEY) || '[]'); return Array.isArray(data) ? data : []; }
  catch { return []; }
}
function save(entries) { localStorage.setItem(LOGBOOK_STORAGE_KEY, JSON.stringify(entries)); }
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
