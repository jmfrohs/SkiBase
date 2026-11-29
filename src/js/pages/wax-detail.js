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

import {
  getStoredSkis,
  getSkiById,
  updateSkiWaxStatus,
} from '../data/ski-storage.js';
import {
  WAX_CATALOG,
  getWaxById,
  formatWaxLabel,
  getSeriesForBrand,
} from '../data/wax-catalog.js';
import {
  getWaxStateVisuals,
  resolveSkiWaxSummary,
} from '../components/wax-ski-card.js';
import {
  formatWaxDateTime,
  formatRelativeWaxAge,
  toLocalDatetimeInputValue,
  parseDatetimeInputToIso,
} from '../utils/wax-time.js';
import { escapeHtml } from '../utils/dom.js';
import { normalizeHexColor } from '../utils/colors.js';
import { t } from '../lang/lang.js';

const GRIND_I18N_KEYS = {
  'C1-1': 'grind.c1_1',
  UN1: 'grind.un1',
  K2: 'grind.k2',
  AM6: 'grind.am6',
};

/**
 * Parses a valid hex color into normalized hex and RGB string.
 * @param {string|null|undefined} rawColor
 * @returns {{ hex: string, rgb: string } | null}
 */
function parseSkiColor(rawColor) {
  const hex = normalizeHexColor(rawColor);
  if (!hex) return null;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return {
    hex,
    rgb: `${r}, ${g}, ${b}`,
  };
}

let activeDetailSkiId = null;

// Picker state
let pickerSkiId = null;
let pickerTargetState = 'fresh';
let pickerBrandFilter = 'all';
let pickerSeriesFilter = 'all';
let pickerSelectedWaxId = 'swix-ps6';

/**
 * Checks whether a ski already has a meaningful recorded wax (catalog or custom).
 * @param {object} ski
 * @returns {boolean}
 */
function hasRecordedWax(ski) {
  if (!ski) return false;
  if (ski.waxId) return true;
  if (ski.waxState && ski.waxLabel && ski.waxLabel !== '—') return true;
  return false;
}

/**
 * Applies a quick status transition on the active ski.
 * If the target state requires a wax and none is recorded yet, opens the Wax Picker instead.
 * @param {string} skiId
 * @param {'fresh'|'waxed'|'scraped'|'used'|'dry'} nextState
 */
function handleQuickStatusTransition(skiId, nextState) {
  const ski = getSkiById(skiId);
  if (!ski) return;

  if (nextState !== 'dry' && !hasRecordedWax(ski)) {
    openWaxPickerModal(skiId, nextState);
    return;
  }

  updateSkiWaxStatus(skiId, {
    state: nextState,
    note: '',
    timestamp: new Date().toISOString(),
  });

  renderWaxDetail(skiId);
}

/**
 * Populates the Wax Status Detail page for a given ski ID.
 * @param {string|null} skiId
 */
export function renderWaxDetail(skiId) {
  const ski = skiId ? getSkiById(skiId) : null;
  const contentEl = document.getElementById('waxDetailContent');
  const emptyEl = document.getElementById('waxDetailEmptyState');
  const footerEl = document.getElementById('waxDetailFooter');

  if (!ski) {
    activeDetailSkiId = null;
    if (contentEl) contentEl.classList.add('hidden');
    if (footerEl) footerEl.classList.add('hidden');
    if (emptyEl) emptyEl.classList.remove('hidden');
    return;
  }

  activeDetailSkiId = ski.id;
  if (contentEl) contentEl.classList.remove('hidden');
  if (footerEl) footerEl.classList.remove('hidden');
  if (emptyEl) emptyEl.classList.add('hidden');

  const skiSectionEl = document.getElementById('waxDetailSkiSection');
  const skiCategoryBadgeEl = document.getElementById(
    'waxDetailSkiCategoryBadge'
  );
  const skiBrandEl = document.getElementById('waxDetailSkiBrand');
  const skiModelEl = document.getElementById('waxDetailSkiModel');
  const skiGrindEl = document.getElementById('waxDetailSkiGrind');
  const skiSerialEl = document.getElementById('waxDetailSkiSerial');
  const skiAthleteEl = document.getElementById('waxDetailSkiAthlete');
  const skiNotesRowEl = document.getElementById('waxDetailSkiNotesRow');
  const skiNotesTextEl = document.getElementById('waxDetailSkiNotesText');

  const badgeContainer = document.getElementById('waxDetailStatusBadge');
  const descEl = document.getElementById('waxDetailStatusDesc');
  const waxEl = document.getElementById('waxDetailCurrentWax');
  const gripRowEl = document.getElementById('waxDetailGripRow');
  const gripEl = document.getElementById('waxDetailCurrentGrip');
  const relAgeEl = document.getElementById('waxDetailRelativeAge');
  const dateTimeEl = document.getElementById('waxDetailDateTime');
  const noteRowEl = document.getElementById('waxDetailNoteRow');
  const noteTextEl = document.getElementById('waxDetailNoteText');
  const quickContainer = document.getElementById('waxQuickActionsContainer');
  const historyCountEl = document.getElementById('waxHistoryCount');
  const historyListEl = document.getElementById('waxHistoryList');

  if (skiSectionEl) {
    const parsedColor = parseSkiColor(ski.color);
    if (parsedColor) {
      skiSectionEl.className =
        'ski-card--colored rounded-[28px] border p-5 space-y-3 shadow-xl';
      skiSectionEl.style.setProperty('--ski-rgb', parsedColor.rgb);
      skiSectionEl.style.setProperty('--ski-hex', parsedColor.hex);
    } else {
      skiSectionEl.className =
        'bg-card-dark rounded-[28px] border border-subtle p-5 space-y-3 shadow-xl';
      skiSectionEl.style.removeProperty('--ski-rgb');
      skiSectionEl.style.removeProperty('--ski-hex');
    }
  }

  let categoryLabel = t('category.skating');
  let categoryBadgeClass =
    'bg-blue-500/20 text-blue-400 border border-blue-500/30';
  if (ski.type === 'classic') {
    categoryLabel = t('category.classic');
    categoryBadgeClass =
      'bg-amber-500/20 text-amber-400 border border-amber-500/30';
  } else if (ski.type === 'double-poling') {
    categoryLabel = t('category.doublePoling');
    categoryBadgeClass =
      'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
  }

  if (skiCategoryBadgeEl) {
    skiCategoryBadgeEl.innerHTML = `
      <span class="inline-flex items-center px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${categoryBadgeClass}">
        ${escapeHtml(categoryLabel)}
      </span>
    `;
  }

  const rawName = (ski.name || '').trim();
  const brandName = (
    ski.brand ||
    rawName.split(' ')[0] ||
    t('common.unknown')
  ).trim();

  let skiModelName = (ski.model || '').trim();
  if (!skiModelName && rawName) {
    skiModelName = rawName
      .toLowerCase()
      .startsWith(brandName.toLowerCase() + ' ')
      ? rawName.slice(brandName.length).trim()
      : rawName;
  } else if (
    skiModelName &&
    brandName &&
    skiModelName.toLowerCase().startsWith(brandName.toLowerCase() + ' ')
  ) {
    skiModelName = skiModelName.slice(brandName.length).trim();
  }

  const rawGrind = String(ski.grind || '').trim();
  const grindDisplay = rawGrind
    ? GRIND_I18N_KEYS[rawGrind]
      ? t(GRIND_I18N_KEYS[rawGrind])
      : rawGrind
    : '—';

  const skiSerial = String(ski.serial || ski.number || '').trim();
  const skiAthlete = String(ski.athleteName || ski.athlete || '').trim();
  const skiNotes = String(ski.notes || '').trim();

  if (skiBrandEl) skiBrandEl.textContent = brandName || '—';
  if (skiModelEl) skiModelEl.textContent = skiModelName || rawName || '—';
  if (skiGrindEl) skiGrindEl.textContent = grindDisplay;
  if (skiSerialEl) skiSerialEl.textContent = skiSerial || '—';
  if (skiAthleteEl) skiAthleteEl.textContent = skiAthlete || '—';

  if (skiNotesRowEl && skiNotesTextEl) {
    if (skiNotes) {
      skiNotesRowEl.classList.remove('hidden');
      skiNotesTextEl.textContent = skiNotes;
    } else {
      skiNotesRowEl.classList.add('hidden');
    }
  }

  const summary = resolveSkiWaxSummary(ski);
  const visuals = getWaxStateVisuals(summary.stateKey);

  if (badgeContainer) {
    badgeContainer.innerHTML = `
      <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${visuals.badgeClass}">
        <span class="material-symbols-outlined text-[15px]">${escapeHtml(visuals.icon)}</span>
        <span>${escapeHtml(visuals.label)}</span>
      </span>
    `;
  }

  if (descEl) {
    descEl.textContent = visuals.description;
  }

  if (waxEl) {
    const swatch = summary.waxColor
      ? `<span class="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0" style="background-color: ${escapeHtml(summary.waxColor)};"></span>`
      : '';
    const temp = summary.waxTempRange
      ? `<span class="block text-[10px] text-off-white/50 font-normal">${escapeHtml(summary.waxTempRange)}</span>`
      : '';
    waxEl.innerHTML = `
      ${swatch}
      <div class="min-w-0">
        <span class="block text-xs font-bold text-off-white truncate">${escapeHtml(summary.waxLabel)}</span>
        ${temp}
      </div>
    `;
  }

  if (gripRowEl && gripEl) {
    if (ski.type === 'classic' && summary.gripWaxLabel) {
      gripRowEl.classList.remove('hidden');
      const gripSwatch = summary.gripWaxColor
        ? `<span class="w-3 h-3 rounded-full border border-white/30 shrink-0" style="background-color: ${escapeHtml(summary.gripWaxColor)};"></span>`
        : '';
      gripEl.innerHTML = `
        ${gripSwatch}
        <span class="text-xs font-bold text-amber-200 truncate">${escapeHtml(summary.gripWaxLabel)}</span>
      `;
    } else {
      gripRowEl.classList.add('hidden');
    }
  }

  if (relAgeEl && dateTimeEl) {
    if (summary.updatedAt) {
      relAgeEl.textContent = formatRelativeWaxAge(summary.updatedAt);
      dateTimeEl.textContent = formatWaxDateTime(summary.updatedAt);
    } else {
      relAgeEl.textContent = t('waxTime.never');
      dateTimeEl.textContent = '';
    }
  }

  if (noteRowEl && noteTextEl) {
    if (ski.waxNote) {
      noteRowEl.classList.remove('hidden');
      noteTextEl.textContent = ski.waxNote;
    } else {
      noteRowEl.classList.add('hidden');
    }
  }

  // Render Quick Status Actions
  if (quickContainer) {
    quickContainer.innerHTML = '';

    // Contextual primary workflow button
    if (summary.stateKey === 'waxed') {
      const btnRow = document.createElement('div');
      btnRow.className = 'grid grid-cols-2 gap-2';
      btnRow.innerHTML = `
        <button type="button" data-quick-state="scraped"
          class="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-violet-200 text-xs font-bold active:scale-95 transition-all">
          <span class="material-symbols-outlined text-[16px]">auto_fix_high</span>
          <span>${escapeHtml(t('waxQuick.markScraped'))}</span>
        </button>
        <button type="button" data-quick-state="fresh"
          class="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-bold active:scale-95 transition-all">
          <span class="material-symbols-outlined text-[16px]">check_circle</span>
          <span>${escapeHtml(t('waxQuick.scrapeAndBrush'))}</span>
        </button>
      `;
      quickContainer.appendChild(btnRow);
    } else if (summary.stateKey === 'scraped') {
      const brushBtn = document.createElement('button');
      brushBtn.type = 'button';
      brushBtn.setAttribute('data-quick-state', 'fresh');
      brushBtn.className =
        'w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-bold active:scale-95 transition-all';
      brushBtn.innerHTML = `
        <span class="material-symbols-outlined text-[17px]">check_circle</span>
        <span>${escapeHtml(t('waxQuick.brushFinish'))}</span>
      `;
      quickContainer.appendChild(brushBtn);
    } else if (summary.stateKey === 'fresh') {
      const usedBtn = document.createElement('button');
      usedBtn.type = 'button';
      usedBtn.setAttribute('data-quick-state', 'used');
      usedBtn.className =
        'w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold active:scale-95 transition-all';
      usedBtn.innerHTML = `
        <span class="material-symbols-outlined text-[17px]">downhill_skiing</span>
        <span>${escapeHtml(t('waxQuick.markUsed'))}</span>
      `;
      quickContainer.appendChild(usedBtn);
    }

    // Secondary compact status row for all other states
    const secondaryStates = ['fresh', 'waxed', 'scraped', 'used', 'dry'].filter(
      (st) => st !== summary.stateKey
    );
    const chipWrap = document.createElement('div');
    chipWrap.className = 'flex flex-wrap gap-1.5';
    secondaryStates.forEach((st) => {
      const stVis = getWaxStateVisuals(st);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('data-quick-state', st);
      btn.className =
        'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-off-white/5 hover:bg-off-white/10 border border-subtle text-[11px] font-semibold text-off-white/80 active:scale-95 transition-all';
      btn.innerHTML = `
        <span class="w-2 h-2 rounded-full ${stVis.dotClass}"></span>
        <span>${escapeHtml(stVis.label)}</span>
      `;
      chipWrap.appendChild(btn);
    });
    quickContainer.appendChild(chipWrap);

    quickContainer.querySelectorAll('[data-quick-state]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextSt = btn.getAttribute('data-quick-state');
        if (nextSt) {
          handleQuickStatusTransition(ski.id, nextSt);
        }
      });
    });
  }

  // Render Wax History
  if (historyListEl && historyCountEl) {
    const history = Array.isArray(ski.waxHistory) ? ski.waxHistory : [];
    historyCountEl.textContent =
      history.length > 0
        ? t('waxDetail.entriesCount', { count: history.length })
        : '';

    if (history.length === 0) {
      historyListEl.innerHTML = `
        <div class="bg-card-dark/70 border border-subtle rounded-2xl px-4 py-3.5 text-xs text-off-white/45 text-center">
          ${escapeHtml(t('waxDetail.emptyHistory'))}
        </div>
      `;
    } else {
      historyListEl.innerHTML = '';
      history.slice(0, 10).forEach((entry) => {
        const entryVis = getWaxStateVisuals(entry.state);
        const relAge = formatRelativeWaxAge(entry.timestamp);
        const exactDate = formatWaxDateTime(entry.timestamp);
        const waxDisplay =
          entry.state === 'dry'
            ? t('waxState.noWaxApplied')
            : entry.waxLabel && entry.waxLabel !== '—'
              ? entry.waxLabel
              : t('waxState.noWaxRecorded');
        const dotHtml =
          entry.waxColor && entry.state !== 'dry'
            ? `<span class="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0" style="background-color: ${escapeHtml(entry.waxColor)};"></span>`
            : '';
        const gripLine = entry.gripWaxLabel
          ? `<div class="text-[10px] text-amber-300/85">+ ${escapeHtml(t('wax.gripShort'))}: ${escapeHtml(entry.gripWaxLabel)}</div>`
          : '';
        const noteLine = entry.note
          ? `<div class="text-[11px] text-off-white/60 italic mt-0.5">"${escapeHtml(entry.note)}"</div>`
          : '';

        const itemEl = document.createElement('div');
        itemEl.className =
          'bg-card-dark border border-subtle rounded-2xl px-4 py-3 space-y-1 shadow-md';
        itemEl.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${entryVis.badgeClass}">
              <span class="material-symbols-outlined text-[12px]">${escapeHtml(entryVis.icon)}</span>
              <span>${escapeHtml(entryVis.label)}</span>
            </span>
            <span class="text-[11px] font-semibold text-light-blue-info/85">${escapeHtml(relAge)}</span>
          </div>
          <div class="flex items-center justify-between gap-2 pt-0.5">
            <div class="flex items-center gap-1.5 min-w-0">
              ${dotHtml}
              <span class="text-xs font-semibold text-off-white truncate">${escapeHtml(waxDisplay)}</span>
            </div>
            <span class="text-[10px] text-off-white/45 shrink-0">${escapeHtml(exactDate)}</span>
          </div>
          ${gripLine}
          ${noteLine}
        `;
        historyListEl.appendChild(itemEl);
      });
    }
  }
}

/**
 * Updates the visual state of the target status buttons in the Wax Picker Modal.
 */
function updatePickerStateButtons() {
  const buttons = document.querySelectorAll('[data-target-state]');
  buttons.forEach((btn) => {
    const st = btn.getAttribute('data-target-state');
    const isSelected = st === pickerTargetState;

    btn.className =
      'wax-state-option flex items-center gap-2 px-3 py-2.5 rounded-2xl border text-left transition-all text-xs font-semibold active:scale-[0.98] ';

    if (!isSelected) {
      btn.className +=
        'bg-off-white/5 border-subtle text-off-white/70 hover:bg-off-white/10 hover:text-off-white';
    } else if (st === 'fresh') {
      btn.className +=
        'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 shadow-sm';
    } else if (st === 'waxed') {
      btn.className +=
        'bg-sky-500/20 border-sky-400/60 text-sky-200 shadow-sm';
    } else if (st === 'scraped') {
      btn.className +=
        'bg-violet-500/20 border-violet-400/60 text-violet-200 shadow-sm';
    } else {
      btn.className +=
        'bg-rose-500/20 border-rose-400/60 text-rose-200 shadow-sm';
    }
  });

  const waxSection = document.getElementById('waxSelectionSection');
  const classicGripSection = document.getElementById('classicGripSection');
  const ski = pickerSkiId ? getSkiById(pickerSkiId) : null;

  if (waxSection) {
    waxSection.classList.toggle('hidden', pickerTargetState === 'dry');
  }
  if (classicGripSection) {
    const showGrip =
      pickerTargetState !== 'dry' && Boolean(ski && ski.type === 'classic');
    classicGripSection.classList.toggle('hidden', !showGrip);
  }
}

/**
 * Updates the Selected Wax Preview banner in the Wax Picker Modal.
 */
function updateSelectedWaxBanner() {
  const wax = getWaxById(pickerSelectedWaxId);
  const swatchEl = document.getElementById('selectedWaxSwatch');
  const nameEl = document.getElementById('selectedWaxName');
  const metaEl = document.getElementById('selectedWaxMeta');

  if (!wax) return;
  if (swatchEl) {
    swatchEl.style.backgroundColor = wax.color || '#94a3b8';
  }
  if (nameEl) {
    nameEl.textContent = formatWaxLabel(wax);
  }
  if (metaEl) {
    metaEl.textContent = `${wax.series} · ${wax.tempRange} · ${wax.ironTemp}`;
  }
}

/**
 * Updates the Brand Tabs (Alle / Swix / Toko) in the Wax Picker Modal.
 */
function updatePickerBrandTabs() {
  const tabs = document.querySelectorAll('[data-wax-brand]');
  tabs.forEach((tab) => {
    const brand = tab.getAttribute('data-wax-brand');
    const isActive = brand === pickerBrandFilter;
    tab.className = isActive
      ? 'wax-brand-tab py-1.5 rounded-xl text-xs font-bold transition-all bg-primary text-white shadow-sm'
      : 'wax-brand-tab py-1.5 rounded-xl text-xs font-bold transition-all text-off-white/65 hover:text-off-white';
  });
}

/**
 * Renders the horizontal series filter chips for the active brand in the Wax Picker Modal.
 */
function renderPickerSeriesChips() {
  const container = document.getElementById('waxSeriesChips');
  if (!container) return;

  let seriesList = [];
  if (pickerBrandFilter === 'Swix' || pickerBrandFilter === 'Toko') {
    seriesList = getSeriesForBrand(pickerBrandFilter);
  } else {
    seriesList = [
      ...getSeriesForBrand('Swix').map((s) => `Swix: ${s}`),
      ...getSeriesForBrand('Toko').map((s) => `Toko: ${s}`),
    ];
  }

  if (pickerSeriesFilter !== 'all' && !seriesList.includes(pickerSeriesFilter)) {
    pickerSeriesFilter = 'all';
  }

  container.innerHTML = '';

  const allChips = ['all', ...seriesList];
  allChips.forEach((seriesKey) => {
    const isActive = seriesKey === pickerSeriesFilter;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = isActive
      ? 'shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-light-blue-info/25 text-blue-200 border border-light-blue-info/50 transition-all'
      : 'shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-off-white/5 text-off-white/65 border border-subtle hover:text-off-white transition-all';
    btn.textContent =
      seriesKey === 'all' ? t('waxPicker.allSeries') : seriesKey;
    btn.addEventListener('click', () => {
      pickerSeriesFilter = seriesKey;
      renderPickerSeriesChips();
      renderPickerCatalogList();
    });
    container.appendChild(btn);
  });
}

/**
 * Renders the filtered Swix & Toko wax items inside the scrollable catalog list.
 */
function renderPickerCatalogList() {
  const listEl = document.getElementById('waxCatalogList');
  const countEl = document.getElementById('waxCatalogMatchCount');
  const searchInput = document.getElementById('waxCatalogSearch');
  if (!listEl) return;

  const query = (searchInput ? searchInput.value : '').trim().toLowerCase();

  const matches = WAX_CATALOG.filter((wax) => {
    if (pickerBrandFilter !== 'all' && wax.brand !== pickerBrandFilter) {
      return false;
    }

    if (pickerSeriesFilter !== 'all') {
      const qualified = `${wax.brand}: ${wax.series}`;
      if (
        wax.series !== pickerSeriesFilter &&
        qualified !== pickerSeriesFilter
      ) {
        return false;
      }
    }

    if (query) {
      const haystack =
        `${wax.brand} ${wax.series} ${wax.name} ${wax.tempRange} ${wax.ironTemp}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  if (countEl) {
    countEl.textContent = t('waxPicker.waxCount', { count: matches.length });
  }

  listEl.innerHTML = '';

  if (matches.length === 0) {
    listEl.innerHTML = `
      <div class="py-6 text-center text-xs text-off-white/45">
        ${escapeHtml(t('waxPicker.noWaxesFound'))}
      </div>
    `;
    return;
  }

  matches.forEach((wax) => {
    const isSelected = wax.id === pickerSelectedWaxId;
    const brandBadgeClass =
      wax.brand === 'Swix'
        ? 'bg-red-500/20 text-red-300 border-red-500/30'
        : 'bg-amber-500/20 text-amber-300 border-amber-500/30';

    const row = document.createElement('button');
    row.type = 'button';
    row.setAttribute('data-wax-id', wax.id);
    row.className = isSelected
      ? 'w-full flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-primary/20 border border-primary/60 text-left transition-all'
      : 'w-full flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-card-dark/80 hover:bg-off-white/10 border border-white/5 text-left transition-all';

    row.innerHTML = `
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="w-3 h-8 rounded-full border border-white/25 shrink-0" style="background-color: ${escapeHtml(wax.color)};"></span>
        <div class="min-w-0 space-y-0.5">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded border ${brandBadgeClass}">${escapeHtml(wax.brand)}</span>
            <span class="text-xs font-bold text-off-white truncate">${escapeHtml(wax.name)}</span>
          </div>
          <div class="text-[10px] text-off-white/55 flex items-center gap-2 flex-wrap">
            <span>${escapeHtml(wax.tempRange)}</span>
            <span>·</span>
            <span>${escapeHtml(wax.ironTemp)}</span>
          </div>
        </div>
      </div>
      <span class="material-symbols-outlined text-[18px] ${isSelected ? 'text-primary' : 'text-off-white/20'} shrink-0">
        ${isSelected ? 'radio_button_checked' : 'radio_button_unchecked'}
      </span>
    `;

    row.addEventListener('click', () => {
      pickerSelectedWaxId = wax.id;
      updateSelectedWaxBanner();
      renderPickerCatalogList();
    });

    listEl.appendChild(row);
  });
}

/**
 * Populates the optional Classic Grip Wax / Klister `<select>` dropdown.
 * @param {string|null|undefined} currentGripWaxId
 */
function populateClassicGripSelect(currentGripWaxId) {
  const select = document.getElementById('classicGripSelect');
  if (!select) return;

  select.innerHTML = '';

  const keepOpt = document.createElement('option');
  keepOpt.value = '__keep__';
  keepOpt.className = 'bg-card-dark';
  keepOpt.textContent = currentGripWaxId
    ? t('waxPicker.gripKeepCurrent')
    : t('waxPicker.gripNone');
  select.appendChild(keepOpt);

  if (currentGripWaxId) {
    const clearOpt = document.createElement('option');
    clearOpt.value = '__clear__';
    clearOpt.className = 'bg-card-dark';
    clearOpt.textContent = t('waxPicker.gripClear');
    select.appendChild(clearOpt);
  }

  const groups = [
    {
      label: 'Swix – Steigwachs (V / VP)',
      items: WAX_CATALOG.filter(
        (w) => w.brand === 'Swix' && w.category === 'grip'
      ),
    },
    {
      label: 'Swix – Klister (KX / KN)',
      items: WAX_CATALOG.filter(
        (w) => w.brand === 'Swix' && w.category === 'klister'
      ),
    },
    {
      label: 'Toko – Nordic GripWax',
      items: WAX_CATALOG.filter(
        (w) => w.brand === 'Toko' && w.category === 'grip'
      ),
    },
    {
      label: 'Toko – Nordic Klister',
      items: WAX_CATALOG.filter(
        (w) => w.brand === 'Toko' && w.category === 'klister'
      ),
    },
  ];

  groups.forEach((grp) => {
    const optgroup = document.createElement('optgroup');
    optgroup.label = grp.label;
    optgroup.className = 'bg-card-dark text-off-white';
    grp.items.forEach((w) => {
      const opt = document.createElement('option');
      opt.value = w.id;
      opt.className = 'bg-card-dark text-off-white';
      opt.textContent = `${w.brand} ${w.name} (${w.tempRange})`;
      if (currentGripWaxId && w.id === currentGripWaxId) {
        opt.selected = true;
      }
      optgroup.appendChild(opt);
    });
    select.appendChild(optgroup);
  });
}

/**
 * Opens the Swix & Toko Wax Picker Modal for a given ski ID.
 * @param {string} skiId
 * @param {'fresh'|'waxed'|'scraped'|'dry'} [initialState='fresh']
 */
export function openWaxPickerModal(skiId, initialState = 'fresh') {
  const ski = getSkiById(skiId);
  if (!ski) return;

  pickerSkiId = ski.id;
  pickerTargetState = initialState || 'fresh';

  if (ski.waxId && getWaxById(ski.waxId)) {
    pickerSelectedWaxId = ski.waxId;
  } else {
    pickerSelectedWaxId = 'swix-ps6';
  }

  pickerBrandFilter = 'all';
  pickerSeriesFilter = 'all';

  const subtitleEl = document.getElementById('waxPickerSkiSubtitle');
  const searchEl = document.getElementById('waxCatalogSearch');
  const timestampEl = document.getElementById('waxTimestampInput');
  const noteEl = document.getElementById('waxNoteInput');
  const modal = document.getElementById('waxPickerModal');

  if (subtitleEl) {
    subtitleEl.textContent = ski.serial
      ? `${ski.name} (#${ski.serial})`
      : ski.name;
  }
  if (searchEl) searchEl.value = '';
  if (timestampEl) timestampEl.value = toLocalDatetimeInputValue(new Date());
  if (noteEl) noteEl.value = '';

  populateClassicGripSelect(ski.gripWaxId);
  updatePickerStateButtons();
  updatePickerBrandTabs();
  renderPickerSeriesChips();
  updateSelectedWaxBanner();
  renderPickerCatalogList();

  if (modal) {
    modal.classList.remove('hidden');
  }
}

/**
 * Closes the Swix & Toko Wax Picker Modal.
 */
export function closeWaxPickerModal() {
  pickerSkiId = null;
  const modal = document.getElementById('waxPickerModal');
  if (modal) {
    modal.classList.add('hidden');
  }
}

/**
 * Initializes event listeners for the Wax Detail page and Wax Picker modal.
 */
function initListeners() {
  const openPickerBtn = document.getElementById('openWaxPickerBtn');
  if (openPickerBtn) {
    openPickerBtn.addEventListener('click', () => {
      if (!activeDetailSkiId) return;
      const ski = getSkiById(activeDetailSkiId);
      const defaultState = ski && ski.waxState === 'waxed' ? 'waxed' : 'fresh';
      openWaxPickerModal(activeDetailSkiId, defaultState);
    });
  }

  const pickerModal = document.getElementById('waxPickerModal');
  const closePickerBtn = document.getElementById('closeWaxPickerBtn');
  const cancelPickerBtn = document.getElementById('cancelWaxPickerBtn');
  const pickerForm = document.getElementById('waxPickerForm');
  const catalogSearch = document.getElementById('waxCatalogSearch');
  const setNowBtn = document.getElementById('setWaxNowBtn');

  if (closePickerBtn) {
    closePickerBtn.addEventListener('click', closeWaxPickerModal);
  }
  if (cancelPickerBtn) {
    cancelPickerBtn.addEventListener('click', closeWaxPickerModal);
  }
  if (pickerModal) {
    pickerModal.addEventListener('click', (e) => {
      if (e.target === pickerModal) closeWaxPickerModal();
    });
  }

  document.querySelectorAll('[data-target-state]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const st = btn.getAttribute('data-target-state');
      if (st) {
        pickerTargetState = st;
        updatePickerStateButtons();
      }
    });
  });

  document.querySelectorAll('[data-wax-brand]').forEach((tab) => {
    tab.addEventListener('click', () => {
      pickerBrandFilter = tab.getAttribute('data-wax-brand') || 'all';
      pickerSeriesFilter = 'all';
      updatePickerBrandTabs();
      renderPickerSeriesChips();
      renderPickerCatalogList();
    });
  });

  if (catalogSearch) {
    catalogSearch.addEventListener('input', () => {
      renderPickerCatalogList();
    });
  }

  if (setNowBtn) {
    setNowBtn.addEventListener('click', () => {
      const tsInput = document.getElementById('waxTimestampInput');
      if (tsInput) {
        tsInput.value = toLocalDatetimeInputValue(new Date());
      }
    });
  }

  if (pickerForm) {
    pickerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!pickerSkiId) return;

      const skiIdToUpdate = pickerSkiId;
      const ski = getSkiById(skiIdToUpdate);
      if (!ski) return;

      const tsInput = document.getElementById('waxTimestampInput');
      const noteInput = document.getElementById('waxNoteInput');
      const gripSelect = document.getElementById('classicGripSelect');

      const timestamp = parseDatetimeInputToIso(tsInput?.value);
      const note = noteInput ? noteInput.value.trim() : '';

      if (pickerTargetState === 'dry') {
        updateSkiWaxStatus(skiIdToUpdate, {
          state: 'dry',
          note,
          timestamp,
        });
      } else {
        const chosenWax = getWaxById(pickerSelectedWaxId);
        let gripWaxId = ski.gripWaxId || null;
        let gripWaxLabel = ski.gripWaxLabel || '';
        let gripWaxColor = ski.gripWaxColor || '';

        if (ski.type === 'classic' && gripSelect) {
          const gripVal = gripSelect.value;
          if (gripVal === '__clear__') {
            gripWaxId = null;
            gripWaxLabel = '';
            gripWaxColor = '';
          } else if (gripVal && gripVal !== '__keep__') {
            const gripObj = getWaxById(gripVal);
            if (gripObj) {
              gripWaxId = gripObj.id;
              gripWaxLabel = formatWaxLabel(gripObj);
              gripWaxColor = gripObj.color || '';
            }
          }
        }

        updateSkiWaxStatus(skiIdToUpdate, {
          state: pickerTargetState,
          waxId: chosenWax ? chosenWax.id : null,
          waxLabel: chosenWax ? formatWaxLabel(chosenWax) : '—',
          waxBrand: chosenWax ? chosenWax.brand : '',
          waxSeries: chosenWax ? chosenWax.series : '',
          waxColor: chosenWax ? chosenWax.color : '',
          waxTempRange: chosenWax ? chosenWax.tempRange : '',
          gripWaxId,
          gripWaxLabel,
          gripWaxColor,
          note,
          timestamp,
        });
      }

      closeWaxPickerModal();
      renderWaxDetail(skiIdToUpdate);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pickerSkiId) {
      closeWaxPickerModal();
    }
  });

  window.addEventListener('skibase:languagechange', () => {
    if (activeDetailSkiId) {
      renderWaxDetail(activeDetailSkiId);
    }
    if (pickerSkiId) {
      const ski = getSkiById(pickerSkiId);
      if (ski) {
        populateClassicGripSelect(ski.gripWaxId);
        renderPickerSeriesChips();
        updateSelectedWaxBanner();
        renderPickerCatalogList();
      }
    }
  });
}

/**
 * Initializes the Wax Detail page from URL query parameters.
 */
export function initWaxDetailPage() {
  initListeners();

  let targetSkiId = null;
  let openWax = false;
  let fromPage = null;

  try {
    const params = new URLSearchParams(window.location.search);
    targetSkiId = params.get('skiId');
    const openWaxParam = params.get('openWax');
    openWax = openWaxParam === '1' || openWaxParam === 'true';
    fromPage = params.get('from');
  } catch {
    // Ignore URL parsing errors
  }

  const backHref = fromPage === 'overview' ? 'index.html' : 'wax-status.html';
  const backLinkEl = document.getElementById('waxDetailBackLink');
  const footerBackBtn = document.getElementById('closeWaxDetailFooterBtn');
  if (backLinkEl) backLinkEl.setAttribute('href', backHref);
  if (footerBackBtn) footerBackBtn.setAttribute('href', backHref);

  if (!targetSkiId) {
    const allSkis = getStoredSkis();
    if (allSkis.length > 0) {
      targetSkiId = allSkis[0].id;
    }
  }

  renderWaxDetail(targetSkiId);

  if (openWax && activeDetailSkiId) {
    openWaxPickerModal(activeDetailSkiId, 'fresh');

    try {
      const cleanParams = new URLSearchParams(window.location.search);
      cleanParams.delete('openWax');
      const queryStr = cleanParams.toString();
      const nextUrl = queryStr
        ? `${window.location.pathname}?${queryStr}`
        : window.location.pathname;
      if (window.history && typeof window.history.replaceState === 'function') {
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // Ignore history errors
    }
  }
}
