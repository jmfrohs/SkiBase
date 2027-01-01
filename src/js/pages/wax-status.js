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

import { getStoredSkis, getSkiById } from "../data/ski-storage.js";
import { brandModels } from "../data/ski-models.js";
import {
  createWaxSkiCard,
  getWaxStateVisuals,
  resolveSkiWaxSummary,
} from "../components/wax-ski-card.js";
import { filterSkis, resolveSkiBrand } from "./overview.js";
import { openFeatureNotice } from "../utils/notices.js";
import { escapeHtml } from "../utils/dom.js";
import { bindMenuHover } from "../components/hover-menu.js";
import { t } from "../lang/lang.js";
import {
  STANDARD_GRINDS,
  getCustomGrinds,
} from "../data/ski-configuration-storage.js";

const FILTER_DROPDOWN_IDS = [
  {
    name: "status",
    triggerId: "filterStatusTrigger",
    menuId: "filterStatusMenu",
    chevronId: "filterStatusChevron",
  },
  {
    name: "brand",
    triggerId: "filterBrandTrigger",
    menuId: "filterBrandMenu",
    chevronId: "filterBrandChevron",
  },
  {
    name: "type",
    triggerId: "filterTypeTrigger",
    menuId: "filterTypeMenu",
    chevronId: "filterTypeChevron",
  },
  {
    name: "name",
    triggerId: "filterNameTrigger",
    menuId: "filterNameMenu",
    chevronId: "filterNameChevron",
  },
  {
    name: "grind",
    triggerId: "filterGrindTrigger",
    menuId: "filterGrindMenu",
    chevronId: "filterGrindChevron",
  },
];

let isMenuOpen = false;
let isFilterPanelOpen = false;
let activeFilterDropdown = null;
let filterOverflowTimer = null;

const waxFilterState = {
  status: "all",
  brands: new Set(),
  type: "all",
  name: "",
  grinds: new Set(),
};

/**
 * Renders the 3 summary KPI cards in the header.
 * @param {Array<object>} skis
 */
function renderSummaryStats(skis) {
  const container = document.getElementById("waxSummaryStats");
  if (!container) return;

  let freshCount = 0;
  let inProgressCount = 0;
  let needsAttentionCount = 0;

  skis.forEach((ski) => {
    const st = ski.waxState || "none";
    if (st === "fresh") freshCount += 1;
    else if (st === "waxed" || st === "scraped") inProgressCount += 1;
    else needsAttentionCount += 1;
  });

  container.innerHTML = `
    <div class="bg-card-dark border border-emerald-500/25 rounded-2xl px-3 py-2 flex flex-col justify-between">
      <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-300/85 truncate">${escapeHtml(t("waxStats.ready"))}</span>
      <span class="text-lg font-extrabold text-emerald-300 leading-tight">${freshCount}</span>
    </div>
    <div class="bg-card-dark border border-sky-500/25 rounded-2xl px-3 py-2 flex flex-col justify-between">
      <span class="text-[10px] font-bold uppercase tracking-wider text-sky-300/85 truncate">${escapeHtml(t("waxStats.inWax"))}</span>
      <span class="text-lg font-extrabold text-sky-300 leading-tight">${inProgressCount}</span>
    </div>
    <div class="bg-card-dark border border-amber-500/25 rounded-2xl px-3 py-2 flex flex-col justify-between">
      <span class="text-[10px] font-bold uppercase tracking-wider text-amber-300/85 truncate">${escapeHtml(t("waxStats.open"))}</span>
      <span class="text-lg font-extrabold text-amber-300 leading-tight">${needsAttentionCount}</span>
    </div>
  `;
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
 * Collects distinct display names / models / athletes from stored skis.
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
 * Returns the selectable wax status filter definitions.
 * @returns {Array<{ value: string, label: string, dotClass: string, pillClass: string, chipClass: string }>}
 */
function getWaxStatusItems() {
  return [
    {
      value: "all",
      label: t("filter.allStatuses"),
      dotClass: "",
      pillClass: "",
      chipClass: "",
    },
    {
      value: "fresh",
      label: t("waxState.fresh"),
      dotClass: "bg-emerald-400",
      pillClass:
        "bg-emerald-500/10 border-emerald-400/55 hover:border-emerald-400/75",
      chipClass: "bg-emerald-500/20 text-emerald-300 border-emerald-400/50",
    },
    {
      value: "waxed",
      label: t("waxState.waxed"),
      dotClass: "bg-sky-400",
      pillClass: "bg-sky-500/10 border-sky-400/55 hover:border-sky-400/75",
      chipClass: "bg-sky-500/20 text-sky-300 border-sky-400/50",
    },
    {
      value: "scraped",
      label: t("waxState.scraped"),
      dotClass: "bg-violet-400",
      pillClass:
        "bg-violet-500/10 border-violet-400/55 hover:border-violet-400/75",
      chipClass: "bg-violet-500/20 text-violet-300 border-violet-400/50",
    },
    {
      value: "used",
      label: t("waxState.used"),
      dotClass: "bg-amber-400",
      pillClass:
        "bg-amber-500/10 border-amber-400/55 hover:border-amber-400/75",
      chipClass: "bg-amber-500/20 text-amber-300 border-amber-400/50",
    },
    {
      value: "dry",
      label: t("waxState.dry"),
      dotClass: "bg-rose-400",
      pillClass: "bg-rose-500/10 border-rose-400/55 hover:border-rose-400/75",
      chipClass: "bg-rose-500/20 text-rose-300 border-rose-400/50",
    },
  ];
}

/**
 * Returns the number of currently active filter criteria on the Wax Status page.
 * @returns {number}
 */
function getActiveFilterCount() {
  return (
    (waxFilterState.status !== "all" ? 1 : 0) +
    waxFilterState.brands.size +
    (waxFilterState.type !== "all" ? 1 : 0) +
    (waxFilterState.name.trim() ? 1 : 0) +
    waxFilterState.grinds.size
  );
}

/**
 * Resets all filter criteria on the Wax Status page.
 */
export function resetAllWaxFilters() {
  waxFilterState.status = "all";
  waxFilterState.brands.clear();
  waxFilterState.type = "all";
  waxFilterState.name = "";
  waxFilterState.grinds.clear();
  const filterNameInput = document.getElementById("filterNameInput");
  if (filterNameInput) {
    filterNameInput.value = "";
  }
}

/**
 * Filters skis on the Wax Status page by wax status, structured ski criteria, and search query.
 * @param {Array<object>} skis
 * @param {{
 *   status?: string,
 *   brands?: Set<string>,
 *   type?: string,
 *   name?: string,
 *   grinds?: Set<string>
 * }} filters
 * @param {string} [searchQuery='']
 * @returns {Array<object>}
 */
export function filterWaxPageSkis(skis, filters = {}, searchQuery = "") {
  let result = filterSkis(skis, filters, "");

  if (filters.status && filters.status !== "all") {
    result = result.filter((ski) => {
      const state = ski.waxState || "none";
      if (filters.status === "dry") {
        return state === "dry" || state === "none";
      }
      return state === filters.status;
    });
  }

  const query = String(searchQuery || "")
    .trim()
    .toLowerCase();
  if (query) {
    result = result.filter((ski) => {
      const summary = resolveSkiWaxSummary(ski);
      const visuals = getWaxStateVisuals(summary.stateKey);
      return (
        (ski.name && ski.name.toLowerCase().includes(query)) ||
        (ski.brand && ski.brand.toLowerCase().includes(query)) ||
        (ski.model && ski.model.toLowerCase().includes(query)) ||
        (ski.type && ski.type.toLowerCase().includes(query)) ||
        (ski.type === "double-poling" && "double poling".includes(query)) ||
        (ski.type === "classic" && "klassisch".includes(query)) ||
        (ski.serial && String(ski.serial).toLowerCase().includes(query)) ||
        (ski.number && String(ski.number).toLowerCase().includes(query)) ||
        (ski.athleteName &&
          String(ski.athleteName).toLowerCase().includes(query)) ||
        (ski.athlete && String(ski.athlete).toLowerCase().includes(query)) ||
        (ski.grind && ski.grind.toLowerCase().includes(query)) ||
        summary.waxLabel.toLowerCase().includes(query) ||
        summary.gripWaxLabel.toLowerCase().includes(query) ||
        summary.handStructureLabel.toLowerCase().includes(query) ||
        summary.baseCleaningLabel.toLowerCase().includes(query) ||
        visuals.label.toLowerCase().includes(query) ||
        (ski.waxNote && ski.waxNote.toLowerCase().includes(query))
      );
    });
  }

  return result;
}

/**
 * Opens or closes one of the pill dropdown menus inside the top filter drawer.
 * @param {'status'|'brand'|'type'|'name'|'grind'|null} dropdownName
 */
function setActiveFilterDropdown(dropdownName) {
  activeFilterDropdown = dropdownName || null;

  FILTER_DROPDOWN_IDS.forEach(({ name, triggerId, menuId, chevronId }) => {
    const isOpen = activeFilterDropdown === name;
    const triggerEl = document.getElementById(triggerId);
    const menuEl = document.getElementById(menuId);
    const chevronEl = document.getElementById(chevronId);

    if (menuEl) {
      menuEl.classList.toggle("hidden", !isOpen);
    }
    if (triggerEl) {
      triggerEl.setAttribute("aria-expanded", String(isOpen));
    }
    if (chevronEl) {
      chevronEl.classList.toggle("rotate-180", isOpen);
    }
  });

  if (activeFilterDropdown === "name") {
    const filterNameInput = document.getElementById("filterNameInput");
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
  const menuEl = document.getElementById("headerDropdownMenu");
  const openMenuBtn = document.getElementById("openMenuBtn");

  if (menuEl) {
    menuEl.classList.toggle("hidden", !isMenuOpen);
  }
  if (openMenuBtn) {
    openMenuBtn.setAttribute("aria-expanded", String(isMenuOpen));
    openMenuBtn.classList.toggle("border-white/50", isMenuOpen);
    openMenuBtn.classList.toggle("border-white/20", !isMenuOpen);
  }
}

/**
 * Syncs header buttons (reset button, three-dots menu vs. green checkmark).
 */
function syncHeaderActionButtons() {
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");
  const openMenuBtn = document.getElementById("openMenuBtn");
  const finishFilterModeBtn = document.getElementById("finishFilterModeBtn");

  if (resetFiltersBtn) {
    resetFiltersBtn.classList.toggle("hidden", !isFilterPanelOpen);
  }
  if (openMenuBtn) {
    openMenuBtn.classList.toggle("hidden", isFilterPanelOpen);
  }
  if (finishFilterModeBtn) {
    finishFilterModeBtn.classList.toggle("hidden", !isFilterPanelOpen);
  }
}

/**
 * Expands or collapses the top filter drawer right below the header.
 * @param {boolean} open
 */
export function setWaxFilterPanelOpen(open) {
  isFilterPanelOpen = Boolean(open);
  const drawerEl = document.getElementById("skiFilterDrawer");
  const menuFilterSkiBtn = document.getElementById("menuFilterSkiBtn");

  if (filterOverflowTimer) {
    clearTimeout(filterOverflowTimer);
    filterOverflowTimer = null;
  }

  if (menuFilterSkiBtn) {
    menuFilterSkiBtn.classList.toggle("bg-emerald-500/10", isFilterPanelOpen);
  }

  syncHeaderActionButtons();

  if (!drawerEl) {
    renderWaxSkis();
    return;
  }

  if (!isFilterPanelOpen) {
    setActiveFilterDropdown(null);
    drawerEl.classList.remove("is-overflow-visible");
    drawerEl.classList.remove("is-open");
    renderWaxSkis();
    return;
  }

  renderWaxSkis();
  drawerEl.classList.add("is-open");
  filterOverflowTimer = setTimeout(() => {
    if (isFilterPanelOpen) {
      drawerEl.classList.add("is-overflow-visible");
    }
  }, 280);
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
  activeClasses = "bg-primary/10 border-primary/55 hover:border-primary/75",
) {
  if (!triggerEl) return;
  const baseClasses =
    "w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-full border transition-all text-left ";
  const defaultClasses =
    "bg-off-white/[0.03] border-white/25 hover:border-white/45";
  triggerEl.className =
    baseClasses + (isFiltered ? activeClasses : defaultClasses);
}

/**
 * Renders the selectable options and active visual states inside the top Filter drawer.
 * @param {Array<object>} skis
 * @param {number} matchedCount
 */
function syncFilterDrawerUI(skis, matchedCount) {
  const statusTrigger = document.getElementById("filterStatusTrigger");
  const statusValueEl = document.getElementById("filterStatusValue");
  const statusMenu = document.getElementById("filterStatusMenu");

  const brandTrigger = document.getElementById("filterBrandTrigger");
  const brandValueEl = document.getElementById("filterBrandValue");
  const brandMenu = document.getElementById("filterBrandMenu");

  const typeTrigger = document.getElementById("filterTypeTrigger");
  const typeValueEl = document.getElementById("filterTypeValue");
  const typeMenu = document.getElementById("filterTypeMenu");

  const nameTrigger = document.getElementById("filterNameTrigger");
  const nameValueEl = document.getElementById("filterNameValue");
  const nameOptionsContainer = document.getElementById("filterNameOptions");
  const filterNameInput = document.getElementById("filterNameInput");
  const clearFilterNameBtn = document.getElementById("clearFilterNameBtn");

  const grindTrigger = document.getElementById("filterGrindTrigger");
  const grindValueEl = document.getElementById("filterGrindValue");
  const grindMenu = document.getElementById("filterGrindMenu");

  const matchSummaryEl = document.getElementById("filterMatchSummary");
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
  if (matchSummaryEl) {
    matchSummaryEl.textContent = t("filter.matchCount", {
      matched: matchedCount,
      total: skis.length,
    });
  }
  if (resetFiltersBtn) {
    resetFiltersBtn.disabled = activeCount === 0;
  }

  const itemBase =
    "w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-colors text-left ";
  const itemInactive =
    "text-off-white/80 hover:bg-white/5 hover:text-off-white";
  const itemActive = "bg-primary/20 text-blue-200";

  // 1. Wachs-Status
  const statusItems = getWaxStatusItems();
  const activeStatus =
    statusItems.find((s) => s.value === waxFilterState.status) ||
    statusItems[0];
  if (statusValueEl) {
    statusValueEl.textContent = activeStatus.label;
  }
  applyPillTriggerStyle(
    statusTrigger,
    waxFilterState.status !== "all",
    activeStatus.pillClass,
  );

  if (statusMenu) {
    statusMenu.innerHTML = statusItems
      .map((item) => {
        const isSelected = waxFilterState.status === item.value;
        const dotHtml = item.dotClass
          ? `<span class="w-2 h-2 rounded-full ${item.dotClass} shrink-0"></span>`
          : "";
        return `
          <button
            type="button"
            role="option"
            aria-selected="${isSelected}"
            data-filter-status="${escapeHtml(item.value)}"
            class="${itemBase}${isSelected ? itemActive : itemInactive}"
          >
            <span class="flex items-center gap-2">
              ${dotHtml}
              <span>${escapeHtml(item.label)}</span>
            </span>
            ${isSelected ? '<span class="material-symbols-outlined text-[16px] text-primary">check</span>' : ""}
          </button>
        `;
      })
      .join("");
  }

  // 2. Skimarke
  const brands = getAvailableBrands(skis);
  const brandLookup = new Map(brands.map((b) => [b.key, b.label]));
  const selectedBrandLabels = [...waxFilterState.brands].map(
    (k) => brandLookup.get(k) || k,
  );
  if (brandValueEl) {
    brandValueEl.textContent =
      selectedBrandLabels.length > 0
        ? selectedBrandLabels.join(", ")
        : t("filter.allBrands");
  }
  applyPillTriggerStyle(brandTrigger, waxFilterState.brands.size > 0);

  if (brandMenu) {
    const allBrandsActive = waxFilterState.brands.size === 0;
    let html = `
      <button
        type="button"
        role="option"
        aria-selected="${allBrandsActive}"
        data-filter-brand="__all__"
        class="${itemBase}${allBrandsActive ? itemActive : itemInactive}"
      >
        <span>${escapeHtml(t("filter.allBrands"))}</span>
        ${allBrandsActive ? '<span class="material-symbols-outlined text-[16px] text-primary">check</span>' : ""}
      </button>
    `;
    brands.forEach((b) => {
      const isSelected = waxFilterState.brands.has(b.key);
      html += `
        <button
          type="button"
          role="option"
          aria-selected="${isSelected}"
          data-filter-brand="${escapeHtml(b.key)}"
          class="${itemBase}${isSelected ? itemActive : itemInactive}"
        >
          <span>${escapeHtml(b.label)}</span>
          ${isSelected ? '<span class="material-symbols-outlined text-[16px] text-primary">check</span>' : ""}
        </button>
      `;
    });
    brandMenu.innerHTML = html;
  }

  // 3. Kategorie (Skating / Klassisch / Double Poling)
  const categoryItems = [
    { value: "all", label: t("filter.all"), dotClass: "", pillClass: "" },
    {
      value: "skating",
      label: t("category.skating"),
      dotClass: "bg-blue-400",
      pillClass: "bg-blue-500/10 border-blue-400/55 hover:border-blue-400/75",
    },
    {
      value: "classic",
      label: t("category.classic"),
      dotClass: "bg-amber-400",
      pillClass:
        "bg-amber-500/10 border-amber-400/55 hover:border-amber-400/75",
    },
    {
      value: "double-poling",
      label: t("category.doublePoling"),
      dotClass: "bg-emerald-400",
      pillClass:
        "bg-emerald-500/10 border-emerald-400/55 hover:border-emerald-400/75",
    },
  ];

  const activeCategory =
    categoryItems.find((c) => c.value === waxFilterState.type) ||
    categoryItems[0];
  if (typeValueEl) {
    typeValueEl.textContent = activeCategory.label;
  }
  applyPillTriggerStyle(
    typeTrigger,
    waxFilterState.type !== "all",
    activeCategory.pillClass,
  );

  if (typeMenu) {
    typeMenu.innerHTML = categoryItems
      .map((item) => {
        const isSelected = waxFilterState.type === item.value;
        const dotHtml = item.dotClass
          ? `<span class="w-2 h-2 rounded-full ${item.dotClass} shrink-0"></span>`
          : "";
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
            ${isSelected ? '<span class="material-symbols-outlined text-[16px] text-primary">check</span>' : ""}
          </button>
        `;
      })
      .join("");
  }

  // 4. Name
  const trimmedName = waxFilterState.name.trim();
  if (nameValueEl) {
    nameValueEl.textContent = trimmedName || t("filter.allNames");
  }
  applyPillTriggerStyle(nameTrigger, Boolean(trimmedName));

  if (filterNameInput && document.activeElement !== filterNameInput) {
    filterNameInput.value = waxFilterState.name;
  }
  if (clearFilterNameBtn) {
    clearFilterNameBtn.classList.toggle("hidden", !waxFilterState.name);
  }

  if (nameOptionsContainer) {
    const allNamesActive = !trimmedName;
    const nameLower = trimmedName.toLowerCase();
    const availableNames = getAvailableSkiNames(skis).filter(
      (n) => !nameLower || n.toLowerCase().includes(nameLower),
    );

    let html = `
      <button
        type="button"
        role="option"
        aria-selected="${allNamesActive}"
        data-filter-name-option="__all__"
        class="${itemBase}${allNamesActive ? itemActive : itemInactive}"
      >
        <span>${escapeHtml(t("filter.allNames"))}</span>
        ${allNamesActive ? '<span class="material-symbols-outlined text-[16px] text-primary">check</span>' : ""}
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
          ${isExact ? '<span class="material-symbols-outlined text-[16px] text-primary shrink-0">check</span>' : ""}
        </button>
      `;
    });
    nameOptionsContainer.innerHTML = html;
  }

  // 5. Schliff
  const grinds = getAvailableGrinds(skis);
  const grindLookup = new Map(grinds.map((g) => [g.key, g.label]));
  const selectedGrindLabels = [...waxFilterState.grinds].map(
    (k) => grindLookup.get(k) || k.toUpperCase(),
  );
  if (grindValueEl) {
    grindValueEl.textContent =
      selectedGrindLabels.length > 0
        ? selectedGrindLabels.join(", ")
        : t("filter.allGrinds");
  }
  applyPillTriggerStyle(grindTrigger, waxFilterState.grinds.size > 0);

  if (grindMenu) {
    const allGrindsActive = waxFilterState.grinds.size === 0;
    let html = `
      <button
        type="button"
        role="option"
        aria-selected="${allGrindsActive}"
        data-filter-grind="__all__"
        class="${itemBase}${allGrindsActive ? itemActive : itemInactive}"
      >
        <span>${escapeHtml(t("filter.allGrinds"))}</span>
        ${allGrindsActive ? '<span class="material-symbols-outlined text-[16px] text-primary">check</span>' : ""}
      </button>
    `;
    grinds.forEach((g) => {
      const isSelected = waxFilterState.grinds.has(g.key);
      html += `
        <button
          type="button"
          role="option"
          aria-selected="${isSelected}"
          data-filter-grind="${escapeHtml(g.key)}"
          class="${itemBase}${isSelected ? itemActive : itemInactive}"
        >
          <span>${escapeHtml(g.label)}</span>
          ${isSelected ? '<span class="material-symbols-outlined text-[16px] text-primary">check</span>' : ""}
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
  const bar = document.getElementById("activeFiltersBar");
  if (!bar) return;

  const activeCount = getActiveFilterCount();
  if (isFilterPanelOpen || activeCount === 0) {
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

  if (waxFilterState.status !== "all") {
    const statusObj = getWaxStatusItems().find(
      (s) => s.value === waxFilterState.status,
    );
    if (statusObj) {
      pills.push({
        kind: "status",
        value: statusObj.value,
        label: statusObj.label,
        colorClass: statusObj.chipClass,
      });
    }
  }

  waxFilterState.brands.forEach((brandKey) => {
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

  if (waxFilterState.type !== "all") {
    let typeLabel = t("category.skating");
    let colorClass = "bg-blue-500/20 text-blue-300 border-blue-400/50";
    if (waxFilterState.type === "classic") {
      typeLabel = t("category.classic");
      colorClass = "bg-amber-500/20 text-amber-300 border-amber-400/50";
    } else if (waxFilterState.type === "double-poling") {
      typeLabel = t("category.doublePoling");
      colorClass = "bg-emerald-500/20 text-emerald-300 border-emerald-400/50";
    }
    pills.push({
      kind: "type",
      value: waxFilterState.type,
      label: typeLabel,
      colorClass,
    });
  }

  if (waxFilterState.name.trim()) {
    const label = t("filter.chipName", { value: waxFilterState.name.trim() });
    pills.push({
      kind: "name",
      value: "",
      label,
      colorClass: "bg-primary/20 text-blue-200 border-primary/45",
    });
  }

  waxFilterState.grinds.forEach((grindKey) => {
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
 * Navigates to the integrated Ski Detail page for a given ski ID.
 * @param {string} skiId
 */
export function openWaxDetailPage(skiId) {
  if (!skiId) return;
  const targetId = encodeURIComponent(String(skiId));
  window.location.href = `ski-detail.html?skiId=${targetId}&from=wax-status`;
}

/**
 * Renders the main ski list on the Wax Status page.
 */
export function renderWaxSkis() {
  const container = document.getElementById("waxSkiContainer");
  if (!container) return;

  const skis = getStoredSkis();
  const searchInput = document.getElementById("waxSearchInput");
  const query = searchInput ? searchInput.value : "";

  const filtered = filterWaxPageSkis(skis, waxFilterState, query);

  renderSummaryStats(skis);
  syncFilterDrawerUI(skis, filtered.length);
  renderActiveFiltersBar(skis);

  if (skis.length === 0) {
    container.innerHTML = `
      <div class="flex flex-col items-center justify-center py-16 px-4 text-center space-y-4">
        <div class="w-16 h-16 rounded-3xl bg-card-dark border border-subtle flex items-center justify-center text-primary shadow-inner">
          <span class="material-symbols-outlined text-[36px]">iron</span>
        </div>
        <div class="space-y-1.5 max-w-[280px]">
          <h3 class="text-base font-bold text-off-white">${escapeHtml(t("overview.emptyTitle"))}</h3>
          <p class="text-xs text-off-white/55">${escapeHtml(t("waxPage.emptySubtitle"))}</p>
        </div>
        <a
          href="new-ski.html"
          class="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-primary text-white text-xs font-bold shadow-lg shadow-primary/25 active:scale-95 transition-all hover:bg-primary/90 mt-2"
        >
          <span class="material-symbols-outlined text-[18px]">add</span>
          <span>${escapeHtml(t("overview.addFirstSki"))}</span>
        </a>
      </div>
    `;
    return;
  }

  container.innerHTML = "";

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="flex flex-col items-center justify-center py-14 px-4 text-center space-y-2">
        <span class="material-symbols-outlined text-[32px] text-off-white/30">filter_alt_off</span>
        <p class="text-xs text-off-white/50">${escapeHtml(t("overview.noResults"))}</p>
      </div>
    `;
    return;
  }

  filtered.forEach((ski) => {
    const card = createWaxSkiCard(ski, (clickedSki) => {
      openWaxDetailPage(clickedSki.id);
    });
    container.appendChild(card);
  });
}

/**
 * Initializes event listeners on the Wax Status overview page.
 */
function initListeners() {
  const searchInput = document.getElementById("waxSearchInput");
  const headerMenuContainer = document.getElementById("headerMenuContainer");
  const openMenuBtn = document.getElementById("openMenuBtn");
  const menuEl = document.getElementById("headerDropdownMenu");
  const menuFilterSkiBtn = document.getElementById("menuFilterSkiBtn");
  const finishFilterModeBtn = document.getElementById("finishFilterModeBtn");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");
  const statusMenu = document.getElementById("filterStatusMenu");
  const brandMenu = document.getElementById("filterBrandMenu");
  const typeMenu = document.getElementById("filterTypeMenu");
  const nameOptions = document.getElementById("filterNameOptions");
  const grindMenu = document.getElementById("filterGrindMenu");
  const filterNameInput = document.getElementById("filterNameInput");
  const clearFilterNameBtn = document.getElementById("clearFilterNameBtn");
  const activeFiltersBar = document.getElementById("activeFiltersBar");

  if (searchInput) {
    searchInput.addEventListener("input", () => renderWaxSkis());
  }

  const hoverMenu = bindMenuHover({
    container: headerMenuContainer,
    button: openMenuBtn,
    menu: menuEl,
    isOpen: () => isMenuOpen,
    setOpen: setMenuOpen,
    onBeforeOpen: () => setActiveFilterDropdown(null),
  });

  if (openMenuBtn) {
    openMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (hoverMenu.shouldIgnoreClick()) return;
      setActiveFilterDropdown(null);
      setMenuOpen(!isMenuOpen);
    });
  }

  if (menuFilterSkiBtn) {
    menuFilterSkiBtn.addEventListener("click", () => {
      setMenuOpen(false);
      setWaxFilterPanelOpen(!isFilterPanelOpen);
    });
  }

  if (finishFilterModeBtn) {
    finishFilterModeBtn.addEventListener("click", () => {
      setWaxFilterPanelOpen(false);
    });
  }

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener("click", () => {
      resetAllWaxFilters();
      setActiveFilterDropdown(null);
      renderWaxSkis();
    });
  }

  FILTER_DROPDOWN_IDS.forEach(({ name, triggerId }) => {
    const triggerEl = document.getElementById(triggerId);
    if (triggerEl) {
      triggerEl.addEventListener("click", (e) => {
        e.stopPropagation();
        setActiveFilterDropdown(activeFilterDropdown === name ? null : name);
      });
    }
  });

  if (statusMenu) {
    statusMenu.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter-status]");
      if (!btn) return;
      const clickedStatus = btn.getAttribute("data-filter-status") || "all";
      waxFilterState.status =
        clickedStatus === "all" || waxFilterState.status === clickedStatus
          ? "all"
          : clickedStatus;
      setActiveFilterDropdown(null);
      renderWaxSkis();
    });
  }

  if (brandMenu) {
    brandMenu.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter-brand]");
      if (!btn) return;
      const val = btn.getAttribute("data-filter-brand");
      if (!val || val === "__all__" || waxFilterState.brands.has(val)) {
        waxFilterState.brands.clear();
      } else {
        waxFilterState.brands.clear();
        waxFilterState.brands.add(val);
      }
      setActiveFilterDropdown(null);
      renderWaxSkis();
    });
  }

  if (typeMenu) {
    typeMenu.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter-type]");
      if (!btn) return;
      const clickedType = btn.getAttribute("data-filter-type") || "all";
      waxFilterState.type =
        clickedType === "all" || waxFilterState.type === clickedType
          ? "all"
          : clickedType;
      setActiveFilterDropdown(null);
      renderWaxSkis();
    });
  }

  if (filterNameInput) {
    filterNameInput.addEventListener("input", () => {
      waxFilterState.name = filterNameInput.value;
      renderWaxSkis();
    });
    filterNameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        setActiveFilterDropdown(null);
      }
    });
  }

  if (clearFilterNameBtn) {
    clearFilterNameBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      waxFilterState.name = "";
      if (filterNameInput) {
        filterNameInput.value = "";
        filterNameInput.focus();
      }
      renderWaxSkis();
    });
  }

  if (nameOptions) {
    nameOptions.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter-name-option]");
      if (!btn) return;
      const val = btn.getAttribute("data-filter-name-option");
      waxFilterState.name = !val || val === "__all__" ? "" : val;
      if (filterNameInput) {
        filterNameInput.value = waxFilterState.name;
      }
      setActiveFilterDropdown(null);
      renderWaxSkis();
    });
  }

  if (grindMenu) {
    grindMenu.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter-grind]");
      if (!btn) return;
      const val = btn.getAttribute("data-filter-grind");
      if (!val || val === "__all__" || waxFilterState.grinds.has(val)) {
        waxFilterState.grinds.clear();
      } else {
        waxFilterState.grinds.clear();
        waxFilterState.grinds.add(val);
      }
      setActiveFilterDropdown(null);
      renderWaxSkis();
    });
  }

  if (activeFiltersBar) {
    activeFiltersBar.addEventListener("click", (e) => {
      if (e.target.closest("[data-clear-all-filters]")) {
        resetAllWaxFilters();
        renderWaxSkis();
        return;
      }
      const removeBtn = e.target.closest("[data-remove-filter]");
      if (!removeBtn) return;
      const kind = removeBtn.getAttribute("data-remove-filter");
      const val = removeBtn.getAttribute("data-remove-value") || "";
      if (kind === "status") {
        waxFilterState.status = "all";
      } else if (kind === "brand") {
        waxFilterState.brands.delete(val);
      } else if (kind === "type") {
        waxFilterState.type = "all";
      } else if (kind === "name") {
        waxFilterState.name = "";
        if (filterNameInput) filterNameInput.value = "";
      } else if (kind === "grind") {
        waxFilterState.grinds.delete(val);
      }
      renderWaxSkis();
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

    if (activeFilterDropdown && !e.target.closest("[data-filter-group]")) {
      setActiveFilterDropdown(null);
    }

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

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (activeFilterDropdown) {
        setActiveFilterDropdown(null);
      } else if (isMenuOpen) {
        setMenuOpen(false);
      } else if (isFilterPanelOpen) {
        setWaxFilterPanelOpen(false);
      }
    }
  });

  window.addEventListener("skibase:languagechange", () => {
    renderWaxSkis();
  });
}

/**
 * Redirects legacy `?skiId=...` deep links to the integrated `ski-detail.html` page.
 * @returns {boolean} True if redirecting
 */
function handleDeepLinkRedirect() {
  try {
    const params = new URLSearchParams(window.location.search);
    const skiId = params.get("skiId");

    if (skiId && getSkiById(skiId)) {
      if (!params.has("from")) {
        params.set("from", "wax-status");
      }
      window.location.replace(`ski-detail.html?${params.toString()}`);
      return true;
    }
  } catch {
    // Ignore URL parsing errors
  }
  return false;
}

/**
 * Initializes the Wax Status page.
 */
export function initWaxStatusPage() {
  if (handleDeepLinkRedirect()) return;
  initListeners();
  renderWaxSkis();
}
