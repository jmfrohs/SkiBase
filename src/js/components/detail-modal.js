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

let activeDetailSkiId = null;

/**
 * Opens and populates the ski detail modal with the provided ski data.
 * @param {object} ski
 */
export function openDetailModal(ski) {
  if (!ski) return;
  activeDetailSkiId = ski.id;

  const titleEl = document.getElementById("detailSkiTitle");
  const waxEl = document.getElementById("detailWax");
  const grindEl = document.getElementById("detailGrind");
  const mileageEl = document.getElementById("detailMileage");
  const ratingEl = document.getElementById("detailRating");
  const tagsContainer = document.getElementById("detailTags");
  const modal = document.getElementById("skiDetailModal");

  if (titleEl) titleEl.textContent = ski.name;
  if (waxEl) waxEl.textContent = ski.wax || "—";
  if (grindEl) grindEl.textContent = ski.grind ? `${ski.grind}` : "—";
  if (mileageEl) mileageEl.textContent = ski.mileage || "0 km";
  if (ratingEl) ratingEl.textContent = ski.rating || "★★★★☆ (4.0 / 5)";

  if (tagsContainer) {
    tagsContainer.innerHTML = "";
    const allTags = [...(ski.tags || [])];
    if (ski.serial) allTags.push(`SN: ${ski.serial}`);
    allTags.forEach((t) => {
      const span = document.createElement("span");
      span.className =
        "px-2.5 py-1 rounded-full bg-off-white/10 text-xs text-off-white font-medium border border-subtle";
      span.textContent = t;
      tagsContainer.appendChild(span);
    });
  }

  if (modal) {
    modal.classList.remove("hidden");
  }
}

/**
 * Closes the ski detail modal and clears the active ski ID.
 */
export function closeDetailModal() {
  activeDetailSkiId = null;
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
  const deleteDetailSkiBtn = document.getElementById("deleteDetailSkiBtn");

  if (closeDetailBtn) {
    closeDetailBtn.addEventListener("click", closeDetailModal);
  }

  if (closeDetailActionBtn) {
    closeDetailActionBtn.addEventListener("click", closeDetailModal);
  }

  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        closeDetailModal();
      }
    });
  }

  if (deleteDetailSkiBtn) {
    deleteDetailSkiBtn.addEventListener("click", () => {
      if (!activeDetailSkiId) return;
      if (
        confirm("Möchtest du diesen Ski wirklich aus deiner Liste löschen?")
      ) {
        const idToDelete = activeDetailSkiId;
        closeDetailModal();
        if (typeof onDeleteSki === "function") {
          onDeleteSki(idToDelete);
        }
      }
    });
  }
}
