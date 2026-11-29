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
    hex: hex,
    rgb: `${r}, ${g}, ${b}`,
  };
}

/**
 * Creates and returns an <article> DOM element representing a ski card.
 * @param {object} ski
 * @param {(ski: object) => void} onSelect
 * @param {{
 *   isEditMode?: boolean,
 *   index?: number,
 *   total?: number,
 *   onMoveUp?: () => void,
 *   onMoveDown?: () => void
 * }} [options]
 * @returns {HTMLElement}
 */
export function createSkiCard(ski, onSelect, options = {}) {
  const {
    isEditMode = false,
    index = 0,
    total = 1,
    onMoveUp,
    onMoveDown,
  } = options;

  const parsedColor = parseSkiColor(ski.color);
  const article = document.createElement('article');
  const interactionClasses = isEditMode
    ? 'select-none cursor-grab active:cursor-grabbing'
    : 'active:scale-[0.99] cursor-pointer';

  article.className = parsedColor
    ? `ski-card ski-card--colored border rounded-[24px] p-5 space-y-3.5 transition-all ${interactionClasses}`
    : `ski-card bg-card-dark border border-subtle rounded-[24px] p-5 shadow-lg space-y-3.5 transition-all ${interactionClasses} hover:border-subtle/80 hover:shadow-primary/5`;

  if (parsedColor) {
    article.style.setProperty('--ski-rgb', parsedColor.rgb);
    article.style.setProperty('--ski-hex', parsedColor.hex);
  }

  article.setAttribute('data-ski-id', ski.id);

  // Category type badges
  let typeLabel = t('category.skating');
  let typeBadgeClass = 'bg-blue-500/20 text-blue-400 border border-blue-500/30';
  if (ski.type === 'classic') {
    typeLabel = t('category.classic');
    typeBadgeClass = 'bg-amber-500/20 text-amber-400 border border-amber-500/30';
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

  const chevronStyle = parsedColor
    ? `style="color: rgba(${parsedColor.rgb}, 0.75);"`
    : '';
  const chevronColorClass = parsedColor ? '' : 'text-light-blue-info/30';

  const isFirst = index <= 0;
  const isLast = index >= total - 1;

  const rightControlHtml = isEditMode
    ? `
      <div class="flex items-center gap-1.5 shrink-0">
        <div
          data-drag-handle
          class="ski-drag-handle w-9 h-16 rounded-xl bg-off-white/5 border border-subtle flex items-center justify-center text-off-white/70 hover:text-white hover:bg-off-white/10 cursor-grab active:cursor-grabbing touch-none transition-colors"
          title="${escapeHtml(t('card.dragToMove'))}"
        >
          <span class="material-symbols-outlined text-[24px]">drag_indicator</span>
        </div>
      </div>
    `
    : `<span class="material-symbols-outlined text-[40px] ${chevronColorClass} shrink-0" ${chevronStyle}>chevron_right</span>`;

  article.innerHTML = `
    <div class="flex items-center justify-between gap-3">
      <div class="space-y-1 min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <h2 class="text-[20px] font-bold text-off-white leading-tight">
            ${escapeHtml(brandName)}
          </h2>
          <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${typeBadgeClass}">
            ${escapeHtml(typeLabel)}
          </span>
        </div>

        <p class="text-[15px] font-semibold text-off-white/80 leading-snug">
          ${escapeHtml(skiModelName)}
        </p>

        <p class="text-sm font-medium text-off-white/50">
          ${escapeHtml(t('card.grindPrefix'))}: ${escapeHtml(ski.grind || t('color.default'))}
        </p>

        <p class="text-sm font-medium text-off-white/50">
          ${escapeHtml(t('card.skiNumberPrefix'))}: ${escapeHtml(skiNumber || t('common.unknown'))}
        </p>

        <p class="text-sm font-medium text-off-white/50">
          ${escapeHtml(t('card.athleteName'))}: ${escapeHtml(athleteName || t('common.unknown'))}
        </p>
      </div>

      ${rightControlHtml}
    </div>
  `;

  if (isEditMode) {
    const upBtn = article.querySelector('[data-move-up]');
    const downBtn = article.querySelector('[data-move-down]');

    if (upBtn && typeof onMoveUp === 'function') {
      upBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        onMoveUp();
      });
    }
    if (downBtn && typeof onMoveDown === 'function') {
      downBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        onMoveDown();
      });
    }
  } else if (typeof onSelect === 'function') {
    article.addEventListener('click', () => onSelect(ski));
  }

  return article;
}
