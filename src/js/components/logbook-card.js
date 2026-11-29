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
  const card = document.createElement('button');
  card.type = 'button';
  const rgb = toRgb(entry.skiColor);
  card.className = rgb
    ? 'ski-card ski-card--colored w-full text-left border rounded-[24px] p-4 space-y-3 transition-all active:scale-[0.99] cursor-pointer hover:shadow-lg'
    : 'ski-card w-full text-left bg-card-dark border border-subtle rounded-[24px] p-4 space-y-3 shadow-lg transition-all active:scale-[0.99] cursor-pointer hover:shadow-lg';
  if (rgb) card.style.setProperty('--ski-rgb', rgb);

  const category = entry.skiCategory || 'skating';
  const categoryLabel = t(`category.${category === 'classic' ? 'classic' : category === 'double-poling' ? 'doublePoling' : 'skating'}`);
  const sessionKey = entry.sessionType || 'training';
  const sessionLabel = t(`logbook.${sessionKey === 'race' ? 'race' : sessionKey === 'test' ? 'test' : 'training'}`);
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
  const rating = rawRating > 0 ? Math.max(1, Math.min(10, Math.round(rawRating))) : 0;
  const glideLabel = entry.wax?.glideWaxLabel || '—';
  const tempRange = entry.wax?.glideWaxTempRange
    ? `<span class="text-[11px] text-off-white/50 font-medium shrink-0">(${escapeHtml(entry.wax.glideWaxTempRange)})</span>`
    : '';

  card.innerHTML = `
    <div class="flex items-start justify-between gap-2.5">
      <div class="space-y-1 min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <h2 class="text-[20px] font-bold text-off-white leading-tight">${escapeHtml(skiBrand)}</h2>
          <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${categoryBadges[category] || categoryBadges.skating}">${escapeHtml(categoryLabel)}</span>
        </div>
        <p class="text-[15px] font-semibold text-off-white/80 leading-snug">${escapeHtml(skiModel)}</p>
        <p class="text-sm font-medium text-off-white/50">${escapeHtml(t('card.grindPrefix'))}: ${escapeHtml(entry.skiGrind || t('color.default'))}</p>
        <p class="text-sm font-medium text-off-white/50">${escapeHtml(t('card.skiNumberPrefix'))}: ${escapeHtml(entry.skiSerial || t('common.unknown'))}</p>
        <p class="text-sm font-medium text-off-white/50">${escapeHtml(t('card.athleteName'))}: ${escapeHtml(entry.athleteName || t('common.unknown'))}</p>
      </div>
      <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 border ${sessionBadges[sessionKey] || sessionBadges.training}">${escapeHtml(sessionLabel)}</span>
    </div>

    <div class="bg-deep-charcoal/65 border border-white/10 rounded-2xl px-3.5 py-2.5 space-y-1">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <span class="w-3 h-3 rounded-full shrink-0 border border-white/30 shadow-sm" style="background-color:${escapeHtml(entry.wax?.glideWaxColor || '#94a3b8')}"></span>
          <span class="text-xs font-semibold text-off-white truncate">${escapeHtml(glideLabel)}</span>
          ${tempRange}
        </div>
        <span class="material-symbols-outlined text-[18px] text-off-white/35 shrink-0">chevron_right</span>
      </div>
      ${entry.wax?.gripWaxLabel ? `<div class="flex items-center gap-1.5 text-[11px] text-amber-300/90 pt-0.5 truncate"><span class="font-semibold uppercase tracking-wider text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/25 shrink-0">${escapeHtml(t('wax.gripShort'))}</span><span class="truncate">${escapeHtml(entry.wax.gripWaxLabel)}</span></div>` : ''}
      <div class="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-off-white/55">
        <span class="inline-flex items-center gap-1 font-medium text-light-blue-info/85"><span class="material-symbols-outlined text-[13px]">schedule</span><span>${escapeHtml(entry.time || t('logbook.sessionLogged'))}</span></span>
        <span>${escapeHtml(formatDate(entry.date))}</span>
      </div>
    </div>

    <div class="flex items-center justify-between gap-3 px-1">
      <span class="text-xs text-off-white/55 truncate">${escapeHtml(entry.location || t('logbook.noLocation'))}${conditions ? ` · ${escapeHtml(conditions)}` : ''}</span>
      <span class="text-xs text-amber-300 font-semibold shrink-0">${rating > 0 ? `★ ${rating}/10` : '—'}${entry.performance?.distanceKm ? ` <span class="text-off-white/55">· ${escapeHtml(entry.performance.distanceKm)} km</span>` : ''}</span>
    </div>`;

  card.addEventListener('click', () => onOpen(entry));
  return card;
}
