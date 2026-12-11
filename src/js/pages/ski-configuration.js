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
                    ? `<p class="mt-0.5 text-xs text-light-blue-info">${escapeHtml(t("skiConfiguration.temperatureRange", {
                        min: item.minTemperature,
                        max: item.maxTemperature,
                      }))}</p>`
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
    if (minTemperature) minTemperature.value = activeItem.minTemperature ?? "";
    if (maxTemperature) maxTemperature.value = activeItem.maxTemperature ?? "";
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
  if (minTemperature) minTemperature.value = "";
  if (maxTemperature) maxTemperature.value = "";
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
    try {
      if (activeId) {
        config.update(
          activeId,
          input.value,
          document.getElementById(config.minTemperatureId)?.value ?? "",
          document.getElementById(config.maxTemperatureId)?.value ?? "",
        );
      } else {
        config.add(
          input.value,
          document.getElementById(config.minTemperatureId)?.value ?? "",
          document.getElementById(config.maxTemperatureId)?.value ?? "",
        );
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

  renderConfig(config);
}

configs.forEach(initConfig);

window.addEventListener("skibase:languagechange", () => {
  configs.forEach(renderConfig);
});
