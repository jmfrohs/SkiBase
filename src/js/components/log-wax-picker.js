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
  WAX_CATALOG,
  getWaxById,
  formatWaxLabel,
} from "../data/wax-catalog.js";
import { escapeHtml } from "../utils/dom.js";
import { t } from "../lang/lang.js";

// Entries are appended when saved. Editing an entry does not change its position.
export function getLatestLogWax(entries, skiId, kind) {
  const idKey = `${kind}WaxId`;
  const labelKey = `${kind}WaxLabel`;
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const entry = entries[index];
    if (String(entry.skiId) !== String(skiId)) continue;
    const id = entry.wax?.[idKey] || null;
    const label = String(entry.wax?.[labelKey] || "").trim();
    if (id || (label && label !== "—")) return { id, label };
  }
  return null;
}

export function ensureWaxOption(select, wax) {
  if (
    !select ||
    !wax ||
    [...select.options].some((option) => option.value === wax.id)
  )
    return;
  const option = document.createElement("option");
  option.value = wax.id;
  option.textContent = formatWaxLabel(wax);
  const custom = [...select.options].find(
    (item) => item.value === "__custom__",
  );
  select.insertBefore(option, custom || null);
}

export function setQuickWaxOptions(
  select,
  categories,
  recent,
  placeholderKey,
  customKey,
) {
  if (!select) return;
  select.innerHTML = `<option value="">${escapeHtml(t(placeholderKey))}</option>`;
  const wax = recent?.id ? getWaxById(recent.id) : null;
  if (wax && categories.includes(wax.category)) {
    const option = document.createElement("option");
    option.value = wax.id;
    option.textContent = `${t("logbook.lastWax")} · ${formatWaxLabel(wax)}`;
    select.appendChild(option);
  }
  const custom = document.createElement("option");
  custom.value = "__custom__";
  custom.textContent =
    !wax && recent?.label
      ? `${t("logbook.lastWax")} · ${recent.label}`
      : t(customKey);
  select.appendChild(custom);
}

export function initLogWaxPicker(container, select, categories) {
  if (!container || !select) return () => {};
  let brand = "all";
  let series = "all";
  let query = "";

  function render() {
    const available = WAX_CATALOG.filter((wax) =>
      categories.includes(wax.category),
    );
    const seriesList = [
      ...new Set(
        available
          .filter((wax) => brand === "all" || wax.brand === brand)
          .map((wax) => wax.series),
      ),
    ];
    const matches = available.filter(
      (wax) =>
        (brand === "all" || wax.brand === brand) &&
        (series === "all" || wax.series === series) &&
        `${wax.brand} ${wax.series} ${wax.name} ${wax.tempRange}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    );
    container.innerHTML = `
      <div class="grid grid-cols-3 gap-1.5 rounded-2xl border border-subtle bg-deep-charcoal p-1">
        ${["all", "Swix", "Toko"].map((value) => `<button type="button" data-wax-brand="${value}" aria-pressed="${brand === value}" class="rounded-xl px-2 py-2 text-xs font-bold ${brand === value ? "bg-primary text-white" : "text-off-white/65"}">${escapeHtml(value === "all" ? t("waxPicker.brandAll") : value)}</button>`).join("")}
      </div>
      <input type="search" data-wax-search value="${escapeHtml(query)}" placeholder="${escapeHtml(t("waxPicker.searchPlaceholder"))}" aria-label="${escapeHtml(t("logbook.searchWax"))}" class="w-full rounded-2xl border border-subtle bg-off-white/10 px-4 py-3 text-sm text-off-white" />
      <select data-wax-series aria-label="${escapeHtml(t("waxPicker.allSeries"))}" class="w-full rounded-xl border border-subtle bg-card-dark px-3 py-2 text-sm text-off-white">
        <option value="all">${escapeHtml(t("waxPicker.allSeries"))}</option>
        ${seriesList.map((value) => `<option value="${escapeHtml(value)}" ${series === value ? "selected" : ""}>${escapeHtml(value)}</option>`).join("")}
      </select>
      <div class="max-h-[280px] space-y-1.5 overflow-y-auto rounded-2xl border border-subtle bg-deep-charcoal/70 p-2">
        ${
          matches.length
            ? matches
                .map(
                  (
                    wax,
                  ) => `<button type="button" data-wax-choice="${escapeHtml(wax.id)}" aria-pressed="${select.value === wax.id}" class="flex w-full items-center gap-2.5 rounded-xl border p-2.5 text-left ${select.value === wax.id ? "border-primary bg-primary/20" : "border-subtle bg-card-dark"}">
          <span class="h-8 w-3 shrink-0 rounded-full border border-white/25" style="background-color:${escapeHtml(wax.color || "#94a3b8")}"></span>
          <span class="min-w-0 flex-1"><span class="block text-xs font-bold text-off-white">${escapeHtml(formatWaxLabel(wax))}</span><span class="block text-[10px] text-off-white/60">${escapeHtml(wax.series)} · ${escapeHtml(wax.tempRange)}</span></span>
          <span class="material-symbols-outlined text-[19px] text-off-white/50" aria-hidden="true">${select.value === wax.id ? "check_box" : "add_circle"}</span>
        </button>`,
                )
                .join("")
            : `<p class="py-4 text-center text-xs text-off-white/55">${escapeHtml(t("waxPicker.noWaxesFound"))}</p>`
        }
      </div>`;
  }

  container.addEventListener("click", (event) => {
    const brandButton = event.target.closest("[data-wax-brand]");
    const choice = event.target.closest("[data-wax-choice]");
    if (brandButton) {
      brand = brandButton.dataset.waxBrand;
      series = "all";
      render();
    } else if (choice) {
      const wax = getWaxById(choice.dataset.waxChoice);
      if (!wax || !categories.includes(wax.category)) return;
      ensureWaxOption(select, wax);
      select.value = wax.id;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      const panel = container.closest("details");
      if (panel) panel.open = false;
    }
  });
  container.addEventListener("input", (event) => {
    if (!event.target.matches("[data-wax-search]")) return;
    query = event.target.value;
    const cursor = event.target.selectionStart;
    render();
    const input = container.querySelector("[data-wax-search]");
    input.focus();
    if (cursor !== null && input.type !== "search")
      input.setSelectionRange(cursor, cursor);
  });
  container.addEventListener("change", (event) => {
    if (!event.target.matches("[data-wax-series]")) return;
    series = event.target.value;
    render();
  });
  render();
  return render;
}
