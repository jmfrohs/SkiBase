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
import { t } from '../lang/lang.js';
import {
  translatePrecipitation,
  translateSnowType,
  translateTrackCondition,
} from '../data/conditions-catalog.js';

const categoryBadges = {
  skating: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  classic: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'double-poling': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
};
const sessionBadges = {
  training: 'bg-sky-500/20 text-sky-300 border-sky-400/35',
  race: 'bg-rose-500/20 text-rose-300 border-rose-400/35',
  test: 'bg-violet-500/20 text-violet-300 border-violet-400/35',
};

function toRgb(rawColor) {
  const hex = String(rawColor || '').replace('#', '');
  return /^[0-9a-f]{6}$/i.test(hex)
    ? `${parseInt(hex.slice(0, 2), 16)}, ${parseInt(hex.slice(2, 4), 16)}, ${parseInt(hex.slice(4, 6), 16)}`
    : null;
}

function formatDate(date) {
  if (!date) return '';
  const parsed = new Date(`${date}T12:00:00`);
  return Number.isNaN(parsed.getTime())
    ? date
    : new Intl.DateTimeFormat(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(parsed);
}

export function createLogbookCard(entry, onOpen) {
  const article = document.createElement('article');
  const rgb = toRgb(entry.skiColor);
  article.className = rgb
    ? 'ski-card ski-card--colored w-full text-left border rounded-[22px] px-4 py-3.5 transition-all duration-300 cursor-pointer select-none active:scale-[0.99]'
    : 'ski-card w-full text-left bg-card-dark border border-subtle rounded-[22px] px-4 py-3.5 shadow-lg transition-all duration-300 cursor-pointer select-none active:scale-[0.99] hover:border-subtle/80 hover:shadow-primary/5';
  if (rgb) article.style.setProperty('--ski-rgb', rgb);

  if (entry.id != null) {
    article.setAttribute('data-entry-id', String(entry.id));
  }
  article.setAttribute('role', 'button');
  article.setAttribute('tabindex', '0');
  article.setAttribute('aria-expanded', 'false');

  const category = entry.skiCategory || 'skating';
  const categoryLabel = t(
    `category.${category === 'classic' ? 'classic' : category === 'double-poling' ? 'doublePoling' : 'skating'}`
  );
  const sessionKey = entry.sessionType || 'training';
  const sessionLabel = t(
    `logbook.${sessionKey === 'race' ? 'race' : sessionKey === 'test' ? 'test' : 'training'}`
  );
  const skiBrand = entry.skiBrand || t('common.unknown');
  const skiModel = entry.skiModel || entry.skiName || t('logbook.deletedSki');
  const snow = (entry.conditions?.snowTypes || []).map((value) =>
    translateSnowType(value)
  );
  const precip = entry.conditions?.precipitation
    ? translatePrecipitation(entry.conditions.precipitation)
    : '';
  const track = entry.conditions?.trackCondition
    ? translateTrackCondition(entry.conditions.trackCondition)
    : '';
  const conditions = [
    entry.conditions?.snowTemp != null ? `${entry.conditions.snowTemp} °C` : '',
    ...snow,
    precip,
    track,
  ]
    .filter(Boolean)
    .join(' · ');
  const rawRating = Number(entry.performance?.glideRating) || 0;
  const rating =
    rawRating > 0 ? Math.max(1, Math.min(10, Math.round(rawRating))) : 0;
  const glideLabel = entry.wax?.glideWaxLabel || '—';
  const tempRange = entry.wax?.glideWaxTempRange
    ? `<span class="text-[11px] text-off-white/50 font-medium shrink-0">(${escapeHtml(entry.wax.glideWaxTempRange)})</span>`
    : '';

  const chevronStyle = rgb ? `style="color: rgba(${rgb}, 0.75);"` : '';
  const chevronColorClass = rgb ? '' : 'text-light-blue-info/40';

  const distanceRowHtml = entry.performance?.distanceKm
    ? `
            <div class="flex items-center justify-between gap-3 py-0.5">
              <span class="text-xs text-light-blue-info/70 font-medium shrink-0">${escapeHtml(t('logbook.performance'))}</span>
              <span class="text-xs font-semibold text-off-white text-right">${escapeHtml(entry.performance.distanceKm)} km</span>
            </div>
          `
    : '';

  const conditionsRowHtml = conditions
    ? `
            <div class="flex items-start justify-between gap-3 py-0.5">
              <span class="text-xs text-light-blue-info/70 font-medium shrink-0">${escapeHtml(t('logbook.conditions'))}</span>
              <span class="text-xs font-semibold text-off-white text-right">${escapeHtml(conditions)}</span>
            </div>
          `
    : '';

  article.innerHTML = `
    <div class="flex items-center justify-between gap-2.5">
      <div class="space-y-0.5 min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <h2 class="text-[18px] sm:text-[20px] font-bold text-off-white leading-tight">${escapeHtml(skiBrand)}</h2>
          <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${categoryBadges[category] || categoryBadges.skating}">${escapeHtml(categoryLabel)}</span>
        </div>
        <p class="text-[14px] sm:text-[15px] font-semibold text-off-white/80 leading-snug truncate">${escapeHtml(skiModel)}</p>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 border ${sessionBadges[sessionKey] || sessionBadges.training}">${escapeHtml(sessionLabel)}</span>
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
          <span class="w-3 h-3 rounded-full shrink-0 border border-white/30 shadow-sm" style="background-color:${escapeHtml(entry.wax?.glideWaxColor || '#94a3b8')}"></span>
          <span class="text-xs font-semibold text-off-white truncate">${escapeHtml(glideLabel)}</span>
          ${tempRange}
        </div>
      </div>
      ${entry.wax?.gripWaxLabel ? `<div class="flex items-center gap-1.5 text-[11px] text-amber-300/90 pt-0.5 truncate"><span class="font-semibold uppercase tracking-wider text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/25 shrink-0">${escapeHtml(t('wax.gripShort'))}</span><span class="truncate">${escapeHtml(entry.wax.gripWaxLabel)}</span></div>` : ''}
      <div class="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-off-white/55">
        <span class="inline-flex items-center gap-1 font-medium text-light-blue-info/85"><span class="material-symbols-outlined text-[13px]">schedule</span><span>${escapeHtml(entry.time || t('logbook.sessionLogged'))}</span></span>
        <span>${escapeHtml(formatDate(entry.date))}</span>
      </div>
    </div>

    <!-- Expandable Details Drawer (Schliff, Nummer, Athlet, Ort, Bedingungen, Bewertung, Distanz) -->
    <div class="ski-card-details-drawer">
      <div class="ski-card-details-inner">
        <div class="space-y-2 pt-2.5 mt-2.5 border-t border-white/10">
          <div class="grid grid-cols-1 gap-1.5 text-sm text-off-white/60">
            <div class="flex items-center justify-between gap-3 py-0.5">
              <span class="text-xs text-light-blue-info/70 font-medium shrink-0">${escapeHtml(t('card.grindPrefix'))}</span>
              <span class="text-xs font-semibold text-off-white text-right">${escapeHtml(entry.skiGrind || t('color.default'))}</span>
            </div>

            <div class="flex items-center justify-between gap-3 py-0.5">
              <span class="text-xs text-light-blue-info/70 font-medium shrink-0">${escapeHtml(t('card.skiNumberPrefix'))}</span>
              <span class="text-xs font-semibold text-off-white text-right">${escapeHtml(entry.skiSerial || t('common.unknown'))}</span>
            </div>

            <div class="flex items-center justify-between gap-3 py-0.5">
              <span class="text-xs text-light-blue-info/70 font-medium shrink-0">${escapeHtml(t('card.athleteName'))}</span>
              <span class="text-xs font-semibold text-off-white text-right">${escapeHtml(entry.athleteName || t('common.unknown'))}</span>
            </div>

            <div class="flex items-center justify-between gap-3 py-0.5">
              <span class="text-xs text-light-blue-info/70 font-medium shrink-0">${escapeHtml(t('logbook.location'))}</span>
              <span class="text-xs font-semibold text-off-white text-right">${escapeHtml(entry.location || t('logbook.noLocation'))}</span>
            </div>

            ${conditionsRowHtml}

            <div class="flex items-center justify-between gap-3 py-0.5">
              <span class="text-xs text-light-blue-info/70 font-medium shrink-0">${escapeHtml(t('detail.glideRating'))}</span>
              <span class="text-xs font-semibold text-amber-300 text-right">${rating > 0 ? `★ ${rating}/10` : '—'}</span>
            </div>

            ${distanceRowHtml}
          </div>

          ${
            typeof onOpen === 'function'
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
    </div>`;

  const triggerSelect = () => {
    if (typeof onOpen === 'function') {
      onOpen(entry);
    } else if (entry && entry.id != null) {
      window.location.href = `log-detail.html?id=${encodeURIComponent(String(entry.id))}`;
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
