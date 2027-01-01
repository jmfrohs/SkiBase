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

import { getSkiById } from "../data/ski-storage.js";
import { showConfirm, showToast } from "../utils/feedback.js";
import { flushSharedChanges } from "../data/shared-skis.js";
import { getLogEntryById, deleteLogEntry } from "../data/logbook-storage.js";
import { getWaxById } from "../data/wax-catalog.js";
import {
  translatePrecipitation,
  translateSnowType,
  translateTrackCondition,
} from "../data/conditions-catalog.js";
import { escapeHtml } from "../utils/dom.js";
import { normalizeHexColor } from "../utils/colors.js";
import { t } from "../lang/lang.js";
import { formatBindingSetting } from "../utils/binding-setting.js";

const $ = (id) => document.getElementById(id);

const GRIND_I18N_KEYS = {
  "C1-1": "grind.c1_1",
  UN1: "grind.un1",
  K2: "grind.k2",
  AM6: "grind.am6",
};

let activeEntryId = null;
let logDetailBackHref = "logbook.html";
let logDetailReturnSkiId = "";
let logDetailReturnFrom = "";

function parseSkiRgb(rawColor) {
  const hex = normalizeHexColor(rawColor);
  if (!hex) return null;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r}, ${g}, ${b}`;
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const parsed = new Date(`${dateStr}T12:00:00`);
  return Number.isNaN(parsed.getTime())
    ? dateStr
    : new Intl.DateTimeFormat(undefined, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(parsed);
}

function setFieldValue(elId, value, fallback = "—") {
  const el = $(elId);
  if (!el) return;
  const text =
    value != null && String(value).trim() !== "" ? String(value).trim() : "";
  el.textContent = text || fallback;
  el.classList.toggle("text-off-white/45", !text);
  el.classList.toggle("text-off-white", Boolean(text));
}

function clampRating(raw, fallback = 5) {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.max(1, Math.min(10, Math.round(num)));
}

function getRatingMeta(val, kind = "glide") {
  const prefix = kind === "grip" ? "logbook.gripHint" : "logbook.glideHint";
  if (val <= 2) {
    return {
      color: "#f43f5e",
      badgeClass: "bg-rose-500/15 text-rose-300 border-rose-400/30",
      label: t(`${prefix}Low`),
    };
  }
  if (val <= 4) {
    return {
      color: "#f59e0b",
      badgeClass: "bg-amber-500/15 text-amber-300 border-amber-400/30",
      label: t(`${prefix}MidLow`),
    };
  }
  if (val <= 6) {
    return {
      color: "#3b82f6",
      badgeClass: "bg-blue-500/15 text-blue-300 border-blue-400/30",
      label: t(`${prefix}Mid`),
    };
  }
  if (val <= 8) {
    return {
      color: "#06b6d4",
      badgeClass: "bg-cyan-500/15 text-cyan-300 border-cyan-400/30",
      label: t(`${prefix}High`),
    };
  }
  return {
    color: "#10b981",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
    label: t(`${prefix}Top`),
  };
}

function renderRatingDisplay({
  rawRating,
  kind,
  scoreId,
  badgeId,
  barId,
  ticksId,
}) {
  const hasRating = Number(rawRating) > 0;
  const val = clampRating(rawRating, 5);
  const meta = getRatingMeta(val, kind);

  const scoreEl = $(scoreId);
  if (scoreEl) {
    scoreEl.textContent = hasRating ? String(val) : "—";
    scoreEl.style.color = hasRating ? meta.color : "";
  }

  const badgeEl = $(badgeId);
  if (badgeEl) {
    badgeEl.classList.toggle("hidden", !hasRating);
    if (hasRating) {
      badgeEl.className = `px-2 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass}`;
      badgeEl.textContent = meta.label;
    }
  }

  const barEl = $(barId);
  if (barEl) {
    barEl.style.width = hasRating ? `${val * 10}%` : "0%";
    barEl.style.backgroundColor = hasRating ? meta.color : "transparent";
  }

  const ticksEl = $(ticksId);
  if (ticksEl) {
    let ticksHtml = "";
    for (let i = 1; i <= 10; i++) {
      const active = hasRating && i === val;
      ticksHtml += `<span class="py-1 text-center rounded-lg text-[11px] tabular-nums ${
        active
          ? "bg-white/15 text-off-white font-extrabold"
          : "text-off-white/35 font-semibold"
      }">${i}</span>`;
    }
    ticksEl.innerHTML = ticksHtml;
  }
}

function renderWaxField(elId, { waxId, waxLabel, waxColor, tempRange }) {
  const el = $(elId);
  if (!el) return;

  const cleanLabel = String(waxLabel || "").trim();
  if (!cleanLabel || cleanLabel === "—") {
    el.innerHTML = `<span class="text-off-white/45">—</span>`;
    return;
  }

  const catalogWax = waxId ? getWaxById(waxId) : null;
  const resolvedColor = waxColor || catalogWax?.color || "#94a3b8";
  const resolvedTempRange = tempRange || catalogWax?.tempRange || "";

  el.innerHTML = `
    <div class="flex items-center gap-2.5 min-w-0">
      <span class="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0 shadow-sm" style="background-color: ${escapeHtml(resolvedColor)}"></span>
      <span class="font-medium text-off-white truncate">${escapeHtml(cleanLabel)}</span>
    </div>
    ${
      resolvedTempRange
        ? `<span class="text-xs text-off-white/50 font-medium shrink-0">${escapeHtml(resolvedTempRange)}</span>`
        : ""
    }
  `;
}

export function renderLogDetail(entryId) {
  const entry = entryId ? getLogEntryById(entryId) : null;
  const contentEl = $("logDetailContent");
  const notFoundEl = $("entryNotFoundState");

  if (!entry) {
    activeEntryId = null;
    contentEl?.classList.add("hidden");
    notFoundEl?.classList.remove("hidden");
    return;
  }

  activeEntryId = entry.id;
  notFoundEl?.classList.add("hidden");
  contentEl?.classList.remove("hidden");

  const liveSki = entry.skiId != null ? getSkiById(entry.skiId) : null;

  // Session type pills
  const sessionType = entry.sessionType || "training";
  document.querySelectorAll("[data-session-pill]").forEach((pill) => {
    const active = pill.getAttribute("data-session-pill") === sessionType;
    pill.classList.toggle("bg-primary", active);
    pill.classList.toggle("border-primary", active);
    pill.classList.toggle("text-white", active);
    pill.classList.toggle("shadow-sm", active);
    pill.classList.toggle("bg-white/5", !active);
    pill.classList.toggle("border-subtle", !active);
    pill.classList.toggle("text-off-white/45", !active);
  });

  // Date, Time & Location
  setFieldValue("detailDate", entry.date ? formatDate(entry.date) : "");
  setFieldValue("detailTime", entry.time || "");
  setFieldValue("detailLocation", entry.location || "");

  // Ski Details & Category Badge
  const category =
    entry.skiCategory || liveSki?.type || liveSki?.category || "skating";
  let categoryLabel = t("category.skating");
  let categoryBadgeClass =
    "bg-blue-500/20 text-blue-400 border border-blue-500/30";
  if (category === "classic") {
    categoryLabel = t("category.classic");
    categoryBadgeClass =
      "bg-amber-500/20 text-amber-400 border border-amber-500/30";
  } else if (category === "double-poling") {
    categoryLabel = t("category.doublePoling");
    categoryBadgeClass =
      "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30";
  }

  const categoryBadgeEl = $("detailSkiCategoryBadge");
  if (categoryBadgeEl) {
    categoryBadgeEl.innerHTML = `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${categoryBadgeClass}">${escapeHtml(categoryLabel)}</span>`;
  }

  const skiCardEl = $("detailSkiCard");
  const rgb = parseSkiRgb(entry.skiColor || liveSki?.color);
  if (skiCardEl) {
    if (rgb) {
      skiCardEl.className =
        "ski-card--colored rounded-2xl border p-4 space-y-2.5 transition-all";
      skiCardEl.style.setProperty("--ski-rgb", rgb);
    } else {
      skiCardEl.className =
        "rounded-2xl bg-off-white/10 border border-subtle p-4 space-y-2.5 transition-all";
      skiCardEl.style.removeProperty("--ski-rgb");
    }
  }

  const rawGrind = entry.skiGrind || liveSki?.grind || "";
  const grindDisplay = rawGrind
    ? GRIND_I18N_KEYS[rawGrind]
      ? t(GRIND_I18N_KEYS[rawGrind])
      : rawGrind
    : t("common.unknown");

  const brandDisplay = entry.skiBrand || liveSki?.brand || t("common.unknown");
  const modelDisplay =
    entry.skiModel ||
    entry.skiName ||
    liveSki?.model ||
    liveSki?.name ||
    t("logbook.deletedSki");
  const serialDisplay =
    entry.skiSerial ||
    liveSki?.serial ||
    liveSki?.number ||
    t("common.unknown");
  const athleteDisplay =
    entry.athleteName ||
    liveSki?.athleteName ||
    liveSki?.athlete ||
    t("common.unknown");

  if ($("detailSkiBrand")) $("detailSkiBrand").textContent = brandDisplay;
  if ($("detailSkiModel")) $("detailSkiModel").textContent = modelDisplay;
  if ($("detailSkiGrind")) $("detailSkiGrind").textContent = grindDisplay;
  if ($("detailSkiSerial")) $("detailSkiSerial").textContent = serialDisplay;
  if ($("detailSkiAthlete")) $("detailSkiAthlete").textContent = athleteDisplay;

  // Wax Section
  renderWaxField("detailGlideWax", {
    waxId: entry.wax?.glideWaxId,
    waxLabel: entry.wax?.glideWaxLabel,
    waxColor: entry.wax?.glideWaxColor,
    tempRange: entry.wax?.glideWaxTempRange,
  });

  const isClassic = category === "classic";
  const hasGripWax = Boolean(
    entry.wax?.gripWaxLabel && entry.wax.gripWaxLabel !== "—",
  );
  const gripWrapEl = $("detailGripWrap");
  if (gripWrapEl) {
    gripWrapEl.classList.toggle("hidden", !isClassic && !hasGripWax);
  }
  renderWaxField("detailGripWax", {
    waxId: entry.wax?.gripWaxId,
    waxLabel: entry.wax?.gripWaxLabel,
    waxColor: entry.wax?.gripWaxColor,
    tempRange: "",
  });

  const preparationFields = [
    ["detailBaseCleaningRow", "detailBaseCleaning", entry.baseCleaning],
    ["detailHandStructureRow", "detailHandStructure", entry.handStructure],
    [
      "detailBindingRow",
      "detailBinding",
      formatBindingSetting(entry.bindingSetting),
    ],
  ];
  let hasPreparation = false;
  for (const [rowId, fieldId, value] of preparationFields) {
    const present =
      value !== null && value !== undefined && String(value).trim() !== "";
    $(rowId)?.classList.toggle("hidden", !present);
    if (present) setFieldValue(fieldId, value);
    hasPreparation ||= present;
  }
  $("detailPreparation")?.classList.toggle("hidden", !hasPreparation);

  // Conditions Section
  const snowTempVal = entry.conditions?.snowTemp;
  setFieldValue(
    "detailSnowTemp",
    snowTempVal !== null && snowTempVal !== undefined && snowTempVal !== ""
      ? `${snowTempVal} °C`
      : "",
  );

  const airTempVal = entry.conditions?.airTemp;
  setFieldValue(
    "detailAirTemp",
    airTempVal !== null && airTempVal !== undefined && airTempVal !== ""
      ? `${airTempVal} °C`
      : "",
  );

  setFieldValue(
    "detailPrecipitation",
    entry.conditions?.precipitation
      ? translatePrecipitation(entry.conditions.precipitation)
      : "",
  );

  const snowLabels = (entry.conditions?.snowTypes || [])
    .map((st) => translateSnowType(st))
    .filter(Boolean);
  setFieldValue("detailSnowType", snowLabels.join(", "));

  setFieldValue(
    "detailTrackCondition",
    entry.conditions?.trackCondition
      ? translateTrackCondition(entry.conditions.trackCondition)
      : "",
  );

  setFieldValue("detailConditionNote", entry.conditions?.conditionNote || "");

  // Performance & Ratings Section
  renderRatingDisplay({
    rawRating: entry.performance?.glideRating,
    kind: "glide",
    scoreId: "detailGlideScoreValue",
    badgeId: "detailGlideHintBadge",
    barId: "detailGlideBarFill",
    ticksId: "detailGlideScaleTicks",
  });

  const gripRatingWrapEl = $("detailGripRatingWrap");
  if (gripRatingWrapEl) {
    gripRatingWrapEl.classList.toggle("hidden", !isClassic);
  }
  if (isClassic) {
    renderRatingDisplay({
      rawRating: entry.performance?.gripRating,
      kind: "grip",
      scoreId: "detailGripScoreValue",
      badgeId: "detailGripHintBadge",
      barId: "detailGripBarFill",
      ticksId: "detailGripScaleTicks",
    });
  }

  const distVal = entry.performance?.distanceKm;
  setFieldValue(
    "detailDistanceKm",
    distVal !== null && distVal !== undefined && distVal !== ""
      ? `${distVal} km`
      : "",
  );

  setFieldValue("detailNotes", entry.notes || "");

  // Edit button link
  const editBtn = $("editLogEntryBtn");
  const deleteBtn = $("deleteLogEntryBtn");
  const readOnly = entry.sharedInfo?.permission === "view";
  if (deleteBtn) deleteBtn.classList.toggle("hidden", readOnly);
  if (editBtn) {
    editBtn.classList.toggle("hidden", readOnly);
    const params = new URLSearchParams();
    params.set("editId", String(entry.id));
    params.set("from", "log-detail");
    if (logDetailReturnSkiId) {
      params.set("skiId", logDetailReturnSkiId);
    }
    if (logDetailReturnFrom === "wax-status") {
      params.set("detailFrom", "wax-status");
    }
    editBtn.setAttribute("href", `new-log-entry.html?${params.toString()}`);
  }
}

export function initLogDetailPage() {
  let entryId = "";
  try {
    const params = new URLSearchParams(window.location.search);
    entryId = params.get("id") || params.get("entryId") || "";
    logDetailReturnSkiId =
      params.get("from") === "ski-detail" ? params.get("skiId") || "" : "";
    logDetailReturnFrom = params.get("detailFrom") || "";
    if (logDetailReturnSkiId) {
      const detailParams = new URLSearchParams();
      detailParams.set("skiId", logDetailReturnSkiId);
      if (logDetailReturnFrom === "wax-status") {
        detailParams.set("from", "wax-status");
      }
      logDetailBackHref = `ski-detail.html?${detailParams.toString()}`;
    }
  } catch {
    // Ignore URL parsing errors
  }

  const backLink = $("logDetailBackLink");
  if (backLink) backLink.setAttribute("href", logDetailBackHref);

  renderLogDetail(entryId);

  const deleteBtn = $("deleteLogEntryBtn");
  if (deleteBtn) {
    deleteBtn.addEventListener("click", async () => {
      if (!activeEntryId) return;
      const confirmed = await showConfirm(t("logbook.confirmDelete"), {
        confirmText: t("logbook.delete"),
        cancelText: t("common.cancel"),
      });
      if (!confirmed) return;
      try {
        deleteLogEntry(activeEntryId);
        await flushSharedChanges();
        window.location.href = logDetailBackHref;
      } catch (error) {
        showToast(error.message);
      }
    });
  }

  window.addEventListener("skibase:languagechange", () => {
    renderLogDetail(activeEntryId || entryId);
  });
  window.addEventListener("skibase:shared-updated", () =>
    renderLogDetail(activeEntryId || entryId),
  );
}
