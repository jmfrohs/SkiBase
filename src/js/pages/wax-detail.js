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
  updateSkiWaxStatus,
} from "../data/ski-storage.js";
import { flushSharedChanges } from "../data/shared-skis.js";
import {
  getWaxStateVisuals,
  resolveSkiWaxSummary,
} from "../components/wax-ski-card.js";
import { formatWaxDateTime, formatRelativeWaxAge } from "../utils/wax-time.js";
import { escapeHtml } from "../utils/dom.js";
import { normalizeHexColor } from "../utils/colors.js";
import { t } from "../lang/lang.js";

const GRIND_I18N_KEYS = {
  "C1-1": "grind.c1_1",
  UN1: "grind.un1",
  K2: "grind.k2",
  AM6: "grind.am6",
};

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

let activeDetailSkiId = null;
let activeFromPage = null;

/**
 * Builds the URL to the standalone New Wax Entry page for a given ski ID.
 * @param {string} skiId
 * @param {'fresh'|'waxed'|'scraped'|'dry'} [initialState='fresh']
 * @returns {string}
 */
export function buildNewWaxEntryUrl(skiId, initialState = "fresh") {
  const params = new URLSearchParams();
  params.set("skiId", String(skiId));
  if (initialState) {
    params.set("state", initialState);
  }
  if (activeFromPage === "overview") {
    params.set("detailFrom", "overview");
  }
  return `new-wax-entry.html?${params.toString()}`;
}

/**
 * Navigates to the standalone New Wax Entry page for a given ski ID.
 * @param {string} skiId
 * @param {'fresh'|'waxed'|'scraped'|'dry'} [initialState='fresh']
 */
export function openWaxEntryPage(skiId, initialState = "fresh") {
  if (!skiId) return;
  window.location.href = buildNewWaxEntryUrl(skiId, initialState);
}

/**
 * Checks whether a ski already has a meaningful recorded wax (catalog or custom).
 * @param {object} ski
 * @returns {boolean}
 */
function hasRecordedWax(ski) {
  if (!ski) return false;
  if (Array.isArray(ski.waxIds) && ski.waxIds.length > 0) return true;
  if (ski.waxId) return true;
  if (Array.isArray(ski.gripWaxIds) && ski.gripWaxIds.length > 0) return true;
  if (ski.gripWaxId) return true;
  if (ski.waxState && ski.waxLabel && ski.waxLabel !== "—") return true;
  return false;
}

/**
 * Applies a quick status transition on the active ski.
 * If the target state requires a wax and none is recorded yet, navigates to the New Wax Entry page instead.
 * @param {string} skiId
 * @param {'fresh'|'waxed'|'scraped'|'used'|'dry'} nextState
 */
async function handleQuickStatusTransition(skiId, nextState) {
  const ski = getSkiById(skiId);
  if (!ski) return;

  if (nextState !== "dry" && !hasRecordedWax(ski)) {
    const entryState = nextState === "used" ? "fresh" : nextState;
    openWaxEntryPage(skiId, entryState);
    return;
  }

  updateSkiWaxStatus(skiId, {
    state: nextState,
    note: "",
    timestamp: new Date().toISOString(),
  });

  await flushSharedChanges();
  renderWaxDetail(skiId);
}

/**
 * Populates the Wax Status Detail page for a given ski ID.
 * @param {string|null} skiId
 */
export function renderWaxDetail(skiId) {
  const ski = skiId ? getSkiById(skiId) : null;
  const contentEl = document.getElementById("waxDetailContent");
  const emptyEl = document.getElementById("waxDetailEmptyState");
  const openPickerBtn = document.getElementById("openWaxPickerBtn");

  if (!ski) {
    activeDetailSkiId = null;
    if (contentEl) contentEl.classList.add("hidden");
    if (openPickerBtn) openPickerBtn.classList.add("hidden");
    if (emptyEl) emptyEl.classList.remove("hidden");
    return;
  }

  activeDetailSkiId = ski.id;
  if (contentEl) contentEl.classList.remove("hidden");
  if (openPickerBtn) {
    const defaultState = ski.waxState === "waxed" ? "waxed" : "fresh";
    openPickerBtn.setAttribute(
      "href",
      buildNewWaxEntryUrl(ski.id, defaultState),
    );
    openPickerBtn.classList.toggle(
      "hidden",
      ski.sharedInfo?.permission === "view",
    );
  }
  if (emptyEl) emptyEl.classList.add("hidden");

  const skiSectionEl = document.getElementById("waxDetailSkiSection");
  const skiCategoryBadgeEl = document.getElementById(
    "waxDetailSkiCategoryBadge",
  );
  const skiBrandEl = document.getElementById("waxDetailSkiBrand");
  const skiModelEl = document.getElementById("waxDetailSkiModel");
  const skiGrindEl = document.getElementById("waxDetailSkiGrind");
  const skiSerialEl = document.getElementById("waxDetailSkiSerial");
  const skiAthleteEl = document.getElementById("waxDetailSkiAthlete");
  const skiNotesRowEl = document.getElementById("waxDetailSkiNotesRow");
  const skiNotesTextEl = document.getElementById("waxDetailSkiNotesText");

  const badgeContainer = document.getElementById("waxDetailStatusBadge");
  const descEl = document.getElementById("waxDetailStatusDesc");
  const waxEl = document.getElementById("waxDetailCurrentWax");
  const gripRowEl = document.getElementById("waxDetailGripRow");
  const gripEl = document.getElementById("waxDetailCurrentGrip");
  const relAgeEl = document.getElementById("waxDetailRelativeAge");
  const dateTimeEl = document.getElementById("waxDetailDateTime");
  const noteTextEl = document.getElementById("waxDetailNoteText");
  const quickContainer = document.getElementById("waxQuickActionsContainer");
  if (quickContainer)
    quickContainer.classList.toggle(
      "hidden",
      ski.sharedInfo?.permission === "view",
    );
  const historyCountEl = document.getElementById("waxHistoryCount");
  const historyListEl = document.getElementById("waxHistoryList");

  if (skiSectionEl) {
    const parsedColor = parseSkiColor(ski.color);
    if (parsedColor) {
      skiSectionEl.className =
        "ski-card--colored rounded-2xl border p-4 space-y-2.5 transition-all";
      skiSectionEl.style.setProperty("--ski-rgb", parsedColor.rgb);
      skiSectionEl.style.setProperty("--ski-hex", parsedColor.hex);
    } else {
      skiSectionEl.className =
        "rounded-2xl bg-off-white/10 border border-subtle p-4 space-y-2.5 transition-all";
      skiSectionEl.style.removeProperty("--ski-rgb");
      skiSectionEl.style.removeProperty("--ski-hex");
    }
  }

  let categoryLabel = t("category.skating");
  let categoryBadgeClass =
    "bg-blue-500/20 text-blue-400 border border-blue-500/30";
  if (ski.type === "classic") {
    categoryLabel = t("category.classic");
    categoryBadgeClass =
      "bg-amber-500/20 text-amber-400 border border-amber-500/30";
  } else if (ski.type === "double-poling") {
    categoryLabel = t("category.doublePoling");
    categoryBadgeClass =
      "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30";
  }

  if (skiCategoryBadgeEl) {
    skiCategoryBadgeEl.innerHTML = `
      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${categoryBadgeClass}">
        ${escapeHtml(categoryLabel)}
      </span>
    `;
  }

  const rawName = (ski.name || "").trim();
  const brandName = (
    ski.brand ||
    rawName.split(" ")[0] ||
    t("common.unknown")
  ).trim();

  let skiModelName = (ski.model || "").trim();
  if (!skiModelName && rawName) {
    skiModelName = rawName
      .toLowerCase()
      .startsWith(brandName.toLowerCase() + " ")
      ? rawName.slice(brandName.length).trim()
      : rawName;
  } else if (
    skiModelName &&
    brandName &&
    skiModelName.toLowerCase().startsWith(brandName.toLowerCase() + " ")
  ) {
    skiModelName = skiModelName.slice(brandName.length).trim();
  }

  const rawGrind = String(ski.grind || "").trim();
  const grindDisplay = rawGrind
    ? GRIND_I18N_KEYS[rawGrind]
      ? t(GRIND_I18N_KEYS[rawGrind])
      : rawGrind
    : t("common.unknown");

  const skiSerial = String(ski.serial || ski.number || "").trim();
  const skiAthlete = String(ski.athleteName || ski.athlete || "").trim();
  const skiNotes = String(ski.notes || "").trim();

  if (skiBrandEl) skiBrandEl.textContent = brandName || t("common.unknown");
  if (skiModelEl)
    skiModelEl.textContent = skiModelName || rawName || t("common.unknown");
  if (skiGrindEl) skiGrindEl.textContent = grindDisplay;
  if (skiSerialEl) skiSerialEl.textContent = skiSerial || t("common.unknown");
  if (skiAthleteEl)
    skiAthleteEl.textContent = skiAthlete || t("common.unknown");

  if (skiNotesRowEl && skiNotesTextEl) {
    if (skiNotes) {
      skiNotesRowEl.classList.remove("hidden");
      skiNotesTextEl.textContent = skiNotes;
    } else {
      skiNotesRowEl.classList.add("hidden");
    }
  }

  const summary = resolveSkiWaxSummary(ski);
  const visuals = getWaxStateVisuals(summary.stateKey);

  if (badgeContainer) {
    badgeContainer.innerHTML = `
      <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${visuals.badgeClass}">
        <span class="material-symbols-outlined text-[15px]">${escapeHtml(visuals.icon)}</span>
        <span>${escapeHtml(visuals.label)}</span>
      </span>
    `;
  }

  if (descEl) {
    descEl.textContent = visuals.description;
  }

  if (waxEl) {
    const isMutedWax =
      summary.stateKey === "none" ||
      summary.stateKey === "dry" ||
      summary.waxItems.length === 0;

    if (!isMutedWax && summary.waxItems.length > 1) {
      waxEl.className =
        "w-full min-h-[46px] flex flex-col justify-center gap-2 rounded-2xl bg-off-white/10 border border-subtle px-4 py-3 text-sm text-off-white";
      waxEl.innerHTML = summary.waxItems
        .map((item) => {
          const swatch = item.color
            ? `<span class="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0 shadow-sm" style="background-color: ${escapeHtml(item.color)};"></span>`
            : "";
          const temp = item.tempRange
            ? `<span class="text-xs text-off-white/50 font-medium shrink-0">${escapeHtml(item.tempRange)}</span>`
            : "";
          return `
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2.5 min-w-0">
                ${swatch}
                <span class="font-medium text-off-white truncate">${escapeHtml(item.label)}</span>
              </div>
              ${temp}
            </div>
          `;
        })
        .join("");
    } else {
      waxEl.className =
        "w-full min-h-[46px] flex items-center justify-between gap-2 rounded-2xl bg-off-white/10 border border-subtle px-4 py-3 text-sm text-off-white";
      const swatch = summary.waxColor
        ? `<span class="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0 shadow-sm" style="background-color: ${escapeHtml(summary.waxColor)};"></span>`
        : "";
      const temp = summary.waxTempRange
        ? `<span class="text-xs text-off-white/50 font-medium shrink-0">${escapeHtml(summary.waxTempRange)}</span>`
        : "";
      waxEl.innerHTML = `
        <div class="flex items-center gap-2.5 min-w-0">
          ${swatch}
          <span class="${isMutedWax ? "text-off-white/50" : "font-medium text-off-white"} truncate">${escapeHtml(summary.waxLabel)}</span>
        </div>
        ${temp}
      `;
    }
  }

  if (gripRowEl && gripEl) {
    const isClassic = ski.type === "classic" || ski.category === "classic";
    const hasGripWax = Boolean(summary.gripWaxLabel);
    if (isClassic || hasGripWax) {
      gripRowEl.classList.remove("hidden");
      if (hasGripWax && summary.gripWaxItems.length > 1) {
        gripEl.className =
          "w-full min-h-[46px] flex flex-col justify-center gap-2 rounded-2xl bg-off-white/10 border border-subtle px-4 py-3 text-sm text-off-white";
        gripEl.innerHTML = summary.gripWaxItems
          .map((item) => {
            const swatch = item.color
              ? `<span class="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0 shadow-sm" style="background-color: ${escapeHtml(item.color)};"></span>`
              : "";
            const temp = item.tempRange
              ? `<span class="text-xs text-off-white/50 font-medium shrink-0">${escapeHtml(item.tempRange)}</span>`
              : "";
            return `
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2.5 min-w-0">
                  ${swatch}
                  <span class="font-medium text-off-white truncate">${escapeHtml(item.label)}</span>
                </div>
                ${temp}
              </div>
            `;
          })
          .join("");
      } else if (hasGripWax) {
        gripEl.className =
          "w-full min-h-[46px] flex items-center justify-between gap-2 rounded-2xl bg-off-white/10 border border-subtle px-4 py-3 text-sm text-off-white";
        const firstGrip = summary.gripWaxItems[0];
        const gripSwatch = summary.gripWaxColor
          ? `<span class="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0 shadow-sm" style="background-color: ${escapeHtml(summary.gripWaxColor)};"></span>`
          : "";
        const gripTemp = firstGrip?.tempRange
          ? `<span class="text-xs text-off-white/50 font-medium shrink-0">${escapeHtml(firstGrip.tempRange)}</span>`
          : "";
        gripEl.innerHTML = `
          <div class="flex items-center gap-2.5 min-w-0">
            ${gripSwatch}
            <span class="font-medium text-off-white truncate">${escapeHtml(summary.gripWaxLabel)}</span>
          </div>
          ${gripTemp}
        `;
      } else {
        gripEl.className =
          "w-full min-h-[46px] flex items-center justify-between gap-2 rounded-2xl bg-off-white/10 border border-subtle px-4 py-3 text-sm text-off-white";
        gripEl.innerHTML = `<span class="text-off-white/45">—</span>`;
      }
    } else {
      gripRowEl.classList.add("hidden");
    }
  }

  if (relAgeEl && dateTimeEl) {
    if (summary.updatedAt) {
      relAgeEl.textContent = formatRelativeWaxAge(summary.updatedAt);
      relAgeEl.className = "font-semibold text-light-blue-info";
      dateTimeEl.textContent = formatWaxDateTime(summary.updatedAt);
    } else {
      relAgeEl.textContent = t("waxTime.never");
      relAgeEl.className = "text-off-white/45";
      dateTimeEl.textContent = "";
    }
  }

  if (noteTextEl) {
    const cleanNote = String(ski.waxNote || "").trim();
    noteTextEl.textContent = cleanNote || "—";
    noteTextEl.classList.toggle("text-off-white/45", !cleanNote);
    noteTextEl.classList.toggle("text-off-white", Boolean(cleanNote));
  }

  // Render Quick Status Actions
  if (quickContainer) {
    quickContainer.innerHTML = "";

    // Contextual primary workflow button
    if (summary.stateKey === "waxed") {
      const btnRow = document.createElement("div");
      btnRow.className = "grid grid-cols-2 gap-2";
      btnRow.innerHTML = `
        <button type="button" data-quick-state="scraped"
          class="flex items-center justify-center gap-1.5 px-3 py-3 rounded-2xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-violet-200 text-xs font-bold active:scale-95 transition-all">
          <span class="material-symbols-outlined text-[16px]">auto_fix_high</span>
          <span>${escapeHtml(t("waxQuick.markScraped"))}</span>
        </button>
        <button type="button" data-quick-state="fresh"
          class="flex items-center justify-center gap-1.5 px-3 py-3 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-bold active:scale-95 transition-all">
          <span class="material-symbols-outlined text-[16px]">check_circle</span>
          <span>${escapeHtml(t("waxQuick.scrapeAndBrush"))}</span>
        </button>
      `;
      quickContainer.appendChild(btnRow);
    } else if (summary.stateKey === "scraped") {
      const brushBtn = document.createElement("button");
      brushBtn.type = "button";
      brushBtn.setAttribute("data-quick-state", "fresh");
      brushBtn.className =
        "w-full flex items-center justify-center gap-2 px-3.5 py-3 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-bold active:scale-95 transition-all";
      brushBtn.innerHTML = `
        <span class="material-symbols-outlined text-[17px]">check_circle</span>
        <span>${escapeHtml(t("waxQuick.brushFinish"))}</span>
      `;
      quickContainer.appendChild(brushBtn);
    } else if (summary.stateKey === "fresh") {
      const usedBtn = document.createElement("button");
      usedBtn.type = "button";
      usedBtn.setAttribute("data-quick-state", "used");
      usedBtn.className =
        "w-full flex items-center justify-center gap-2 px-3.5 py-3 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold active:scale-95 transition-all";
      usedBtn.innerHTML = `
        <span class="material-symbols-outlined text-[17px]">downhill_skiing</span>
        <span>${escapeHtml(t("waxQuick.markUsed"))}</span>
      `;
      quickContainer.appendChild(usedBtn);
    }

    // Secondary status grid for all other states
    const secondaryStates = ["fresh", "waxed", "scraped", "used", "dry"].filter(
      (st) => st !== summary.stateKey,
    );
    const chipWrap = document.createElement("div");
    chipWrap.className = "grid grid-cols-2 gap-2";
    secondaryStates.forEach((st) => {
      const stVis = getWaxStateVisuals(st);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("data-quick-state", st);
      btn.className =
        "flex items-center gap-2 px-3.5 py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-subtle text-xs font-semibold text-off-white/80 active:scale-95 transition-all text-left";
      btn.innerHTML = `
        <span class="w-2.5 h-2.5 rounded-full shrink-0 ${stVis.dotClass}"></span>
        <span class="truncate">${escapeHtml(stVis.label)}</span>
      `;
      chipWrap.appendChild(btn);
    });
    quickContainer.appendChild(chipWrap);

    quickContainer.querySelectorAll("[data-quick-state]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextSt = btn.getAttribute("data-quick-state");
        if (nextSt) {
          handleQuickStatusTransition(ski.id, nextSt).catch((error) =>
            alert(error.message),
          );
        }
      });
    });
  }

  // Render Wax History
  if (historyListEl && historyCountEl) {
    const history = Array.isArray(ski.waxHistory) ? ski.waxHistory : [];
    historyCountEl.textContent =
      history.length > 0
        ? t("waxDetail.entriesCount", { count: history.length })
        : "";

    if (history.length === 0) {
      historyListEl.innerHTML = `
        <div class="rounded-2xl bg-off-white/[0.04] border border-subtle px-4 py-3.5 text-xs text-off-white/45 text-center">
          ${escapeHtml(t("waxDetail.emptyHistory"))}
        </div>
      `;
    } else {
      historyListEl.innerHTML = "";
      history.slice(0, 10).forEach((entry) => {
        const entrySummary = resolveSkiWaxSummary(entry);
        const entryVis = getWaxStateVisuals(entry.state);
        const relAge = formatRelativeWaxAge(entry.timestamp);
        const exactDate = formatWaxDateTime(entry.timestamp);
        const waxDisplay = entrySummary.waxLabel;
        const dotHtml =
          entry.state !== "dry" && entrySummary.waxColors.length > 1
            ? `<span class="flex items-center -space-x-1 shrink-0">${entrySummary.waxColors
                .slice(0, 4)
                .map(
                  (c) =>
                    `<span class="w-2.5 h-2.5 rounded-full border border-white/35" style="background-color: ${escapeHtml(c)};"></span>`,
                )
                .join("")}</span>`
            : entry.state !== "dry" && entrySummary.waxColor
              ? `<span class="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0" style="background-color: ${escapeHtml(entrySummary.waxColor)};"></span>`
              : "";
        const gripLine = entrySummary.gripWaxLabel
          ? `<div class="text-[11px] text-amber-300/85 truncate">+ ${escapeHtml(t("wax.gripShort"))}: ${escapeHtml(entrySummary.gripWaxLabel)}</div>`
          : "";
        const baseCleaningLine = entrySummary.baseCleaningLabel
          ? `<div class="flex items-center gap-1.5 text-[11px] text-cyan-300/85 truncate"><span class="material-symbols-outlined text-[13px] shrink-0">cleaning_services</span><span class="truncate">${escapeHtml(t("waxDetail.baseCleaning"))}: ${escapeHtml(entrySummary.baseCleaningLabel)}</span></div>`
          : "";
        const handStructureLine = entrySummary.handStructureLabel
          ? `<div class="flex items-center gap-1.5 text-[11px] text-sky-300/85 truncate"><span class="material-symbols-outlined text-[13px] shrink-0">texture</span><span class="truncate">${escapeHtml(t("waxDetail.handStructure"))}: ${escapeHtml(entrySummary.handStructureLabel)}</span></div>`
          : "";
        const noteLine = entry.note
          ? `<div class="text-xs text-off-white/65 italic pt-0.5">"${escapeHtml(entry.note)}"</div>`
          : "";

        const itemEl = document.createElement("div");
        itemEl.className =
          "rounded-2xl bg-off-white/[0.04] border border-subtle px-4 py-3 space-y-1.5";
        itemEl.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${entryVis.badgeClass}">
              <span class="material-symbols-outlined text-[12px]">${escapeHtml(entryVis.icon)}</span>
              <span>${escapeHtml(entryVis.label)}</span>
            </span>
            <span class="text-[11px] font-semibold text-light-blue-info/85">${escapeHtml(relAge)}</span>
          </div>
          <div class="flex items-center justify-between gap-2 pt-0.5">
            <div class="flex items-center gap-1.5 min-w-0">
              ${dotHtml}
              <span class="text-xs font-semibold text-off-white truncate">${escapeHtml(waxDisplay)}</span>
            </div>
            <span class="text-[11px] text-off-white/45 shrink-0">${escapeHtml(exactDate)}</span>
          </div>
          ${gripLine}
          ${baseCleaningLine}
          ${handStructureLine}
          ${noteLine}
        `;
        historyListEl.appendChild(itemEl);
      });
    }
  }
}

/**
 * Initializes event listeners for the Wax Detail page.
 */
function initListeners() {
  window.addEventListener("skibase:languagechange", () => {
    if (activeDetailSkiId) {
      renderWaxDetail(activeDetailSkiId);
    }
  });
}

/**
 * Initializes the Wax Detail page from URL query parameters.
 */
export function initWaxDetailPage() {
  initListeners();

  let targetSkiId = null;
  let openWax = false;
  let fromPage = null;

  try {
    const params = new URLSearchParams(window.location.search);
    targetSkiId = params.get("skiId");
    const openWaxParam = params.get("openWax");
    openWax = openWaxParam === "1" || openWaxParam === "true";
    fromPage = params.get("from");
  } catch {
    // Ignore URL parsing errors
  }

  activeFromPage = fromPage === "overview" ? "overview" : null;

  const backHref =
    activeFromPage === "overview" ? "index.html" : "wax-status.html";
  const backLinkEl = document.getElementById("waxDetailBackLink");
  const emptyBackBtn = document.getElementById("emptyStateBackLink");
  if (backLinkEl) backLinkEl.setAttribute("href", backHref);
  if (emptyBackBtn) emptyBackBtn.setAttribute("href", backHref);

  if (!targetSkiId) {
    const allSkis = getStoredSkis();
    if (allSkis.length > 0) {
      targetSkiId = allSkis[0].id;
    }
  }

  if (openWax && targetSkiId) {
    const redirectParams = new URLSearchParams();
    redirectParams.set("skiId", String(targetSkiId));
    if (activeFromPage === "overview") {
      redirectParams.set("from", "overview");
    }
    window.location.replace(`new-wax-entry.html?${redirectParams.toString()}`);
    return;
  }

  renderWaxDetail(targetSkiId);
  window.addEventListener("skibase:shared-updated", () => {
    if (activeDetailSkiId) {
      renderWaxDetail(activeDetailSkiId);
    }
  });
}
