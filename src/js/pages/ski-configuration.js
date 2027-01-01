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
  getCustomGrinds,
  getCustomHandStructures,
  addCustomGrind,
  addCustomHandStructure,
  updateCustomGrind,
  updateCustomHandStructure,
  removeCustomGrind,
  removeCustomHandStructure,
} from "../data/ski-configuration-storage.js";
import { escapeHtml } from "../utils/dom.js";
import { t } from "../lang/lang.js";

const configs = [
  {
    key: "grinds",
    listId: "customGrindsList",
    formId: "grindForm",
    inputId: "grindInput",
    get: getCustomGrinds,
    add: addCustomGrind,
    update: updateCustomGrind,
    remove: removeCustomGrind,
    placeholderKey: "skiConfiguration.grindPlaceholder",
    minTemperatureId: "grindMinTemperature",
    maxTemperatureId: "grindMaxTemperature",
    temperatureSlidersId: "grindTemperatureSliders",
    temperatureRulerId: "grindTemperatureRuler",
    temperatureRangeValueId: "grindTemperatureRangeValue",
    temperatureRangeFillId: "grindTemperatureRangeFill",
  },
  {
    key: "handStructures",
    listId: "customHandStructuresList",
    formId: "handStructureForm",
    inputId: "handStructureInput",
    get: getCustomHandStructures,
    add: addCustomHandStructure,
    update: updateCustomHandStructure,
    remove: removeCustomHandStructure,
    placeholderKey: "skiConfiguration.handStructurePlaceholder",
  },
];

const editing = new Map();
let statusTimeout;

function showStatus(message, isError = false) {
  const status = document.getElementById("configurationStatus");
  if (!status) return;

  window.clearTimeout(statusTimeout);
  status.textContent = message;
  status.classList.toggle("text-red-300", isError);
  status.classList.toggle("text-emerald-400", !isError);
  statusTimeout = window.setTimeout(() => {
    status.textContent = "";
  }, 4000);
}

function renderTemperatureRuler(config) {
  const ruler = document.getElementById(config.temperatureRulerId);
  const minInput = document.getElementById(config.minTemperatureId);
  const maxInput = document.getElementById(config.maxTemperatureId);
  if (!ruler || !minInput || !maxInput) return;

  const min = Number(minInput.min ?? -20);
  const max = Number(maxInput.max ?? 15);
  const ticks = [];
  const labels = [];

  for (let temp = min; temp <= max; temp += 1) {
    const isMajor = temp % 5 === 0;
    const height = isMajor ? "10px" : "5px";
    const width = isMajor ? "1.5px" : "1px";
    const color = isMajor
      ? "rgba(255, 255, 255, 0.45)"
      : "rgba(255, 255, 255, 0.2)";
    ticks.push(
      `<span class="block shrink-0" style="width:${width};height:${height};background-color:${color};"></span>`,
    );
    if (isMajor) {
      const label = temp > 0 ? `+${temp}` : String(temp);
      labels.push(
        `<span class="text-center" style="width:24px;margin-inline:-12px;">${label}</span>`,
      );
    }
  }

  ruler.innerHTML = `
    <div class="flex items-start justify-between" style="padding-inline:11px;">${ticks.join("")}</div>
    <div class="mt-1 flex items-center justify-between text-[10px] text-off-white/45 tabular-nums" style="padding-inline:11px;">${labels.join("")}</div>
  `;
}

function syncTemperatureSliders(config, changedSource) {
  if (!config.minTemperatureId || !config.maxTemperatureId) return;
  const minInput = document.getElementById(config.minTemperatureId);
  const maxInput = document.getElementById(config.maxTemperatureId);
  const rangeValue = document.getElementById(config.temperatureRangeValueId);
  const rangeFill = document.getElementById(config.temperatureRangeFillId);
  if (!minInput || !maxInput) return;

  const sliderMin = Number(minInput.min ?? -20);
  const sliderMax = Number(minInput.max ?? 15);
  let minVal = Number(minInput.value);
  let maxVal = Number(maxInput.value);

  if (changedSource === "min" && minVal > maxVal) {
    minVal = maxVal;
    minInput.value = String(minVal);
  } else if (changedSource === "max" && maxVal < minVal) {
    maxVal = minVal;
    maxInput.value = String(maxVal);
  } else if (minVal > maxVal) {
    [minVal, maxVal] = [maxVal, minVal];
    minInput.value = String(minVal);
    maxInput.value = String(maxVal);
  }

  if (minVal === maxVal && minVal >= sliderMax) {
    minInput.style.zIndex = "3";
    maxInput.style.zIndex = "2";
  } else if (changedSource === "min") {
    minInput.style.zIndex = "3";
    maxInput.style.zIndex = "2";
  } else {
    minInput.style.zIndex = "2";
    maxInput.style.zIndex = "3";
  }

  if (rangeValue) {
    rangeValue.textContent = t("skiConfiguration.temperatureRange", {
      min: minVal,
      max: maxVal,
    });
  }
  if (rangeFill && sliderMax > sliderMin) {
    const span = sliderMax - sliderMin;
    const minPct = ((minVal - sliderMin) / span) * 100;
    const maxPct = ((maxVal - sliderMin) / span) * 100;
    rangeFill.style.left = `${minPct}%`;
    rangeFill.style.width = `${Math.max(0, maxPct - minPct)}%`;
  }
}

function getTemperatureRangeValues(config) {
  if (!config.minTemperatureId || !config.maxTemperatureId) return ["", ""];
  return [
    document.getElementById(config.minTemperatureId)?.value ?? "",
    document.getElementById(config.maxTemperatureId)?.value ?? "",
  ];
}

function renderConfig(config) {
  const list = document.getElementById(config.listId);
  const input = document.getElementById(config.inputId);
  if (!list || !input) return;

  let items;
  try {
    items = config.get();
  } catch (error) {
    console.error("Ski-Konfiguration konnte nicht geladen werden:", error);
    showStatus(t("skiConfiguration.loadError"), true);
    return;
  }

  const activeId = editing.get(config.key);
  if (!items.some((item) => item.id === activeId)) {
    editing.delete(config.key);
  }

  list.innerHTML = items.length
    ? items
        .map(
          (item) => `
            <li class="flex items-center gap-2 rounded-2xl border border-subtle bg-off-white/5 p-2.5 pl-4">
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-medium text-off-white">${escapeHtml(item.name)}</p>
                ${
                  config.key === "grinds" &&
                  Number.isFinite(item.minTemperature) &&
                  Number.isFinite(item.maxTemperature)
                    ? `<p class="mt-0.5 text-xs text-light-blue-info">${escapeHtml(
                        t("skiConfiguration.temperatureRange", {
                          min: item.minTemperature,
                          max: item.maxTemperature,
                        }),
                      )}</p>`
                    : ""
                }
              </div>
              <button type="button" data-config-action="edit" data-config-id="${escapeHtml(item.id)}"
                class="w-9 h-9 rounded-xl text-light-blue-info hover:bg-primary/15 hover:text-primary transition-colors"
                aria-label="${escapeHtml(t("skiConfiguration.edit"))}">
                <span class="material-symbols-outlined text-[19px]">edit</span>
              </button>
              <button type="button" data-config-action="delete" data-config-id="${escapeHtml(item.id)}"
                class="w-9 h-9 rounded-xl text-off-white/50 hover:bg-red-500/15 hover:text-red-300 transition-colors"
                aria-label="${escapeHtml(t("skiConfiguration.delete"))}">
                <span class="material-symbols-outlined text-[19px]">delete</span>
              </button>
            </li>`,
        )
        .join("")
    : `<li class="rounded-2xl border border-dashed border-subtle px-4 py-5 text-center text-sm text-off-white/45">${escapeHtml(t("skiConfiguration.empty"))}</li>`;

  const activeItem = items.find((item) => item.id === editing.get(config.key));
  if (activeItem) {
    input.value = activeItem.name;
    const minTemperature = document.getElementById(config.minTemperatureId);
    const maxTemperature = document.getElementById(config.maxTemperatureId);
    const hasTemperatureRange =
      Number.isFinite(activeItem.minTemperature) &&
      Number.isFinite(activeItem.maxTemperature);
    if (minTemperature) {
      minTemperature.value = hasTemperatureRange
        ? activeItem.minTemperature
        : "-8";
    }
    if (maxTemperature) {
      maxTemperature.value = hasTemperatureRange
        ? activeItem.maxTemperature
        : "0";
    }
    syncTemperatureSliders(config);
  }
  const submit = document.querySelector(
    `#${config.formId} [data-config-submit]`,
  );
  if (submit) {
    submit.innerHTML = activeItem
      ? `<span class="material-symbols-outlined text-[19px]">check</span><span>${escapeHtml(t("skiConfiguration.save"))}</span>`
      : `<span class="material-symbols-outlined text-[19px]">add</span><span>${escapeHtml(t("skiConfiguration.add"))}</span>`;
  }
}

function resetEditor(config) {
  editing.delete(config.key);
  const input = document.getElementById(config.inputId);
  if (input) input.value = "";
  const minTemperature = document.getElementById(config.minTemperatureId);
  const maxTemperature = document.getElementById(config.maxTemperatureId);
  if (minTemperature) minTemperature.value = "-8";
  if (maxTemperature) maxTemperature.value = "0";
  syncTemperatureSliders(config);
  renderConfig(config);
}

function initConfig(config) {
  const form = document.getElementById(config.formId);
  const input = document.getElementById(config.inputId);
  const list = document.getElementById(config.listId);
  if (!form || !input || !list) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const activeId = editing.get(config.key);
    const [minTemp, maxTemp] = getTemperatureRangeValues(config);
    try {
      if (activeId) {
        config.update(activeId, input.value, minTemp, maxTemp);
      } else {
        config.add(input.value, minTemp, maxTemp);
      }
      resetEditor(config);
      showStatus(t("skiConfiguration.saved"));
    } catch (error) {
      console.error(
        "Ski-Konfiguration konnte nicht gespeichert werden:",
        error,
      );
      showStatus(
        error.message === "Item already exists."
          ? t("skiConfiguration.duplicate")
          : error.message === "Invalid temperature range."
            ? t("skiConfiguration.temperatureRangeError")
            : t("skiConfiguration.saveError"),
        true,
      );
    }
  });

  list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-config-action]");
    if (!button) return;

    const id = button.getAttribute("data-config-id");
    if (button.getAttribute("data-config-action") === "edit") {
      editing.set(config.key, id);
      renderConfig(config);
      input.focus();
      return;
    }

    if (!window.confirm(t("skiConfiguration.deleteConfirm"))) return;
    try {
      config.remove(id);
      if (editing.get(config.key) === id) editing.delete(config.key);
      resetEditor(config);
      showStatus(t("skiConfiguration.deleted"));
    } catch (error) {
      console.error("Eintrag konnte nicht gelöscht werden:", error);
      showStatus(t("skiConfiguration.deleteError"), true);
    }
  });

  if (config.minTemperatureId && config.maxTemperatureId) {
    renderTemperatureRuler(config);
    document
      .getElementById(config.minTemperatureId)
      ?.addEventListener("input", () => syncTemperatureSliders(config, "min"));
    document
      .getElementById(config.maxTemperatureId)
      ?.addEventListener("input", () => syncTemperatureSliders(config, "max"));
    syncTemperatureSliders(config);
  }

  renderConfig(config);
}

configs.forEach(initConfig);

window.addEventListener("skibase:languagechange", () => {
  configs.forEach(renderConfig);
});
