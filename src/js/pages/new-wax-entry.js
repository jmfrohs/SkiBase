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
  getSkiById,
  getSkiWaxHistoryEntry,
  updateSkiWaxStatus,
  updateSkiWaxHistoryEntry,
} from "../data/ski-storage.js";
import { showSavedScreen } from "../utils/feedback.js";
import { flushSharedChanges } from "../data/shared-skis.js";
import {
  WAX_CATALOG,
  getWaxById,
  formatWaxLabel,
  getSeriesForBrand,
  HAND_STRUCTURE_GROUPS,
  BASE_CLEANING_CATALOG,
  getHandStructureById,
  getBaseCleaningById,
} from "../data/wax-catalog.js";
import {
  toLocalDatetimeInputValue,
  parseDatetimeInputToIso,
} from "../utils/wax-time.js";
import { escapeHtml } from "../utils/dom.js";
import { normalizeHexColor } from "../utils/colors.js";
import { t } from "../lang/lang.js";
import { getCustomHandStructures } from "../data/ski-configuration-storage.js";
import {
  initBindingSlider,
  normalizeBindingSetting,
  setBindingSlider,
} from "../utils/binding-setting.js";
import {
  canAddWaxEntry,
  getSubscription,
  showPlanLimit,
} from "../data/subscription.js";

const GRIND_I18N_KEYS = {
  "C1-1": "grind.c1_1",
  UN1: "grind.un1",
  K2: "grind.k2",
  AM6: "grind.am6",
};

const VALID_TARGET_STATES = new Set([
  "fresh",
  "waxed",
  "scraped",
  "used",
  "dry",
]);
const GLIDE_CATEGORIES = ["glide", "liquid"];
const GRIP_CATEGORIES = ["grip", "klister"];
const CUSTOM_OPTION_VALUE = "__custom__";

let activeSkiId = null;
let editingWaxEntryId = null;
let initialWaxEntrySnapshot = "";

function getWaxEntryFormSnapshot() {
  return JSON.stringify({
    targetState,
    glideIds: glideWaxPicker.getSelectedIds(),
    gripIds: gripWaxPicker.getSelectedIds(),
    timestamp: document.getElementById("waxTimestampInput")?.value || "",
    note: document.getElementById("waxNoteInput")?.value || "",
    baseCleaning: document.getElementById("waxBaseCleaningSelect")?.value || "",
    baseCleaningCustom:
      document.getElementById("waxBaseCleaningCustomInput")?.value || "",
    handStructure:
      document.getElementById("waxHandStructureSelect")?.value || "",
    handStructureCustom:
      document.getElementById("waxHandStructureCustomInput")?.value || "",
    customGlide: document.getElementById("customGlideWaxInput")?.value || "",
    customGrip: document.getElementById("customGripWaxInput")?.value || "",
  });
}
let targetState = "fresh";
let saveDestinationHref = "ski-detail.html";

/**
 * Checks whether a ski is a classic ski.
 * @param {object|null|undefined} ski
 * @returns {boolean}
 */
function isClassicSki(ski) {
  return Boolean(ski && (ski.type === "classic" || ski.category === "classic"));
}

/**
 * Parses a valid hex color into normalized hex and RGB string.
 * @param {string|null|undefined} rawColor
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
 * Builds the `ski-detail.html` URL for a given ski ID and optional origin context.
 * @param {string|null} skiId
 * @param {string|null} detailFrom
 * @returns {string}
 */
function buildWaxDetailHref(skiId, detailFrom) {
  if (!skiId) {
    return detailFrom === "wax-status" ? "wax-status.html" : "index.html";
  }
  const params = new URLSearchParams();
  params.set("skiId", String(skiId));
  if (detailFrom === "wax-status") {
    params.set("from", "wax-status");
  } else if (detailFrom === "overview") {
    params.set("from", "overview");
  }
  return `ski-detail.html?${params.toString()}`;
}

/**
 * Extracts valid catalog wax IDs from a stored ski object for a given category group.
 * @param {object|null|undefined} ski
 * @param {'glide'|'grip'} kind
 * @param {Array<string>} categories
 * @returns {Array<string>}
 */
function extractStoredWaxIds(ski, kind, categories) {
  if (!ski) return [];
  const rawList =
    kind === "grip"
      ? Array.isArray(ski.gripWaxIds) && ski.gripWaxIds.length > 0
        ? ski.gripWaxIds
        : ski.gripWaxId
          ? [ski.gripWaxId]
          : []
      : Array.isArray(ski.waxIds) && ski.waxIds.length > 0
        ? ski.waxIds
        : ski.waxId
          ? [ski.waxId]
          : [];

  const seen = new Set();
  const validIds = [];
  rawList.forEach((rawId) => {
    const wax = getWaxById(rawId);
    if (wax && categories.includes(wax.category) && !seen.has(wax.id)) {
      seen.add(wax.id);
      validIds.push(wax.id);
    }
  });
  return validIds;
}

/**
 * Creates a multi-select catalog picker controller (shared identically by Glide Wax & Grip Wax).
 * @param {{
 *   categories: Array<string>,
 *   brandAttr: string,
 *   bannerId: string,
 *   brandTabsId: string,
 *   searchInputId: string,
 *   seriesChipsId: string,
 *   catalogListId: string,
 *   matchCountId: string,
 *   emptyTitleKey: string
 * }} config
 */
function createWaxCatalogPicker(config) {
  const {
    categories,
    brandAttr,
    bannerId,
    brandTabsId,
    searchInputId,
    seriesChipsId,
    catalogListId,
    matchCountId,
    emptyTitleKey,
  } = config;

  let selectedIds = [];
  let brandFilter = "all";
  let seriesFilter = "all";

  function getSelectedWaxes() {
    return selectedIds.map((id) => getWaxById(id)).filter(Boolean);
  }

  function updateBrandTabs() {
    const container = document.getElementById(brandTabsId);
    if (!container) return;
    container.querySelectorAll(`[${brandAttr}]`).forEach((tab) => {
      const brand = tab.getAttribute(brandAttr);
      const isActive = brand === brandFilter;
      tab.className = isActive
        ? "wax-brand-tab py-2 rounded-xl text-xs font-bold transition-all bg-primary text-white shadow-sm"
        : "wax-brand-tab py-2 rounded-xl text-xs font-bold transition-all text-off-white/65 hover:text-off-white";
    });
  }

  function renderSeriesChips() {
    const container = document.getElementById(seriesChipsId);
    if (!container) return;

    let seriesList = [];
    if (brandFilter === "Swix" || brandFilter === "Toko") {
      seriesList = getSeriesForBrand(brandFilter, categories);
    } else {
      seriesList = [
        ...getSeriesForBrand("Swix", categories).map((s) => `Swix: ${s}`),
        ...getSeriesForBrand("Toko", categories).map((s) => `Toko: ${s}`),
      ];
    }

    if (seriesFilter !== "all" && !seriesList.includes(seriesFilter)) {
      seriesFilter = "all";
    }

    container.innerHTML = "";

    const allChips = ["all", ...seriesList];
    allChips.forEach((seriesKey) => {
      const isActive = seriesKey === seriesFilter;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = isActive
        ? "shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-light-blue-info/25 text-blue-200 border border-light-blue-info/50 transition-all"
        : "shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-off-white/5 text-off-white/65 border border-subtle hover:text-off-white transition-all";
      btn.textContent =
        seriesKey === "all" ? t("waxPicker.allSeries") : seriesKey;
      btn.addEventListener("click", () => {
        seriesFilter = seriesKey;
        renderSeriesChips();
        renderCatalogList();
      });
      container.appendChild(btn);
    });
  }

  function updateSelectedBanner() {
    const bannerEl = document.getElementById(bannerId);
    if (!bannerEl) return;

    const selectedWaxes = getSelectedWaxes();

    if (selectedWaxes.length === 0) {
      bannerEl.className =
        "bg-off-white/[0.04] border border-subtle rounded-2xl px-4 py-3 flex items-center justify-between gap-2.5";
      bannerEl.innerHTML = `
        <div class="flex items-center gap-3 min-w-0">
          <span class="w-4 h-4 rounded-full border border-white/20 shrink-0 bg-off-white/10"></span>
          <div class="min-w-0">
            <div class="text-sm font-semibold text-off-white/60 truncate">
              ${escapeHtml(t(emptyTitleKey))}
            </div>
            <div class="text-[11px] text-off-white/40 truncate">
              ${escapeHtml(t("waxPicker.multiSelectHint"))}
            </div>
          </div>
        </div>
      `;
      return;
    }

    bannerEl.className =
      "bg-primary/15 border border-primary/40 rounded-2xl p-3 space-y-2";

    const showOrder = selectedWaxes.length > 1;
    const rowsHtml = selectedWaxes
      .map((wax, idx) => {
        const label = formatWaxLabel(wax);
        const orderBadge = showOrder
          ? `<span class="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-primary/80 text-white text-[10px] font-extrabold shrink-0">${idx + 1}</span>`
          : "";
        return `
          <div class="flex items-center justify-between gap-2 bg-deep-charcoal/55 border border-white/10 rounded-xl px-3 py-2">
            <div class="flex items-center gap-2.5 min-w-0">
              ${orderBadge}
              <span class="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0" style="background-color: ${escapeHtml(wax.color || "#94a3b8")};"></span>
              <div class="min-w-0">
                <div class="text-xs font-bold text-off-white truncate">${escapeHtml(label)}</div>
                <div class="text-[10px] text-light-blue-info/85 truncate">${escapeHtml(`${wax.series} · ${wax.tempRange} · ${wax.ironTemp}`)}</div>
              </div>
            </div>
            <button
              type="button"
              data-remove-wax-id="${escapeHtml(wax.id)}"
              title="${escapeHtml(t("waxPicker.removeWax", { name: label }))}"
              aria-label="${escapeHtml(t("waxPicker.removeWax", { name: label }))}"
              class="p-1 -mr-1 rounded-lg text-off-white/50 hover:text-rose-300 hover:bg-white/10 active:scale-90 transition-all shrink-0 flex items-center justify-center"
            >
              <span class="material-symbols-outlined text-[17px]">close</span>
            </button>
          </div>
        `;
      })
      .join("");

    bannerEl.innerHTML = `
      <div class="flex items-center justify-between gap-2 px-1">
        <span class="text-[11px] font-bold uppercase tracking-wider text-light-blue-info/90">
          ${escapeHtml(t("waxPicker.selectedCount", { count: selectedWaxes.length }))}
        </span>
        <button
          type="button"
          data-clear-waxes="true"
          class="text-[11px] font-semibold text-off-white/65 hover:text-rose-300 transition-colors"
        >
          ${escapeHtml(t("waxPicker.clearSelection"))}
        </button>
      </div>
      <div class="space-y-1.5">
        ${rowsHtml}
      </div>
    `;

    bannerEl.querySelectorAll("[data-remove-wax-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idToRemove = btn.getAttribute("data-remove-wax-id");
        if (idToRemove) {
          selectedIds = selectedIds.filter((id) => id !== idToRemove);
          updateSelectedBanner();
          renderCatalogList();
        }
      });
    });

    const clearBtn = bannerEl.querySelector("[data-clear-waxes]");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        selectedIds = [];
        updateSelectedBanner();
        renderCatalogList();
      });
    }
  }

  function renderCatalogList() {
    const listEl = document.getElementById(catalogListId);
    const countEl = document.getElementById(matchCountId);
    const searchInput = document.getElementById(searchInputId);
    if (!listEl) return;

    const query = (searchInput ? searchInput.value : "").trim().toLowerCase();

    const matches = WAX_CATALOG.filter((wax) => {
      if (!categories.includes(wax.category)) {
        return false;
      }

      if (brandFilter !== "all" && wax.brand !== brandFilter) {
        return false;
      }

      if (seriesFilter !== "all") {
        const qualified = `${wax.brand}: ${wax.series}`;
        if (wax.series !== seriesFilter && qualified !== seriesFilter) {
          return false;
        }
      }

      if (query) {
        const haystack =
          `${wax.brand} ${wax.series} ${wax.name} ${wax.tempRange} ${wax.ironTemp}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    if (countEl) {
      countEl.textContent = t("waxPicker.waxCount", { count: matches.length });
    }

    listEl.innerHTML = "";

    if (matches.length === 0) {
      listEl.innerHTML = `
        <div class="py-6 text-center text-xs text-off-white/45">
          ${escapeHtml(t("waxPicker.noWaxesFound"))}
        </div>
      `;
      return;
    }

    const showOrderBadge = selectedIds.length > 1;

    matches.forEach((wax) => {
      const selectedIdx = selectedIds.indexOf(wax.id);
      const isSelected = selectedIdx !== -1;
      const brandBadgeClass =
        wax.brand === "Swix"
          ? "bg-red-500/20 text-red-300 border-red-500/30"
          : "bg-amber-500/20 text-amber-300 border-amber-500/30";

      const row = document.createElement("button");
      row.type = "button";
      row.setAttribute("data-wax-id", wax.id);
      row.setAttribute("aria-pressed", String(isSelected));
      row.className = isSelected
        ? "w-full flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-primary/20 border border-primary/60 text-left transition-all"
        : "w-full flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-card-dark/80 hover:bg-off-white/10 border border-white/5 text-left transition-all";

      const orderBadgeHtml =
        isSelected && showOrderBadge
          ? `<span class="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white text-[10px] font-extrabold">${selectedIdx + 1}</span>`
          : "";

      row.innerHTML = `
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="w-3 h-8 rounded-full border border-white/25 shrink-0" style="background-color: ${escapeHtml(wax.color)};"></span>
          <div class="min-w-0 space-y-0.5">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded border ${brandBadgeClass}">${escapeHtml(wax.brand)}</span>
              <span class="text-xs font-bold text-off-white truncate">${escapeHtml(wax.name)}</span>
            </div>
            <div class="text-[10px] text-off-white/55 flex items-center gap-2 flex-wrap">
              <span>${escapeHtml(wax.tempRange)}</span>
              <span>·</span>
              <span>${escapeHtml(wax.ironTemp)}</span>
            </div>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          ${orderBadgeHtml}
          <span class="material-symbols-outlined text-[19px] ${isSelected ? "text-primary" : "text-off-white/25"}">
            ${isSelected ? "check_box" : "check_box_outline_blank"}
          </span>
        </div>
      `;

      row.addEventListener("click", () => {
        if (selectedIds.includes(wax.id)) {
          selectedIds = selectedIds.filter((id) => id !== wax.id);
        } else {
          selectedIds = [...selectedIds, wax.id];
        }
        updateSelectedBanner();
        renderCatalogList();
      });

      listEl.appendChild(row);
    });
  }

  function initListeners() {
    const brandTabsEl = document.getElementById(brandTabsId);
    const searchInputEl = document.getElementById(searchInputId);

    if (brandTabsEl) {
      brandTabsEl.querySelectorAll(`[${brandAttr}]`).forEach((tab) => {
        tab.addEventListener("click", () => {
          brandFilter = tab.getAttribute(brandAttr) || "all";
          seriesFilter = "all";
          updateBrandTabs();
          renderSeriesChips();
          renderCatalogList();
        });
      });
    }

    if (searchInputEl) {
      searchInputEl.addEventListener("input", () => {
        renderCatalogList();
      });
    }
  }

  function resetFilters() {
    brandFilter = "all";
    seriesFilter = "all";
    const searchInputEl = document.getElementById(searchInputId);
    if (searchInputEl) {
      searchInputEl.value = "";
    }
  }

  function setSelectedIds(ids) {
    const seen = new Set();
    selectedIds = [];
    (ids || []).forEach((id) => {
      const wax = getWaxById(id);
      if (wax && categories.includes(wax.category) && !seen.has(wax.id)) {
        seen.add(wax.id);
        selectedIds.push(wax.id);
      }
    });
  }

  function renderAll() {
    updateBrandTabs();
    renderSeriesChips();
    updateSelectedBanner();
    renderCatalogList();
  }

  return {
    initListeners,
    resetFilters,
    setSelectedIds,
    getSelectedWaxes,
    renderAll,
  };
}

const glideWaxPicker = createWaxCatalogPicker({
  categories: GLIDE_CATEGORIES,
  brandAttr: "data-wax-brand",
  bannerId: "selectedWaxBanner",
  brandTabsId: "waxBrandTabs",
  searchInputId: "waxCatalogSearch",
  seriesChipsId: "waxSeriesChips",
  catalogListId: "waxCatalogList",
  matchCountId: "waxCatalogMatchCount",
  emptyTitleKey: "waxPicker.noGlideSelected",
});

const gripWaxPicker = createWaxCatalogPicker({
  categories: GRIP_CATEGORIES,
  brandAttr: "data-grip-wax-brand",
  bannerId: "selectedGripWaxBanner",
  brandTabsId: "gripWaxBrandTabs",
  searchInputId: "gripWaxCatalogSearch",
  seriesChipsId: "gripWaxSeriesChips",
  catalogListId: "gripWaxCatalogList",
  matchCountId: "gripWaxCatalogMatchCount",
  emptyTitleKey: "waxPicker.noGripSelected",
});

/**
 * Renders the selected ski summary banner at the top of the form.
 * @param {object} ski
 */
function renderSelectedSkiCard(ski) {
  const cardEl = document.getElementById("newWaxSkiCard");
  const subtitleEl = document.getElementById("waxPickerSkiSubtitle");
  const metaEl = document.getElementById("newWaxSkiMeta");
  const categoryBadgeEl = document.getElementById("newWaxSkiCategoryBadge");

  if (cardEl) {
    const parsedColor = parseSkiColor(ski.color);
    if (parsedColor) {
      cardEl.className =
        "ski-card--colored rounded-2xl border p-4 space-y-1 transition-all";
      cardEl.style.setProperty("--ski-rgb", parsedColor.rgb);
      cardEl.style.setProperty("--ski-hex", parsedColor.hex);
    } else {
      cardEl.className =
        "rounded-2xl bg-off-white/10 border border-subtle p-4 space-y-1 transition-all";
      cardEl.style.removeProperty("--ski-rgb");
      cardEl.style.removeProperty("--ski-hex");
    }
  }

  let categoryLabel = t("category.skating");
  let categoryBadgeClass =
    "bg-blue-500/20 text-blue-400 border border-blue-500/30";
  if (isClassicSki(ski)) {
    categoryLabel = t("category.classic");
    categoryBadgeClass =
      "bg-amber-500/20 text-amber-400 border border-amber-500/30";
  } else if (ski.type === "double-poling") {
    categoryLabel = t("category.doublePoling");
    categoryBadgeClass =
      "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30";
  }

  if (categoryBadgeEl) {
    categoryBadgeEl.innerHTML = `
      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${categoryBadgeClass}">
        ${escapeHtml(categoryLabel)}
      </span>
    `;
  }

  if (subtitleEl) {
    subtitleEl.textContent = ski.name || t("common.unknown");
  }

  if (metaEl) {
    const metaParts = [];
    const serial = String(ski.serial || ski.number || "").trim();
    if (serial) {
      metaParts.push(`#${serial}`);
    }
    const rawGrind = String(ski.grind || "").trim();
    if (rawGrind) {
      const grindLabel = GRIND_I18N_KEYS[rawGrind]
        ? t(GRIND_I18N_KEYS[rawGrind])
        : rawGrind;
      metaParts.push(`${t("card.grindPrefix")}: ${grindLabel}`);
    }
    const athlete = String(ski.athleteName || ski.athlete || "").trim();
    if (athlete) {
      metaParts.push(athlete);
    }
    metaEl.textContent =
      metaParts.length > 0 ? metaParts.join(" · ") : categoryLabel;
  }
}

/**
 * Updates the visual state of the target status buttons and picker sections.
 */
function updateStateButtons() {
  const buttons = document.querySelectorAll("[data-target-state]");
  buttons.forEach((btn) => {
    const st = btn.getAttribute("data-target-state");
    const isSelected = st === targetState;

    btn.className =
      "wax-state-option flex items-center justify-center px-3.5 py-3 rounded-2xl border text-center transition-all text-xs font-semibold active:scale-[0.98] ";

    if (!isSelected) {
      btn.className +=
        "bg-off-white/5 border-subtle text-off-white/70 hover:bg-off-white/10 hover:text-off-white";
    } else if (st === "fresh") {
      btn.className +=
        "bg-emerald-500/20 border-emerald-400/60 text-emerald-200 shadow-sm";
    } else if (st === "waxed") {
      btn.className += "bg-sky-500/20 border-sky-400/60 text-sky-200 shadow-sm";
    } else if (st === "scraped") {
      btn.className +=
        "bg-violet-500/20 border-violet-400/60 text-violet-200 shadow-sm";
    } else if (st === "used") {
      btn.className +=
        "bg-amber-500/20 border-amber-400/60 text-amber-200 shadow-sm";
    } else {
      btn.className +=
        "bg-rose-500/20 border-rose-400/60 text-rose-200 shadow-sm";
    }
  });

  const waxSection = document.getElementById("waxSelectionSection");
  const classicGripSection = document.getElementById("classicGripSection");
  const ski = activeSkiId ? getSkiById(activeSkiId) : null;

  if (waxSection) {
    waxSection.classList.toggle("hidden", targetState === "dry");
  }
  if (classicGripSection) {
    const showGrip = targetState !== "dry" && isClassicSki(ski);
    classicGripSection.classList.toggle("hidden", !showGrip);
  }
}

/**
 * Summarizes an array of selected catalog wax objects into storage fields.
 * @param {Array<object>} waxes
 * @param {string} emptyLabel
 */
function buildWaxSelectionPayload(waxes, emptyLabel = "") {
  const ids = waxes.map((w) => w.id);
  const labels = waxes.map((w) => formatWaxLabel(w)).filter(Boolean);
  const colors = waxes.map((w) => w.color).filter(Boolean);
  const brands = [...new Set(waxes.map((w) => w.brand).filter(Boolean))];
  const series = [...new Set(waxes.map((w) => w.series).filter(Boolean))];
  const uniqueTemps = [
    ...new Set(waxes.map((w) => w.tempRange).filter(Boolean)),
  ];

  return {
    ids,
    primaryId: ids[0] || null,
    label: labels.length > 0 ? labels.join(" + ") : emptyLabel,
    brand: brands.join(" / "),
    series: series.join(" + "),
    primaryColor: colors[0] || "",
    colors,
    tempRange: uniqueTemps.length === 1 ? uniqueTemps[0] : "",
  };
}

/**
 * Populates the optional Base-Cleaning select element with localized options.
 * @param {boolean} [preserveSelection=true]
 */
function populateBaseCleaningSelect(preserveSelection = true) {
  const selectEl = document.getElementById("waxBaseCleaningSelect");
  if (!selectEl) return;

  const previousValue = preserveSelection ? selectEl.value : "";

  let html = `<option value="" class="bg-card-dark">${escapeHtml(t("waxPicker.baseCleaningPlaceholder"))}</option>`;
  BASE_CLEANING_CATALOG.forEach((item) => {
    html += `<option value="${escapeHtml(item.id)}" class="bg-card-dark">${escapeHtml(t(item.i18nKey))}</option>`;
  });
  html += `<option value="${CUSTOM_OPTION_VALUE}" class="bg-card-dark">${escapeHtml(t("waxPicker.baseCleaningCustomOption"))}</option>`;

  selectEl.innerHTML = html;
  if (previousValue) {
    selectEl.value = previousValue;
  }
  syncBaseCleaningUI();
}

/**
 * Populates the optional Handstruktur select element with localized grouped options.
 * @param {boolean} [preserveSelection=true]
 */
function populateHandStructureSelect(preserveSelection = true) {
  const selectEl = document.getElementById("waxHandStructureSelect");
  if (!selectEl) return;

  const previousValue = preserveSelection ? selectEl.value : "";

  let html = `<option value="" class="bg-card-dark">${escapeHtml(t("waxPicker.handStructurePlaceholder"))}</option>`;
  HAND_STRUCTURE_GROUPS.forEach((group) => {
    html += `<optgroup label="${escapeHtml(t(group.groupKey))}" class="bg-card-dark font-semibold text-light-blue-info">`;
    group.items.forEach((item) => {
      html += `<option value="${escapeHtml(item.id)}" class="bg-card-dark text-off-white font-normal">${escapeHtml(t(item.i18nKey))}</option>`;
    });
    html += "</optgroup>";
  });
  try {
    const customStructures = getCustomHandStructures();
    if (customStructures.length) {
      html += `<optgroup label="${escapeHtml(t("skiConfiguration.customEntries"))}" class="bg-card-dark font-semibold text-light-blue-info">`;
      customStructures.forEach((item) => {
        html += `<option value="${escapeHtml(item.name)}" class="bg-card-dark text-off-white font-normal">${escapeHtml(item.name)}</option>`;
      });
      html += "</optgroup>";
    }
  } catch (error) {
    console.error("Eigene Handstrukturen konnten nicht geladen werden:", error);
  }
  html += `<option value="${CUSTOM_OPTION_VALUE}" class="bg-card-dark">${escapeHtml(t("waxPicker.handStructureCustomOption"))}</option>`;

  selectEl.innerHTML = html;
  if (previousValue) {
    selectEl.value = previousValue;
  }
  syncHandStructureUI();
}

/**
 * Syncs visibility of the clear button, active border, and custom input for an optional prep select.
 * @param {string} selectId
 * @param {string} customContainerId
 * @param {string} clearBtnId
 */
function syncPrepFieldUI(selectId, customContainerId, clearBtnId) {
  const selectEl = document.getElementById(selectId);
  const customContainer = document.getElementById(customContainerId);
  const clearBtn = document.getElementById(clearBtnId);
  if (!selectEl) return;

  const value = selectEl.value;
  const hasSelection = Boolean(value);
  const isCustom = value === CUSTOM_OPTION_VALUE;

  selectEl.classList.toggle("border-primary/60", hasSelection);
  selectEl.classList.toggle("border-subtle", !hasSelection);

  if (clearBtn) {
    clearBtn.classList.toggle("hidden", !hasSelection);
  }
  if (customContainer) {
    customContainer.classList.toggle("hidden", !isCustom);
  }
}

function syncBaseCleaningUI() {
  syncPrepFieldUI(
    "waxBaseCleaningSelect",
    "waxBaseCleaningCustomContainer",
    "clearBaseCleaningBtn",
  );
}

function syncHandStructureUI() {
  syncPrepFieldUI(
    "waxHandStructureSelect",
    "waxHandStructureCustomContainer",
    "clearHandStructureBtn",
  );
}

/**
 * Resolves the selected ID and display label for an optional prep select field.
 * @param {string} selectId
 * @param {string} customInputId
 * @param {(id: string) => ({ id: string, i18nKey: string } | null)} lookupFn
 * @returns {{ id: string|null, label: string }}
 */
function resolvePrepSelection(selectId, customInputId, lookupFn) {
  const selectEl = document.getElementById(selectId);
  const customInputEl = document.getElementById(customInputId);
  const rawValue = selectEl ? selectEl.value : "";

  if (!rawValue) {
    return { id: null, label: "" };
  }

  if (rawValue === CUSTOM_OPTION_VALUE) {
    const customText = customInputEl ? customInputEl.value.trim() : "";
    return { id: null, label: customText };
  }

  const catalogItem = lookupFn(rawValue);
  if (catalogItem) {
    return { id: catalogItem.id, label: t(catalogItem.i18nKey) };
  }

  return { id: null, label: rawValue };
}

function applyPrepSelection(selectId, customInputId, id, label) {
  const selectEl = document.getElementById(selectId);
  const customInputEl = document.getElementById(customInputId);
  if (!selectEl) return;

  const storedId = id ? String(id) : "";
  const storedLabel = String(label || "").trim();
  const hasStoredOption = storedId
    ? Array.from(selectEl.options).some((option) => option.value === storedId)
    : false;

  if (hasStoredOption) {
    selectEl.value = storedId;
    if (customInputEl) customInputEl.value = "";
  } else if (storedLabel) {
    selectEl.value = CUSTOM_OPTION_VALUE;
    if (customInputEl) customInputEl.value = storedLabel;
  } else {
    selectEl.value = "";
    if (customInputEl) customInputEl.value = "";
  }
}

/**
 * Initializes event listeners on the standalone New Wax Entry page.
 */
function initListeners() {
  const form = document.getElementById("waxEntryForm");
  const setNowBtn = document.getElementById("setWaxNowBtn");
  const baseCleaningSelect = document.getElementById("waxBaseCleaningSelect");
  const baseCleaningCustomInput = document.getElementById(
    "waxBaseCleaningCustomInput",
  );
  const clearBaseCleaningBtn = document.getElementById("clearBaseCleaningBtn");
  const handStructureSelect = document.getElementById("waxHandStructureSelect");
  const handStructureCustomInput = document.getElementById(
    "waxHandStructureCustomInput",
  );
  const clearHandStructureBtn = document.getElementById(
    "clearHandStructureBtn",
  );

  document.querySelectorAll("[data-target-state]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const st = btn.getAttribute("data-target-state");
      if (st && VALID_TARGET_STATES.has(st)) {
        targetState = st;
        updateStateButtons();
      }
    });
  });

  glideWaxPicker.initListeners();
  gripWaxPicker.initListeners();

  if (baseCleaningSelect) {
    baseCleaningSelect.addEventListener("change", () => {
      syncBaseCleaningUI();
      if (
        baseCleaningSelect.value === CUSTOM_OPTION_VALUE &&
        baseCleaningCustomInput
      ) {
        baseCleaningCustomInput.focus();
      }
    });
  }

  if (clearBaseCleaningBtn) {
    clearBaseCleaningBtn.addEventListener("click", () => {
      if (baseCleaningSelect) baseCleaningSelect.value = "";
      if (baseCleaningCustomInput) baseCleaningCustomInput.value = "";
      syncBaseCleaningUI();
    });
  }

  if (handStructureSelect) {
    handStructureSelect.addEventListener("change", () => {
      syncHandStructureUI();
      if (
        handStructureSelect.value === CUSTOM_OPTION_VALUE &&
        handStructureCustomInput
      ) {
        handStructureCustomInput.focus();
      }
    });
  }

  if (clearHandStructureBtn) {
    clearHandStructureBtn.addEventListener("click", () => {
      if (handStructureSelect) handStructureSelect.value = "";
      if (handStructureCustomInput) handStructureCustomInput.value = "";
      syncHandStructureUI();
    });
  }

  if (setNowBtn) {
    setNowBtn.addEventListener("click", () => {
      const tsInput = document.getElementById("waxTimestampInput");
      if (tsInput) {
        tsInput.value = toLocalDatetimeInputValue(new Date());
      }
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!activeSkiId) return;

      const ski = getSkiById(activeSkiId);
      if (!ski) return;
      const existingEntry = editingWaxEntryId
        ? getSkiWaxHistoryEntry(ski.id, editingWaxEntryId)
        : null;
      if (!editingWaxEntryId && !canAddWaxEntry()) {
        showPlanLimit("wax");
        return;
      }

      const tsInput = document.getElementById("waxTimestampInput");
      const noteInput = document.getElementById("waxNoteInput");

      const timestamp = parseDatetimeInputToIso(tsInput?.value);
      const note = noteInput ? noteInput.value.trim() : "";

      const baseCleaningSelection = resolvePrepSelection(
        "waxBaseCleaningSelect",
        "waxBaseCleaningCustomInput",
        getBaseCleaningById,
      );
      const handStructureSelection = resolvePrepSelection(
        "waxHandStructureSelect",
        "waxHandStructureCustomInput",
        getHandStructureById,
      );

      const prepPayload = {
        baseCleaningId: baseCleaningSelection.id,
        baseCleaning: baseCleaningSelection.label,
        handStructureId: handStructureSelection.id,
        handStructure: handStructureSelection.label,
        bindingSetting:
          normalizeBindingSetting(
            document.getElementById("bindingSetting")?.value,
          ) ?? 0,
      };

      try {
        const hasChanges =
          !editingWaxEntryId ||
          getWaxEntryFormSnapshot() !== initialWaxEntrySnapshot;
        if (editingWaxEntryId && !hasChanges) {
          window.location.href = saveDestinationHref;
          return;
        }

        if (targetState === "dry") {
          const payload = {
            state: "dry",
            waxId: null,
            waxIds: [],
            waxLabel: "—",
            waxBrand: "",
            waxSeries: "",
            waxColor: "",
            waxColors: [],
            waxTempRange: "",
            gripWaxId: null,
            gripWaxIds: [],
            gripWaxLabel: "",
            gripWaxColor: "",
            gripWaxColors: [],
            ...prepPayload,
            note,
            timestamp,
          };
          if (editingWaxEntryId) {
            updateSkiWaxHistoryEntry(ski.id, editingWaxEntryId, payload);
          } else {
            updateSkiWaxStatus(ski.id, payload);
          }
        } else {
          let glideSummary = buildWaxSelectionPayload(
            glideWaxPicker.getSelectedWaxes(),
            "—",
          );
          if (
            existingEntry &&
            glideSummary.ids.length === 0 &&
            existingEntry.waxLabel &&
            existingEntry.waxLabel !== "—"
          ) {
            glideSummary = {
              ids: Array.isArray(existingEntry.waxIds)
                ? existingEntry.waxIds.filter(Boolean)
                : existingEntry.waxId
                  ? [existingEntry.waxId]
                  : [],
              primaryId: existingEntry.waxId || null,
              label: existingEntry.waxLabel,
              brand: existingEntry.waxBrand || "",
              series: existingEntry.waxSeries || "",
              primaryColor: existingEntry.waxColor || "",
              colors: Array.isArray(existingEntry.waxColors)
                ? existingEntry.waxColors.filter(Boolean)
                : existingEntry.waxColor
                  ? [existingEntry.waxColor]
                  : [],
              tempRange: existingEntry.waxTempRange || "",
            };
          }

          let gripPayload = {
            gripWaxId: null,
            gripWaxIds: [],
            gripWaxLabel: "",
            gripWaxColor: "",
            gripWaxColors: [],
          };
          if (isClassicSki(ski)) {
            let gripSummary = buildWaxSelectionPayload(
              gripWaxPicker.getSelectedWaxes(),
              "",
            );
            if (
              existingEntry &&
              gripSummary.ids.length === 0 &&
              existingEntry.gripWaxLabel
            ) {
              gripSummary = {
                ids: Array.isArray(existingEntry.gripWaxIds)
                  ? existingEntry.gripWaxIds.filter(Boolean)
                  : existingEntry.gripWaxId
                    ? [existingEntry.gripWaxId]
                    : [],
                primaryId: existingEntry.gripWaxId || null,
                label: existingEntry.gripWaxLabel,
                brand: "",
                series: "",
                primaryColor: existingEntry.gripWaxColor || "",
                colors: Array.isArray(existingEntry.gripWaxColors)
                  ? existingEntry.gripWaxColors.filter(Boolean)
                  : existingEntry.gripWaxColor
                    ? [existingEntry.gripWaxColor]
                    : [],
                tempRange: "",
              };
            }
            gripPayload = {
              gripWaxId: gripSummary.primaryId,
              gripWaxIds: gripSummary.ids,
              gripWaxLabel: gripSummary.label,
              gripWaxColor: gripSummary.primaryColor,
              gripWaxColors: gripSummary.colors,
            };
          }

          const payload = {
            state: targetState,
            waxId: glideSummary.primaryId,
            waxIds: glideSummary.ids,
            waxLabel: glideSummary.label,
            waxBrand: glideSummary.brand,
            waxSeries: glideSummary.series,
            waxColor: glideSummary.primaryColor,
            waxColors: glideSummary.colors,
            waxTempRange: glideSummary.tempRange,
            ...gripPayload,
            ...prepPayload,
            note,
            timestamp,
          };
          if (editingWaxEntryId) {
            updateSkiWaxHistoryEntry(ski.id, editingWaxEntryId, payload);
          } else {
            updateSkiWaxStatus(ski.id, payload);
          }
        }

        await flushSharedChanges();
        if (hasChanges) {
          await showSavedScreen({ navigateTo: saveDestinationHref });
        } else {
          window.location.href = saveDestinationHref;
        }
      } catch (error) {
        alert(error.message);
      }
    });
  }

  window.addEventListener("skibase:languagechange", () => {
    populateBaseCleaningSelect(true);
    populateHandStructureSelect(true);
    if (!activeSkiId) return;
    const ski = getSkiById(activeSkiId);
    if (!ski) return;
    renderSelectedSkiCard(ski);
    glideWaxPicker.renderAll();
    gripWaxPicker.renderAll();
  });
}

/**
 * Initializes the standalone New Wax Entry page from URL query parameters.
 */
export function initNewWaxEntryPage() {
  initBindingSlider();
  void getSubscription();
  initListeners();

  let requestedSkiId = null;
  let requestedState = null;
  let requestedEntryId = null;
  let fromPage = null;
  let detailFrom = null;

  try {
    const params = new URLSearchParams(window.location.search);
    requestedSkiId = params.get("skiId");
    requestedState = params.get("state");
    requestedEntryId = params.get("entryId");
    fromPage = params.get("from");
    detailFrom = params.get("detailFrom");
  } catch {
    // Ignore URL parsing errors
  }

  if (!requestedSkiId) {
    const allSkis = getStoredSkis();
    if (allSkis.length > 0) {
      requestedSkiId = allSkis[0].id;
    }
  }

  const ski = requestedSkiId ? getSkiById(requestedSkiId) : null;
  const formEl = document.getElementById("waxEntryForm");
  const emptyEl = document.getElementById("newWaxEmptyState");
  const backLinkEl = document.getElementById("newWaxBackLink");
  const cancelBtnEl = document.getElementById("cancelWaxEntryBtn");
  const emptyBackBtnEl = document.getElementById("emptyStateBackLink");

  const effectiveDetailFrom =
    fromPage === "wax-status" || detailFrom === "wax-status"
      ? "wax-status"
      : fromPage === "overview" || detailFrom === "overview"
        ? "overview"
        : null;
  const detailHref = buildWaxDetailHref(
    ski ? ski.id : null,
    effectiveDetailFrom,
  );
  const backHref = fromPage === "overview" ? "index.html" : detailHref;
  saveDestinationHref = detailHref;

  if (backLinkEl) backLinkEl.setAttribute("href", backHref);
  if (cancelBtnEl) cancelBtnEl.setAttribute("href", backHref);
  if (emptyBackBtnEl) {
    emptyBackBtnEl.setAttribute(
      "href",
      effectiveDetailFrom === "wax-status" ? "wax-status.html" : "index.html",
    );
  }

  if (!ski) {
    activeSkiId = null;
    if (formEl) formEl.classList.add("hidden");
    if (emptyEl) emptyEl.classList.remove("hidden");
    return;
  }

  activeSkiId = ski.id;
  const existingEntry = requestedEntryId
    ? getSkiWaxHistoryEntry(ski.id, requestedEntryId)
    : null;
  editingWaxEntryId = existingEntry ? requestedEntryId : null;
  if (formEl) formEl.classList.remove("hidden");
  if (emptyEl) emptyEl.classList.add("hidden");

  if (existingEntry && VALID_TARGET_STATES.has(String(existingEntry.state))) {
    targetState = existingEntry.state;
  } else if (requestedState && VALID_TARGET_STATES.has(requestedState)) {
    targetState = requestedState;
  } else {
    targetState = ski.waxState === "waxed" ? "waxed" : "fresh";
  }

  glideWaxPicker.resetFilters();
  gripWaxPicker.resetFilters();

  glideWaxPicker.setSelectedIds(
    extractStoredWaxIds(existingEntry || ski, "glide", GLIDE_CATEGORIES),
  );
  gripWaxPicker.setSelectedIds(
    extractStoredWaxIds(existingEntry || ski, "grip", GRIP_CATEGORIES),
  );

  const timestampEl = document.getElementById("waxTimestampInput");
  const noteEl = document.getElementById("waxNoteInput");
  const baseCleaningCustomEl = document.getElementById(
    "waxBaseCleaningCustomInput",
  );
  const handStructureCustomEl = document.getElementById(
    "waxHandStructureCustomInput",
  );

  if (timestampEl) {
    timestampEl.value = toLocalDatetimeInputValue(
      existingEntry?.timestamp ? new Date(existingEntry.timestamp) : new Date(),
    );
  }
  if (noteEl) noteEl.value = existingEntry?.note || "";
  setBindingSlider(
    existingEntry ? existingEntry.bindingSetting : ski.bindingSetting,
  );
  if (baseCleaningCustomEl) baseCleaningCustomEl.value = "";
  if (handStructureCustomEl) handStructureCustomEl.value = "";

  populateBaseCleaningSelect(false);
  populateHandStructureSelect(false);
  if (existingEntry) {
    applyPrepSelection(
      "waxBaseCleaningSelect",
      "waxBaseCleaningCustomInput",
      existingEntry.baseCleaningId,
      existingEntry.baseCleaning,
    );
    applyPrepSelection(
      "waxHandStructureSelect",
      "waxHandStructureCustomInput",
      existingEntry.handStructureId,
      existingEntry.handStructure,
    );
    syncBaseCleaningUI();
    syncHandStructureUI();
  }

  const headerEl = document.getElementById("newWaxEntryTitle");
  if (headerEl) {
    const key = existingEntry ? "waxDetail.editEntry" : "waxPicker.header";
    headerEl.setAttribute("data-i18n", key);
    headerEl.textContent = t(key);
  }

  renderSelectedSkiCard(ski);
  updateStateButtons();
  glideWaxPicker.renderAll();
  gripWaxPicker.renderAll();
  initialWaxEntrySnapshot = editingWaxEntryId ? getWaxEntryFormSnapshot() : "";
}
