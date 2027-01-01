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

import { t } from "../lang/lang.js";
import { getWaxStateVisuals, resolveSkiWaxSummary } from "./wax-ski-card.js";
import { formatRelativeWaxAge } from "../utils/wax-time.js";
import { getLogStatsForSki } from "../data/logbook-storage.js";
import { showConfirm } from "../utils/feedback.js";

let activeDetailSkiId = null;
let activeDetailSki = null;

const DEFAULT_TAG_KEYS = {
  "Kalter Pulver": "tag.coldPowder",
  "Cold Powder": "tag.coldPowder",
  Feinkörnig: "tag.fineGrained",
  "Fine-grained": "tag.fineGrained",
  Altschnee: "tag.oldSnow",
  "Old Snow": "tag.oldSnow",
  Universal: "tag.universal",
  "Nasser Schnee": "tag.wetSnow",
  "Wet Snow": "tag.wetSnow",
  Grobkörnig: "tag.coarseGrained",
  "Coarse-grained": "tag.coarseGrained",
};

/**
 * Opens and populates the ski detail modal with the provided ski data.
 * @param {object} ski
 */
export function openDetailModal(ski) {
  if (!ski) return;
  window.location.href = `ski-detail.html?skiId=${encodeURIComponent(ski.id)}`;
}

/**
 * Closes the ski detail modal and clears the active ski ID.
 */
export function closeDetailModal() {
  activeDetailSkiId = null;
  activeDetailSki = null;
  const modal = document.getElementById("skiDetailModal");
  if (modal) {
    modal.classList.add("hidden");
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
  const logDetailSkiBtn = document.getElementById("logDetailSkiBtn");
  if (logDetailSkiBtn)
    logDetailSkiBtn.addEventListener("click", () => {
      if (activeDetailSkiId)
        window.location.href = `new-log-entry.html?skiId=${encodeURIComponent(String(activeDetailSkiId))}&from=overview`;
    });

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
      window.location.href = `new-wax-entry.html?skiId=${targetId}&from=overview`;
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
    deleteDetailSkiBtn.addEventListener("click", async () => {
      if (!activeDetailSkiId) return;
      const confirmed = await showConfirm(t("detail.confirmDelete"), {
        confirmText: t("common.delete") || "Löschen",
        cancelText: t("common.cancel") || "Abbrechen",
      });
      if (!confirmed) return;
      const idToDelete = activeDetailSkiId;
      closeDetailModal();
      if (typeof onDeleteSki === "function") {
        onDeleteSki(idToDelete);
      }
    });
  }

  window.addEventListener("skibase:languagechange", () => {
    if (activeDetailSki) {
      openDetailModal(activeDetailSki);
    }
  });
}
