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
  deleteSkiById,
  reorderSkisByIds,
  moveSki,
} from '../data/ski-storage.js';
import { brandModels } from '../data/ski-models.js';
import { createSkiCard } from '../components/ski-card.js';
import {
  initDetailModal,
  openDetailModal,
} from '../components/detail-modal.js';
import { openFeatureNotice } from '../utils/notices.js';
import { t } from '../lang/lang.js';
import { escapeHtml } from '../utils/dom.js';

const STANDARD_GRINDS = [
  { value: 'C1-1', i18nKey: 'grind.c1_1' },
  { value: 'UN1', i18nKey: 'grind.un1' },
  { value: 'K2', i18nKey: 'grind.k2' },
  { value: 'AM6', i18nKey: 'grind.am6' },
];

const FILTER_DROPDOWN_IDS = [
  {
    name: 'brand',
    triggerId: 'filterBrandTrigger',
    menuId: 'filterBrandMenu',
    chevronId: 'filterBrandChevron',
  },
  {
    name: 'type',
    triggerId: 'filterTypeTrigger',
    menuId: 'filterTypeMenu',
    chevronId: 'filterTypeChevron',
  },
  {
    name: 'name',
    triggerId: 'filterNameTrigger',
    menuId: 'filterNameMenu',
    chevronId: 'filterNameChevron',
  },
  {
    name: 'grind',
    triggerId: 'filterGrindTrigger',
    menuId: 'filterGrindMenu',
    chevronId: 'filterGrindChevron',
  },
];

let isEditMode = false;
let isMenuOpen = false;
let isFilterPanelOpen = false;
let activeFilterDropdown = null;
let filterOverflowTimer = null;
let finishPendingDropImmediately = null;

const filterState = {
  brands: new Set(),
  type: 'all',
  name: '',
  grinds: new Set(),
};

/**
 * Smoothly animates `.ski-card` position changes inside `container` using FLIP.
 * @param {HTMLElement} container
 * @param {() => void} mutateDom
 */
function animateContainerFlip(container, mutateDom) {
  const prevTops = new Map();
  container.querySelectorAll('.ski-card').forEach((el) => {
    if (!el.classList.contains('ski-card--placeholder')) {
      prevTops.set(el.getAttribute('data-ski-id'), el.getBoundingClientRect().top);
    }
  });

  mutateDom();

  const movedElements = [];
  container.querySelectorAll('.ski-card').forEach((el) => {
    if (el.classList.contains('ski-card--placeholder')) return;
    const id = el.getAttribute('data-ski-id');
    if (!prevTops.has(id)) return;

    const deltaY = prevTops.get(id) - el.getBoundingClientRect().top;
    if (Math.abs(deltaY) < 0.5) return;

    el.style.transition = 'none';
    el.style.transform = `translate3d(0, ${deltaY}px, 0)`;
    movedElements.push(el);
  });

  if (movedElements.length === 0) return;

  // Force synchronous reflow so the inverted transform is committed before playing
  void container.offsetHeight;

  movedElements.forEach((el) => {
    el.style.transition = 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)';
    el.style.transform = '';

    const cleanup = (ev) => {
      if (ev.propertyName !== 'transform') return;
      el.style.transition = '';
      el.removeEventListener('transitionend', cleanup);
    };
    el.addEventListener('transitionend', cleanup);
  });
}

/**
 * Returns the true layout viewport top of an element, ignoring active CSS translateY.
 * @param {HTMLElement} el
 * @returns {{ top: number, height: number }}
 */
function getLayoutVerticalBounds(el) {
  const rect = el.getBoundingClientRect();
  const transformVal = window.getComputedStyle(el).transform;
  let translateY = 0;

  if (transformVal && transformVal !== 'none') {
    try {
      translateY = new DOMMatrixReadOnly(transformVal).m42;
    } catch {
      translateY = 0;
    }
  }

  return {
    top: rect.top - translateY,
    height: rect.height,
  };
}

/**
 * Resolves a ski's display brand, falling back to the first word of its name.
 * @param {object} ski
 * @returns {string}
 */
export function resolveSkiBrand(ski) {
  if (ski && ski.brand && String(ski.brand).trim()) {
    return String(ski.brand).trim();
  }
  const rawName = String(ski?.name || '').trim();
  return rawName ? rawName.split(/\s+/)[0] : '';
}

/**
 * Collects all selectable brands (catalog brands + any custom brands on stored skis).
 * @param {Array<object>} skis
 * @returns {Array<{ key: string, label: string }>}
 */
function getAvailableBrands(skis) {
  const brandMap = new Map();
  Object.keys(brandModels).forEach((brand) => {
    brandMap.set(brand.toLowerCase(), brand);
  });
  skis.forEach((ski) => {
    const brand = resolveSkiBrand(ski);
    if (brand && !brandMap.has(brand.toLowerCase())) {
      brandMap.set(brand.toLowerCase(), brand);
    }
  });
  return [...brandMap.entries()].map(([key, label]) => ({ key, label }));
}

/**
 * Collects all selectable grinds (standard grinds + any custom grinds on stored skis).
 * @param {Array<object>} skis
 * @returns {Array<{ key: string, code: string, label: string }>}
 */
function getAvailableGrinds(skis) {
  const grindMap = new Map();
  STANDARD_GRINDS.forEach((g) => {
    grindMap.set(g.value.toLowerCase(), {
      key: g.value.toLowerCase(),
      code: g.value,
      label: t(g.i18nKey),
    });
  });
  skis.forEach((ski) => {
    const rawGrind = String(ski?.grind || '').trim();
    if (rawGrind && !grindMap.has(rawGrind.toLowerCase())) {
      grindMap.set(rawGrind.toLowerCase(), {
        key: rawGrind.toLowerCase(),
        code: rawGrind,
        label: rawGrind,
      });
    }
  });
  return [...grindMap.values()];
}

/**
 * Returns the number of currently active filter criteria.
 * @returns {number}
 */
function getActiveFilterCount() {
  return (
    filterState.brands.size +
    (filterState.type !== 'all' ? 1 : 0) +
    (filterState.name.trim() ? 1 : 0) +
    filterState.grinds.size
  );
}

/**
 * Resets all filter criteria back to their default unfiltered values.
 */
export function resetAllFilters() {
  filterState.brands.clear();
  filterState.type = 'all';
  filterState.name = '';
  filterState.grinds.clear();
  const filterNameInput = document.getElementById('filterNameInput');
  if (filterNameInput) {
    filterNameInput.value = '';
  }
}

/**
 * Filters an array of skis according to structured filter criteria and free-text search.
 * @param {Array<object>} skis
 * @param {{
 *   brands?: Set<string>,
 *   type?: string,
 *   name?: string,
 *   grinds?: Set<string>
 * }} filters
 * @param {string} [searchQuery='']
 * @returns {Array<object>}
 */
export function filterSkis(skis, filters = {}, searchQuery = '') {
  let result = Array.isArray(skis) ? skis : [];

  if (filters.brands && filters.brands.size > 0) {
    result = result.filter((s) =>
      filters.brands.has(resolveSkiBrand(s).toLowerCase())
    );
  }

  if (filters.type && filters.type !== 'all') {
    result = result.filter(
      (s) => (s.type || 'skating').toLowerCase() === filters.type
    );
  }

  const nameQuery = String(filters.name || '')
    .trim()
    .toLowerCase();
  if (nameQuery) {
    result = result.filter((s) => {
      const fullName = String(s.name || '').toLowerCase();
      const modelName = String(s.model || '').toLowerCase();
      const athleteName = String(
        s.athlete || s.athleteName || s.owner || ''
      ).toLowerCase();
      return (
        fullName.includes(nameQuery) ||
        modelName.includes(nameQuery) ||
        athleteName.includes(nameQuery)
      );
    });
  }

  if (filters.grinds && filters.grinds.size > 0) {
    result = result.filter((s) =>
      filters.grinds.has(String(s.grind || '').trim().toLowerCase())
    );
  }

  const query = String(searchQuery || '')
    .trim()
    .toLowerCase();
  if (query) {
    result = result.filter(
      (s) =>
        (s.name && s.name.toLowerCase().includes(query)) ||
        (s.brand && s.brand.toLowerCase().includes(query)) ||
        (s.model && s.model.toLowerCase().includes(query)) ||
        (s.type && s.type.toLowerCase().includes(query)) ||
        (s.type === 'double-poling' && 'double poling'.includes(query)) ||
        (s.type === 'classic' && 'klassisch'.includes(query)) ||
        (s.serial && String(s.serial).toLowerCase().includes(query)) ||
        (s.number && String(s.number).toLowerCase().includes(query)) ||
        (s.athleteName &&
          String(s.athleteName).toLowerCase().includes(query)) ||
        (s.athlete && String(s.athlete).toLowerCase().includes(query)) ||
        (s.grind && s.grind.toLowerCase().includes(query)) ||
        (s.wax && s.wax.toLowerCase().includes(query)) ||
        (s.colorName && s.colorName.toLowerCase().includes(query)) ||
        (s.color && s.color.toLowerCase().includes(query)) ||
        (s.tags && s.tags.some((tag) => tag.toLowerCase().includes(query)))
    );
  }

  return result;
}

/**
 * Opens or closes one of the four pill dropdown menus inside the top filter drawer.
 * @param {'brand'|'type'|'name'|'grind'|null} dropdownName
 */
function setActiveFilterDropdown(dropdownName) {
  activeFilterDropdown = dropdownName || null;

  FILTER_DROPDOWN_IDS.forEach(({ name, triggerId, menuId, chevronId }) => {
    const isOpen = activeFilterDropdown === name;
    const triggerEl = document.getElementById(triggerId);
    const menuEl = document.getElementById(menuId);
    const chevronEl = document.getElementById(chevronId);

    if (menuEl) {
      menuEl.classList.toggle('hidden', !isOpen);
    }
    if (triggerEl) {
      triggerEl.setAttribute('aria-expanded', String(isOpen));
    }
    if (chevronEl) {
      chevronEl.classList.toggle('rotate-180', isOpen);
    }
  });

  if (activeFilterDropdown === 'name') {
    const filterNameInput = document.getElementById('filterNameInput');
    if (filterNameInput) {
      requestAnimationFrame(() => filterNameInput.focus());
    }
  }
}

/**
 * Opens or closes the header three-dots dropdown menu.
 * @param {boolean} open
 */
function setMenuOpen(open) {
  isMenuOpen = Boolean(open);
  const menuEl = document.getElementById('headerDropdownMenu');
  const openMenuBtn = document.getElementById('openMenuBtn');

  if (menuEl) {
    menuEl.classList.toggle('hidden', !isMenuOpen);
  }
  if (openMenuBtn) {
    openMenuBtn.setAttribute('aria-expanded', String(isMenuOpen));
    openMenuBtn.classList.toggle('border-white/50', isMenuOpen);
    openMenuBtn.classList.toggle('border-white/20', !isMenuOpen);
  }
}

/**
 * Toggles header action buttons (add vs. reset filters, three-dots menu vs. green checkmark)
 * depending on whether filter drawer or edit mode is active.
 */
function syncHeaderActionButtons() {
  const showDoneBtn = isEditMode || isFilterPanelOpen;
  const addSkiHeaderBtn = document.getElementById('addSkiHeaderBtn');
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');
  const openMenuBtn = document.getElementById('openMenuBtn');
  const finishEditModeBtn = document.getElementById('finishEditModeBtn');

  if (addSkiHeaderBtn) {
    addSkiHeaderBtn.classList.toggle('hidden', isFilterPanelOpen);
  }
  if (resetFiltersBtn) {
    resetFiltersBtn.classList.toggle('hidden', !isFilterPanelOpen);
  }
  if (openMenuBtn) {
    openMenuBtn.classList.toggle('hidden', showDoneBtn);
  }
  if (finishEditModeBtn) {
    finishEditModeBtn.classList.toggle('hidden', !showDoneBtn);
  }
}

/**
 * Expands or collapses the top filter drawer right below the header.
 * @param {boolean} open
 */
export function setFilterPanelOpen(open) {
  isFilterPanelOpen = Boolean(open);
  const drawerEl = document.getElementById('skiFilterDrawer');
  const menuFilterSkiBtn = document.getElementById('menuFilterSkiBtn');

  if (filterOverflowTimer) {
    clearTimeout(filterOverflowTimer);
    filterOverflowTimer = null;
  }

  if (menuFilterSkiBtn) {
    menuFilterSkiBtn.classList.toggle('bg-emerald-500/10', isFilterPanelOpen);
  }

  syncHeaderActionButtons();

  if (!drawerEl) {
    renderSkis();
    return;
  }

  if (!isFilterPanelOpen) {
    setActiveFilterDropdown(null);
    drawerEl.classList.remove('is-overflow-visible');
    drawerEl.classList.remove('is-open');
    renderSkis();
    return;
  }

  renderSkis();
  drawerEl.classList.add('is-open');
  filterOverflowTimer = setTimeout(() => {
    if (isFilterPanelOpen) {
      drawerEl.classList.add('is-overflow-visible');
    }
  }, 280);
}

/**
 * Enables or disables ski reorder / edit mode in the overview.
 * @param {boolean} enabled
 */
export function setEditMode(enabled) {
  if (typeof finishPendingDropImmediately === 'function') {
    finishPendingDropImmediately();
  }

  isEditMode = Boolean(enabled);
  if (isEditMode && isFilterPanelOpen) {
    setFilterPanelOpen(false);
  }

  const searchInput = document.getElementById('searchInput');

  syncHeaderActionButtons();

  if (searchInput) {
    searchInput.disabled = isEditMode;
  }

  renderSkis();
}

/**
 * Collects distinct display names / models from stored skis for quick selection in the Name dropdown.
 * @param {Array<object>} skis
 * @returns {Array<string>}
 */
function getAvailableSkiNames(skis) {
  const seen = new Set();
  const names = [];
  skis.forEach((ski) => {
    const candidate = String(ski?.model || ski?.name || '').trim();
    if (candidate && !seen.has(candidate.toLowerCase())) {
      seen.add(candidate.toLowerCase());
      names.push(candidate);
    }
    const athlete = String(ski?.athleteName || ski?.athlete || '').trim();
    if (athlete && !seen.has(athlete.toLowerCase())) {
      seen.add(athlete.toLowerCase());
      names.push(athlete);
    }
  });
  return names;
}

/**
 * Updates pill trigger styles based on whether that filter has a non-default selection.
 * @param {HTMLElement|null} triggerEl
 * @param {boolean} isFiltered
 * @param {string} [activeClasses]
 */
function applyPillTriggerStyle(
  triggerEl,
  isFiltered,
  activeClasses = 'bg-primary/10 border-primary/55 hover:border-primary/75'
) {
  if (!triggerEl) return;
  const baseClasses =
    'w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-full border transition-all text-left ';
  const defaultClasses =
    'bg-off-white/[0.03] border-white/25 hover:border-white/45';
  triggerEl.className =
    baseClasses + (isFiltered ? activeClasses : defaultClasses);
}

/**
 * Renders the selectable options and active visual states inside the top Filter drawer.
 * @param {Array<object>} skis
 * @param {number} matchedCount
 */
function syncFilterDrawerUI(skis, matchedCount) {
  const brandTrigger = document.getElementById('filterBrandTrigger');
  const brandValueEl = document.getElementById('filterBrandValue');
  const brandMenu = document.getElementById('filterBrandMenu');

  const typeTrigger = document.getElementById('filterTypeTrigger');
  const typeValueEl = document.getElementById('filterTypeValue');
  const typeMenu = document.getElementById('filterTypeMenu');

  const nameTrigger = document.getElementById('filterNameTrigger');
  const nameValueEl = document.getElementById('filterNameValue');
  const nameOptionsContainer = document.getElementById('filterNameOptions');
  const filterNameInput = document.getElementById('filterNameInput');
  const clearFilterNameBtn = document.getElementById('clearFilterNameBtn');

  const grindTrigger = document.getElementById('filterGrindTrigger');
  const grindValueEl = document.getElementById('filterGrindValue');
  const grindMenu = document.getElementById('filterGrindMenu');

  const matchSummaryEl = document.getElementById('filterMatchSummary');
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');
  const menuDot = document.getElementById('activeFilterMenuDot');
  const menuCountBadge = document.getElementById('menuFilterCountBadge');

  const activeCount = getActiveFilterCount();

  if (menuDot) {
    menuDot.textContent = String(activeCount);
    menuDot.classList.toggle('hidden', activeCount === 0);
  }
  if (menuCountBadge) {
    menuCountBadge.textContent = String(activeCount);
    menuCountBadge.classList.toggle('hidden', activeCount === 0);
  }
  if (matchSummaryEl) {
    matchSummaryEl.textContent = t('filter.matchCount', {
      matched: matchedCount,
      total: skis.length,
    });
  }
  if (resetFiltersBtn) {
    resetFiltersBtn.disabled = activeCount === 0;
  }

  const itemBase =
    'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-colors text-left ';
  const itemInactive = 'text-off-white/80 hover:bg-white/5 hover:text-white';
  const itemActive = 'bg-primary/20 text-blue-200';

  // 1. Skimarke
  const brands = getAvailableBrands(skis);
  const brandLookup = new Map(brands.map((b) => [b.key, b.label]));
  const selectedBrandLabels = [...filterState.brands].map(
    (k) => brandLookup.get(k) || k
  );
  if (brandValueEl) {
    brandValueEl.textContent =
      selectedBrandLabels.length > 0
        ? selectedBrandLabels.join(', ')
        : t('filter.allBrands');
  }
  applyPillTriggerStyle(brandTrigger, filterState.brands.size > 0);

  if (brandMenu) {
    const allBrandsActive = filterState.brands.size === 0;
    let html = `
      <button
        type="button"
        role="option"
        aria-selected="${allBrandsActive}"
        data-filter-brand="__all__"
        class="${itemBase}${allBrandsActive ? itemActive : itemInactive}"
      >
        <span>${escapeHtml(t('filter.allBrands'))}</span>
        ${allBrandsActive ? '<span class="material-symbols-outlined text-[16px] text-primary">check</span>' : ''}
      </button>
    `;
    brands.forEach((b) => {
      const isSelected = filterState.brands.has(b.key);
      html += `
        <button
          type="button"
          role="option"
          aria-selected="${isSelected}"
          data-filter-brand="${escapeHtml(b.key)}"
          class="${itemBase}${isSelected ? itemActive : itemInactive}"
        >
          <span>${escapeHtml(b.label)}</span>
          ${isSelected ? '<span class="material-symbols-outlined text-[16px] text-primary">check</span>' : ''}
        </button>
      `;
    });
    brandMenu.innerHTML = html;
  }

  // 2. Kategorie (Skating / Klassisch / Double Poling)
  const categoryItems = [
    {
      value: 'all',
      label: t('filter.all'),
      dotClass: '',
      pillClass: '',
    },
    {
      value: 'skating',
      label: t('category.skating'),
      dotClass: 'bg-blue-400',
      pillClass: 'bg-blue-500/10 border-blue-400/55 hover:border-blue-400/75',
    },
    {
      value: 'classic',
      label: t('category.classic'),
      dotClass: 'bg-amber-400',
      pillClass:
        'bg-amber-500/10 border-amber-400/55 hover:border-amber-400/75',
    },
    {
      value: 'double-poling',
      label: t('category.doublePoling'),
      dotClass: 'bg-emerald-400',
      pillClass:
        'bg-emerald-500/10 border-emerald-400/55 hover:border-emerald-400/75',
    },
  ];

  const activeCategory =
    categoryItems.find((c) => c.value === filterState.type) || categoryItems[0];
  if (typeValueEl) {
    typeValueEl.textContent = activeCategory.label;
  }
  applyPillTriggerStyle(
    typeTrigger,
    filterState.type !== 'all',
    activeCategory.pillClass
  );

  if (typeMenu) {
    typeMenu.innerHTML = categoryItems
      .map((item) => {
        const isSelected = filterState.type === item.value;
        const dotHtml = item.dotClass
          ? `<span class="w-2 h-2 rounded-full ${item.dotClass} shrink-0"></span>`
          : '';
        return `
          <button
            type="button"
            role="option"
            aria-selected="${isSelected}"
            data-filter-type="${escapeHtml(item.value)}"
            class="${itemBase}${isSelected ? itemActive : itemInactive}"
          >
            <span class="flex items-center gap-2">
              ${dotHtml}
              <span>${escapeHtml(item.label)}</span>
            </span>
            ${isSelected ? '<span class="material-symbols-outlined text-[16px] text-primary">check</span>' : ''}
          </button>
        `;
      })
      .join('');
  }

  // 3. Name
  const trimmedName = filterState.name.trim();
  if (nameValueEl) {
    nameValueEl.textContent = trimmedName || t('filter.allNames');
  }
  applyPillTriggerStyle(nameTrigger, Boolean(trimmedName));

  if (filterNameInput && document.activeElement !== filterNameInput) {
    filterNameInput.value = filterState.name;
  }
  if (clearFilterNameBtn) {
    clearFilterNameBtn.classList.toggle('hidden', !filterState.name);
  }

  if (nameOptionsContainer) {
    const allNamesActive = !trimmedName;
    const nameLower = trimmedName.toLowerCase();
    const availableNames = getAvailableSkiNames(skis).filter(
      (n) => !nameLower || n.toLowerCase().includes(nameLower)
    );

    let html = `
      <button
        type="button"
        role="option"
        aria-selected="${allNamesActive}"
        data-filter-name-option="__all__"
        class="${itemBase}${allNamesActive ? itemActive : itemInactive}"
      >
        <span>${escapeHtml(t('filter.allNames'))}</span>
        ${allNamesActive ? '<span class="material-symbols-outlined text-[16px] text-primary">check</span>' : ''}
      </button>
    `;
    availableNames.forEach((skiName) => {
      const isExact = nameLower && skiName.toLowerCase() === nameLower;
      html += `
        <button
          type="button"
          role="option"
          aria-selected="${isExact}"
          data-filter-name-option="${escapeHtml(skiName)}"
          class="${itemBase}${isExact ? itemActive : itemInactive}"
        >
          <span class="truncate">${escapeHtml(skiName)}</span>
          ${isExact ? '<span class="material-symbols-outlined text-[16px] text-primary shrink-0">check</span>' : ''}
        </button>
      `;
    });
    nameOptionsContainer.innerHTML = html;
  }

  // 4. Schliff
  const grinds = getAvailableGrinds(skis);
  const grindLookup = new Map(grinds.map((g) => [g.key, g.label]));
  const selectedGrindLabels = [...filterState.grinds].map(
    (k) => grindLookup.get(k) || k.toUpperCase()
  );
  if (grindValueEl) {
    grindValueEl.textContent =
      selectedGrindLabels.length > 0
        ? selectedGrindLabels.join(', ')
        : t('filter.allGrinds');
  }
  applyPillTriggerStyle(grindTrigger, filterState.grinds.size > 0);

  if (grindMenu) {
    const allGrindsActive = filterState.grinds.size === 0;
    let html = `
      <button
        type="button"
        role="option"
        aria-selected="${allGrindsActive}"
        data-filter-grind="__all__"
        class="${itemBase}${allGrindsActive ? itemActive : itemInactive}"
      >
        <span>${escapeHtml(t('filter.allGrinds'))}</span>
        ${allGrindsActive ? '<span class="material-symbols-outlined text-[16px] text-primary">check</span>' : ''}
      </button>
    `;
    grinds.forEach((g) => {
      const isSelected = filterState.grinds.has(g.key);
      html += `
        <button
          type="button"
          role="option"
          aria-selected="${isSelected}"
          data-filter-grind="${escapeHtml(g.key)}"
          class="${itemBase}${isSelected ? itemActive : itemInactive}"
        >
          <span>${escapeHtml(g.label)}</span>
          ${isSelected ? '<span class="material-symbols-outlined text-[16px] text-primary">check</span>' : ''}
        </button>
      `;
    });
    grindMenu.innerHTML = html;
  }
}

/**
 * Renders removable chips below the search input when the filter drawer is collapsed
 * and one or more filters are active.
 * @param {Array<object>} skis
 */
function renderActiveFiltersBar(skis) {
  const bar = document.getElementById('activeFiltersBar');
  if (!bar) return;

  const activeCount = getActiveFilterCount();
  if (isEditMode || isFilterPanelOpen || activeCount === 0) {
    bar.innerHTML = '';
    bar.classList.add('hidden');
    return;
  }

  bar.classList.remove('hidden');

  const brandLookup = new Map(
    getAvailableBrands(skis).map((b) => [b.key, b.label])
  );
  const grindLookup = new Map(
    getAvailableGrinds(skis).map((g) => [g.key, g.code])
  );

  const pills = [];

  filterState.brands.forEach((brandKey) => {
    const label = t('filter.chipBrand', {
      value: brandLookup.get(brandKey) || brandKey,
    });
    pills.push({
      kind: 'brand',
      value: brandKey,
      label,
      colorClass: 'bg-primary/20 text-blue-200 border-primary/45',
    });
  });

  if (filterState.type !== 'all') {
    let typeLabel = t('category.skating');
    let colorClass = 'bg-blue-500/20 text-blue-300 border-blue-400/50';
    if (filterState.type === 'classic') {
      typeLabel = t('category.classic');
      colorClass = 'bg-amber-500/20 text-amber-300 border-amber-400/50';
    } else if (filterState.type === 'double-poling') {
      typeLabel = t('category.doublePoling');
      colorClass = 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50';
    }
    pills.push({
      kind: 'type',
      value: filterState.type,
      label: typeLabel,
      colorClass,
    });
  }

  if (filterState.name.trim()) {
    const label = t('filter.chipName', { value: filterState.name.trim() });
    pills.push({
      kind: 'name',
      value: '',
      label,
      colorClass: 'bg-primary/20 text-blue-200 border-primary/45',
    });
  }

  filterState.grinds.forEach((grindKey) => {
    const label = t('filter.chipGrind', {
      value: grindLookup.get(grindKey) || grindKey.toUpperCase(),
    });
    pills.push({
      kind: 'grind',
      value: grindKey,
      label,
      colorClass: 'bg-primary/20 text-blue-200 border-primary/45',
    });
  });

  let html = pills
    .map(
      (pill) => `
      <button
        type="button"
        data-remove-filter="${escapeHtml(pill.kind)}"
        data-remove-value="${escapeHtml(pill.value)}"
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

/**
 * Renders the ski list based on active filters, search query, and edit mode state.
 */
export function renderSkis() {
  const skiContainer = document.getElementById('skiContainer');
  if (!skiContainer) return;

  const skis = getStoredSkis();
  const searchInput = document.getElementById('searchInput');
  const query = isEditMode ? '' : searchInput ? searchInput.value : '';

  const filtered = isEditMode ? skis : filterSkis(skis, filterState, query);

  syncFilterDrawerUI(skis, filtered.length);
  renderActiveFiltersBar(skis);

  // If no skis exist at all
  if (skis.length === 0) {
    skiContainer.innerHTML = `
      <div class="flex flex-col items-center justify-center py-16 px-4 text-center space-y-4">
        <div class="w-16 h-16 rounded-3xl bg-card-dark border border-subtle flex items-center justify-center text-primary shadow-inner">
          <span class="material-symbols-outlined text-[36px]">downhill_skiing</span>
        </div>
        <div class="space-y-1.5 max-w-[280px]">
          <h3 class="text-base font-bold text-off-white" data-i18n="overview.emptyTitle">${escapeHtml(t('overview.emptyTitle'))}</h3>
        </div>
        <a
          href="new-ski.html"
          class="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-primary text-white text-xs font-bold shadow-lg shadow-primary/25 active:scale-95 transition-all hover:bg-primary/90 mt-2"
        >
          <span class="material-symbols-outlined text-[18px]">add</span>
          <span data-i18n="overview.addFirstSki">${escapeHtml(t('overview.addFirstSki'))}</span>
        </a>
      </div>
    `;
    return;
  }

  skiContainer.innerHTML = '';

  if (filtered.length === 0) {
    skiContainer.innerHTML = `
      <div class="flex flex-col items-center justify-center py-14 px-4 text-center space-y-2">
        <span class="material-symbols-outlined text-[32px] text-off-white/30">filter_alt_off</span>
        <p class="text-xs text-off-white/50" data-i18n="overview.noResults">${escapeHtml(t('overview.noResults'))}</p>
      </div>
    `;
    return;
  }

  filtered.forEach((ski, idx) => {
    const card = createSkiCard(ski, openDetailModal, {
      isEditMode,
      index: idx,
      total: filtered.length,
    });
    skiContainer.appendChild(card);
  });
}

/**
 * Initializes the live search input, top filter drawer dropdowns, and active filter chip listeners.
 */
function initSearchAndFilters() {
  const searchInputEl = document.getElementById('searchInput');
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');
  const brandMenu = document.getElementById('filterBrandMenu');
  const typeMenu = document.getElementById('filterTypeMenu');
  const nameOptions = document.getElementById('filterNameOptions');
  const grindMenu = document.getElementById('filterGrindMenu');
  const filterNameInput = document.getElementById('filterNameInput');
  const clearFilterNameBtn = document.getElementById('clearFilterNameBtn');
  const activeFiltersBar = document.getElementById('activeFiltersBar');

  if (searchInputEl) {
    searchInputEl.addEventListener('input', () => {
      renderSkis();
    });
  }

  // Toggle individual pill dropdowns
  FILTER_DROPDOWN_IDS.forEach(({ name, triggerId }) => {
    const triggerEl = document.getElementById(triggerId);
    if (triggerEl) {
      triggerEl.addEventListener('click', (e) => {
        e.stopPropagation();
        setActiveFilterDropdown(activeFilterDropdown === name ? null : name);
      });
    }
  });

  if (brandMenu) {
    brandMenu.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter-brand]');
      if (!btn) return;
      const val = btn.getAttribute('data-filter-brand');
      if (!val || val === '__all__' || filterState.brands.has(val)) {
        filterState.brands.clear();
      } else {
        filterState.brands.clear();
        filterState.brands.add(val);
      }
      setActiveFilterDropdown(null);
      renderSkis();
    });
  }

  if (typeMenu) {
    typeMenu.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter-type]');
      if (!btn) return;
      const clickedType = btn.getAttribute('data-filter-type') || 'all';
      filterState.type =
        clickedType === 'all' || filterState.type === clickedType
          ? 'all'
          : clickedType;
      setActiveFilterDropdown(null);
      renderSkis();
    });
  }

  if (filterNameInput) {
    filterNameInput.addEventListener('input', () => {
      filterState.name = filterNameInput.value;
      renderSkis();
    });
    filterNameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        setActiveFilterDropdown(null);
      }
    });
  }

  if (clearFilterNameBtn) {
    clearFilterNameBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      filterState.name = '';
      if (filterNameInput) {
        filterNameInput.value = '';
        filterNameInput.focus();
      }
      renderSkis();
    });
  }

  if (nameOptions) {
    nameOptions.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter-name-option]');
      if (!btn) return;
      const val = btn.getAttribute('data-filter-name-option');
      if (!val || val === '__all__') {
        filterState.name = '';
      } else {
        filterState.name = val;
      }
      if (filterNameInput) {
        filterNameInput.value = filterState.name;
      }
      setActiveFilterDropdown(null);
      renderSkis();
    });
  }

  if (grindMenu) {
    grindMenu.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter-grind]');
      if (!btn) return;
      const val = btn.getAttribute('data-filter-grind');
      if (!val || val === '__all__' || filterState.grinds.has(val)) {
        filterState.grinds.clear();
      } else {
        filterState.grinds.clear();
        filterState.grinds.add(val);
      }
      setActiveFilterDropdown(null);
      renderSkis();
    });
  }

  if (activeFiltersBar) {
    activeFiltersBar.addEventListener('click', (e) => {
      if (e.target.closest('[data-clear-all-filters]')) {
        resetAllFilters();
        renderSkis();
        return;
      }
      const removeBtn = e.target.closest('[data-remove-filter]');
      if (!removeBtn) return;
      const kind = removeBtn.getAttribute('data-remove-filter');
      const val = removeBtn.getAttribute('data-remove-value') || '';
      if (kind === 'brand') {
        filterState.brands.delete(val);
      } else if (kind === 'type') {
        filterState.type = 'all';
      } else if (kind === 'name') {
        filterState.name = '';
        if (filterNameInput) filterNameInput.value = '';
      } else if (kind === 'grind') {
        filterState.grinds.delete(val);
      }
      renderSkis();
    });
  }

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      resetAllFilters();
      setActiveFilterDropdown(null);
      renderSkis();
    });
  }
}

/**
 * Initializes menu, filter button, edit mode, and navigation buttons.
 */
function initMenuButtons() {
  const headerMenuContainer = document.getElementById('headerMenuContainer');
  const openMenuBtn = document.getElementById('openMenuBtn');
  const menuFilterSkiBtn = document.getElementById('menuFilterSkiBtn');
  const menuEditSkisBtn = document.getElementById('menuEditSkisBtn');
  const menuSettingsBtn = document.getElementById('menuSettingsBtn');
  const finishEditModeBtn = document.getElementById('finishEditModeBtn');
  const navSettingsBtn = document.getElementById('navSettingsBtn');

  if (openMenuBtn) {
    openMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setActiveFilterDropdown(null);
      setMenuOpen(!isMenuOpen);
    });
  }

  if (menuFilterSkiBtn) {
    menuFilterSkiBtn.addEventListener('click', () => {
      setMenuOpen(false);
      if (isEditMode) {
        setEditMode(false);
      }
      setFilterPanelOpen(!isFilterPanelOpen);
    });
  }

  if (menuEditSkisBtn) {
    menuEditSkisBtn.addEventListener('click', () => {
      setMenuOpen(false);
      setEditMode(!isEditMode);
    });
  }

  if (menuSettingsBtn) {
    menuSettingsBtn.addEventListener('click', () => {
      setMenuOpen(false);
      openFeatureNotice(t('nav.settings'));
    });
  }

  if (finishEditModeBtn) {
    finishEditModeBtn.addEventListener('click', () => {
      if (isFilterPanelOpen) {
        setFilterPanelOpen(false);
      }
      if (isEditMode) {
        setEditMode(false);
      }
    });
  }

  if (navSettingsBtn) {
    navSettingsBtn.addEventListener('click', () =>
      openFeatureNotice(t('overview.menuAndSettings'))
    );
  }

  document.addEventListener('click', (e) => {
    if (
      isMenuOpen &&
      headerMenuContainer &&
      !headerMenuContainer.contains(e.target)
    ) {
      setMenuOpen(false);
    }

    if (activeFilterDropdown && !e.target.closest('[data-filter-group]')) {
      setActiveFilterDropdown(null);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (activeFilterDropdown) {
        setActiveFilterDropdown(null);
      } else if (isMenuOpen) {
        setMenuOpen(false);
      } else if (isFilterPanelOpen) {
        setFilterPanelOpen(false);
      } else if (isEditMode) {
        setEditMode(false);
      }
    }
  });
}

/**
 * Initializes smooth pointer-based drag-and-drop reordering for ski cards in edit mode.
 */
function initDragAndDrop() {
  const skiContainer = document.getElementById('skiContainer');
  if (!skiContainer) return;

  skiContainer.addEventListener('pointerdown', (e) => {
    if (!isEditMode) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('button')) return;

    const isHandle = Boolean(e.target.closest('[data-drag-handle]'));
    if (e.pointerType === 'touch' && !isHandle) return;

    if (typeof finishPendingDropImmediately === 'function') {
      finishPendingDropImmediately();
    }

    const card = e.target.closest('.ski-card');
    if (!card) return;

    const allCards = skiContainer.querySelectorAll('.ski-card');
    if (allCards.length < 2) return;

    const liftImmediately = isHandle || e.pointerType !== 'touch';
    if (liftImmediately) {
      e.preventDefault();
    }

    const pointerId = e.pointerId;
    const pressStartY = e.clientY;
    const initialRect = card.getBoundingClientRect();
    let dragOriginY = pressStartY;
    let currentY = pressStartY;
    let started = false;
    let ghostWrapper = null;
    let ghostInner = null;
    let autoScrollFrame = null;

    const updateCardPosition = () => {
      if (!ghostWrapper) return;
      const containerRect = skiContainer.getBoundingClientRect();
      const rawTop = initialRect.top + (currentY - dragOriginY);
      const minTop = containerRect.top - 8;
      const maxTop = Math.max(
        minTop,
        containerRect.bottom - initialRect.height + 8
      );
      const clampedTop = Math.max(minTop, Math.min(maxTop, rawTop));
      const translateY = clampedTop - initialRect.top;

      ghostWrapper.style.transform = `translate3d(0, ${translateY}px, 0)`;

      const ghostCenterY = clampedTop + initialRect.height / 2;
      const siblings = [...skiContainer.querySelectorAll('.ski-card')].filter(
        (el) => el !== card
      );

      const insertBeforeEl =
        siblings.find((sib) => {
          const bounds = getLayoutVerticalBounds(sib);
          return ghostCenterY < bounds.top + bounds.height / 2;
        }) || null;

      if (insertBeforeEl !== card.nextElementSibling) {
        animateContainerFlip(skiContainer, () => {
          skiContainer.insertBefore(card, insertBeforeEl);
        });
      }
    };

    const runAutoScroll = () => {
      if (!started) return;
      const containerRect = skiContainer.getBoundingClientRect();
      const edgeThreshold = 56;
      let scrollDelta = 0;

      if (currentY < containerRect.top + edgeThreshold) {
        scrollDelta = -Math.ceil(
          ((containerRect.top + edgeThreshold - currentY) / edgeThreshold) * 8
        );
      } else if (currentY > containerRect.bottom - edgeThreshold) {
        scrollDelta = Math.ceil(
          ((currentY - (containerRect.bottom - edgeThreshold)) /
            edgeThreshold) *
            8
        );
      }

      if (scrollDelta !== 0) {
        skiContainer.scrollTop += scrollDelta;
        updateCardPosition();
      }
      autoScrollFrame = requestAnimationFrame(runAutoScroll);
    };

    const startDragging = (originY) => {
      started = true;
      dragOriginY = originY;

      ghostWrapper = document.createElement('div');
      ghostWrapper.className = 'ski-drag-ghost-wrapper';
      ghostWrapper.style.left = `${initialRect.left}px`;
      ghostWrapper.style.top = `${initialRect.top}px`;
      ghostWrapper.style.width = `${initialRect.width}px`;
      ghostWrapper.style.transform = 'translate3d(0, 0, 0)';

      ghostInner = card.cloneNode(true);
      ghostInner.classList.remove('transition-all', 'active:scale-[0.99]');
      ghostInner.classList.add('ski-card--drag-inner');
      ghostWrapper.appendChild(ghostInner);
      document.body.appendChild(ghostWrapper);

      card.classList.add('ski-card--placeholder');

      // Commit un-lifted initial frame so the spring lift transition plays smoothly
      void ghostInner.offsetHeight;
      ghostInner.classList.add('is-lifted');

      autoScrollFrame = requestAnimationFrame(runAutoScroll);
    };

    // Lift immediately on mouse press or drag-handle touch for smooth pickup
    if (liftImmediately) {
      startDragging(pressStartY);
    }

    const onPointerMove = (moveEvent) => {
      if (moveEvent.pointerId !== pointerId) return;
      currentY = moveEvent.clientY;

      if (!started) {
        if (Math.abs(currentY - pressStartY) < 4) return;
        startDragging(currentY);
      }

      moveEvent.preventDefault();
      updateCardPosition();
    };

    const finishDrag = (endEvent) => {
      if (endEvent.pointerId !== pointerId) return;

      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);

      if (autoScrollFrame) {
        cancelAnimationFrame(autoScrollFrame);
        autoScrollFrame = null;
      }

      if (!started) return;

      const orderedIds = [...skiContainer.querySelectorAll('.ski-card')].map(
        (el) => el.getAttribute('data-ski-id')
      );
      reorderSkisByIds(orderedIds);

      const targetRect = card.getBoundingClientRect();
      const targetTranslateY = targetRect.top - initialRect.top;

      let settled = false;
      let fallbackTimer = null;

      const completeSettle = () => {
        if (settled) return;
        settled = true;
        if (fallbackTimer) {
          clearTimeout(fallbackTimer);
          fallbackTimer = null;
        }
        if (finishPendingDropImmediately === completeSettle) {
          finishPendingDropImmediately = null;
        }
        if (ghostWrapper) {
          ghostWrapper.remove();
          ghostWrapper = null;
          ghostInner = null;
        }
        card.classList.remove('ski-card--placeholder');
        renderSkis();
      };

      finishPendingDropImmediately = completeSettle;

      ghostWrapper.classList.add('is-dropping');
      if (ghostInner) {
        ghostInner.classList.remove('is-lifted');
      }
      ghostWrapper.style.transform = `translate3d(0, ${targetTranslateY}px, 0)`;

      fallbackTimer = setTimeout(completeSettle, 230);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
  });
}

/**
 * Initializes listeners for elements requesting a feature notice.
 */
function initFeatureNotices() {
  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-feature-notice]');
    if (target) {
      const i18nKey = target.getAttribute('data-feature-notice-i18n');
      const feature = i18nKey
        ? t(i18nKey)
        : target.getAttribute('data-feature-notice');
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
  initSearchAndFilters();
  initMenuButtons();
  initDragAndDrop();
  initFeatureNotices();

  initDetailModal({
    onDeleteSki: (id) => {
      deleteSkiById(id);
      renderSkis();
    },
  });

  window.addEventListener('skibase:languagechange', () => {
    renderSkis();
  });

  renderSkis();
}
