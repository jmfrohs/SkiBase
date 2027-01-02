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
  deleteSkiById,
  deleteSkiWaxHistoryEntry,
} from "../data/ski-storage.js";
import { showConfirm, showToast } from "../utils/feedback.js";
import { flushSharedChanges } from "../data/shared-skis.js";
import {
  getWaxStateVisuals,
  resolveSkiWaxSummary,
} from "../components/wax-ski-card.js";
import {
  getLogEntries,
  getLogStatsForSki,
  deleteLogEntry,
} from "../data/logbook-storage.js";
import { getSuitableSkiConditions } from "../data/ski-condition-insights.js";
import { formatWaxDateTime, formatRelativeWaxAge } from "../utils/wax-time.js";
import { escapeHtml } from "../utils/dom.js";
import { normalizeHexColor } from "../utils/colors.js";
import { t } from "../lang/lang.js";
import { formatBindingSetting } from "../utils/binding-setting.js";
import { initPlanLimitLinks } from "../components/plan-limit-links.js";
import { bindMenuHover } from "../components/hover-menu.js";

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

let activeSkiId = null;
let activeFromPage = "overview";

/**
 * Resolves the back navigation URL based on where the user opened Ski Details from.
 * @returns {string}
 */
function getBackHref() {
  return activeFromPage === "wax-status" ? "wax-status.html" : "index.html";
}

/**
 * Builds the URL to the standalone New Wax Entry page for a given ski ID.
 * @param {string} skiId
 * @param {'fresh'|'waxed'|'scraped'|'used'|'dry'} [initialState='fresh']
 * @returns {string}
 */
export function buildNewWaxEntryUrl(skiId, initialState = "fresh") {
  const params = new URLSearchParams();
  params.set("skiId", String(skiId));
  if (initialState) {
    params.set("state", initialState);
  }
  params.set("detailFrom", activeFromPage);
  return `new-wax-entry.html?${params.toString()}`;
}

/**
 * Builds the URL to the standalone New Log Entry page for a given ski ID.
 * @param {string} skiId
 * @returns {string}
 */
function buildNewLogEntryUrl(skiId) {
  const params = new URLSearchParams();
  params.set("skiId", String(skiId));
  params.set("from", "ski-detail");
  if (activeFromPage === "wax-status") {
    params.set("detailFrom", "wax-status");
  }
  return `new-log-entry.html?${params.toString()}`;
}

function formatLogDate(date, time = "") {
  if (!date) return time;
  const parsed = new Date(`${date}T12:00:00`);
  const formattedDate = Number.isNaN(parsed.getTime())
    ? date
    : new Intl.DateTimeFormat(undefined, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(parsed);
  return [formattedDate, time].filter(Boolean).join(" · ");
}

function compareLogEntries(a, b) {
  const aValue = `${a.date || ""} ${a.time || ""}`;
  const bValue = `${b.date || ""} ${b.time || ""}`;
  const dateComparison = bValue.localeCompare(aValue);
  if (dateComparison !== 0) return dateComparison;
  return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
}

function renderSkiLogbook(skiId) {
  const countEl = document.getElementById("skiLogbookCount");
  const listEl = document.getElementById("skiLogbookList");
  if (!countEl || !listEl) return;

  const entries = getLogEntries()
    .filter((entry) => String(entry.skiId) === String(skiId))
    .sort(compareLogEntries);

  countEl.textContent = entries.length
    ? t("waxDetail.entriesCount", { count: entries.length })
    : "";

  if (entries.length === 0) {
    listEl.innerHTML = `
      <div class="rounded-2xl bg-off-white/[0.04] border border-subtle px-4 py-3.5 text-xs text-off-white/45 text-center">
        ${escapeHtml(t("logbook.noSkiEntries"))}
      </div>
    `;
    return;
  }

  const detailParams = new URLSearchParams();
  detailParams.set("from", "ski-detail");
  detailParams.set("skiId", String(skiId));
  if (activeFromPage === "wax-status") {
    detailParams.set("detailFrom", "wax-status");
  }

  listEl.innerHTML = entries
    .map((entry) => {
      const sessionKey =
        entry.sessionType === "race" || entry.sessionType === "test"
          ? entry.sessionType
          : "training";
      const sessionLabel = t(`logbook.${sessionKey}`);
      const sessionClasses =
        sessionKey === "race"
          ? "bg-rose-500/15 text-rose-300 border-rose-400/25"
          : sessionKey === "test"
            ? "bg-violet-500/15 text-violet-300 border-violet-400/25"
            : "bg-sky-500/15 text-sky-300 border-sky-400/25";
      const distance =
        entry.performance?.distanceKm !== null &&
        entry.performance?.distanceKm !== undefined &&
        entry.performance?.distanceKm !== ""
          ? `${entry.performance.distanceKm} km`
          : "";
      const glideRating = Number(entry.performance?.glideRating);
      const rating = glideRating > 0 ? `★ ${glideRating}/10` : "";
      const detailUrl = `log-detail.html?id=${encodeURIComponent(String(entry.id))}&${detailParams.toString()}`;
      const editParams = new URLSearchParams(detailParams);
      editParams.set("editId", String(entry.id));
      const editUrl = `new-log-entry.html?${editParams.toString()}`;

      return `
        <div class="rounded-2xl bg-off-white/[0.04] border border-subtle overflow-hidden">
          <a href="${escapeHtml(detailUrl)}"
            class="block px-4 py-3 space-y-2 transition-colors hover:bg-white/[0.07] active:scale-[0.99]">
            <div class="flex items-center justify-between gap-2">
              <span class="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${sessionClasses}">
                ${escapeHtml(sessionLabel)}
              </span>
              <span class="text-[11px] font-semibold text-light-blue-info/85 text-right">
                ${escapeHtml(formatLogDate(entry.date, entry.time))}
              </span>
            </div>
            <div class="flex items-center justify-between gap-3">
              <span class="min-w-0 flex-1 truncate text-xs font-semibold text-off-white">
                ${escapeHtml(entry.location || t("logbook.noLocation"))}
              </span>
              <span class="material-symbols-outlined text-[17px] text-off-white/35 shrink-0">chevron_right</span>
            </div>
            <div class="flex items-center justify-between gap-2 text-[11px] text-off-white/55">
              <span class="truncate">${escapeHtml(entry.wax?.glideWaxLabel || "—")}</span>
              <span class="flex items-center gap-2 shrink-0">
                ${distance ? `<span>${escapeHtml(distance)}</span>` : ""}
                ${rating ? `<span class="font-semibold text-amber-300">${escapeHtml(rating)}</span>` : ""}
              </span>
            </div>
          </a>
          ${
            entry.sharedInfo?.permission === "view"
              ? ""
              : `<div class="flex items-center justify-end gap-1 px-3 py-2 border-t border-subtle/70 bg-black/10">
            <a href="${escapeHtml(editUrl)}" class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-light-blue-info hover:bg-white/10">
              <span class="material-symbols-outlined text-[15px]">edit</span>
              <span>${escapeHtml(t("logbook.editEntry"))}</span>
            </a>
            <button type="button" data-delete-log-entry="${escapeHtml(String(entry.id))}"
              class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/10">
              <span class="material-symbols-outlined text-[15px]">delete</span>
              <span>${escapeHtml(t("logbook.delete"))}</span>
            </button>
          </div>`
          }
        </div>
      `;
    })
    .join("");

  listEl.querySelectorAll("[data-delete-log-entry]").forEach((button) => {
    button.addEventListener("click", async () => {
      const confirmed = await showConfirm(t("logbook.confirmDelete"), {
        confirmText: t("logbook.delete"),
        cancelText: t("common.cancel"),
      });
      if (!confirmed) return;
      try {
        deleteLogEntry(button.getAttribute("data-delete-log-entry"));
        await flushSharedChanges();
        renderSkiDetail(skiId);
      } catch (error) {
        showToast(error.message);
      }
    });
  });
}

/**
 * Renders all sections of the Ski Detail page (including full wax status & history) for the specified ski ID.
 * @param {string} skiId
 */
export function renderSkiDetail(skiId) {
  const ski = skiId ? getSkiById(skiId) : null;
  const emptyStateEl = document.getElementById("skiDetailEmptyState");
  const contentEl = document.getElementById("skiDetailContent");
  const headerRewaxBtn = document.getElementById("skiDetailActionRewaxBtn");
  const headerLogBtn = document.getElementById("skiDetailActionLogBtn");
  const menuSkiQrBtn = document.getElementById("menuSkiQrBtn");

  if (!ski) {
    activeSkiId = null;
    if (emptyStateEl) emptyStateEl.classList.remove("hidden");
    if (contentEl) contentEl.classList.add("hidden");
    if (headerRewaxBtn) headerRewaxBtn.classList.add("hidden");
    if (headerLogBtn) headerLogBtn.classList.add("hidden");
    if (menuSkiQrBtn) menuSkiQrBtn.classList.add("hidden");
    return;
  }

  activeSkiId = ski.id;
  const canEdit = !ski.sharedInfo || ski.sharedInfo.permission === "edit";
  const canLog = canEdit && (!ski.sharedInfo || ski.sharedInfo.includeLogbook);

  if (emptyStateEl) emptyStateEl.classList.add("hidden");
  if (contentEl) contentEl.classList.remove("hidden");
  if (headerRewaxBtn) headerRewaxBtn.classList.toggle("hidden", !canEdit);
  if (headerLogBtn) headerLogBtn.classList.toggle("hidden", !canLog);
  if (menuSkiQrBtn) {
    const params = new URLSearchParams({
      skiId: String(ski.id),
      from: activeFromPage,
    });
    menuSkiQrBtn.setAttribute("href", `ski-qr.html?${params.toString()}`);
    menuSkiQrBtn.classList.remove("hidden");
  }
  document
    .getElementById("skiDetailDeleteBtn")
    ?.classList.toggle("hidden", Boolean(ski.sharedInfo));

  // Hero Card Color Theme
  const heroCardEl = document.getElementById("skiDetailHeroSection");
  const parsedColor = parseSkiColor(ski.color);
  if (heroCardEl) {
    if (parsedColor) {
      heroCardEl.classList.add("ski-card--colored");
      heroCardEl.style.setProperty("--ski-rgb", parsedColor.rgb);
      heroCardEl.style.setProperty("--ski-hex", parsedColor.hex);
    } else {
      heroCardEl.classList.remove("ski-card--colored");
      heroCardEl.style.removeProperty("--ski-rgb");
      heroCardEl.style.removeProperty("--ski-hex");
    }
  }

  // Category Badge
  const categoryBadgeEl = document.getElementById("skiDetailCategoryBadge");
  if (categoryBadgeEl) {
    let typeLabel = t("category.skating");
    let typeBadgeClass =
      "bg-blue-500/20 text-blue-400 border border-blue-500/30";
    if (ski.type === "classic") {
      typeLabel = t("category.classic");
      typeBadgeClass =
        "bg-amber-500/20 text-amber-400 border border-amber-500/30";
    } else if (ski.type === "double-poling") {
      typeLabel = t("category.doublePoling");
      typeBadgeClass =
        "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30";
    }
    categoryBadgeEl.innerHTML = `
      <span class="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md ${typeBadgeClass}">
        ${escapeHtml(typeLabel)}
      </span>
    `;
  }

  // Stammdaten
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
    : t("color.default");

  const skiNumber = String(ski.serial || ski.number || "").trim();
  const athleteName = String(ski.athleteName || ski.athlete || "").trim();
  const optionalDetails = [
    {
      rowId: "skiDetailPurposeRow",
      valueId: "skiDetailPurpose",
      value: ski.purpose === "training" || ski.purpose === "race"
        ? t(`skiPurpose.${ski.purpose}`)
        : "",
    },
    {
      rowId: "skiDetailYearRow",
      valueId: "skiDetailYear",
      value: String(ski.year || ski.buildYear || "").trim(),
    },
    {
      rowId: "skiDetailLengthRow",
      valueId: "skiDetailLength",
      value: String(ski.length || "").trim(),
      suffix: " cm",
    },
    {
      rowId: "skiDetailStiffnessRow",
      valueId: "skiDetailStiffness",
      value: String(ski.stiffness || "").trim(),
    },
    {
      rowId: "skiDetailTendencyRow",
      valueId: "skiDetailTendency",
      value: String(ski.tendency || "").trim(),
    },
    {
      rowId: "skiDetailBaseNumberRow",
      valueId: "skiDetailBaseNumber",
      value: String(ski.baseNumber || "").trim(),
    },
    {
      rowId: "skiDetailConstructionRow",
      valueId: "skiDetailConstruction",
      value: String(ski.construction || "").trim(),
    },
  ];

  const brandEl = document.getElementById("skiDetailBrand");
  const modelEl = document.getElementById("skiDetailModel");
  const grindEl = document.getElementById("skiDetailGrind");
  const serialEl = document.getElementById("skiDetailSerial");
  const athleteEl = document.getElementById("skiDetailAthlete");

  if (brandEl) brandEl.textContent = brandName || t("common.unknown");
  if (modelEl) modelEl.textContent = skiModelName || rawName || "—";
  if (grindEl) grindEl.textContent = grindDisplay;
  if (serialEl) serialEl.textContent = skiNumber || "—";
  if (athleteEl) athleteEl.textContent = athleteName || "—";

  optionalDetails.forEach(({ rowId, valueId, value, suffix = "" }) => {
    const rowEl = document.getElementById(rowId);
    const valueEl = document.getElementById(valueId);
    if (!rowEl || !valueEl) return;

    const isVisible = Boolean(value);
    valueEl.textContent = isVisible
      ? `${value}${suffix && !value.toLowerCase().includes(suffix.trim().toLowerCase()) ? suffix : ""}`
      : "—";
    rowEl.classList.toggle("hidden", !isVisible);
  });

  // Tags (Geeignete Bedingungen)
  const tagsListEl = document.getElementById("skiDetailTagsList");
  if (tagsListEl) {
    tagsListEl.innerHTML = "";
    const conditions = getSuitableSkiConditions(getLogEntries(), ski.id);
    const tendency = String(ski.tendency || "").trim();
    const tags = conditions.length
      ? conditions.map((condition) =>
          condition.i18nKey ? t(condition.i18nKey) : condition.label,
        )
      : tendency
        ? [tendency]
        : [];

    if (tags.length === 0) {
      tagsListEl.innerHTML = `<span class="text-xs text-off-white/40 italic">${escapeHtml(t("detail.noSuitableConditions"))}</span>`;
    } else {
      tags.forEach((tagText) => {
        const span = document.createElement("span");
        span.className =
          "px-2.5 py-1 rounded-full bg-off-white/10 text-xs text-off-white font-medium border border-subtle";
        span.textContent = tagText;
        tagsListEl.appendChild(span);
      });
    }
  }

  // Bemerkungen
  const notesRowEl = document.getElementById("skiDetailNotesRow");
  const notesTextEl = document.getElementById("skiDetailNotesText");
  if (notesRowEl && notesTextEl) {
    if (ski.notes && ski.notes.trim()) {
      notesTextEl.textContent = ski.notes.trim();
      notesRowEl.classList.remove("hidden");
    } else {
      notesRowEl.classList.add("hidden");
    }
  }

  // Wachs-Status (integriert aus wax-detail)
  const waxSummary = resolveSkiWaxSummary(ski);
  const visuals = getWaxStateVisuals(waxSummary.stateKey);

  const statusBadgeEl = document.getElementById("skiDetailWaxStatusBadge");
  const statusDescEl = document.getElementById("skiDetailWaxStatusDesc");
  if (statusBadgeEl) {
    statusBadgeEl.innerHTML = `
      <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${visuals.badgeClass}">
        <span class="material-symbols-outlined text-[15px]">${escapeHtml(visuals.icon)}</span>
        <span>${escapeHtml(visuals.label)}</span>
      </span>
    `;
  }
  if (statusDescEl) {
    statusDescEl.textContent = visuals.description || "—";
  }

  // Gleitwachs
  const currentWaxEl = document.getElementById("skiDetailCurrentWax");
  if (currentWaxEl) {
    const isMutedWax =
      waxSummary.stateKey === "none" ||
      waxSummary.stateKey === "dry" ||
      waxSummary.waxItems.length === 0;

    if (!isMutedWax && waxSummary.waxItems.length > 1) {
      currentWaxEl.className =
        "w-full min-h-[46px] flex flex-col justify-center gap-2 rounded-2xl bg-off-white/10 border border-subtle px-4 py-3 text-sm text-off-white";
      currentWaxEl.innerHTML = waxSummary.waxItems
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
      currentWaxEl.className =
        "w-full min-h-[46px] flex items-center justify-between gap-2 rounded-2xl bg-off-white/10 border border-subtle px-4 py-3 text-sm text-off-white";
      const swatch = waxSummary.waxColor
        ? `<span class="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0 shadow-sm" style="background-color: ${escapeHtml(waxSummary.waxColor)};"></span>`
        : "";
      const temp = waxSummary.waxTempRange
        ? `<span class="text-xs text-off-white/50 font-medium shrink-0">${escapeHtml(waxSummary.waxTempRange)}</span>`
        : "";
      currentWaxEl.innerHTML = `
        <div class="flex items-center gap-2.5 min-w-0">
          ${swatch}
          <span class="${isMutedWax ? "text-off-white/50" : "font-medium text-off-white"} truncate">${escapeHtml(waxSummary.waxLabel)}</span>
        </div>
        ${temp}
      `;
    }
  }

  // Steigzone (Klassisch – optional)
  const gripRowEl = document.getElementById("skiDetailGripRow");
  const currentGripEl = document.getElementById("skiDetailCurrentGrip");
  if (gripRowEl && currentGripEl) {
    const isClassic = ski.type === "classic" || ski.category === "classic";
    const hasGripWax = Boolean(waxSummary.gripWaxLabel);
    if (isClassic || hasGripWax) {
      gripRowEl.classList.remove("hidden");
      if (hasGripWax && waxSummary.gripWaxItems.length > 1) {
        currentGripEl.className =
          "w-full min-h-[46px] flex flex-col justify-center gap-2 rounded-2xl bg-off-white/10 border border-subtle px-4 py-3 text-sm text-off-white";
        currentGripEl.innerHTML = waxSummary.gripWaxItems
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
        currentGripEl.className =
          "w-full min-h-[46px] flex items-center justify-between gap-2 rounded-2xl bg-off-white/10 border border-subtle px-4 py-3 text-sm text-off-white";
        const firstGrip = waxSummary.gripWaxItems[0];
        const gripSwatch = waxSummary.gripWaxColor
          ? `<span class="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0 shadow-sm" style="background-color: ${escapeHtml(waxSummary.gripWaxColor)};"></span>`
          : "";
        const gripTemp = firstGrip?.tempRange
          ? `<span class="text-xs text-off-white/50 font-medium shrink-0">${escapeHtml(firstGrip.tempRange)}</span>`
          : "";
        currentGripEl.innerHTML = `
          <div class="flex items-center gap-2.5 min-w-0">
            ${gripSwatch}
            <span class="font-medium text-off-white truncate">${escapeHtml(waxSummary.gripWaxLabel)}</span>
          </div>
          ${gripTemp}
        `;
      } else {
        currentGripEl.className =
          "w-full min-h-[46px] flex items-center justify-between gap-2 rounded-2xl bg-off-white/10 border border-subtle px-4 py-3 text-sm text-off-white";
        currentGripEl.innerHTML = `<span class="text-off-white/45">—</span>`;
      }
    } else {
      gripRowEl.classList.add("hidden");
    }
  }

  const bindingLabel = formatBindingSetting(ski.bindingSetting);
  document
    .getElementById("skiDetailBindingRow")
    ?.classList.toggle("hidden", !bindingLabel);
  const bindingEl = document.getElementById("skiDetailBinding");
  if (bindingEl) bindingEl.textContent = bindingLabel;

  // Base-Cleaning (optional)
  const baseCleaningRowEl = document.getElementById("skiDetailBaseCleaningRow");
  const baseCleaningEl = document.getElementById("skiDetailBaseCleaning");
  if (baseCleaningRowEl && baseCleaningEl) {
    if (waxSummary.baseCleaningLabel) {
      baseCleaningRowEl.classList.remove("hidden");
      baseCleaningEl.innerHTML = `
        <span class="font-medium text-off-white truncate">${escapeHtml(waxSummary.baseCleaningLabel)}</span>
      `;
    } else {
      baseCleaningRowEl.classList.add("hidden");
    }
  }

  // Handstruktur (optional)
  const handStructureRowEl = document.getElementById(
    "skiDetailHandStructureRow",
  );
  const handStructureEl = document.getElementById("skiDetailHandStructure");
  if (handStructureRowEl && handStructureEl) {
    if (waxSummary.handStructureLabel) {
      handStructureRowEl.classList.remove("hidden");
      handStructureEl.innerHTML = `
        <span class="font-medium text-off-white truncate">${escapeHtml(waxSummary.handStructureLabel)}</span>
      `;
    } else {
      handStructureRowEl.classList.add("hidden");
    }
  }

  // Letzter Eintrag
  const waxAgeEl = document.getElementById("skiDetailWaxAge");
  const waxDateEl = document.getElementById("skiDetailWaxDate");
  if (waxAgeEl && waxDateEl) {
    if (waxSummary.updatedAt) {
      waxAgeEl.textContent = formatRelativeWaxAge(waxSummary.updatedAt);
      waxAgeEl.className = "font-semibold text-light-blue-info";
      waxDateEl.textContent = formatWaxDateTime(waxSummary.updatedAt);
    } else {
      waxAgeEl.textContent = t("waxTime.never");
      waxAgeEl.className = "text-off-white/45";
      waxDateEl.textContent = "";
    }
  }

  // Notiz zum Wachs-Eintrag
  const waxNoteTextEl = document.getElementById("skiDetailWaxNoteText");
  if (waxNoteTextEl) {
    const cleanNote = String(ski.waxNote || "").trim();
    waxNoteTextEl.textContent = cleanNote || "—";
    waxNoteTextEl.classList.toggle("text-off-white/45", !cleanNote);
    waxNoteTextEl.classList.toggle("text-off-white", Boolean(cleanNote));
  }

  // Wachs-Verlauf (integriert aus wax-detail)
  const historyCountEl = document.getElementById("waxHistoryCount");
  const historyListEl = document.getElementById("waxHistoryList");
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
      history.forEach((entry, historyIndex) => {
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
          ? `<div class="flex items-center gap-1.5 text-[11px] text-cyan-300/85 truncate"><span class="truncate">${escapeHtml(t("waxDetail.baseCleaning"))}: ${escapeHtml(entrySummary.baseCleaningLabel)}</span></div>`
          : "";
        const handStructureLine = entrySummary.handStructureLabel
          ? `<div class="flex items-center gap-1.5 text-[11px] text-sky-300/85 truncate"><span class="truncate">${escapeHtml(t("waxDetail.handStructure"))}: ${escapeHtml(entrySummary.handStructureLabel)}</span></div>`
          : "";
        const bindingLine = formatBindingSetting(entry.bindingSetting)
          ? `<div class="text-[11px] text-light-blue-info/85">${escapeHtml(t("binding.title"))}: ${escapeHtml(formatBindingSetting(entry.bindingSetting))}</div>`
          : "";
        const noteLine = entry.note
          ? `<div class="text-xs text-off-white/65 italic pt-0.5">"${escapeHtml(entry.note)}"</div>`
          : "";
        const entryReference = entry.id || `index:${historyIndex}`;
        const editParams = new URLSearchParams({
          skiId: String(ski.id),
          entryId: String(entryReference),
          detailFrom: activeFromPage,
        });
        const editUrl = `new-wax-entry.html?${editParams.toString()}`;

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
          ${bindingLine}
          ${noteLine}
          ${
            canEdit
              ? `<div class="flex items-center justify-end gap-1 pt-2 border-t border-subtle/70">
            <a href="${escapeHtml(editUrl)}" class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-light-blue-info hover:bg-white/10">
              <span class="material-symbols-outlined text-[15px]">edit</span>
              <span>${escapeHtml(t("waxDetail.editEntry"))}</span>
            </a>
            <button type="button" data-delete-wax-entry="${escapeHtml(String(entryReference))}"
              class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/10">
              <span class="material-symbols-outlined text-[15px]">delete</span>
              <span>${escapeHtml(t("logbook.delete"))}</span>
            </button>
          </div>`
              : ""
          }
        `;
        historyListEl.appendChild(itemEl);
        const deleteButton = itemEl.querySelector("[data-delete-wax-entry]");
        if (deleteButton) {
          deleteButton.addEventListener("click", async () => {
            const confirmed = await showConfirm(
              t("waxDetail.confirmDeleteEntry"),
              {
                confirmText: t("logbook.delete"),
                cancelText: t("common.cancel"),
              },
            );
            if (!confirmed) return;
            try {
              deleteSkiWaxHistoryEntry(ski.id, entryReference);
              await flushSharedChanges();
              renderSkiDetail(ski.id);
            } catch (error) {
              showToast(error.message);
            }
          });
        }
      });
    }
  }

  renderSkiLogbook(ski.id);

  // Laufleistung & Bewertung
  const stats = getLogStatsForSki(ski.id);
  const mileageEl = document.getElementById("skiDetailMileage");
  const ratingEl = document.getElementById("skiDetailRating");
  if (mileageEl) {
    mileageEl.textContent = stats.sessionCount
      ? `${stats.totalKm.toFixed(1)} km (${stats.sessionCount} ${stats.sessionCount === 1 ? "Einsatz" : "Einsätze"})`
      : "Noch keine Einsätze";
  }
  if (ratingEl) {
    ratingEl.textContent = stats.averageGlideRating
      ? `★ ${Math.min(10, stats.averageGlideRating).toFixed(1)} / 10`
      : "—";
  }

  // Update Action Links
  const defaultWaxState = ski.waxState === "waxed" ? "waxed" : "fresh";
  const logUrl = buildNewLogEntryUrl(ski.id);
  const rewaxUrl = buildNewWaxEntryUrl(ski.id, defaultWaxState);
  const editParams = new URLSearchParams({
    edit: "1",
    skiId: String(ski.id),
    from: activeFromPage,
  });
  const editUrl = `new-ski.html?${editParams.toString()}`;

  const menuEditBtn = document.getElementById("menuEditSkiBtn");
  const menuShareBtn = document.getElementById("menuShareSkiBtn");
  const menuLogBtn = document.getElementById("menuLogSessionBtn");
  const menuRewaxBtn = document.getElementById("menuRewaxBtn");
  const actionLogBtn = document.getElementById("skiDetailActionLogBtn");
  const actionRewaxBtn = document.getElementById("skiDetailActionRewaxBtn");

  if (menuEditBtn) {
    menuEditBtn.setAttribute("href", editUrl);
    menuEditBtn.classList.toggle("hidden", !canEdit);
  }
  if (menuShareBtn) {
    menuShareBtn.classList.toggle("hidden", Boolean(ski.sharedInfo));
    menuShareBtn.setAttribute(
      "href",
      `share-ski.html?skiId=${encodeURIComponent(String(ski.id))}`,
    );
  }
  if (menuLogBtn) menuLogBtn.setAttribute("href", logUrl);
  if (menuRewaxBtn) menuRewaxBtn.setAttribute("href", rewaxUrl);
  if (actionLogBtn) actionLogBtn.setAttribute("href", logUrl);
  if (actionRewaxBtn) actionRewaxBtn.setAttribute("href", rewaxUrl);
}

let isMenuOpen = false;

/**
 * Toggles the dropdown menu in the header.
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
 * Initializes button listeners for delete, navigation, language change, and the more_horiz menu.
 */
function initListeners() {
  const openMenuBtn = document.getElementById("openMenuBtn");
  const menuEl = document.getElementById("headerDropdownMenu");
  const headerMenuContainer = document.getElementById("headerMenuContainer");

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

  // Close dropdown on click outside
  document.addEventListener("click", (e) => {
    if (
      isMenuOpen &&
      headerMenuContainer &&
      !headerMenuContainer.contains(e.target)
    ) {
      setMenuOpen(false);
    }
  });

  // Close on Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isMenuOpen) {
      setMenuOpen(false);
    }
  });

  // Close menu when clicking an item
  if (menuEl) {
    menuEl.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        setMenuOpen(false);
      });
    });
  }

  const deleteBtn = document.getElementById("skiDetailDeleteBtn");
  if (deleteBtn) {
    deleteBtn.addEventListener("click", async () => {
      if (!activeSkiId) return;
      const confirmed = await showConfirm(
        t("detail.confirmDelete") ||
          "Möchtest du diesen Ski wirklich aus deiner Liste löschen?",
        {
          confirmText: t("common.delete") || "Löschen",
          cancelText: t("common.cancel") || "Abbrechen",
        },
      );
      if (confirmed) {
        deleteSkiById(activeSkiId);
        window.location.href = getBackHref();
      }
    });
  }

  window.addEventListener("skibase:languagechange", () => {
    if (activeSkiId) {
      renderSkiDetail(activeSkiId);
    }
  });
  window.addEventListener("skibase:shared-updated", () => {
    if (activeSkiId) renderSkiDetail(activeSkiId);
  });
}

/**
 * Initializes the standalone Ski Detail page from URL query parameters.
 */
export function initSkiDetailPage() {
  initPlanLimitLinks();
  initListeners();

  let targetSkiId = null;
  let openWax = false;
  let fromPage = null;

  try {
    const params = new URLSearchParams(window.location.search);
    targetSkiId = params.get("skiId") || params.get("id");
    const openWaxParam = params.get("openWax");
    openWax = openWaxParam === "1" || openWaxParam === "true";
    fromPage = params.get("from");
  } catch {
    // Ignore URL parsing errors
  }

  activeFromPage = fromPage === "wax-status" ? "wax-status" : "overview";

  const backHref = getBackHref();
  const backLinkEl = document.getElementById("skiDetailBackLink");
  const emptyBackLinkEl = document.getElementById("skiDetailEmptyBackLink");
  if (backLinkEl) backLinkEl.setAttribute("href", backHref);
  if (emptyBackLinkEl) emptyBackLinkEl.setAttribute("href", backHref);

  if (!targetSkiId) {
    const allSkis = getStoredSkis();
    if (allSkis.length > 0) {
      targetSkiId = allSkis[0].id;
    }
  }

  if (openWax && targetSkiId) {
    const redirectParams = new URLSearchParams();
    redirectParams.set("skiId", String(targetSkiId));
    redirectParams.set("detailFrom", activeFromPage);
    if (activeFromPage === "overview") {
      redirectParams.set("from", "overview");
    }
    window.location.replace(`new-wax-entry.html?${redirectParams.toString()}`);
    return;
  }

  renderSkiDetail(targetSkiId);
}
