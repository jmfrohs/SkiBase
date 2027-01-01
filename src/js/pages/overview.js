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

import {
  getStoredSkis,
  deleteSkiById,
  reorderSkisByIds,
  moveSki,
} from "../data/ski-storage.js";
import { brandModels } from "../data/ski-models.js";
import { isSharedByMe, isSharedSkiId } from "../data/shared-skis.js";
import { createSkiCard } from "../components/ski-card.js";
import { initPlanLimitLinks } from "../components/plan-limit-links.js";
import { initInfoToggle } from "../components/info-toggle.js";
import { bindMenuHover } from "../components/hover-menu.js";
import {
  initDetailModal,
  openDetailModal,
} from "../components/detail-modal.js";
import { openFeatureNotice } from "../utils/notices.js";
import { t } from "../lang/lang.js";
import { escapeHtml } from "../utils/dom.js";
import { attachSearchSuggestions } from "../components/search-suggestions.js";
import { buildSkiSearchCandidates } from "../utils/search-suggestions.js";
import {
  STANDARD_GRINDS,
  getCustomGrinds,
} from "../data/ski-configuration-storage.js";

let isEditMode = false;
let isMenuOpen = false;
let isFilterPanelOpen = false;
let finishPendingDropImmediately = null;
let searchSuggestionsController = null;

const filterState = {
  brands: new Set(),
  type: "all",
  name: "",
  grinds: new Set(),
};

/**
 * Smoothly animates `.ski-card` position changes inside `container` using FLIP.
 * @param {HTMLElement} container
 * @param {() => void} mutateDom
 */
function animateContainerFlip(container, mutateDom) {
  const prevTops = new Map();
  container.querySelectorAll(".ski-card").forEach((el) => {
    if (!el.classList.contains("ski-card--placeholder")) {
      prevTops.set(
        el.getAttribute("data-ski-id"),
        el.getBoundingClientRect().top,
      );
    }
  });

  mutateDom();

  const movedElements = [];
  container.querySelectorAll(".ski-card").forEach((el) => {
    if (el.classList.contains("ski-card--placeholder")) return;
    const id = el.getAttribute("data-ski-id");
    if (!prevTops.has(id)) return;

    const deltaY = prevTops.get(id) - el.getBoundingClientRect().top;
    if (Math.abs(deltaY) < 0.5) return;

    el.style.transition = "none";
    el.style.transform = `translate3d(0, ${deltaY}px, 0)`;
    movedElements.push(el);
  });

  if (movedElements.length === 0) return;

  // Force synchronous reflow so the inverted transform is committed before playing
  void container.offsetHeight;

  movedElements.forEach((el) => {
    el.style.transition = "transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)";
    el.style.transform = "";

    const cleanup = (ev) => {
      if (ev.propertyName !== "transform") return;
      el.style.transition = "";
      el.removeEventListener("transitionend", cleanup);
    };
    el.addEventListener("transitionend", cleanup);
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

  if (transformVal && transformVal !== "none") {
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
  const rawName = String(ski?.name || "").trim();
  return rawName ? rawName.split(/\s+/)[0] : "";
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
  try {
    getCustomGrinds().forEach((grind) => {
      grindMap.set(grind.name.toLowerCase(), {
        key: grind.name.toLowerCase(),
        code: grind.name,
        label: grind.name,
      });
    });
  } catch (error) {
    console.error("Eigene Schliffe konnten nicht geladen werden:", error);
  }
  skis.forEach((ski) => {
    const rawGrind = String(ski?.grind || "").trim();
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
    (filterState.type !== "all" ? 1 : 0) +
    (filterState.name.trim() ? 1 : 0) +
    filterState.grinds.size
  );
}

/**
 * Resets all filter criteria back to their default unfiltered values.
 */
export function resetAllFilters() {
  filterState.brands.clear();
  filterState.type = "all";
  filterState.name = "";
  filterState.grinds.clear();
  ["brandFilter", "typeFilter", "nameFilter", "grindFilter"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "all";
  });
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
export function filterSkis(skis, filters = {}, searchQuery = "") {
  let result = Array.isArray(skis) ? skis : [];

  if (filters.brands && filters.brands.size > 0) {
    result = result.filter((s) =>
      filters.brands.has(resolveSkiBrand(s).toLowerCase()),
    );
  }

  if (filters.type && filters.type !== "all") {
    result = result.filter(
      (s) => (s.type || "skating").toLowerCase() === filters.type,
    );
  }

  const nameQuery = String(filters.name || "")
    .trim()
    .toLowerCase();
  if (nameQuery) {
    result = result.filter((s) => {
      const fullName = String(s.name || "").toLowerCase();
      const modelName = String(s.model || "").toLowerCase();
      const athleteName = String(
        s.athlete || s.athleteName || s.owner || "",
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
      filters.grinds.has(
        String(s.grind || "")
          .trim()
          .toLowerCase(),
      ),
    );
  }

  const query = String(searchQuery || "")
    .trim()
    .toLowerCase();
  if (query) {
    result = result.filter(
      (s) =>
        (s.name && s.name.toLowerCase().includes(query)) ||
        (s.brand && s.brand.toLowerCase().includes(query)) ||
        (s.model && s.model.toLowerCase().includes(query)) ||
        (s.type && s.type.toLowerCase().includes(query)) ||
        (s.type === "double-poling" && "double poling".includes(query)) ||
        (s.type === "classic" && "klassisch".includes(query)) ||
        (s.serial && String(s.serial).toLowerCase().includes(query)) ||
        (s.number && String(s.number).toLowerCase().includes(query)) ||
        (s.athleteName &&
          String(s.athleteName).toLowerCase().includes(query)) ||
        (s.athlete && String(s.athlete).toLowerCase().includes(query)) ||
        (s.grind && s.grind.toLowerCase().includes(query)) ||
        (s.wax && s.wax.toLowerCase().includes(query)) ||
        (s.colorName && s.colorName.toLowerCase().includes(query)) ||
        (s.color && s.color.toLowerCase().includes(query)) ||
        (s.tags && s.tags.some((tag) => tag.toLowerCase().includes(query))),
    );
  }

  return result;
}

/**
 * Opens or closes the header three-dots dropdown menu.
 * @param {boolean} open
 */
function setMenuOpen(open) {
  isMenuOpen = Boolean(open);
  const menuEl = document.getElementById("headerDropdownMenu");
  const openMenuBtn = document.getElementById("openMenuBtn");

  if (menuEl) {
    menuEl.classList.toggle("hidden", !isMenuOpen);
  }
  if (openMenuBtn) {
    openMenuBtn.setAttribute("aria-expanded", String(isMenuOpen));
    openMenuBtn.classList.toggle("border-violet-300", isMenuOpen);
    openMenuBtn.classList.toggle("border-violet-400/50", !isMenuOpen);
  }
}

function getSkiCreationTimestamp(ski) {
  const createdMs = Date.parse(ski?.createdAt || "");
  if (Number.isFinite(createdMs)) return createdMs;
  const idMatch = String(ski?.id || "").match(/^ski-(\d+)$/);
  return idMatch ? Number(idMatch[1]) : Number.MAX_SAFE_INTEGER;
}

function getDefaultOrderedSkiIds(skis) {
  const owned = [];
  const shared = [];
  skis.forEach((ski, index) => {
    if (isSharedSkiId(ski?.id)) {
      shared.push(String(ski.id));
    } else {
      owned.push({
        id: String(ski.id),
        ts: getSkiCreationTimestamp(ski),
        index,
      });
    }
  });
  owned.sort((a, b) => (a.ts !== b.ts ? a.ts - b.ts : a.index - b.index));
  return [...owned.map((item) => item.id), ...shared];
}

function syncResetSkiOrderButton(skis = getStoredSkis()) {
  const resetSkiOrderBtn = document.getElementById("resetSkiOrderBtn");
  if (!resetSkiOrderBtn) return;
  const currentIds = skis.map((ski) => String(ski.id));
  const defaultIds = getDefaultOrderedSkiIds(skis);
  const isDefaultOrder =
    currentIds.length === defaultIds.length &&
    currentIds.every((id, idx) => id === defaultIds[idx]);
  resetSkiOrderBtn.disabled = isDefaultOrder;
}

/**
 * Toggles header action buttons (add vs. reset filters/order, three-dots menu vs. green checkmark)
 * depending on whether filter drawer or edit mode is active.
 */
function syncHeaderActionButtons() {
  const showDoneBtn = isEditMode || isFilterPanelOpen;
  const addSkiHeaderBtn = document.getElementById("addSkiHeaderBtn");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");
  const resetSkiOrderBtn = document.getElementById("resetSkiOrderBtn");
  const pageInfoButton = document.getElementById("pageInfoButton");
  const openMenuBtn = document.getElementById("openMenuBtn");
  const finishEditModeBtn = document.getElementById("finishEditModeBtn");

  if (addSkiHeaderBtn) {
    addSkiHeaderBtn.classList.toggle("hidden", showDoneBtn);
  }
  if (resetFiltersBtn) {
    resetFiltersBtn.classList.toggle("hidden", !isFilterPanelOpen);
  }
  if (resetSkiOrderBtn) {
    resetSkiOrderBtn.classList.toggle("hidden", !isEditMode);
  }
  if (pageInfoButton) {
    pageInfoButton.classList.toggle("hidden", showDoneBtn);
  }
  if (openMenuBtn) {
    openMenuBtn.classList.toggle("hidden", showDoneBtn);
  }
  if (finishEditModeBtn) {
    finishEditModeBtn.classList.toggle("hidden", !showDoneBtn);
  }
  if (isEditMode) {
    syncResetSkiOrderButton();
  }
}

/**
 * Expands or collapses the filter drawer below the search input.
 * @param {boolean} open
 */
export function setFilterPanelOpen(open) {
  isFilterPanelOpen = Boolean(open);
  const drawerEl = document.getElementById("skiFilterDrawer");
  const menuFilterSkiBtn = document.getElementById("menuFilterSkiBtn");

  if (menuFilterSkiBtn) {
    menuFilterSkiBtn.classList.toggle("bg-emerald-500/10", isFilterPanelOpen);
  }

  syncHeaderActionButtons();

  if (drawerEl) {
    drawerEl.classList.toggle("is-open", isFilterPanelOpen);
  }

  renderSkis();
}

/**
 * Enables or disables ski reorder / edit mode in the overview.
 * @param {boolean} enabled
 */
export function setEditMode(enabled) {
  if (typeof finishPendingDropImmediately === "function") {
    finishPendingDropImmediately();
  }

  isEditMode = Boolean(enabled);
  if (isEditMode && isFilterPanelOpen) {
    setFilterPanelOpen(false);
  }

  const searchInput = document.getElementById("searchInput");

  syncHeaderActionButtons();

  if (searchInput) {
    searchInput.disabled = isEditMode;
    if (isEditMode) {
      searchSuggestionsController?.hide();
    }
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
    const candidate = String(ski?.model || ski?.name || "").trim();
    if (candidate && !seen.has(candidate.toLowerCase())) {
      seen.add(candidate.toLowerCase());
      names.push(candidate);
    }
    const athlete = String(ski?.athleteName || ski?.athlete || "").trim();
    if (athlete && !seen.has(athlete.toLowerCase())) {
      seen.add(athlete.toLowerCase());
      names.push(athlete);
    }
  });
  return names;
}

/**
 * Renders the selectable options and active counts inside the Filter drawer.
 * @param {Array<object>} skis
 */
function syncFilterDrawerUI(skis) {
  const brandSelect = document.getElementById("brandFilter");
  const typeSelect = document.getElementById("typeFilter");
  const nameSelect = document.getElementById("nameFilter");
  const grindSelect = document.getElementById("grindFilter");

  const resetFiltersBtn = document.getElementById("resetFiltersBtn");
  const menuDot = document.getElementById("activeFilterMenuDot");
  const menuCountBadge = document.getElementById("menuFilterCountBadge");

  const activeCount = getActiveFilterCount();

  if (menuDot) {
    menuDot.textContent = String(activeCount);
    menuDot.classList.toggle("hidden", activeCount === 0);
  }
  if (menuCountBadge) {
    menuCountBadge.textContent = String(activeCount);
    menuCountBadge.classList.toggle("hidden", activeCount === 0);
  }
  if (resetFiltersBtn) {
    resetFiltersBtn.disabled = activeCount === 0;
  }

  const optClass = "bg-[#1a2026] text-off-white";

  // 1. Skimarke
  if (brandSelect) {
    const brands = getAvailableBrands(skis);
    const activeBrand = [...filterState.brands][0] || "all";
    if (activeBrand !== "all" && !brands.some((b) => b.key === activeBrand)) {
      brands.push({ key: activeBrand, label: activeBrand });
    }
    brandSelect.innerHTML =
      `<option value="all" class="${optClass}">${escapeHtml(t("filter.allBrands"))}</option>` +
      brands
        .map(
          (b) =>
            `<option value="${escapeHtml(b.key)}" class="${optClass}">${escapeHtml(b.label)}</option>`,
        )
        .join("");
    brandSelect.value = activeBrand;
  }

  // 2. Kategorie
  if (typeSelect) {
    const categoryItems = [
      { value: "all", label: t("logbook.allCategories") },
      { value: "skating", label: t("category.skating") },
      { value: "classic", label: t("category.classic") },
      { value: "double-poling", label: t("category.doublePoling") },
    ];
    typeSelect.innerHTML = categoryItems
      .map(
        (item) =>
          `<option value="${escapeHtml(item.value)}" class="${optClass}">${escapeHtml(item.label)}</option>`,
      )
      .join("");
    typeSelect.value = filterState.type || "all";
  }

  // 3. Name
  if (nameSelect) {
    const availableNames = getAvailableSkiNames(skis);
    const activeName = filterState.name.trim();
    if (
      activeName &&
      !availableNames.some((n) => n.toLowerCase() === activeName.toLowerCase())
    ) {
      availableNames.push(activeName);
    }
    const matchedOption =
      availableNames.find(
        (n) => activeName && n.toLowerCase() === activeName.toLowerCase(),
      ) || "all";
    nameSelect.innerHTML =
      `<option value="all" class="${optClass}">${escapeHtml(t("filter.allNames"))}</option>` +
      availableNames
        .map(
          (n) =>
            `<option value="${escapeHtml(n)}" class="${optClass}">${escapeHtml(n)}</option>`,
        )
        .join("");
    nameSelect.value = matchedOption;
  }

  // 4. Schliff
  if (grindSelect) {
    const grinds = getAvailableGrinds(skis);
    const activeGrind = [...filterState.grinds][0] || "all";
    if (activeGrind !== "all" && !grinds.some((g) => g.key === activeGrind)) {
      grinds.push({
        key: activeGrind,
        code: activeGrind.toUpperCase(),
        label: activeGrind.toUpperCase(),
      });
    }
    grindSelect.innerHTML =
      `<option value="all" class="${optClass}">${escapeHtml(t("filter.allGrinds"))}</option>` +
      grinds
        .map(
          (g) =>
            `<option value="${escapeHtml(g.key)}" class="${optClass}">${escapeHtml(g.label)}</option>`,
        )
        .join("");
    grindSelect.value = activeGrind;
  }
}

/**
 * Renders removable chips below the search input when the filter drawer is collapsed
 * and one or more filters are active.
 * @param {Array<object>} skis
 */
function renderActiveFiltersBar(skis) {
  const bar = document.getElementById("activeFiltersBar");
  if (!bar) return;

  const activeCount = getActiveFilterCount();
  if (isEditMode || isFilterPanelOpen || activeCount === 0) {
    bar.innerHTML = "";
    bar.classList.add("hidden");
    return;
  }

  bar.classList.remove("hidden");

  const brandLookup = new Map(
    getAvailableBrands(skis).map((b) => [b.key, b.label]),
  );
  const grindLookup = new Map(
    getAvailableGrinds(skis).map((g) => [g.key, g.code]),
  );

  const pills = [];

  filterState.brands.forEach((brandKey) => {
    const label = t("filter.chipBrand", {
      value: brandLookup.get(brandKey) || brandKey,
    });
    pills.push({
      kind: "brand",
      value: brandKey,
      label,
      colorClass: "bg-primary/20 text-blue-200 border-primary/45",
    });
  });

  if (filterState.type !== "all") {
    let typeLabel = t("category.skating");
    let colorClass = "bg-blue-500/20 text-blue-300 border-blue-400/50";
    if (filterState.type === "classic") {
      typeLabel = t("category.classic");
      colorClass = "bg-amber-500/20 text-amber-300 border-amber-400/50";
    } else if (filterState.type === "double-poling") {
      typeLabel = t("category.doublePoling");
      colorClass = "bg-emerald-500/20 text-emerald-300 border-emerald-400/50";
    }
    pills.push({
      kind: "type",
      value: filterState.type,
      label: typeLabel,
      colorClass,
    });
  }

  if (filterState.name.trim()) {
    const label = t("filter.chipName", { value: filterState.name.trim() });
    pills.push({
      kind: "name",
      value: "",
      label,
      colorClass: "bg-primary/20 text-blue-200 border-primary/45",
    });
  }

  filterState.grinds.forEach((grindKey) => {
    const label = t("filter.chipGrind", {
      value: grindLookup.get(grindKey) || grindKey.toUpperCase(),
    });
    pills.push({
      kind: "grind",
      value: grindKey,
      label,
      colorClass: "bg-primary/20 text-blue-200 border-primary/45",
    });
  });

  let html = pills
    .map(
      (pill) => `
      <button
        type="button"
        data-remove-filter="${escapeHtml(pill.kind)}"
        data-remove-value="${escapeHtml(pill.value)}"
        aria-label="${escapeHtml(t("filter.removeFilter", { label: pill.label }))}"
        class="shrink-0 inline-flex items-center gap-1.5 pl-3 pr-2 py-1 rounded-full text-xs font-semibold border transition-all active:scale-95 ${pill.colorClass}"
      >
        <span>${escapeHtml(pill.label)}</span>
        <span class="material-symbols-outlined text-[14px] opacity-80">close</span>
      </button>
    `,
    )
    .join("");

  if (pills.length > 1) {
    html += `
      <button
        type="button"
        data-clear-all-filters
        class="shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold text-off-white/60 hover:text-off-white bg-off-white/5 border border-subtle transition-all active:scale-95"
      >
        ${escapeHtml(t("filter.reset"))}
      </button>
    `;
  }

  bar.innerHTML = html;
}

/**
 * Renders the ski list based on active filters, search query, and edit mode state.
 */
export function renderSkis() {
  const skiContainer = document.getElementById("skiContainer");
  if (!skiContainer) return;

  const skis = getStoredSkis();
  const searchInput = document.getElementById("searchInput");
  const query = isEditMode ? "" : searchInput ? searchInput.value : "";

  const filtered = isEditMode ? skis : filterSkis(skis, filterState, query);

  syncFilterDrawerUI(skis, filtered.length);
  if (isEditMode) {
    syncResetSkiOrderButton(skis);
  }
  renderActiveFiltersBar(skis);

  // If no skis exist at all
  if (skis.length === 0) {
    skiContainer.innerHTML = `
      <div class="flex flex-col items-center justify-center py-5 px-1 space-y-5">
        <div class="w-16 h-16 rounded-3xl bg-card-dark border border-subtle flex items-center justify-center text-primary shadow-inner">
          <span class="material-symbols-outlined text-[36px]">downhill_skiing</span>
        </div>
        <div class="space-y-1.5 max-w-[300px] text-center">
          <h3 class="text-xl font-bold text-off-white">${escapeHtml(t("overview.welcomeTitle"))}</h3>
          <p class="text-sm leading-relaxed text-off-white/60">${escapeHtml(t("overview.welcomeHint"))}</p>
        </div>
        <ol class="w-full space-y-2.5 text-left">
          <li class="flex gap-3 rounded-2xl border border-subtle bg-card-dark p-3.5">
            <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-extrabold text-primary">1</span>
            <span>
              <span class="block text-sm font-bold text-off-white">${escapeHtml(t("overview.setupStepSkiTitle"))}</span>
              <span class="mt-0.5 block text-xs leading-relaxed text-off-white/50">${escapeHtml(t("overview.setupStepSkiHint"))}</span>
            </span>
          </li>
          <li class="flex gap-3 rounded-2xl border border-subtle bg-card-dark p-3.5">
            <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-extrabold text-primary">2</span>
            <span>
              <span class="block text-sm font-bold text-off-white">${escapeHtml(t("overview.setupStepWaxTitle"))}</span>
              <span class="mt-0.5 block text-xs leading-relaxed text-off-white/50">${escapeHtml(t("overview.setupStepWaxHint"))}</span>
            </span>
          </li>
          <li class="flex gap-3 rounded-2xl border border-subtle bg-card-dark p-3.5">
            <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-extrabold text-primary">3</span>
            <span>
              <span class="block text-sm font-bold text-off-white">${escapeHtml(t("overview.setupStepUseTitle"))}</span>
              <span class="mt-0.5 block text-xs leading-relaxed text-off-white/50">${escapeHtml(t("overview.setupStepUseHint"))}</span>
            </span>
          </li>
        </ol>
        <div class="w-full rounded-2xl border border-emerald-300/15 bg-emerald-300/[0.05] px-4 py-3 text-left">
          <p class="text-xs leading-relaxed text-emerald-100/75">${escapeHtml(t("overview.localDataHint"))}</p>
        </div>
        <a
          href="new-ski.html"
          data-plan-limit="ski"
          class="inline-flex w-full items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-primary text-white text-sm font-bold shadow-lg shadow-primary/25 active:scale-95 transition-all hover:bg-primary/90"
        >
          <span class="material-symbols-outlined text-[18px]">add</span>
          <span data-i18n="overview.addFirstSki">${escapeHtml(t("overview.addFirstSki"))}</span>
        </a>
      </div>
    `;
    return;
  }

  skiContainer.innerHTML = "";

  if (filtered.length === 0) {
    skiContainer.innerHTML = `
      <div class="flex flex-col items-center justify-center py-14 px-4 text-center space-y-2">
        <span class="material-symbols-outlined text-[32px] text-off-white/30">filter_alt_off</span>
        <p class="text-xs text-off-white/50" data-i18n="overview.noResults">${escapeHtml(t("overview.noResults"))}</p>
      </div>
    `;
    return;
  }

  filtered.forEach((ski, idx) => {
    const card = createSkiCard(ski, openDetailModal, {
      isEditMode,
      sharedByMe: isSharedByMe(ski.id),
      index: idx,
      total: filtered.length,
    });
    skiContainer.appendChild(card);
  });
}

/**
 * Initializes the live search input, filter drawer selects, and active filter chip listeners.
 */
function initSearchAndFilters() {
  const searchInputEl = document.getElementById("searchInput");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");
  const brandSelect = document.getElementById("brandFilter");
  const typeSelect = document.getElementById("typeFilter");
  const nameSelect = document.getElementById("nameFilter");
  const grindSelect = document.getElementById("grindFilter");
  const activeFiltersBar = document.getElementById("activeFiltersBar");

  if (searchInputEl) {
    searchInputEl.addEventListener("input", () => {
      renderSkis();
    });

    searchSuggestionsController = attachSearchSuggestions({
      inputEl: searchInputEl,
      containerEl: document.getElementById("searchSuggestions"),
      getCandidates: () =>
        buildSkiSearchCandidates(getStoredSkis(), {
          resolveBrand: resolveSkiBrand,
          translateCategory: (type) => {
            if (type === "classic") return t("category.classic");
            if (type === "double-poling") return t("category.doublePoling");
            return t("category.skating");
          },
          labels: {
            ski: t("search.categorySki"),
            brand: t("search.categoryBrand"),
            model: t("search.categoryModel"),
            grind: t("search.categoryGrind"),
            wax: t("search.categoryWax"),
            athlete: t("search.categoryAthlete"),
            category: t("search.categoryCategory"),
            tag: t("search.categoryTag"),
          },
        }),
      onSelect: () => {
        renderSkis();
      },
      getStrings: () => ({
        didYouMean: t("search.didYouMean"),
      }),
    });
  }

  if (brandSelect) {
    brandSelect.addEventListener("change", () => {
      const val = brandSelect.value || "all";
      filterState.brands.clear();
      if (val !== "all") {
        filterState.brands.add(val);
      }
      renderSkis();
    });
  }

  if (typeSelect) {
    typeSelect.addEventListener("change", () => {
      filterState.type = typeSelect.value || "all";
      renderSkis();
    });
  }

  if (nameSelect) {
    nameSelect.addEventListener("change", () => {
      const val = nameSelect.value || "all";
      filterState.name = val === "all" ? "" : val;
      renderSkis();
    });
  }

  if (grindSelect) {
    grindSelect.addEventListener("change", () => {
      const val = grindSelect.value || "all";
      filterState.grinds.clear();
      if (val !== "all") {
        filterState.grinds.add(val);
      }
      renderSkis();
    });
  }

  if (activeFiltersBar) {
    activeFiltersBar.addEventListener("click", (e) => {
      if (e.target.closest("[data-clear-all-filters]")) {
        resetAllFilters();
        renderSkis();
        return;
      }
      const removeBtn = e.target.closest("[data-remove-filter]");
      if (!removeBtn) return;
      const kind = removeBtn.getAttribute("data-remove-filter");
      const val = removeBtn.getAttribute("data-remove-value") || "";
      if (kind === "brand") {
        filterState.brands.delete(val);
      } else if (kind === "type") {
        filterState.type = "all";
      } else if (kind === "name") {
        filterState.name = "";
      } else if (kind === "grind") {
        filterState.grinds.delete(val);
      }
      renderSkis();
    });
  }

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener("click", () => {
      resetAllFilters();
      renderSkis();
    });
  }
}

/**
 * Initializes menu, filter button, edit mode, and navigation buttons.
 */
function initMenuButtons() {
  const headerMenuContainer = document.getElementById("headerMenuContainer");
  const openMenuBtn = document.getElementById("openMenuBtn");
  const menuEl = document.getElementById("headerDropdownMenu");
  const menuFilterSkiBtn = document.getElementById("menuFilterSkiBtn");
  const menuEditSkisBtn = document.getElementById("menuEditSkisBtn");
  const menuSettingsBtn = document.getElementById("menuSettingsBtn");
  const finishEditModeBtn = document.getElementById("finishEditModeBtn");
  const resetSkiOrderBtn = document.getElementById("resetSkiOrderBtn");

  initInfoToggle();

  const hoverMenu = bindMenuHover({
    container: headerMenuContainer,
    button: openMenuBtn,
    menu: menuEl,
    isOpen: () => isMenuOpen,
    setOpen: setMenuOpen,
  });

  if (openMenuBtn) {
    openMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (hoverMenu.shouldIgnoreClick()) return;
      setMenuOpen(!isMenuOpen);
    });
  }

  if (menuFilterSkiBtn) {
    menuFilterSkiBtn.addEventListener("click", () => {
      setMenuOpen(false);
      if (isEditMode) {
        setEditMode(false);
      }
      setFilterPanelOpen(!isFilterPanelOpen);
    });
  }

  if (menuEditSkisBtn) {
    menuEditSkisBtn.addEventListener("click", () => {
      setMenuOpen(false);
      setEditMode(!isEditMode);
    });
  }

  if (menuSettingsBtn) {
    menuSettingsBtn.addEventListener("click", () => {
      setMenuOpen(false);
      openFeatureNotice(t("nav.settings"));
    });
  }

  if (finishEditModeBtn) {
    finishEditModeBtn.addEventListener("click", () => {
      if (isFilterPanelOpen) {
        setFilterPanelOpen(false);
      }
      if (isEditMode) {
        setEditMode(false);
      }
    });
  }

  if (resetSkiOrderBtn) {
    resetSkiOrderBtn.addEventListener("click", () => {
      reorderSkisByIds(getDefaultOrderedSkiIds(getStoredSkis()));
      renderSkis();
    });
  }

  document.addEventListener("click", (e) => {
    if (
      isMenuOpen &&
      headerMenuContainer &&
      !headerMenuContainer.contains(e.target)
    ) {
      setMenuOpen(false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (isMenuOpen) {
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
  const skiContainer = document.getElementById("skiContainer");
  if (!skiContainer) return;

  skiContainer.addEventListener("pointerdown", (e) => {
    if (!isEditMode) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (e.target.closest("button")) return;

    const isHandle = Boolean(e.target.closest("[data-drag-handle]"));
    if (e.pointerType === "touch" && !isHandle) return;

    if (typeof finishPendingDropImmediately === "function") {
      finishPendingDropImmediately();
    }

    const card = e.target.closest(".ski-card");
    if (!card) return;

    const allCards = skiContainer.querySelectorAll(".ski-card");
    if (allCards.length < 2) return;

    const liftImmediately = isHandle || e.pointerType !== "touch";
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
        containerRect.bottom - initialRect.height + 8,
      );
      const clampedTop = Math.max(minTop, Math.min(maxTop, rawTop));
      const translateY = clampedTop - initialRect.top;

      ghostWrapper.style.transform = `translate3d(0, ${translateY}px, 0)`;

      const ghostCenterY = clampedTop + initialRect.height / 2;
      const siblings = [...skiContainer.querySelectorAll(".ski-card")].filter(
        (el) => el !== card,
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
          ((containerRect.top + edgeThreshold - currentY) / edgeThreshold) * 8,
        );
      } else if (currentY > containerRect.bottom - edgeThreshold) {
        scrollDelta = Math.ceil(
          ((currentY - (containerRect.bottom - edgeThreshold)) /
            edgeThreshold) *
            8,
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

      ghostWrapper = document.createElement("div");
      ghostWrapper.className = "ski-drag-ghost-wrapper";
      ghostWrapper.style.left = `${initialRect.left}px`;
      ghostWrapper.style.top = `${initialRect.top}px`;
      ghostWrapper.style.width = `${initialRect.width}px`;
      ghostWrapper.style.transform = "translate3d(0, 0, 0)";

      ghostInner = card.cloneNode(true);
      ghostInner.classList.remove("transition-all", "active:scale-[0.99]");
      ghostInner.classList.add("ski-card--drag-inner");
      ghostWrapper.appendChild(ghostInner);
      document.body.appendChild(ghostWrapper);

      card.classList.add("ski-card--placeholder");

      // Commit un-lifted initial frame so the spring lift transition plays smoothly
      void ghostInner.offsetHeight;
      ghostInner.classList.add("is-lifted");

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

      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", finishDrag);

      if (autoScrollFrame) {
        cancelAnimationFrame(autoScrollFrame);
        autoScrollFrame = null;
      }

      if (!started) return;

      const orderedIds = [...skiContainer.querySelectorAll(".ski-card")].map(
        (el) => el.getAttribute("data-ski-id"),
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
        card.classList.remove("ski-card--placeholder");
        renderSkis();
      };

      finishPendingDropImmediately = completeSettle;

      ghostWrapper.classList.add("is-dropping");
      if (ghostInner) {
        ghostInner.classList.remove("is-lifted");
      }
      ghostWrapper.style.transform = `translate3d(0, ${targetTranslateY}px, 0)`;

      fallbackTimer = setTimeout(completeSettle, 230);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);
  });
}

/**
 * Initializes listeners for elements requesting a feature notice.
 */
function initFeatureNotices() {
  document.addEventListener("click", (e) => {
    const target = e.target.closest("[data-feature-notice]");
    if (target) {
      const i18nKey = target.getAttribute("data-feature-notice-i18n");
      const feature = i18nKey
        ? t(i18nKey)
        : target.getAttribute("data-feature-notice");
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
  initPlanLimitLinks();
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

  window.addEventListener("skibase:languagechange", () => {
    renderSkis();
  });
  window.addEventListener("skibase:shared-updated", renderSkis);

  renderSkis();
}
