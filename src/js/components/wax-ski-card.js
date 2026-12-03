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

import { escapeHtml } from '../utils/dom.js';
import { normalizeHexColor } from '../utils/colors.js';
import {
  formatRelativeWaxAge,
  formatWaxShortDate,
} from '../utils/wax-time.js';
import {
  getWaxById,
  formatWaxLabel,
  getHandStructureById,
  getBaseCleaningById,
} from '../data/wax-catalog.js';
import { t } from '../lang/lang.js';

/**
 * Parses a valid hex color into normalized hex and RGB string.
 * @param {string} rawColor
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

/**
 * Returns visual metadata (label, icon, badge classes, description) for a wax state.
 * @param {string|null|undefined} state
 * @returns {{
 *   key: string,
 *   label: string,
 *   description: string,
 *   icon: string,
 *   badgeClass: string,
 *   dotClass: string
 * }}
 */
export function getWaxStateVisuals(state) {
  switch (state) {
    case 'fresh':
      return {
        key: 'fresh',
        label: t('waxState.fresh'),
        description: t('waxState.freshDesc'),
        icon: 'check_circle',
        badgeClass:
          'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35',
        dotClass: 'bg-emerald-400',
      };
    case 'waxed':
      return {
        key: 'waxed',
        label: t('waxState.waxed'),
        description: t('waxState.waxedDesc'),
        icon: 'iron',
        badgeClass: 'bg-sky-500/20 text-sky-300 border border-sky-400/35',
        dotClass: 'bg-sky-400',
      };
    case 'scraped':
      return {
        key: 'scraped',
        label: t('waxState.scraped'),
        description: t('waxState.scrapedDesc'),
        icon: 'auto_fix_high',
        badgeClass:
          'bg-violet-500/20 text-violet-300 border border-violet-400/35',
        dotClass: 'bg-violet-400',
      };
    case 'used':
      return {
        key: 'used',
        label: t('waxState.used'),
        description: t('waxState.usedDesc'),
        icon: 'downhill_skiing',
        badgeClass: 'bg-amber-500/20 text-amber-300 border border-amber-400/35',
        dotClass: 'bg-amber-400',
      };
    case 'dry':
      return {
        key: 'dry',
        label: t('waxState.dry'),
        description: t('waxState.dryDesc'),
        icon: 'warning',
        badgeClass: 'bg-rose-500/20 text-rose-300 border border-rose-400/35',
        dotClass: 'bg-rose-400',
      };
    default:
      return {
        key: 'none',
        label: t('waxState.none'),
        description: t('waxState.noneDesc'),
        icon: 'schedule',
        badgeClass:
          'bg-off-white/10 text-off-white/70 border border-white/15',
        dotClass: 'bg-off-white/40',
      };
  }
}

/**
 * Resolves normalized wax display fields (supporting single or multiple glide & grip waxes)
 * from a stored ski or history entry object.
 * @param {object} ski
 * @returns {{
 *   stateKey: string,
 *   waxLabel: string,
 *   waxColor: string,
 *   waxColors: Array<string>,
 *   waxTempRange: string,
 *   waxItems: Array<{ id: string|null, label: string, color: string, tempRange: string }>,
 *   gripWaxLabel: string,
 *   gripWaxColor: string,
 *   gripWaxColors: Array<string>,
 *   gripWaxItems: Array<{ id: string|null, label: string, color: string, tempRange: string }>,
 *   handStructureId: string|null,
 *   handStructureLabel: string,
 *   baseCleaningId: string|null,
 *   baseCleaningLabel: string,
 *   updatedAt: string|null
 * }}
 */
export function resolveSkiWaxSummary(ski) {
  const stateKey = ski.waxState || ski.state || 'none';

  const handStructureId = ski.handStructureId || null;
  const catalogHandStructure = handStructureId
    ? getHandStructureById(handStructureId)
    : null;
  const handStructureLabel = catalogHandStructure
    ? t(catalogHandStructure.i18nKey)
    : String(ski.handStructure || '').trim();

  const baseCleaningId = ski.baseCleaningId || null;
  const catalogBaseCleaning = baseCleaningId
    ? getBaseCleaningById(baseCleaningId)
    : null;
  const baseCleaningLabel = catalogBaseCleaning
    ? t(catalogBaseCleaning.i18nKey)
    : String(ski.baseCleaning || '').trim();

  if (stateKey === 'dry') {
    return {
      stateKey,
      waxLabel: t('waxState.noWaxApplied'),
      waxColor: '',
      waxColors: [],
      waxTempRange: '',
      waxItems: [],
      gripWaxLabel: '',
      gripWaxColor: '',
      gripWaxColors: [],
      gripWaxItems: [],
      handStructureId,
      handStructureLabel,
      baseCleaningId,
      baseCleaningLabel,
      updatedAt: ski.waxUpdatedAt || ski.timestamp || null,
    };
  }

  const rawWaxIds =
    Array.isArray(ski.waxIds) && ski.waxIds.length > 0
      ? ski.waxIds
      : ski.waxId
        ? [ski.waxId]
        : [];
  const catalogGlideWaxes = rawWaxIds
    .map((id) => getWaxById(id))
    .filter(Boolean);

  let waxLabel = '';
  let waxColors = [];
  let waxTempRange = '';
  let waxItems = [];

  if (catalogGlideWaxes.length > 0) {
    waxItems = catalogGlideWaxes.map((w) => ({
      id: w.id,
      label: formatWaxLabel(w),
      color: w.color || '',
      tempRange: w.tempRange || '',
    }));
    waxLabel = waxItems.map((w) => w.label).join(' + ');
    waxColors = waxItems.map((w) => w.color).filter(Boolean);
    const uniqueTemps = [
      ...new Set(waxItems.map((w) => w.tempRange).filter(Boolean)),
    ];
    waxTempRange = uniqueTemps.length === 1 ? uniqueTemps[0] : '';
  } else if (ski.waxLabel && ski.waxLabel !== '—') {
    waxLabel = ski.waxLabel;
    waxColors =
      Array.isArray(ski.waxColors) && ski.waxColors.length > 0
        ? ski.waxColors.filter(Boolean)
        : ski.waxColor
          ? [ski.waxColor]
          : [];
    waxTempRange = ski.waxTempRange || '';
    waxItems = [
      {
        id: null,
        label: waxLabel,
        color: waxColors[0] || '',
        tempRange: waxTempRange,
      },
    ];
  } else if (ski.wax && ski.wax !== '—' && stateKey !== 'none') {
    waxLabel = ski.wax;
    waxColors = ski.waxColor ? [ski.waxColor] : [];
    waxTempRange = ski.waxTempRange || '';
    waxItems = [
      {
        id: null,
        label: waxLabel,
        color: waxColors[0] || '',
        tempRange: waxTempRange,
      },
    ];
  } else {
    waxLabel = t('waxState.noWaxRecorded');
  }

  const rawGripIds =
    Array.isArray(ski.gripWaxIds) && ski.gripWaxIds.length > 0
      ? ski.gripWaxIds
      : ski.gripWaxId
        ? [ski.gripWaxId]
        : [];
  const catalogGripWaxes = rawGripIds
    .map((id) => getWaxById(id))
    .filter(Boolean);

  let gripWaxLabel = '';
  let gripWaxColors = [];
  let gripWaxItems = [];

  if (catalogGripWaxes.length > 0) {
    gripWaxItems = catalogGripWaxes.map((w) => ({
      id: w.id,
      label: formatWaxLabel(w),
      color: w.color || '',
      tempRange: w.tempRange || '',
    }));
    gripWaxLabel = gripWaxItems.map((w) => w.label).join(' + ');
    gripWaxColors = gripWaxItems.map((w) => w.color).filter(Boolean);
  } else if (ski.gripWaxLabel) {
    gripWaxLabel = ski.gripWaxLabel;
    gripWaxColors =
      Array.isArray(ski.gripWaxColors) && ski.gripWaxColors.length > 0
        ? ski.gripWaxColors.filter(Boolean)
        : ski.gripWaxColor
          ? [ski.gripWaxColor]
          : [];
    gripWaxItems = [
      {
        id: null,
        label: gripWaxLabel,
        color: gripWaxColors[0] || '',
        tempRange: '',
      },
    ];
  }

  return {
    stateKey,
    waxLabel,
    waxColor: waxColors[0] || '',
    waxColors,
    waxTempRange,
    waxItems,
    gripWaxLabel,
    gripWaxColor: gripWaxColors[0] || '',
    gripWaxColors,
    gripWaxItems,
    handStructureId,
    handStructureLabel,
    baseCleaningId,
    baseCleaningLabel,
    updatedAt: ski.waxUpdatedAt || ski.timestamp || null,
  };
}

/**
 * Creates a ski card tailored for the Wax Status overview page.
 * @param {object} ski
 * @param {(ski: object) => void} onSelect
 * @returns {HTMLElement}
 */
export function createWaxSkiCard(ski, onSelect) {
  const parsedColor = parseSkiColor(ski.color);
  const article = document.createElement('article');

  article.className = parsedColor
    ? 'ski-card ski-card--colored border rounded-[22px] px-4 py-3.5 transition-all duration-300 cursor-pointer select-none active:scale-[0.99]'
    : 'ski-card bg-card-dark border border-subtle rounded-[22px] px-4 py-3.5 shadow-lg transition-all duration-300 cursor-pointer select-none active:scale-[0.99] hover:border-subtle/80 hover:shadow-primary/5';

  if (parsedColor) {
    article.style.setProperty('--ski-rgb', parsedColor.rgb);
    article.style.setProperty('--ski-hex', parsedColor.hex);
  }

  article.setAttribute('data-ski-id', ski.id);
  article.setAttribute('role', 'button');
  article.setAttribute('tabindex', '0');
  article.setAttribute('aria-expanded', 'false');

  let typeLabel = t('category.skating');
  let typeBadgeClass = 'bg-blue-500/20 text-blue-400 border border-blue-500/30';
  if (ski.type === 'classic') {
    typeLabel = t('category.classic');
    typeBadgeClass =
      'bg-amber-500/20 text-amber-400 border border-amber-500/30';
  } else if (ski.type === 'double-poling') {
    typeLabel = t('category.doublePoling');
    typeBadgeClass =
      'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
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

  const skiNumber = String(ski.serial || ski.number || '').trim();
  const athleteName = String(ski.athleteName || ski.athlete || '').trim();
  const summary = resolveSkiWaxSummary(ski);
  const visuals = getWaxStateVisuals(summary.stateKey);

  const relativeTime = summary.updatedAt
    ? formatRelativeWaxAge(summary.updatedAt)
    : t('waxTime.never');
  const shortDate = summary.updatedAt
    ? formatWaxShortDate(summary.updatedAt)
    : '';

  const waxSwatchHtml =
    summary.waxColors.length > 1
      ? `<span class="flex items-center -space-x-1 shrink-0">${summary.waxColors
          .slice(0, 4)
          .map(
            (c) =>
              `<span class="w-3 h-3 rounded-full border border-white/35 shadow-sm" style="background-color: ${escapeHtml(c)};"></span>`
          )
          .join('')}</span>`
      : summary.waxColor
        ? `<span class="w-3 h-3 rounded-full shrink-0 border border-white/30 shadow-sm" style="background-color: ${escapeHtml(summary.waxColor)};"></span>`
        : `<span class="material-symbols-outlined text-[15px] text-off-white/40 shrink-0">opacity</span>`;

  const tempRangeHtml = summary.waxTempRange
    ? `<span class="text-[11px] text-off-white/50 font-medium shrink-0">(${escapeHtml(summary.waxTempRange)})</span>`
    : '';

  const gripSwatchHtml =
    summary.gripWaxColors.length > 1
      ? `<span class="flex items-center -space-x-1 shrink-0">${summary.gripWaxColors
          .slice(0, 4)
          .map(
            (c) =>
              `<span class="w-2.5 h-2.5 rounded-full border border-white/35 shadow-sm" style="background-color: ${escapeHtml(c)};"></span>`
          )
          .join('')}</span>`
      : summary.gripWaxColor
        ? `<span class="w-2.5 h-2.5 rounded-full shrink-0 border border-white/30 shadow-sm" style="background-color: ${escapeHtml(summary.gripWaxColor)};"></span>`
        : '';

  const gripHtml =
    ski.type === 'classic' && summary.gripWaxLabel
      ? `
        <div class="flex items-center gap-1.5 text-[11px] text-amber-300/90 pt-0.5 truncate">
          <span class="font-semibold uppercase tracking-wider text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/25 shrink-0">${escapeHtml(t('wax.gripShort'))}</span>
          ${gripSwatchHtml}
          <span class="truncate">${escapeHtml(summary.gripWaxLabel)}</span>
        </div>
      `
      : '';

  const prepChips = [];
  if (summary.baseCleaningLabel) {
    prepChips.push(
      `<span class="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-400/25 max-w-full"><span class="material-symbols-outlined text-[12px] shrink-0">cleaning_services</span><span class="truncate">${escapeHtml(summary.baseCleaningLabel)}</span></span>`
    );
  }
  if (summary.handStructureLabel) {
    prepChips.push(
      `<span class="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-300 border border-sky-400/25 max-w-full"><span class="material-symbols-outlined text-[12px] shrink-0">texture</span><span class="truncate">${escapeHtml(summary.handStructureLabel)}</span></span>`
    );
  }
  const prepChipsHtml =
    prepChips.length > 0
      ? `<div class="flex items-center gap-1.5 flex-wrap pt-0.5">${prepChips.join('')}</div>`
      : '';

  const chevronStyle = parsedColor
    ? `style="color: rgba(${parsedColor.rgb}, 0.75);"`
    : '';
  const chevronColorClass = parsedColor ? '' : 'text-light-blue-info/40';

  article.innerHTML = `
    <div class="flex items-center justify-between gap-2.5">
      <div class="space-y-0.5 min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <h2 class="text-[18px] sm:text-[20px] font-bold text-off-white leading-tight">
            ${escapeHtml(brandName)}
          </h2>
          <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${typeBadgeClass}">
            ${escapeHtml(typeLabel)}
          </span>
        </div>

        <p class="text-[14px] sm:text-[15px] font-semibold text-off-white/80 leading-snug truncate">
          ${escapeHtml(skiModelName || t('common.unknown'))}
        </p>
      </div>

      <div class="flex items-center gap-1.5 shrink-0">
        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${visuals.badgeClass}">
          <span class="material-symbols-outlined text-[14px]">${escapeHtml(visuals.icon)}</span>
          <span>${escapeHtml(visuals.label)}</span>
        </span>
        <button
          type="button"
          data-action="toggle-expand"
          aria-label="Auf- oder zuklappen"
          class="ski-card-expand-btn p-1 -m-1 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors shrink-0"
        >
          <span class="material-symbols-outlined ski-card-expand-icon text-[30px] ${chevronColorClass} transition-transform duration-300" ${chevronStyle}>expand_more</span>
        </button>
      </div>
    </div>

    <div class="mt-2.5 bg-deep-charcoal/65 border border-white/10 rounded-2xl px-3.5 py-2.5 space-y-1">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          ${waxSwatchHtml}
          <span class="text-xs font-semibold text-off-white truncate">
            ${escapeHtml(summary.waxLabel)}
          </span>
          ${tempRangeHtml}
        </div>
      </div>

      ${gripHtml}
      ${prepChipsHtml}

      <div class="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-off-white/55">
        <span class="inline-flex items-center gap-1 font-medium text-light-blue-info/85">
          <span class="material-symbols-outlined text-[13px]">schedule</span>
          <span>${escapeHtml(relativeTime)}</span>
        </span>
        <span>${escapeHtml(shortDate)}</span>
      </div>
    </div>

    <!-- Expandable Details Drawer (Schliff, Nummer, Athletenname) -->
    <div class="ski-card-details-drawer">
      <div class="ski-card-details-inner">
        <div class="space-y-2 pt-2.5 mt-2.5 border-t border-white/10">
          <div class="grid grid-cols-1 gap-1.5 text-sm text-off-white/60">
            <div class="flex items-center justify-between py-0.5">
              <span class="text-xs text-light-blue-info/70 font-medium">${escapeHtml(t('card.grindPrefix'))}</span>
              <span class="text-xs font-semibold text-off-white">${escapeHtml(ski.grind || t('color.default'))}</span>
            </div>

            <div class="flex items-center justify-between py-0.5">
              <span class="text-xs text-light-blue-info/70 font-medium">${escapeHtml(t('card.skiNumberPrefix'))}</span>
              <span class="text-xs font-semibold text-off-white">${escapeHtml(skiNumber || t('common.unknown'))}</span>
            </div>

            <div class="flex items-center justify-between py-0.5">
              <span class="text-xs text-light-blue-info/70 font-medium">${escapeHtml(t('card.athleteName'))}</span>
              <span class="text-xs font-semibold text-off-white">${escapeHtml(athleteName || t('common.unknown'))}</span>
            </div>
          </div>

          ${
            typeof onSelect === 'function'
              ? `
            <div class="pt-1.5 flex justify-end">
              <button
                type="button"
                data-action="open-detail"
                class="ski-card-detail-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-off-white border border-white/10 hover:border-white/20 active:scale-95 transition-all shadow-sm"
              >
                <span>${escapeHtml(t('card.viewDetails') || 'Details')}</span>
                <span class="material-symbols-outlined text-[15px] text-light-blue-info">open_in_new</span>
              </button>
            </div>
          `
              : ''
          }
        </div>
      </div>
    </div>
  `;

  const triggerSelect = () => {
    if (typeof onSelect === 'function') {
      onSelect(ski);
    } else {
      window.location.href = `ski-detail.html?skiId=${encodeURIComponent(ski.id)}&from=wax-status`;
    }
  };

  article.addEventListener('click', (e) => {
    // 1. Toggle button explicitly expands/collapses
    const toggleBtn = e.target.closest('[data-action="toggle-expand"]');
    if (toggleBtn) {
      e.stopPropagation();
      const isExpanded = article.classList.toggle('is-expanded');
      article.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
      return;
    }

    // 2. Detail button always opens details
    const detailBtn = e.target.closest('[data-action="open-detail"]');
    if (detailBtn) {
      e.stopPropagation();
      triggerSelect();
      return;
    }

    // 3. Check if already expanded (via class or via hover on desktop)
    const isCurrentlyExpanded =
      article.classList.contains('is-expanded') ||
      (window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
        article.matches(':hover'));

    if (isCurrentlyExpanded) {
      triggerSelect();
      return;
    }

    // Otherwise expand the card first
    article.classList.add('is-expanded');
    article.setAttribute('aria-expanded', 'true');
  });

  article.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const toggleBtn = e.target.closest('[data-action="toggle-expand"]');
      if (toggleBtn) return;

      e.preventDefault();
      const isCurrentlyExpanded =
        article.classList.contains('is-expanded') ||
        (window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
          article.matches(':hover'));

      if (isCurrentlyExpanded) {
        triggerSelect();
      } else {
        article.classList.add('is-expanded');
        article.setAttribute('aria-expanded', 'true');
      }
    }
  });

  return article;
}
