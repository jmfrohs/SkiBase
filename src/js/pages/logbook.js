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

import { getStoredSkis } from '../data/ski-storage.js';
import {
  getLogEntries,
  getUniqueLocations,
} from '../data/logbook-storage.js';
import { createLogbookCard } from '../components/logbook-card.js';
import { initPlanLimitLinks } from '../components/plan-limit-links.js';
import { initInfoToggle } from '../components/info-toggle.js';
import { bindMenuHover } from '../components/hover-menu.js';
import {
  SNOW_TYPE_GROUPS,
  SNOW_TYPES,
  translatePrecipitation,
  translateSnowType,
  translateTrackCondition,
} from '../data/conditions-catalog.js';
import { escapeHtml } from '../utils/dom.js';
import { t } from '../lang/lang.js';
import { attachSearchSuggestions } from '../components/search-suggestions.js';
import { buildLogbookSearchCandidates } from '../utils/search-suggestions.js';

const $ = (id) => document.getElementById(id);

let isMenuOpen = false;
let isExportSubmenuOpen = false;
let isFilterPanelOpen = false;

const logbookFilterState = {
  sessionType: 'all',
  skiId: 'all',
  category: 'all',
  snow: 'all',
  athlete: 'all',
  location: 'all',
  temp: '',
  sort: 'date',
};

function buildNewEntryHref() {
  const skiIdParam =
    logbookFilterState.skiId !== 'all'
      ? logbookFilterState.skiId
      : new URLSearchParams(window.location.search).get('skiId') || '';
  return skiIdParam
    ? `new-log-entry.html?skiId=${encodeURIComponent(String(skiIdParam))}`
    : 'new-log-entry.html';
}

function skis() {
  return getStoredSkis();
}

function skiName(s) {
  return s.model || s.name || 'Ski';
}

function getSessionTypeItems() {
  return [
    {
      value: 'all',
      label: t('logbook.allTypes'),
      pillClass: '',
      chipClass: '',
    },
    {
      value: 'training',
      label: t('logbook.training'),
      pillClass: 'bg-sky-500/10 border-sky-400/55 hover:border-sky-400/75',
      chipClass: 'bg-sky-500/20 text-sky-300 border-sky-400/50',
    },
    {
      value: 'race',
      label: t('logbook.race'),
      pillClass: 'bg-rose-500/10 border-rose-400/55 hover:border-rose-400/75',
      chipClass: 'bg-rose-500/20 text-rose-300 border-rose-400/50',
    },
    {
      value: 'test',
      label: t('logbook.test'),
      pillClass:
        'bg-violet-500/10 border-violet-400/55 hover:border-violet-400/75',
      chipClass: 'bg-violet-500/20 text-violet-300 border-violet-400/50',
    },
  ];
}

function getCategoryItems() {
  return [
    {
      value: 'all',
      label: t('logbook.allCategories'),
      pillClass: '',
      chipClass: '',
    },
    {
      value: 'skating',
      label: t('category.skating'),
      pillClass: 'bg-blue-500/10 border-blue-400/55 hover:border-blue-400/75',
      chipClass: 'bg-blue-500/20 text-blue-300 border-blue-400/50',
    },
    {
      value: 'classic',
      label: t('category.classic'),
      pillClass:
        'bg-amber-500/10 border-amber-400/55 hover:border-amber-400/75',
      chipClass: 'bg-amber-500/20 text-amber-300 border-amber-400/50',
    },
    {
      value: 'double-poling',
      label: t('category.doublePoling'),
      pillClass:
        'bg-emerald-500/10 border-emerald-400/55 hover:border-emerald-400/75',
      chipClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
    },
  ];
}

function getSortItems() {
  return [
    { value: 'date', label: t('logbook.newestFirst') },
    { value: 'rating', label: t('logbook.bestRating') },
  ];
}

function getSelectableSkiItems(entries) {
  const map = new Map();
  skis().forEach((s) => {
    const id = String(s.id);
    const label = [s.brand, skiName(s)].filter(Boolean).join(' ') || skiName(s);
    map.set(id, {
      id,
      label,
      color: s.color || '',
    });
  });
  entries.forEach((e) => {
    if (e.skiId == null) return;
    const id = String(e.skiId);
    if (!map.has(id)) {
      const label =
        [e.skiBrand, e.skiModel || e.skiName].filter(Boolean).join(' ') ||
        t('logbook.deletedSki');
      map.set(id, {
        id,
        label,
        color: e.skiColor || '',
      });
    }
  });
  return [...map.values()];
}

function getAvailableAthletes(entries) {
  const seen = new Set();
  const list = [];
  entries.forEach((e) => {
    const name = String(e.athleteName || '').trim();
    if (name && !seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase());
      list.push(name);
    }
  });
  skis().forEach((s) => {
    const name = String(s.athleteName || s.athlete || '').trim();
    if (name && !seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase());
      list.push(name);
    }
  });
  return list.sort((a, b) => a.localeCompare(b));
}

function getActiveFilterCount() {
  return (
    (logbookFilterState.sessionType !== 'all' ? 1 : 0) +
    (logbookFilterState.skiId !== 'all' ? 1 : 0) +
    (logbookFilterState.category !== 'all' ? 1 : 0) +
    (logbookFilterState.snow !== 'all' ? 1 : 0) +
    (logbookFilterState.athlete !== 'all' ? 1 : 0) +
    (logbookFilterState.location !== 'all' ? 1 : 0) +
    (logbookFilterState.temp.trim() !== '' ? 1 : 0) +
    (logbookFilterState.sort !== 'date' ? 1 : 0)
  );
}

export function resetAllLogbookFilters() {
  logbookFilterState.sessionType = 'all';
  logbookFilterState.skiId = 'all';
  logbookFilterState.category = 'all';
  logbookFilterState.snow = 'all';
  logbookFilterState.athlete = 'all';
  logbookFilterState.location = 'all';
  logbookFilterState.temp = '';
  logbookFilterState.sort = 'date';

  [
    'typeFilter',
    'skiFilter',
    'categoryFilter',
    'snowFilter',
    'athleteFilter',
    'locationFilter',
  ].forEach((id) => {
    const el = $(id);
    if (el) el.value = 'all';
  });
  const tempInput = $('tempFilter');
  if (tempInput) tempInput.value = '';
  const sortSelect = $('sortFilter');
  if (sortSelect) sortSelect.value = 'date';
}

function setExportSubmenuOpen(open) {
  isExportSubmenuOpen = Boolean(open);
  const optionsEl = $('menuExportOptions');
  const exportBtn = $('menuExportSkiBtn');
  const chevronEl = $('menuExportChevron');

  if (optionsEl) {
    optionsEl.classList.toggle('hidden', !isExportSubmenuOpen);
  }
  if (exportBtn) {
    exportBtn.setAttribute('aria-expanded', String(isExportSubmenuOpen));
    exportBtn.classList.toggle('bg-white/5', isExportSubmenuOpen);
  }
  if (chevronEl) {
    chevronEl.classList.toggle('rotate-180', isExportSubmenuOpen);
  }
}

function setMenuOpen(open) {
  isMenuOpen = Boolean(open);
  const menuEl = $('headerDropdownMenu');
  const openMenuBtn = $('openMenuBtn');

  if (!isMenuOpen) {
    setExportSubmenuOpen(false);
  }
  if (menuEl) {
    menuEl.classList.toggle('hidden', !isMenuOpen);
  }
  if (openMenuBtn) {
    openMenuBtn.setAttribute('aria-expanded', String(isMenuOpen));
    openMenuBtn.classList.toggle('border-violet-300', isMenuOpen);
    openMenuBtn.classList.toggle('border-violet-400/50', !isMenuOpen);
  }
}

function syncHeaderActionButtons() {
  const newEntryBtn = $('newEntryBtn');
  const resetFiltersBtn = $('resetFiltersBtn');
  const openMenuBtn = $('openMenuBtn');
  const finishFilterModeBtn = $('finishFilterModeBtn');

  if (newEntryBtn) {
    newEntryBtn.classList.toggle('hidden', isFilterPanelOpen);
  }
  if (resetFiltersBtn) {
    resetFiltersBtn.classList.toggle('hidden', !isFilterPanelOpen);
  }
  if (openMenuBtn) {
    openMenuBtn.classList.toggle('hidden', isFilterPanelOpen);
  }
  if (finishFilterModeBtn) {
    finishFilterModeBtn.classList.toggle('hidden', !isFilterPanelOpen);
  }
}

export function setLogbookFilterPanelOpen(open) {
  isFilterPanelOpen = Boolean(open);
  const drawerEl = $('skiFilterDrawer');
  const menuFilterSkiBtn = $('menuFilterSkiBtn');

  if (menuFilterSkiBtn) {
    menuFilterSkiBtn.classList.toggle('bg-emerald-500/10', isFilterPanelOpen);
  }

  syncHeaderActionButtons();

  if (drawerEl) {
    drawerEl.classList.toggle('is-open', isFilterPanelOpen);
  }

  render();
}

function syncFilterDrawerUI(entries) {
  const activeCount = getActiveFilterCount();
  const menuDot = $('activeFilterMenuDot');
  const menuCountBadge = $('menuFilterCountBadge');
  const resetFiltersBtn = $('resetFiltersBtn');

  if (menuDot) {
    menuDot.textContent = String(activeCount);
    menuDot.classList.toggle('hidden', activeCount === 0);
  }
  if (menuCountBadge) {
    menuCountBadge.textContent = String(activeCount);
    menuCountBadge.classList.toggle('hidden', activeCount === 0);
  }
  if (resetFiltersBtn) {
    resetFiltersBtn.disabled = activeCount === 0;
  }

  const optClass = 'bg-[#1a2026] text-off-white';

  // 1. Einsatzart
  const typeSelect = $('typeFilter');
  if (typeSelect) {
    typeSelect.innerHTML = getSessionTypeItems()
      .map(
        (item) =>
          `<option value="${escapeHtml(item.value)}" class="${optClass}">${escapeHtml(item.label)}</option>`
      )
      .join('');
    typeSelect.value = logbookFilterState.sessionType || 'all';
  }

  // 2. Ski
  const skiSelect = $('skiFilter');
  if (skiSelect) {
    const skiItems = getSelectableSkiItems(entries);
    const activeSkiId = String(logbookFilterState.skiId || 'all');
    if (
      activeSkiId !== 'all' &&
      !skiItems.some((s) => String(s.id) === activeSkiId)
    ) {
      skiItems.push({
        id: activeSkiId,
        label: t('logbook.deletedSki'),
        color: '',
      });
    }
    skiSelect.innerHTML =
      `<option value="all" class="${optClass}">${escapeHtml(t('logbook.allSkis'))}</option>` +
      skiItems
        .map(
          (s) =>
            `<option value="${escapeHtml(s.id)}" class="${optClass}">${escapeHtml(s.label)}</option>`
        )
        .join('');
    skiSelect.value = activeSkiId;
  }

  // 3. Kategorie
  const categorySelect = $('categoryFilter');
  if (categorySelect) {
    categorySelect.innerHTML = getCategoryItems()
      .map(
        (item) =>
          `<option value="${escapeHtml(item.value)}" class="${optClass}">${escapeHtml(item.label)}</option>`
      )
      .join('');
    categorySelect.value = logbookFilterState.category || 'all';
  }

  // 4. Schneeart
  const snowSelect = $('snowFilter');
  if (snowSelect) {
    let snowHtml = `<option value="all" class="${optClass}">${escapeHtml(t('logbook.allSnow'))}</option>`;
    SNOW_TYPE_GROUPS.forEach((group) => {
      snowHtml += `<optgroup label="── ${escapeHtml(t(group.groupKey))} ──" class="${optClass} font-semibold text-light-blue-info">`;
      group.items.forEach((item) => {
        snowHtml += `<option value="${escapeHtml(item.value)}" class="${optClass} font-normal">${escapeHtml(t(item.i18nKey))}</option>`;
      });
      snowHtml += `</optgroup>`;
    });
    const knownSnowValues = new Set(SNOW_TYPES.map((item) => item.value));
    const extraSnowValues = new Set();
    entries.forEach((e) => {
      (e.conditions?.snowTypes || []).forEach((st) => {
        if (st && !knownSnowValues.has(st)) extraSnowValues.add(st);
      });
    });
    if (
      logbookFilterState.snow !== 'all' &&
      !knownSnowValues.has(logbookFilterState.snow)
    ) {
      extraSnowValues.add(logbookFilterState.snow);
    }
    extraSnowValues.forEach((st) => {
      snowHtml += `<option value="${escapeHtml(st)}" class="${optClass}">${escapeHtml(st)}</option>`;
    });
    snowSelect.innerHTML = snowHtml;
    snowSelect.value = logbookFilterState.snow || 'all';
  }

  // 5. Athlet
  const athleteSelect = $('athleteFilter');
  if (athleteSelect) {
    const athletes = getAvailableAthletes(entries);
    if (
      logbookFilterState.athlete !== 'all' &&
      !athletes.includes(logbookFilterState.athlete)
    ) {
      athletes.push(logbookFilterState.athlete);
    }
    athleteSelect.innerHTML =
      `<option value="all" class="${optClass}">${escapeHtml(t('logbook.allAthletes'))}</option>` +
      athletes
        .map(
          (athlete) =>
            `<option value="${escapeHtml(athlete)}" class="${optClass}">${escapeHtml(athlete)}</option>`
        )
        .join('');
    athleteSelect.value = logbookFilterState.athlete || 'all';
  }

  // 6. Ort
  const locationSelect = $('locationFilter');
  if (locationSelect) {
    const locations = getUniqueLocations();
    if (
      logbookFilterState.location !== 'all' &&
      !locations.includes(logbookFilterState.location)
    ) {
      locations.push(logbookFilterState.location);
    }
    locationSelect.innerHTML =
      `<option value="all" class="${optClass}">${escapeHtml(t('logbook.allLocations'))}</option>` +
      locations
        .map(
          (loc) =>
            `<option value="${escapeHtml(loc)}" class="${optClass}">${escapeHtml(loc)}</option>`
        )
        .join('');
    locationSelect.value = logbookFilterState.location || 'all';
  }

  // 7. Zieltemperatur (±2 °C)
  const tempInput = $('tempFilter');
  if (tempInput && document.activeElement !== tempInput) {
    tempInput.value = logbookFilterState.temp;
  }

  // 8. Sortierung
  const sortSelect = $('sortFilter');
  if (sortSelect) {
    sortSelect.innerHTML = getSortItems()
      .map(
        (item) =>
          `<option value="${escapeHtml(item.value)}" class="${optClass}">${escapeHtml(item.label)}</option>`
      )
      .join('');
    sortSelect.value = logbookFilterState.sort || 'date';
  }
}

function renderActiveFiltersBar(entries) {
  const bar = $('activeFiltersBar');
  if (!bar) return;

  const activeCount = getActiveFilterCount();
  if (isFilterPanelOpen || activeCount === 0) {
    bar.innerHTML = '';
    bar.classList.add('hidden');
    return;
  }

  bar.classList.remove('hidden');

  const pills = [];
  const defaultColorClass = 'bg-primary/20 text-blue-200 border-primary/45';

  if (logbookFilterState.sessionType !== 'all') {
    const item = getSessionTypeItems().find(
      (s) => s.value === logbookFilterState.sessionType
    );
    if (item) {
      pills.push({
        kind: 'sessionType',
        label: item.label,
        colorClass: item.chipClass || defaultColorClass,
      });
    }
  }

  if (logbookFilterState.skiId !== 'all') {
    const skiItem = getSelectableSkiItems(entries).find(
      (s) => String(s.id) === String(logbookFilterState.skiId)
    );
    pills.push({
      kind: 'skiId',
      label: t('logbook.chipSki', {
        value: skiItem ? skiItem.label : logbookFilterState.skiId,
      }),
      colorClass: defaultColorClass,
    });
  }

  if (logbookFilterState.category !== 'all') {
    const catItem = getCategoryItems().find(
      (c) => c.value === logbookFilterState.category
    );
    if (catItem) {
      pills.push({
        kind: 'category',
        label: catItem.label,
        colorClass: catItem.chipClass || defaultColorClass,
      });
    }
  }

  if (logbookFilterState.snow !== 'all') {
    pills.push({
      kind: 'snow',
      label: t('logbook.chipSnow', {
        value: translateSnowType(logbookFilterState.snow),
      }),
      colorClass: defaultColorClass,
    });
  }

  if (logbookFilterState.athlete !== 'all') {
    pills.push({
      kind: 'athlete',
      label: t('logbook.chipAthlete', { value: logbookFilterState.athlete }),
      colorClass: defaultColorClass,
    });
  }

  if (logbookFilterState.location !== 'all') {
    pills.push({
      kind: 'location',
      label: t('logbook.chipLocation', { value: logbookFilterState.location }),
      colorClass: defaultColorClass,
    });
  }

  if (logbookFilterState.temp.trim() !== '') {
    pills.push({
      kind: 'temp',
      label: t('logbook.chipTemp', { value: logbookFilterState.temp.trim() }),
      colorClass: defaultColorClass,
    });
  }

  if (logbookFilterState.sort !== 'date') {
    const sortItem = getSortItems().find(
      (s) => s.value === logbookFilterState.sort
    );
    if (sortItem) {
      pills.push({
        kind: 'sort',
        label: t('logbook.chipSort', { value: sortItem.label }),
        colorClass: defaultColorClass,
      });
    }
  }

  let html = pills
    .map(
      (pill) => `
      <button
        type="button"
        data-remove-filter="${escapeHtml(pill.kind)}"
        aria-label="${escapeHtml(t('filter.removeFilter', { label: pill.label }))}"
        class="shrink-0 inline-flex items-center gap-1.5 pl-3 pr-2 py-1 rounded-full text-xs font-semibold border transition-all active:scale-95 ${pill.colorClass}"
      >
        <span>${escapeHtml(pill.label)}</span>
        <span class="material-symbols-outlined text-[14px] opacity-80">close</span>
      </button>
    `
    )
    .join('');

  if (pills.length > 1) {
    html += `
      <button
        type="button"
        data-clear-all-filters
        class="shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold text-off-white/60 hover:text-off-white bg-off-white/5 border border-subtle transition-all active:scale-95"
      >
        ${escapeHtml(t('filter.reset'))}
      </button>
    `;
  }

  bar.innerHTML = html;
}

function getEntryCreatedTimestamp(entry) {
  if (entry?.createdAt) {
    const parsed = Date.parse(entry.createdAt);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const idMatch = /^log-(\d+)-/.exec(String(entry?.id || ''));
  if (idMatch) {
    return Number(idMatch[1]);
  }
  return 0;
}

function compareLogEntriesByNewest(a, b, indexMap) {
  const dateA = String(a?.date || '');
  const dateB = String(b?.date || '');
  if (dateA !== dateB) {
    return dateB.localeCompare(dateA);
  }

  const timeA = String(a?.time || '').trim();
  const timeB = String(b?.time || '').trim();
  if (timeA && timeB && timeA !== timeB) {
    return timeB.localeCompare(timeA);
  }

  const createdDiff = getEntryCreatedTimestamp(b) - getEntryCreatedTimestamp(a);
  if (createdDiff !== 0) {
    return createdDiff;
  }

  if (indexMap) {
    return (indexMap.get(b) ?? 0) - (indexMap.get(a) ?? 0);
  }
  return 0;
}

function render() {
  const list = $('entryList');
  if (!list) return;

  const allEntries = getLogEntries();
  const entryIndexMap = new Map(allEntries.map((entry, idx) => [entry, idx]));
  const q = ($('searchInput')?.value || '').trim().toLowerCase();
  const {
    sessionType,
    skiId,
    category,
    snow,
    athlete,
    location,
    temp,
    sort,
  } = logbookFilterState;
  const trimmedTemp = temp.trim();
  const hasTargetTemp = trimmedTemp !== '' && !Number.isNaN(Number(trimmedTemp));
  const targetTempNum = Number(trimmedTemp);

  const rows = allEntries.filter((e) => {
    const snowList = e.conditions?.snowTypes || [];
    const hay = [
      e.location,
      e.skiBrand,
      e.skiModel,
      e.skiName,
      e.skiSerial,
      e.athleteName,
      e.wax?.glideWaxLabel,
      e.wax?.gripWaxLabel,
      e.conditions?.precipitation,
      translatePrecipitation(e.conditions?.precipitation),
      e.conditions?.trackCondition,
      translateTrackCondition(e.conditions?.trackCondition),
      e.conditions?.conditionNote,
      e.notes,
      snowList.join(' '),
      snowList.map((st) => translateSnowType(st)).join(' '),
    ]
      .join(' ')
      .toLowerCase();

    const matchesTemp =
      !hasTargetTemp ||
      (e.conditions?.snowTemp !== null &&
        e.conditions?.snowTemp !== undefined &&
        e.conditions?.snowTemp !== '' &&
        Math.abs(Number(e.conditions.snowTemp) - targetTempNum) <= 2);

    return (
      (!q || hay.includes(q)) &&
      (sessionType === 'all' || e.sessionType === sessionType) &&
      (skiId === 'all' || String(e.skiId) === String(skiId)) &&
      (category === 'all' || e.skiCategory === category) &&
      (snow === 'all' || e.conditions?.snowTypes?.includes(snow)) &&
      (athlete === 'all' || (e.athleteName || '') === athlete) &&
      (location === 'all' || (e.location || '') === location) &&
      matchesTemp
    );
  });

  rows.sort((a, b) => {
    if (sort === 'rating') {
      const ratingDiff =
        (Number(b.performance?.glideRating) || 0) -
        (Number(a.performance?.glideRating) || 0);
      if (ratingDiff !== 0) return ratingDiff;
    }
    return compareLogEntriesByNewest(a, b, entryIndexMap);
  });

  syncFilterDrawerUI(allEntries, rows.length);
  renderActiveFiltersBar(allEntries);

  const newEntryHref = buildNewEntryHref();
  const newEntryBtn = $('newEntryBtn');
  if (newEntryBtn) {
    newEntryBtn.setAttribute('href', newEntryHref);
  }

  list.innerHTML = '';

  if (allEntries.length === 0) {
    list.innerHTML = `
      <div class="flex flex-col items-center justify-center text-center py-14 px-4 space-y-3 text-white/50">
        <span class="material-symbols-outlined text-5xl">menu_book</span>
        <div class="space-y-1">
          <p class="font-semibold text-off-white/80">${escapeHtml(t('logbook.noEntries'))}</p>
          <p class="text-sm">${escapeHtml(t('logbook.emptyHint'))}</p>
        </div>
        <a
          href="${escapeHtml(newEntryHref)}"
          data-plan-limit="log"
          class="mt-2 inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-primary text-white text-xs font-bold shadow-lg shadow-primary/25 active:scale-95 transition-all"
        >
          <span class="material-symbols-outlined text-[18px]">add</span>
          <span>${escapeHtml(t('logbook.addFirstEntry'))}</span>
        </a>
      </div>
    `;
    return;
  }

  if (!rows.length) {
    list.innerHTML = `
      <div class="flex flex-col items-center justify-center py-14 px-4 text-center space-y-2">
        <span class="material-symbols-outlined text-[32px] text-off-white/30">filter_alt_off</span>
        <p class="text-xs text-off-white/50">${escapeHtml(t('logbook.noEntries'))}</p>
      </div>
    `;
    return;
  }

  rows.forEach((e) => list.appendChild(createLogbookCard(e, openDetails)));
}

function openDetails(entry) {
  if (!entry || entry.id == null) return;
  window.location.href = `log-detail.html?id=${encodeURIComponent(String(entry.id))}`;
}

function exportData(format = 'csv') {
  const rawEntries = getLogEntries();
  const entryIndexMap = new Map(rawEntries.map((entry, idx) => [entry, idx]));
  const entries = [...rawEntries].sort((a, b) =>
    compareLogEntriesByNewest(a, b, entryIndexMap)
  );
  let content;
  let mime;
  let name;
  if (format.toLowerCase() === 'json') {
    content = JSON.stringify(entries, null, 2);
    mime = 'application/json';
    name = 'skibase-logbuch.json';
  } else {
    const cols = [
      'date',
      'time',
      'sessionType',
      'location',
      'skiName',
      'skiSerial',
      'skiGrind',
      'athleteName',
      'glideWaxLabel',
      'gripWaxLabel',
      'snowTemp',
      'airTemp',
      'precipitation',
      'snowTypes',
      'trackCondition',
      'glideRating',
      'gripRating',
      'distanceKm',
      'conditionNote',
      'notes',
    ];
    const val = (e, k) =>
      k === 'glideWaxLabel'
        ? e.wax?.glideWaxLabel
        : k === 'gripWaxLabel'
          ? e.wax?.gripWaxLabel
          : k === 'snowTemp'
            ? e.conditions?.snowTemp
            : k === 'airTemp'
              ? e.conditions?.airTemp
              : k === 'precipitation'
                ? e.conditions?.precipitation
                : k === 'snowTypes'
                  ? (e.conditions?.snowTypes || []).join('|')
                  : k === 'trackCondition'
                    ? e.conditions?.trackCondition
                    : k === 'glideRating'
                      ? e.performance?.glideRating
                      : k === 'gripRating'
                        ? e.performance?.gripRating
                        : k === 'distanceKm'
                          ? e.performance?.distanceKm
                          : k === 'conditionNote'
                            ? e.conditions?.conditionNote
                            : e[k];
    content = [
      cols.join(','),
      ...entries.map((e) =>
        cols
          .map((k) => `"${String(val(e, k) ?? '').replaceAll('"', '""')}"`)
          .join(',')
      ),
    ].join('\n');
    mime = 'text/csv';
    name = 'skibase-logbuch.csv';
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: mime }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

function initFilterAndMenuListeners() {
  const headerMenuContainer = $('headerMenuContainer');
  const openMenuBtn = $('openMenuBtn');
  const menuEl = $('headerDropdownMenu');
  const menuFilterSkiBtn = $('menuFilterSkiBtn');
  const menuExportSkiBtn = $('menuExportSkiBtn');
  const finishFilterModeBtn = $('finishFilterModeBtn');
  const resetFiltersBtn = $('resetFiltersBtn');
  const exportCsvBtn = $('exportCsvBtn');
  const exportJsonBtn = $('exportJsonBtn');

  const typeSelect = $('typeFilter');
  const skiSelect = $('skiFilter');
  const categorySelect = $('categoryFilter');
  const snowSelect = $('snowFilter');
  const athleteSelect = $('athleteFilter');
  const locationSelect = $('locationFilter');
  const tempInput = $('tempFilter');
  const sortSelect = $('sortFilter');
  const activeFiltersBar = $('activeFiltersBar');

  initInfoToggle();

  const hoverMenu = bindMenuHover({
    container: headerMenuContainer,
    button: openMenuBtn,
    menu: menuEl,
    isOpen: () => isMenuOpen,
    setOpen: setMenuOpen,
  });

  if (openMenuBtn) {
    openMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (hoverMenu.shouldIgnoreClick()) return;
      setMenuOpen(!isMenuOpen);
    });
  }

  if (menuFilterSkiBtn) {
    menuFilterSkiBtn.addEventListener('click', () => {
      setMenuOpen(false);
      setLogbookFilterPanelOpen(!isFilterPanelOpen);
    });
  }

  if (menuExportSkiBtn) {
    menuExportSkiBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setExportSubmenuOpen(!isExportSubmenuOpen);
    });
  }

  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', () => {
      exportData('csv');
      setMenuOpen(false);
    });
  }

  if (exportJsonBtn) {
    exportJsonBtn.addEventListener('click', () => {
      exportData('json');
      setMenuOpen(false);
    });
  }

  if (finishFilterModeBtn) {
    finishFilterModeBtn.addEventListener('click', () => {
      setLogbookFilterPanelOpen(false);
    });
  }

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      resetAllLogbookFilters();
      render();
    });
  }

  if (typeSelect) {
    typeSelect.addEventListener('change', () => {
      logbookFilterState.sessionType = typeSelect.value || 'all';
      render();
    });
  }

  if (skiSelect) {
    skiSelect.addEventListener('change', () => {
      logbookFilterState.skiId = skiSelect.value || 'all';
      render();
    });
  }

  if (categorySelect) {
    categorySelect.addEventListener('change', () => {
      logbookFilterState.category = categorySelect.value || 'all';
      render();
    });
  }

  if (snowSelect) {
    snowSelect.addEventListener('change', () => {
      logbookFilterState.snow = snowSelect.value || 'all';
      render();
    });
  }

  if (athleteSelect) {
    athleteSelect.addEventListener('change', () => {
      logbookFilterState.athlete = athleteSelect.value || 'all';
      render();
    });
  }

  if (locationSelect) {
    locationSelect.addEventListener('change', () => {
      logbookFilterState.location = locationSelect.value || 'all';
      render();
    });
  }

  if (tempInput) {
    tempInput.addEventListener('input', () => {
      logbookFilterState.temp = tempInput.value;
      render();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      logbookFilterState.sort = sortSelect.value || 'date';
      render();
    });
  }

  if (activeFiltersBar) {
    activeFiltersBar.addEventListener('click', (e) => {
      if (e.target.closest('[data-clear-all-filters]')) {
        resetAllLogbookFilters();
        render();
        return;
      }
      const removeBtn = e.target.closest('[data-remove-filter]');
      if (!removeBtn) return;
      const kind = removeBtn.getAttribute('data-remove-filter');
      if (kind === 'sessionType') logbookFilterState.sessionType = 'all';
      else if (kind === 'skiId') logbookFilterState.skiId = 'all';
      else if (kind === 'category') logbookFilterState.category = 'all';
      else if (kind === 'snow') logbookFilterState.snow = 'all';
      else if (kind === 'athlete') logbookFilterState.athlete = 'all';
      else if (kind === 'location') logbookFilterState.location = 'all';
      else if (kind === 'temp') {
        logbookFilterState.temp = '';
        if (tempInput) tempInput.value = '';
      } else if (kind === 'sort') {
        logbookFilterState.sort = 'date';
      }
      render();
    });
  }

  document.addEventListener('click', (e) => {
    if (
      isMenuOpen &&
      headerMenuContainer &&
      !headerMenuContainer.contains(e.target)
    ) {
      setMenuOpen(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (isMenuOpen) {
        setMenuOpen(false);
      } else if (isFilterPanelOpen) {
        setLogbookFilterPanelOpen(false);
      }
    }
  });
}

export function initLogbookPage() {
  initPlanLimitLinks();
  const params = new URLSearchParams(location.search);
  const directEntryId = params.get('entryId') || params.get('id') || '';
  if (directEntryId) {
    window.location.replace(
      `log-detail.html?id=${encodeURIComponent(directEntryId)}`
    );
    return;
  }
  if (params.get('new') === '1') {
    const skiId = params.get('skiId') || '';
    window.location.replace(
      skiId
        ? `new-log-entry.html?skiId=${encodeURIComponent(skiId)}`
        : 'new-log-entry.html'
    );
    return;
  }

  initFilterAndMenuListeners();

  const searchInputEl = $('searchInput');
  searchInputEl?.addEventListener('input', render);

  attachSearchSuggestions({
    inputEl: searchInputEl,
    containerEl: $('searchSuggestions'),
    getCandidates: () =>
      buildLogbookSearchCandidates(getLogEntries(), {
        translateSnowType,
        translateTrackCondition,
        translatePrecipitation,
        translateSessionType: (sessionType) => {
          if (sessionType === 'race') return t('logbook.race');
          if (sessionType === 'test') return t('logbook.test');
          return t('logbook.training');
        },
        labels: {
          location: t('search.categoryLocation'),
          ski: t('search.categorySki'),
          brand: t('search.categoryBrand'),
          model: t('search.categoryModel'),
          wax: t('search.categoryWax'),
          athlete: t('search.categoryAthlete'),
          snow: t('search.categorySnow'),
          conditions: t('search.categoryConditions'),
          session: t('search.categorySession'),
        },
      }),
    onSelect: () => {
      render();
    },
    getStrings: () => ({
      didYouMean: t('search.didYouMean'),
    }),
  });

  window.addEventListener('skibase:languagechange', () => {
    render();
  });
  window.addEventListener('skibase:shared-updated', render);

  render();
}
