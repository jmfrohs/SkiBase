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

import { WAX_CATALOG } from "../data/wax-catalog.js";
import {
  getOwnedWaxIds,
  resetOwnedWaxIds,
  saveOwnedWaxIds,
} from "../data/wax-library-storage.js";
import { initI18n, t } from "../lang/lang.js";
import { escapeHtml } from "../utils/dom.js";
import { showSavedScreen } from "../utils/feedback.js";

initI18n();

if (typeof window !== "undefined") {
  window.addEventListener("skibase:languagechange", render);
}

const $ = (id) => document.getElementById(id);
const categories = {
  all: null,
  glide: ["glide", "liquid"],
  grip: ["grip", "klister"],
};
let activeCategory = "all";
let activeBrand = "all";
let activeSeries = "all";
let ownedWaxIds = getOwnedWaxIds();
const serializeWaxSelection = (ids) => [...new Set(ids)].sort().join(",");
let savedWaxSelectionKey = serializeWaxSelection(ownedWaxIds);
const openGroups = new Set();

$("waxInfoButton").addEventListener("click", () => {
  const button = $("waxInfoButton");
  const info = $("waxInfo");
  const icon = $("waxInfoIcon");
  const open = info.hidden;
  info.hidden = !open;
  button.setAttribute("aria-expanded", String(open));
  ["bg-card-dark", "border-white/20", "text-off-white/75"].forEach((name) =>
    button.classList.toggle(name, !open),
  );
  ["bg-emerald-400", "border-emerald-300/50", "text-zinc-950", "shadow-lg", "shadow-emerald-950/25"].forEach((name) =>
    button.classList.toggle(name, open),
  );
  icon.textContent = open ? "check" : "info";
  icon.classList.toggle("font-bold", open);
});

function categoryWaxes() {
  return WAX_CATALOG.filter(
    (wax) => !categories[activeCategory] || categories[activeCategory].includes(wax.category),
  );
}

function renderSeriesFilters() {
  const seriesByBrand = new Set();
  categoryWaxes().forEach((wax) => {
    if (activeBrand !== "all" && wax.brand !== activeBrand) return;
    seriesByBrand.add(activeBrand === "all" ? `${wax.brand}: ${wax.series}` : wax.series);
  });
  const series = [...seriesByBrand];
  if (activeSeries !== "all" && !series.includes(activeSeries)) activeSeries = "all";
  const filters = ["all", ...series];

  $("seriesFilters").innerHTML = filters
    .map((key) => {
      const selected = key === activeSeries;
      const label = key === "all" ? t("waxLibrary.allSeries") : key;
      return `<button type="button" data-series="${escapeHtml(key)}" class="shrink-0 rounded-lg border px-3 py-1.5 text-[11px] font-semibold ${selected ? "border-sky-400/50 bg-sky-400/20 text-sky-200" : "border-subtle bg-card-dark text-off-white/60"}">${escapeHtml(label)}</button>`;
    })
    .join("");

  $("seriesFilters").querySelectorAll("[data-series]").forEach((button) => {
    button.addEventListener("click", () => {
      activeSeries = button.dataset.series;
      render();
    });
  });
}

function render() {
  renderSeriesFilters();
  const query = $("waxSearch").value.trim().toLocaleLowerCase();
  const visibleWaxes = categoryWaxes().filter((wax) => {
    const matchesBrand = activeBrand === "all" || wax.brand === activeBrand;
    const seriesName = activeBrand === "all" ? `${wax.brand}: ${wax.series}` : wax.series;
    const matchesSeries = activeSeries === "all" || seriesName === activeSeries;
    const matchesSearch = `${wax.brand} ${wax.series} ${wax.name} ${wax.tempRange} ${wax.ironTemp}`
      .toLocaleLowerCase()
      .includes(query);
    return matchesBrand && matchesSeries && matchesSearch;
  });

  const groups = new Map();
  visibleWaxes.forEach((wax) => {
    const key = `${wax.brand}::${wax.series}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(wax);
  });

  $("selectedCount").textContent = t("waxLibrary.selectedCount", { selected: ownedWaxIds.length, total: WAX_CATALOG.length });
  $("selectAllButton").textContent =
    ownedWaxIds.length === WAX_CATALOG.length ? t("waxLibrary.deselectAll") : t("waxLibrary.selectAll");

  $("waxList").innerHTML = groups.size
    ? [...groups.entries()]
        .map(([key, waxes]) => {
          const [brand, series] = key.split("::");
          const selectedCount = waxes.filter((wax) => ownedWaxIds.includes(wax.id)).length;
          const allSelected = selectedCount === waxes.length;
          const open = openGroups.has(key) || Boolean(query);
          const type = waxes.some((wax) => wax.category === "grip" || wax.category === "klister")
            ? t("waxLibrary.gripWax")
            : t("waxLibrary.glideWax");
          const rows = open
            ? `<div class="space-y-1.5 border-t border-subtle p-2">${waxes
                .map((wax) => {
                  const selected = ownedWaxIds.includes(wax.id);
                  return `<button type="button" data-wax-id="${escapeHtml(wax.id)}" aria-pressed="${selected}" class="w-full flex items-center gap-3 rounded-xl px-2.5 py-2 text-left ${selected ? "bg-sky-400/10" : "hover:bg-off-white/5"}">
                    <span class="w-3 h-7 rounded border border-white/25 shrink-0" style="background-color:${escapeHtml(wax.color || "#94a3b8")}"></span>
                    <span class="min-w-0 flex-1"><span class="block truncate text-xs font-semibold">${escapeHtml(wax.name)}</span><span class="block text-[10px] text-off-white/45">${escapeHtml(wax.tempRange)}${wax.ironTemp ? ` · ${escapeHtml(wax.ironTemp)}` : ""}</span></span>
                    <span class="material-symbols-outlined text-[22px] ${selected ? "text-sky-400" : "text-off-white/35"}">${selected ? "check_box" : "check_box_outline_blank"}</span>
                  </button>`;
                })
                .join("")}</div>`
            : "";

          return `<section class="overflow-hidden rounded-2xl border border-subtle bg-card-dark">
            <div class="flex items-center gap-2 p-3">
              <button type="button" data-toggle-group="${escapeHtml(key)}" aria-expanded="${open}" class="flex min-w-0 flex-1 items-center gap-3 text-left">
                <span class="material-symbols-outlined text-off-white/45">${open ? "expand_more" : "chevron_right"}</span>
                <span class="min-w-0"><span class="block text-[9px] uppercase tracking-wider text-off-white/45">${escapeHtml(brand)} · ${escapeHtml(type)}</span><span class="block truncate text-sm font-bold">${escapeHtml(series)}</span><span class="block text-[10px] text-off-white/45">${escapeHtml(t("waxLibrary.seriesSelectedCount", { selected: selectedCount, total: waxes.length }))}</span></span>
              </button>
              <button type="button" data-toggle-series="${escapeHtml(key)}" aria-label="${escapeHtml(t(allSelected ? "waxLibrary.deselectSeries" : "waxLibrary.selectSeries"))}" class="shrink-0 inline-flex items-center gap-1 rounded-lg border border-subtle px-2.5 py-2 text-[10px] font-semibold ${allSelected ? "text-sky-300" : "text-off-white/60"}"><span class="material-symbols-outlined text-base">${allSelected ? "check_box" : selectedCount ? "indeterminate_check_box" : "check_box_outline_blank"}</span>${escapeHtml(t(allSelected ? "waxLibrary.deselectSeriesShort" : "waxLibrary.selectSeriesShort"))}</button>
            </div>${rows}
          </section>`;
        })
        .join("")
    : `<p class="rounded-2xl bg-card-dark p-5 text-center text-sm text-off-white/50">${escapeHtml(t("waxLibrary.empty"))}</p>`;

  $("waxList").querySelectorAll("[data-wax-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const waxId = button.dataset.waxId;
      ownedWaxIds = ownedWaxIds.includes(waxId)
        ? ownedWaxIds.filter((id) => id !== waxId)
        : [...ownedWaxIds, waxId];
      ownedWaxIds = saveOwnedWaxIds(ownedWaxIds);
      render();
    });
  });

  $("waxList").querySelectorAll("[data-toggle-group]").forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.dataset.toggleGroup;
      openGroups.has(key) ? openGroups.delete(key) : openGroups.add(key);
      render();
    });
  });

  $("waxList").querySelectorAll("[data-toggle-series]").forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.dataset.toggleSeries;
      const [brand, series] = key.split("::");
      const ids = categoryWaxes()
        .filter((wax) => wax.brand === brand && wax.series === series)
        .map((wax) => wax.id);
      const allSelected = ids.every((id) => ownedWaxIds.includes(id));
      ownedWaxIds = saveOwnedWaxIds(
        allSelected
          ? ownedWaxIds.filter((id) => !ids.includes(id))
          : [...ownedWaxIds, ...ids],
      );
      render();
    });
  });
}

$("waxSearch").addEventListener("input", render);
document.querySelectorAll("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((filterButton) => {
      const active = filterButton === button;
      filterButton.classList.toggle("bg-primary", active);
      filterButton.classList.toggle("text-white", active);
      filterButton.classList.toggle("text-off-white/60", !active);
    });
    activeSeries = "all";
    render();
  });
});

document.querySelectorAll("[data-brand]").forEach((button) => {
  button.addEventListener("click", () => {
    activeBrand = button.dataset.brand;
    document.querySelectorAll("[data-brand]").forEach((brandButton) => {
      const active = brandButton === button;
      brandButton.classList.toggle("bg-primary", active);
      brandButton.classList.toggle("text-white", active);
      brandButton.classList.toggle("text-off-white/60", !active);
    });
    activeSeries = "all";
    render();
  });
});

$("selectAllButton").addEventListener("click", () => {
  ownedWaxIds = saveOwnedWaxIds(
    ownedWaxIds.length === WAX_CATALOG.length ? [] : WAX_CATALOG.map((wax) => wax.id),
  );
  savedWaxSelectionKey = serializeWaxSelection(ownedWaxIds);
  render();
});

$("saveButton").addEventListener("click", async () => {
  const currentWaxSelectionKey = serializeWaxSelection(ownedWaxIds);
  if (currentWaxSelectionKey === savedWaxSelectionKey) {
    return;
  }
  ownedWaxIds = saveOwnedWaxIds(ownedWaxIds);
  savedWaxSelectionKey = serializeWaxSelection(ownedWaxIds);
  await showSavedScreen();
});
$("resetButton").addEventListener("click", () => {
  resetOwnedWaxIds();
  ownedWaxIds = [];
  savedWaxSelectionKey = serializeWaxSelection(ownedWaxIds);
  render();
});

render();
