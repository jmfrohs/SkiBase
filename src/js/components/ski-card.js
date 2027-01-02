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

import { escapeHtml } from "../utils/dom.js";
import { normalizeHexColor } from "../utils/colors.js";
import { t } from "../lang/lang.js";
import { getWaxStateVisuals } from "./wax-ski-card.js";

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
 *   sharedByMe?: boolean,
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
    sharedByMe = false,
    onMoveUp,
    onMoveDown,
  } = options;

  const parsedColor = parseSkiColor(ski.color);
  const article = document.createElement("article");
  const interactionClasses = isEditMode
    ? "select-none cursor-grab active:cursor-grabbing ski-card--is-edit-mode"
    : "cursor-pointer select-none active:scale-[0.99]";

  article.className = parsedColor
    ? `ski-card ski-card--colored border rounded-[22px] px-4 py-3.5 transition-all duration-300 ${interactionClasses}`
    : `ski-card bg-card-dark border border-subtle rounded-[22px] px-4 py-3.5 transition-all duration-300 ${interactionClasses} hover:border-subtle/80`;

  if (parsedColor) {
    article.style.setProperty("--ski-rgb", parsedColor.rgb);
    article.style.setProperty("--ski-hex", parsedColor.hex);
  }

  article.setAttribute("data-ski-id", ski.id);
  article.setAttribute("role", isEditMode ? "listitem" : "button");
  if (!isEditMode) {
    article.setAttribute("tabindex", "0");
    article.setAttribute("aria-expanded", "false");
  }

  // Category type badges
  let typeLabel = t("category.skating");
  let typeBadgeClass = "bg-blue-500/20 text-blue-400 border border-blue-500/30";
  if (ski.type === "classic") {
    typeLabel = t("category.classic");
    typeBadgeClass =
      "bg-amber-500/20 text-amber-400 border border-amber-500/30";
  } else if (ski.type === "double-poling") {
    typeLabel = t("category.doublePoling");
    typeBadgeClass =
      "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30";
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

  const skiNumber = String(ski.serial || ski.number || "").trim();
  const athleteName = String(ski.athleteName || ski.athlete || "").trim();
  const waxState = getWaxStateVisuals(ski.waxState || ski.state || "none");
  const skiPurposeLabel =
    ski.purpose === "training" || ski.purpose === "race"
      ? t(`skiPurpose.${ski.purpose}`)
      : "";

  const rightControlHtml = isEditMode
    ? `
      <div class="flex items-center gap-1.5 shrink-0">
        <div
          data-drag-handle
          class="ski-drag-handle w-9 h-10 rounded-xl bg-off-white/5 border border-subtle flex items-center justify-center text-off-white/70 hover:text-white hover:bg-off-white/10 cursor-grab active:cursor-grabbing touch-none transition-colors"
          title="${escapeHtml(t("card.dragToMove"))}"
        >
          <span class="grid grid-cols-2 gap-1" aria-hidden="true">
            <span class="w-1 h-1 rounded-full bg-current"></span>
            <span class="w-1 h-1 rounded-full bg-current"></span>
            <span class="w-1 h-1 rounded-full bg-current"></span>
            <span class="w-1 h-1 rounded-full bg-current"></span>
            <span class="w-1 h-1 rounded-full bg-current"></span>
            <span class="w-1 h-1 rounded-full bg-current"></span>
          </span>
        </div>
      </div>
    `
    : `
      <span class="inline-flex max-w-[45%] items-center gap-1.5 text-xs font-semibold text-off-white/80 shrink-0 pt-0.5">
        <span class="w-2 h-2 rounded-full shrink-0 ${escapeHtml(waxState.dotClass)}"></span>
        <span class="truncate">${escapeHtml(waxState.label)}</span>
      </span>
    `;

  article.innerHTML = `
    <div class="flex items-start justify-between gap-3">
      <div class="space-y-1 min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <h2 class="text-[17px] sm:text-[18px] font-bold text-off-white leading-tight">
            ${escapeHtml(brandName)}
          </h2>
          <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${typeBadgeClass}">
            ${escapeHtml(typeLabel)}
          </span>
          ${ski.sharedInfo ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300">${escapeHtml(t("share.sharedBadge"))}</span>` : ""}
          ${sharedByMe ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300">${escapeHtml(t("share.outgoingBadge"))}</span>` : ""}
        </div>

        <p class="text-sm font-medium text-off-white/75 leading-snug truncate">
          ${escapeHtml(skiModelName || t("common.unknown"))}
        </p>
        <div class="flex flex-wrap items-center gap-1.5">
          ${skiPurposeLabel
      ? `<span class="ski-card-status-badge inline-flex max-w-full items-center rounded-full px-2 text-[10px] font-semibold bg-white/10 text-off-white/75 border border-white/10">${escapeHtml(skiPurposeLabel)}</span>`
      : ''
    }
        </div>
      </div>

      ${rightControlHtml}
    </div>

    <!-- Expandable Details Drawer (Schliff, Nummer, Athletenname) -->
    <div class="ski-card-details-drawer">
      <div class="ski-card-details-inner">
        <div class="space-y-3 pt-3 mt-3 border-t border-white/10">
          <div class="grid grid-cols-3 gap-2 text-xs">
            <div class="min-w-0">
              <div class="text-[11px] text-light-blue-info/70 font-medium truncate">${escapeHtml(t("card.grindPrefix"))}</div>
              <div class="font-semibold text-off-white mt-0.5 truncate">${escapeHtml(ski.grind || t("color.default"))}</div>
            </div>

            <div class="min-w-0">
              <div class="text-[11px] text-light-blue-info/70 font-medium truncate">${escapeHtml(t("card.skiNumberPrefix"))}</div>
              <div class="font-semibold text-off-white mt-0.5 truncate">${escapeHtml(skiNumber || t("common.unknown"))}</div>
            </div>

            <div class="min-w-0">
              <div class="text-[11px] text-light-blue-info/70 font-medium truncate">${escapeHtml(t("card.athleteName"))}</div>
              <div class="font-semibold text-off-white mt-0.5 truncate">${escapeHtml(athleteName || t("common.unknown"))}</div>
            </div>
          </div>

          ${
            !isEditMode && typeof onSelect === "function"
              ? `
            <div class="pt-1 flex justify-end">
              <button
                type="button"
                data-action="open-detail"
                class="ski-card-detail-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-off-white border border-white/10 hover:border-white/20 active:scale-95 transition-all shadow-sm"
              >
                <span>${escapeHtml(t("card.viewDetails") || "Details")}</span>
              </button>
            </div>
          `
              : ""
          }
        </div>
      </div>
    </div>
  `;

  if (isEditMode) {
    const upBtn = article.querySelector("[data-move-up]");
    const downBtn = article.querySelector("[data-move-down]");

    if (upBtn && typeof onMoveUp === "function") {
      upBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        onMoveUp();
      });
    }
    if (downBtn && typeof onMoveDown === "function") {
      downBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        onMoveDown();
      });
    }
  } else {
    article.addEventListener("click", (e) => {
      // 1. If clicking the toggle button explicitly, toggle collapse/expand
      const toggleBtn = e.target.closest('[data-action="toggle-expand"]');
      if (toggleBtn) {
        e.stopPropagation();
        const isExpanded = article.classList.toggle("is-expanded");
        article.setAttribute("aria-expanded", isExpanded ? "true" : "false");
        return;
      }

      // 2. If clicking the detail button, always open details
      const detailBtn = e.target.closest('[data-action="open-detail"]');
      if (detailBtn) {
        e.stopPropagation();
        if (typeof onSelect === "function") {
          onSelect(ski);
        } else {
          window.location.href = `ski-detail.html?skiId=${encodeURIComponent(ski.id)}`;
        }
        return;
      }

      // 3. Check if the card is currently expanded (via class or via hover on desktop)
      const isCurrentlyExpanded =
        article.classList.contains("is-expanded") ||
        (window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
          article.matches(":hover"));

      // If already expanded, clicking anywhere on the card opens details!
      if (isCurrentlyExpanded) {
        if (typeof onSelect === "function") {
          onSelect(ski);
        } else {
          window.location.href = `ski-detail.html?skiId=${encodeURIComponent(ski.id)}`;
        }
        return;
      }

      // Otherwise (when collapsed), clicking expands the card
      article.classList.add("is-expanded");
      article.setAttribute("aria-expanded", "true");
    });

    article.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const toggleBtn = e.target.closest('[data-action="toggle-expand"]');
        if (toggleBtn) return; // handled by button naturally

        e.preventDefault();
        const isCurrentlyExpanded =
          article.classList.contains("is-expanded") ||
          (window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
            article.matches(":hover"));

        if (isCurrentlyExpanded) {
          if (typeof onSelect === "function") {
            onSelect(ski);
          }
        } else {
          article.classList.add("is-expanded");
          article.setAttribute("aria-expanded", "true");
        }
      }
    });
  }

  return article;
}
