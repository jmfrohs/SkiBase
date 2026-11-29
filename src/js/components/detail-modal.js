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

import { t } from '../lang/lang.js';
import { getWaxStateVisuals, resolveSkiWaxSummary } from './wax-ski-card.js';
import { formatRelativeWaxAge } from '../utils/wax-time.js';
import { getLogStatsForSki } from '../data/logbook-storage.js';

let activeDetailSkiId = null;
let activeDetailSki = null;

const DEFAULT_TAG_KEYS = {
  'Kalter Pulver': 'tag.coldPowder',
  'Cold Powder': 'tag.coldPowder',
  Feinkörnig: 'tag.fineGrained',
  'Fine-grained': 'tag.fineGrained',
  Altschnee: 'tag.oldSnow',
  'Old Snow': 'tag.oldSnow',
  Universal: 'tag.universal',
  'Nasser Schnee': 'tag.wetSnow',
  'Wet Snow': 'tag.wetSnow',
  Grobkörnig: 'tag.coarseGrained',
  'Coarse-grained': 'tag.coarseGrained',
};

/**
 * Opens and populates the ski detail modal with the provided ski data.
 * @param {object} ski
 */
export function openDetailModal(ski) {
  if (!ski) return;
  activeDetailSkiId = ski.id;
  activeDetailSki = ski;

  const titleEl = document.getElementById('detailSkiTitle');
  const waxEl = document.getElementById('detailWax');
  const grindEl = document.getElementById('detailGrind');
  const mileageEl = document.getElementById('detailMileage');
  const ratingEl = document.getElementById('detailRating');
  const tagsContainer = document.getElementById('detailTags');
  const modal = document.getElementById('skiDetailModal');

  if (titleEl) titleEl.textContent = ski.name;
  if (waxEl) {
    if (ski.waxState) {
      const summary = resolveSkiWaxSummary(ski);
      const visuals = getWaxStateVisuals(summary.stateKey);
      const age = summary.updatedAt
        ? ` · ${formatRelativeWaxAge(summary.updatedAt)}`
        : '';
      waxEl.textContent =
        summary.stateKey === 'dry'
          ? `${visuals.label}${age}`
          : `${summary.waxLabel} (${visuals.label}${age})`;
    } else {
      waxEl.textContent = ski.wax || '—';
    }
  }
  if (grindEl) grindEl.textContent = ski.grind ? `${ski.grind}` : '—';
  const stats = getLogStatsForSki(ski.id);
  if (mileageEl) mileageEl.textContent = stats.sessionCount ? `${stats.totalKm.toFixed(1)} km (${stats.sessionCount} Einsätze)` : 'Noch keine Einträge';
  if (ratingEl) ratingEl.textContent = stats.averageGlideRating ? `${'★'.repeat(Math.round(stats.averageGlideRating))}${'☆'.repeat(5-Math.round(stats.averageGlideRating))} (${stats.averageGlideRating.toFixed(1)} / 5)` : 'Noch keine Einträge';

  if (tagsContainer) {
    tagsContainer.innerHTML = '';
    const allTags = (ski.tags || []).map((tag) =>
      DEFAULT_TAG_KEYS[tag] ? t(DEFAULT_TAG_KEYS[tag]) : tag
    );
    if (ski.serial) allTags.push(`SN: ${ski.serial}`);
    allTags.forEach((tagText) => {
      const span = document.createElement('span');
      span.className =
        'px-2.5 py-1 rounded-full bg-off-white/10 text-xs text-off-white font-medium border border-subtle';
      span.textContent = tagText;
      tagsContainer.appendChild(span);
    });
  }

  if (modal) {
    modal.classList.remove('hidden');
  }
}

/**
 * Closes the ski detail modal and clears the active ski ID.
 */
export function closeDetailModal() {
  activeDetailSkiId = null;
  activeDetailSki = null;
  const modal = document.getElementById('skiDetailModal');
  if (modal) {
    modal.classList.add('hidden');
  }
}

/**
 * Initializes modal close and delete listeners.
 * @param {{ onDeleteSki?: (skiId: string) => void }} options
 */
export function initDetailModal({ onDeleteSki } = {}) {
  const modal = document.getElementById("skiDetailModal");
  const closeDetailBtn = document.getElementById("closeDetailBtn");
  const closeDetailActionBtn = document.getElementById("closeDetailActionBtn");
  const rewaxDetailSkiBtn = document.getElementById("rewaxDetailSkiBtn");
  const deleteDetailSkiBtn = document.getElementById("deleteDetailSkiBtn");
  const logDetailSkiBtn = document.getElementById('logDetailSkiBtn');
  if (logDetailSkiBtn) logDetailSkiBtn.addEventListener('click', () => { if (activeDetailSkiId) window.location.href = `logbook.html?skiId=${encodeURIComponent(String(activeDetailSkiId))}&new=1`; });

  if (closeDetailBtn) {
    closeDetailBtn.addEventListener("click", closeDetailModal);
  }

  if (closeDetailActionBtn) {
    closeDetailActionBtn.addEventListener("click", closeDetailModal);
  }

  if (rewaxDetailSkiBtn) {
    rewaxDetailSkiBtn.addEventListener("click", () => {
      if (!activeDetailSkiId) return;
      const targetId = encodeURIComponent(String(activeDetailSkiId));
      window.location.href = `wax-detail.html?skiId=${targetId}&openWax=1&from=overview`;
    });
  }

  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        closeDetailModal();
      }
    });
  }

  if (deleteDetailSkiBtn) {
    deleteDetailSkiBtn.addEventListener('click', () => {
      if (!activeDetailSkiId) return;
      if (confirm(t('detail.confirmDelete'))) {
        const idToDelete = activeDetailSkiId;
        closeDetailModal();
        if (typeof onDeleteSki === 'function') {
          onDeleteSki(idToDelete);
        }
      }
    });
  }

  window.addEventListener('skibase:languagechange', () => {
    if (activeDetailSki) {
      openDetailModal(activeDetailSki);
    }
  });
}
