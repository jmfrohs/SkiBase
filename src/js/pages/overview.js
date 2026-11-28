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

import { getStoredSkis, deleteSkiById } from '../data/ski-storage.js';
import { createSkiCard } from '../components/ski-card.js';
import {
  initDetailModal,
  openDetailModal,
} from '../components/detail-modal.js';
import { openFeatureNotice } from '../utils/notices.js';

/**
 * Renders the ski list based on the search query.
 */
export function renderSkis() {
  const skiContainer = document.getElementById('skiContainer');
  if (!skiContainer) return;

  const skis = getStoredSkis();

  // If no skis exist at all
  if (skis.length === 0) {
    skiContainer.innerHTML = `
      <div class="flex flex-col items-center justify-center py-16 px-4 text-center space-y-4">
        <div class="w-16 h-16 rounded-3xl bg-card-dark border border-subtle flex items-center justify-center text-primary shadow-inner">
          <span class="material-symbols-outlined text-[36px]">downhill_skiing</span>
        </div>
        <div class="space-y-1.5 max-w-[280px]">
          <h3 class="text-base font-bold text-off-white">Noch keine Ski vorhanden</h3>
        </div>
        <a
          href="new-ski.html"
          class="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-primary text-white text-xs font-bold shadow-lg shadow-primary/25 active:scale-95 transition-all hover:bg-primary/90 mt-2"
        >
          <span class="material-symbols-outlined text-[18px]">add</span>
          <span>Ersten Ski hinzufügen</span>
        </a>
      </div>
    `;
    return;
  }

  const searchInput = document.getElementById('searchInput');
  const query = (searchInput ? searchInput.value : '').trim().toLowerCase();

  let filtered = skis;

  if (query) {
    filtered = filtered.filter(
      (s) =>
        (s.name && s.name.toLowerCase().includes(query)) ||
        (s.brand && s.brand.toLowerCase().includes(query)) ||
        (s.model && s.model.toLowerCase().includes(query)) ||
        (s.type && s.type.toLowerCase().includes(query)) ||
        (s.type === 'double-poling' && 'double poling'.includes(query)) ||
        (s.type === 'classic' && 'klassisch'.includes(query)) ||
        (s.serial && String(s.serial).toLowerCase().includes(query)) ||
        (s.number && String(s.number).toLowerCase().includes(query)) ||
        (s.grind && s.grind.toLowerCase().includes(query)) ||
        (s.wax && s.wax.toLowerCase().includes(query)) ||
        (s.colorName && s.colorName.toLowerCase().includes(query)) ||
        (s.color && s.color.toLowerCase().includes(query)) ||
        (s.tags && s.tags.some((t) => t.toLowerCase().includes(query)))
    );
  }

  skiContainer.innerHTML = '';

  if (filtered.length === 0) {
    skiContainer.innerHTML = `
      <div class="flex flex-col items-center justify-center py-14 px-4 text-center space-y-2">
        <span class="material-symbols-outlined text-[32px] text-off-white/30">filter_alt_off</span>
        <p class="text-xs text-off-white/50">Keine Ski für diese Suche gefunden.</p>
      </div>
    `;
    return;
  }

  filtered.forEach((ski) => {
    const card = createSkiCard(ski, openDetailModal);
    skiContainer.appendChild(card);
  });
}

/**
 * Initializes the live search input listener.
 */
function initSearch() {
  const searchInputEl = document.getElementById('searchInput');
  if (searchInputEl) {
    searchInputEl.addEventListener('input', () => {
      renderSkis();
    });
  }
}

/**
 * Initializes menu and navigation buttons.
 */
function initMenuButtons() {
  const openMenuBtn = document.getElementById('openMenuBtn');
  const navSettingsBtn = document.getElementById('navSettingsBtn');

  if (openMenuBtn) {
    openMenuBtn.addEventListener('click', () =>
      openFeatureNotice('Menü & Einstellungen')
    );
  }
  if (navSettingsBtn) {
    navSettingsBtn.addEventListener('click', () =>
      openFeatureNotice('Menü & Einstellungen')
    );
  }
}

/**
 * Initializes listeners for elements requesting a feature notice.
 */
function initFeatureNotices() {
  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-feature-notice]');
    if (target) {
      const feature = target.getAttribute('data-feature-notice');
      if (feature) {
        openFeatureNotice(feature);
      }
    }
  });
}

/**
 * Initializes the overview page.
 */
export function initOverviewPage() {
  initSearch();
  initMenuButtons();
  initFeatureNotices();

  initDetailModal({
    onDeleteSki: (id) => {
      deleteSkiById(id);
      renderSkis();
    },
  });

  renderSkis();
}
