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

import { getStoredSkis, updateSkiWaxStatus } from '../data/ski-storage.js';
import {
  WAX_CATALOG,
  getWaxById,
  formatWaxLabel,
  BASE_CLEANING_CATALOG,
  HAND_STRUCTURE_GROUPS,
} from '../data/wax-catalog.js';
import {
  addLogEntry,
  getLogEntries,
  getLogEntryById,
  getUniqueLocations,
  updateLogEntry,
} from '../data/logbook-storage.js';
import {
  PRECIPITATION_TYPES,
  SNOW_TYPE_GROUPS,
  TRACK_CONDITION_TYPES,
} from '../data/conditions-catalog.js';
import { escapeHtml } from '../utils/dom.js';
import { t } from '../lang/lang.js';
import {
  ensureWaxOption,
  getLatestLogWax,
  initLogWaxPicker,
  setQuickWaxOptions,
} from '../components/log-wax-picker.js';
import {
  initBindingSlider,
  normalizeBindingSetting,
  setBindingSlider,
} from '../utils/binding-setting.js';

const $ = (id) => document.getElementById(id);

let editingId = null;
let backHref = 'logbook.html';
let savedNextTimer = null;

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function skis() {
  return getStoredSkis();
}

function skiName(s) {
  return s.model || s.name || 'Ski';
}

function formatSkiOptionLabel(s) {
  const parts = [skiName(s)];
  const serial = s.serial || s.number || '';
  if (serial) parts.push(serial);
  parts.push(s.grind || '—');
  if (s.athleteName) parts.push(s.athleteName);
  return parts.join(' · ');
}

const GLIDE_CATEGORIES = ['glide', 'liquid'];
const GRIP_CATEGORIES = ['grip', 'klister'];

function recentWaxForSki(ski, kind) {
  if (!ski) return null;
  const logged = getLatestLogWax(getLogEntries(), ski.id, kind);
  if (logged) return logged;
  return kind === 'glide'
    ? { id: ski.waxId || ski.waxIds?.[0] || null, label: ski.waxLabel || '' }
    : { id: ski.gripWaxId || ski.gripWaxIds?.[0] || null, label: ski.gripWaxLabel || '' };
}

function refreshQuickWaxOptions(skiId, preserve = false) {
  const ski = skis().find((item) => String(item.id) === String(skiId));
  for (const [kind, selectId, categories, placeholder, custom] of [
    ['glide', 'glideWaxSelect', GLIDE_CATEGORIES, 'logbook.glideWaxSelectPlaceholder', 'logbook.customGlideWaxOption'],
    ['grip', 'gripWaxSelect', GRIP_CATEGORIES, 'logbook.gripWaxSelectPlaceholder', 'logbook.customGripWaxOption'],
  ]) {
    const select = $(selectId);
    if (!select) continue;
    const previous = preserve ? select.value : '';
    setQuickWaxOptions(select, categories, recentWaxForSki(ski, kind), placeholder, custom);
    if (previous) {
      const wax = getWaxById(previous);
      if (wax && categories.includes(wax.category)) ensureWaxOption(select, wax);
      select.value = previous;
    }
  }
}

function populatePrepSuggestions() {
  for (const [id, items] of [
    ['logBaseCleaningOptions', BASE_CLEANING_CATALOG],
    ['logHandStructureOptions', HAND_STRUCTURE_GROUPS.flatMap((group) => group.items)],
  ]) {
    const list = $(id);
    if (list) list.innerHTML = items.map((item) => `<option value="${escapeHtml(t(item.i18nKey))}"></option>`).join('');
  }
}

function latestBindingForSki(ski) {
  const entries = getLogEntries();
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const entry = entries[index];
    const value = normalizeBindingSetting(entry.bindingSetting);
    if (String(entry.skiId) === String(ski.id) && value !== null) return value;
  }
  return normalizeBindingSetting(ski.bindingSetting);
}

function matchCatalogWax(waxId, waxLabel, categories) {
  if (waxId) {
    const byId = getWaxById(waxId);
    if (byId && categories.includes(byId.category)) return byId;
  }
  const cleanLabel = String(waxLabel || '')
    .trim()
    .toLowerCase();
  if (!cleanLabel || cleanLabel === '—') return null;

  return (
    WAX_CATALOG.find(
      (w) =>
        categories.includes(w.category) &&
        (formatWaxLabel(w).toLowerCase() === cleanLabel ||
          w.name.toLowerCase() === cleanLabel ||
          `${w.brand} ${w.series} ${w.name}`.toLowerCase() === cleanLabel),
    ) || null
  );
}

function syncCustomWaxVisibility() {
  const glideSelect = $('glideWaxSelect');
  const customGlideWrap = $('customGlideWaxContainer');
  const customGlideInput = $('customGlideWaxInput');
  if (glideSelect && customGlideWrap) {
    const isCustom = glideSelect.value === '__custom__';
    customGlideWrap.classList.toggle('hidden', !isCustom);
    if (!isCustom && customGlideInput) {
      customGlideInput.value = '';
    }
  }

  const gripSelect = $('gripWaxSelect');
  const customGripWrap = $('customGripWaxContainer');
  const customGripInput = $('customGripWaxInput');
  if (gripSelect && customGripWrap) {
    const isCustom = gripSelect.value === '__custom__';
    customGripWrap.classList.toggle('hidden', !isCustom);
    if (!isCustom && customGripInput) {
      customGripInput.value = '';
    }
  }
}

function applyWaxSelection(
  selectId,
  customInputId,
  waxId,
  waxLabel,
  categories,
) {
  const selectEl = $(selectId);
  const customInputEl = $(customInputId);
  if (!selectEl) return;

  const matched = matchCatalogWax(waxId, waxLabel, categories);
  const cleanLabel = String(waxLabel || '').trim();

  if (matched) {
    ensureWaxOption(selectEl, matched);
    selectEl.value = matched.id;
    if (customInputEl) customInputEl.value = '';
  } else if (cleanLabel && cleanLabel !== '—') {
    selectEl.value = '__custom__';
    if (customInputEl) customInputEl.value = cleanLabel;
  } else {
    selectEl.value = '';
    if (customInputEl) customInputEl.value = '';
  }

  syncCustomWaxVisibility();
}

function populateConditionSelect(
  selectEl,
  placeholderKey,
  items,
  preservedVal,
) {
  if (!selectEl) return;
  const prevVal =
    preservedVal !== undefined && preservedVal !== ''
      ? preservedVal
      : selectEl.value;
  selectEl.innerHTML =
    `<option value="" class="bg-card-dark">${escapeHtml(t(placeholderKey))}</option>` +
    items
      .map(
        (item) =>
          `<option value="${escapeHtml(item.value)}" class="bg-card-dark">${escapeHtml(t(item.i18nKey))}</option>`,
      )
      .join('');
  if (
    prevVal &&
    ![...selectEl.options].some((o) => o.value === String(prevVal))
  ) {
    const customOpt = document.createElement('option');
    customOpt.value = String(prevVal);
    customOpt.className = 'bg-card-dark';
    customOpt.textContent = String(prevVal);
    selectEl.appendChild(customOpt);
  }
  selectEl.value = prevVal || '';
}

function refreshOptions(preserveSkiVal = '', preserveConditions = {}) {
  const all = skis();
  const selectEl = $('skiSelect');
  if (selectEl) {
    const prevVal = preserveSkiVal || selectEl.value;
    selectEl.innerHTML = all
      .map(
        (s) =>
          `<option value="${escapeHtml(s.id)}" class="bg-card-dark">${escapeHtml(formatSkiOptionLabel(s))}</option>`,
      )
      .join('');
    if (
      prevVal &&
      [...selectEl.options].some((o) => o.value === String(prevVal))
    ) {
      selectEl.value = String(prevVal);
    }
  }

  const locationsEl = $('locations');
  if (locationsEl) {
    locationsEl.innerHTML = getUniqueLocations()
      .map((x) => `<option value="${escapeHtml(x)}">`)
      .join('');
  }

  refreshQuickWaxOptions(preserveSkiVal || $('skiSelect')?.value, true);

  populateConditionSelect(
    $('precipitationSelect'),
    'logbook.precipitationPlaceholder',
    PRECIPITATION_TYPES,
    preserveConditions.precipitation,
  );

  const snowSelectEl = $('snowSelect');
  if (snowSelectEl) {
    const prevSnow =
      preserveConditions.snowType !== undefined &&
      preserveConditions.snowType !== ''
        ? preserveConditions.snowType
        : snowSelectEl.value;
    let snowHtml = `<option value="" class="bg-card-dark">${escapeHtml(t('logbook.snowPlaceholder'))}</option>`;
    SNOW_TYPE_GROUPS.forEach((group) => {
      snowHtml += `<optgroup label="── ${escapeHtml(t(group.groupKey))} ──" class="bg-card-dark font-semibold text-light-blue-info">`;
      group.items.forEach((item) => {
        snowHtml += `<option value="${escapeHtml(item.value)}" class="bg-card-dark text-off-white font-normal">${escapeHtml(t(item.i18nKey))}</option>`;
      });
      snowHtml += `</optgroup>`;
    });
    snowSelectEl.innerHTML = snowHtml;
    if (
      prevSnow &&
      ![...snowSelectEl.options].some((o) => o.value === String(prevSnow))
    ) {
      const customOpt = document.createElement('option');
      customOpt.value = String(prevSnow);
      customOpt.className = 'bg-card-dark';
      customOpt.textContent = String(prevSnow);
      snowSelectEl.appendChild(customOpt);
    }
    snowSelectEl.value = prevSnow || '';
  }

  populateConditionSelect(
    $('trackConditionSelect'),
    'logbook.trackConditionPlaceholder',
    TRACK_CONDITION_TYPES,
    preserveConditions.trackCondition,
  );
}

function syncSessionTypeButtons(sessionType) {
  document.querySelectorAll('.typeBtn').forEach((b) => {
    const active = b.dataset.type === sessionType;
    b.classList.toggle('bg-primary', active);
    b.classList.toggle('border-primary', active);
    b.classList.toggle('text-white', active);
    b.classList.toggle('bg-white/5', !active);
    b.classList.toggle('border-subtle', !active);
  });
}

function clampRating(raw, fallback = 5) {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.max(1, Math.min(10, Math.round(num)));
}

function getRatingMeta(val, kind = 'glide') {
  const prefix = kind === 'grip' ? 'logbook.gripHint' : 'logbook.glideHint';
  if (val <= 2) {
    return {
      color: '#f43f5e',
      badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
      label: t(`${prefix}Low`),
    };
  }
  if (val <= 4) {
    return {
      color: '#f59e0b',
      badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
      label: t(`${prefix}MidLow`),
    };
  }
  if (val <= 6) {
    return {
      color: '#3b82f6',
      badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-400/30',
      label: t(`${prefix}Mid`),
    };
  }
  if (val <= 8) {
    return {
      color: '#06b6d4',
      badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
      label: t(`${prefix}High`),
    };
  }
  return {
    color: '#10b981',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    label: t(`${prefix}Top`),
  };
}

function renderStars() {
  const form = $('entryForm');
  if (!form) return;

  const configs = [
    {
      inputName: 'glideRating',
      kind: 'glide',
      scoreId: 'glideScoreValue',
      badgeId: 'glideHintBadge',
      ticksId: 'glideScaleTicks',
    },
    {
      inputName: 'gripRating',
      kind: 'grip',
      scoreId: 'gripScoreValue',
      badgeId: 'gripHintBadge',
      ticksId: 'gripScaleTicks',
    },
  ];

  for (const cfg of configs) {
    const inputEl = form.elements[cfg.inputName];
    if (!inputEl) continue;

    const val = clampRating(inputEl.value, 5);
    const pct = ((val - 1) / 9) * 100;
    const meta = getRatingMeta(val, cfg.kind);

    inputEl.style.setProperty('--slider-pct', `${pct.toFixed(2)}%`);
    inputEl.style.setProperty('--slider-color', meta.color);

    const scoreEl = $(cfg.scoreId);
    if (scoreEl) {
      scoreEl.textContent = String(val);
      scoreEl.style.color = meta.color;
    }

    const badgeEl = $(cfg.badgeId);
    if (badgeEl) {
      badgeEl.className = `px-2 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass}`;
      badgeEl.textContent = meta.label;
    }

    const ticksEl = $(cfg.ticksId);
    if (ticksEl) {
      let ticksHtml = '';
      for (let i = 1; i <= 10; i++) {
        const active = i === val;
        ticksHtml += `<button type="button" data-rating-input="${cfg.inputName}" data-rating-val="${i}" class="py-1 rounded-lg text-[11px] tabular-nums transition-colors ${active ? 'bg-white/15 text-off-white font-extrabold' : 'text-off-white/40 font-semibold hover:text-off-white/75'}">${i}</button>`;
      }
      ticksEl.innerHTML = ticksHtml;
    }
  }
}

function updateSkiFields(autofill = false) {
  const form = $('entryForm');
  const selectEl = $('skiSelect');
  if (!form || !selectEl) return;

  const ski = skis().find((s) => String(s.id) === String(selectEl.value));
  if (!ski) return;

  const classic = ski.type === 'classic' || ski.category === 'classic';
  $('gripWrap')?.classList.toggle('hidden', !classic);
  $('gripRatingWrap')?.classList.toggle('hidden', !classic);

  if (autofill) {
    setBindingSlider(latestBindingForSki(ski));
    refreshQuickWaxOptions(ski.id);
    const glide = recentWaxForSki(ski, 'glide');
    const grip = classic ? recentWaxForSki(ski, 'grip') : null;

    applyWaxSelection(
      'glideWaxSelect',
      'customGlideWaxInput',
      glide?.id,
      glide?.label,
      GLIDE_CATEGORIES,
    );
    applyWaxSelection(
      'gripWaxSelect',
      'customGripWaxInput',
      grip?.id,
      grip?.label,
      GRIP_CATEGORIES,
    );
  }
}

function populateForm(initialSkiId = '', entry = null) {
  const allSkis = skis();
  const form = $('entryForm');
  const noSkisState = $('noSkisState');

  if (!form) return;

  if (allSkis.length === 0 && !entry) {
    form.classList.add('hidden');
    noSkisState?.classList.remove('hidden');
    return;
  }

  noSkisState?.classList.add('hidden');
  form.classList.remove('hidden');

  editingId = entry?.id || null;
  const initialSnow = entry?.conditions?.snowTypes?.[0] || '';
  const initialPrecipitation = entry?.conditions?.precipitation || '';
  const initialTrackCondition = entry?.conditions?.trackCondition || '';

  const targetSkiId = String(
    entry?.skiId || initialSkiId || allSkis[0]?.id || '',
  );
  refreshOptions(targetSkiId, {
    snowType: initialSnow,
    precipitation: initialPrecipitation,
    trackCondition: initialTrackCondition,
  });

  // If editing an entry whose ski was deleted, keep a fallback option
  if (
    entry &&
    entry.skiId != null &&
    ![...$('skiSelect').options].some((o) => o.value === String(entry.skiId))
  ) {
    const deletedOpt = document.createElement('option');
    deletedOpt.value = String(entry.skiId);
    deletedOpt.className = 'bg-card-dark';
    deletedOpt.textContent =
      [entry.skiBrand, entry.skiModel || entry.skiName]
        .filter(Boolean)
        .join(' ') || t('logbook.deletedSki');
    $('skiSelect').prepend(deletedOpt);
    $('skiSelect').value = String(entry.skiId);
  }

  form.reset();
  form.elements.date.value = entry?.date || today();
  form.elements.time.value = entry?.time || '';
  form.elements.sessionType.value = entry?.sessionType || 'training';
  form.elements.location.value = entry?.location || '';
  if (
    targetSkiId &&
    [...$('skiSelect').options].some((o) => o.value === targetSkiId)
  ) {
    form.elements.skiId.value = targetSkiId;
  }
  if (form.elements.precipitation) {
    form.elements.precipitation.value = initialPrecipitation;
  }
  if (form.elements.snowType) {
    form.elements.snowType.value = initialSnow;
  }
  if (form.elements.trackCondition) {
    form.elements.trackCondition.value = initialTrackCondition;
  }
  if (entry) {
    applyWaxSelection(
      'glideWaxSelect',
      'customGlideWaxInput',
      entry.wax?.glideWaxId,
      entry.wax?.glideWaxLabel,
      GLIDE_CATEGORIES,
    );
    applyWaxSelection(
      'gripWaxSelect',
      'customGripWaxInput',
      entry.wax?.gripWaxId,
      entry.wax?.gripWaxLabel,
      GRIP_CATEGORIES,
    );
  }
  form.elements.snowTemp.value = entry?.conditions?.snowTemp ?? '';
  form.elements.airTemp.value = entry?.conditions?.airTemp ?? '';
  form.elements.conditionNote.value = entry?.conditions?.conditionNote || '';
  form.elements.glideRating.value = clampRating(
    entry?.performance?.glideRating,
    5,
  );
  form.elements.gripRating.value = clampRating(
    entry?.performance?.gripRating,
    5,
  );
  form.elements.distanceKm.value = entry?.performance?.distanceKm ?? '';
  form.elements.notes.value = entry?.notes || '';

  const currentSki = allSkis.find(
    (s) => String(s.id) === String($('skiSelect').value),
  );
  form.elements.markUsed.checked =
    !entry && ['fresh', 'scraped', 'waxed'].includes(currentSki?.waxState);

  if ($('logBaseCleaning')) $('logBaseCleaning').value = entry?.baseCleaning || '';
  if ($('logHandStructure')) $('logHandStructure').value = entry?.handStructure || '';
  if (entry) setBindingSlider(entry.bindingSetting);

  const formTitleEl = $('formTitle');
  if (formTitleEl) {
    const key = entry ? 'logbook.editEntry' : 'logbook.newEntry';
    formTitleEl.setAttribute('data-i18n', key);
    formTitleEl.textContent = t(key);
  }

  const saveNextBtn = $('saveNext');
  if (saveNextBtn) {
    saveNextBtn.classList.toggle('hidden', Boolean(entry));
  }

  syncSessionTypeButtons(form.elements.sessionType.value);
  updateSkiFields(!entry);
  renderStars();
}

function showSavedNextToast() {
  const toastEl = $('savedNextToast');
  if (!toastEl) return;
  toastEl.classList.remove('hidden');
  toastEl.classList.add('flex');
  if (savedNextTimer) clearTimeout(savedNextTimer);
  savedNextTimer = setTimeout(() => {
    toastEl.classList.remove('flex');
    toastEl.classList.add('hidden');
  }, 3500);
}

function save(keepOpen = false) {
  const form = $('entryForm');
  if (!form) return;

  if (!form.reportValidity()) {
    return;
  }

  const fd = new FormData(form);
  const selectedSkiIdVal = String(fd.get('skiId') || '');
  const ski = skis().find((s) => String(s.id) === selectedSkiIdVal);
  const existingEntry = editingId ? getLogEntryById(editingId) : null;

  if (!ski && !existingEntry) return;

  const glideChoice = String(fd.get('glideWaxSelect') || '');
  const gw =
    glideChoice && glideChoice !== '__custom__'
      ? getWaxById(glideChoice)
      : null;
  const glide = gw
    ? formatWaxLabel(gw)
    : glideChoice === '__custom__'
      ? String(fd.get('customGlideWax') || '').trim()
      : '';

  const isClassicSki =
    (ski ? ski.type || ski.category : existingEntry?.skiCategory) === 'classic';
  const gripChoice = isClassicSki ? String(fd.get('gripWaxSelect') || '') : '';
  const gr =
    gripChoice && gripChoice !== '__custom__' ? getWaxById(gripChoice) : null;
  const grip = gr
    ? formatWaxLabel(gr)
    : gripChoice === '__custom__'
      ? String(fd.get('customGripWax') || '').trim()
      : '';

  const entry = {
    date: fd.get('date'),
    time: fd.get('time'),
    sessionType: fd.get('sessionType'),
    location: String(fd.get('location') || '').trim(),
    skiId: ski ? ski.id : existingEntry.skiId,
    skiName: ski ? skiName(ski) : existingEntry.skiName,
    skiModel: ski ? ski.model || ski.name || '' : existingEntry.skiModel || '',
    skiBrand: ski ? ski.brand || '' : existingEntry.skiBrand || '',
    skiSerial: ski
      ? ski.serial || ski.number || ''
      : existingEntry.skiSerial || '',
    skiCategory: ski
      ? ski.type || ski.category || ''
      : existingEntry.skiCategory || '',
    skiGrind: ski ? ski.grind || '' : existingEntry.skiGrind || '',
    skiColor: ski
      ? ski.color || '#22d3ee'
      : existingEntry.skiColor || '#22d3ee',
    athleteName: ski
      ? ski.athleteName || ski.athlete || ''
      : existingEntry.athleteName || '',
    wax: {
      glideWaxId: gw?.id || null,
      glideWaxLabel: glide,
      glideWaxColor:
        gw?.color || (glide ? existingEntry?.wax?.glideWaxColor || '' : ''),
      glideWaxTempRange:
        gw?.tempRange ||
        (glide ? existingEntry?.wax?.glideWaxTempRange || '' : ''),
      gripWaxId: gr?.id || null,
      gripWaxLabel: grip,
      gripWaxColor:
        gr?.color || (grip ? existingEntry?.wax?.gripWaxColor || '' : ''),
    },
    baseCleaning: String(fd.get('baseCleaning') || '').trim(),
    handStructure: String(fd.get('handStructure') || '').trim(),
    bindingSetting: normalizeBindingSetting(fd.get('bindingSetting')) ?? 0,
    conditions: {
      snowTypes: String(fd.get('snowType') || '').trim()
        ? [String(fd.get('snowType') || '').trim()]
        : [],
      precipitation: String(fd.get('precipitation') || '').trim(),
      trackCondition: String(fd.get('trackCondition') || '').trim(),
      snowTemp: fd.get('snowTemp') === '' ? null : Number(fd.get('snowTemp')),
      airTemp: fd.get('airTemp') === '' ? null : Number(fd.get('airTemp')),
      conditionNote: String(fd.get('conditionNote') || '').trim(),
    },
    performance: {
      glideRating: Number(fd.get('glideRating')),
      gripRating: Number(fd.get('gripRating')),
      distanceKm:
        fd.get('distanceKm') === '' ? null : Number(fd.get('distanceKm')),
    },
    notes: String(fd.get('notes') || '').trim(),
  };

  if (editingId) {
    updateLogEntry(editingId, entry);
  } else {
    addLogEntry(entry);
  }

  if (
    ski &&
    form.elements.markUsed.checked &&
    ['fresh', 'scraped', 'waxed'].includes(ski.waxState)
  ) {
    updateSkiWaxStatus(ski.id, { state: 'used', bindingSetting: entry.bindingSetting });
  }

  if (keepOpen) {
    const preserve = {
      date: entry.date,
      location: entry.location,
      snowTemp: entry.conditions.snowTemp,
      airTemp: entry.conditions.airTemp,
      conditionNote: entry.conditions.conditionNote,
      snowType: entry.conditions.snowTypes[0] || '',
      precipitation: entry.conditions.precipitation || '',
      trackCondition: entry.conditions.trackCondition || '',
    };

    populateForm('', null);
    form.elements.sessionType.value = 'test';
    syncSessionTypeButtons('test');
    form.elements.date.value = preserve.date;
    form.elements.location.value = preserve.location;
    form.elements.snowTemp.value = preserve.snowTemp ?? '';
    form.elements.airTemp.value = preserve.airTemp ?? '';
    form.elements.conditionNote.value = preserve.conditionNote;
    if (form.elements.precipitation) {
      form.elements.precipitation.value = preserve.precipitation;
    }
    if (form.elements.snowType) {
      form.elements.snowType.value = preserve.snowType;
    }
    if (form.elements.trackCondition) {
      form.elements.trackCondition.value = preserve.trackCondition;
    }

    $('formScrollContainer')?.scrollTo({ top: 0, behavior: 'smooth' });
    showSavedNextToast();
  } else if (editingId) {
    window.location.href = backHref;
  } else {
    window.location.href = 'logbook.html';
  }
}

export function initNewLogEntryPage() {
  let initialSkiId = '';
  let editId = '';
  let fromPage = '';
  let detailFrom = '';

  try {
    const params = new URLSearchParams(window.location.search);
    initialSkiId = params.get('skiId') || '';
    editId = params.get('editId') || '';
    fromPage = params.get('from') || '';
    detailFrom = params.get('detailFrom') || '';
  } catch {
    // Ignore URL parsing errors
  }

  if (fromPage === 'overview') {
    backHref = 'index.html';
  } else if (fromPage === 'ski-detail' && initialSkiId) {
    const detailParams = new URLSearchParams();
    detailParams.set('skiId', initialSkiId);
    if (detailFrom === 'wax-status') {
      detailParams.set('from', 'wax-status');
    }
    backHref = `ski-detail.html?${detailParams.toString()}`;
  } else if (fromPage === 'log-detail' && editId) {
    const detailParams = new URLSearchParams();
    detailParams.set('id', editId);
    if (initialSkiId) {
      detailParams.set('from', 'ski-detail');
      detailParams.set('skiId', initialSkiId);
    }
    if (detailFrom === 'wax-status') {
      detailParams.set('detailFrom', 'wax-status');
    }
    backHref = `log-detail.html?${detailParams.toString()}`;
  } else {
    backHref = 'logbook.html';
  }
  const backLinkEl = $('newLogBackLink');
  if (backLinkEl) {
    backLinkEl.setAttribute('href', backHref);
  }

  const existingEntry = editId ? getLogEntryById(editId) : null;
  populateForm(initialSkiId, existingEntry);
  initBindingSlider();
  populatePrepSuggestions();
  const refreshPickers = [
    initLogWaxPicker($('glideWaxSearchPicker'), $('glideWaxSelect'), GLIDE_CATEGORIES),
    initLogWaxPicker($('gripWaxSearchPicker'), $('gripWaxSelect'), GRIP_CATEGORIES),
  ];

  const form = $('entryForm');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      save(false);
    });

    for (const n of ['glideRating', 'gripRating']) {
      if (form.elements[n]) {
        form.elements[n].addEventListener('input', renderStars);
      }
    }

    const ratingsGrid = $('ratingsGrid');
    if (ratingsGrid) {
      ratingsGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-rating-input]');
        if (!btn) return;
        const inputName = btn.getAttribute('data-rating-input');
        const nextVal = clampRating(btn.getAttribute('data-rating-val'), 5);
        if (inputName && form.elements[inputName]) {
          form.elements[inputName].value = String(nextVal);
          renderStars();
        }
      });
    }
  }

  const saveNextBtn = $('saveNext');
  if (saveNextBtn) {
    saveNextBtn.addEventListener('click', () => save(true));
  }

  const skiSelect = $('skiSelect');
  if (skiSelect) {
    skiSelect.addEventListener('change', () => {
      updateSkiFields(true);
      refreshPickers.forEach((refresh) => refresh());
      const ski = skis().find((s) => String(s.id) === String(skiSelect.value));
      if (form && !editingId) {
        form.elements.markUsed.checked = ['fresh', 'scraped', 'waxed'].includes(
          ski?.waxState,
        );
      }
    });
  }

  const glideWaxSelect = $('glideWaxSelect');
  if (glideWaxSelect) {
    glideWaxSelect.addEventListener('change', () => {
      syncCustomWaxVisibility();
      if (glideWaxSelect.value === '__custom__') {
        $('customGlideWaxInput')?.focus();
      }
    });
  }

  const gripWaxSelect = $('gripWaxSelect');
  if (gripWaxSelect) {
    gripWaxSelect.addEventListener('change', () => {
      syncCustomWaxVisibility();
      if (gripWaxSelect.value === '__custom__') {
        $('customGripWaxInput')?.focus();
      }
    });
  }

  document.querySelectorAll('.typeBtn').forEach((b) => {
    b.addEventListener('click', () => {
      if (!form) return;
      form.elements.sessionType.value = b.dataset.type;
      syncSessionTypeButtons(b.dataset.type);
    });
  });

  window.addEventListener('skibase:languagechange', () => {
    const currentSkiVal = $('skiSelect')?.value || '';
    const currentConditions = {
      snowType: $('snowSelect')?.value || '',
      precipitation: $('precipitationSelect')?.value || '',
      trackCondition: $('trackConditionSelect')?.value || '',
    };
    refreshOptions(currentSkiVal, currentConditions);
    populatePrepSuggestions();
    refreshPickers.forEach((refresh) => refresh());
    renderStars();
  });
}
