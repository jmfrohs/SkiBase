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

import { brandModels } from "../data/ski-models.js";
import { showSavedScreen, showToast } from "../utils/feedback.js";
import { flushSharedChanges } from "../data/shared-skis.js";
import { addSki, getSkiById, updateSkiById } from "../data/ski-storage.js";
import {
  getSkiCatalog,
  rememberSkiCatalogEntry,
} from "../data/custom-ski-catalog.js";
import {
  initColorPicker,
  getSelectedColorInfo,
} from "../components/color-picker.js";
import { t } from "../lang/lang.js";
import { escapeHtml } from "../utils/dom.js";
import {
  STANDARD_GRINDS,
  addCustomGrind,
  getCustomGrinds,
} from "../data/ski-configuration-storage.js";
import {
  canAddSki,
  getSubscription,
  showPlanLimit,
} from "../data/subscription.js";

const ADD_GRIND_VALUE = "__add_custom_grind__";
let skiCatalog = [];

function getBrandName(option) {
  return option?.dataset.brandName || option?.value || "";
}

function getModelName(option) {
  return option?.dataset.modelName || option?.value || "";
}

function populateBrandSelect() {
  const select = document.getElementById("skiBrand");
  if (!select) return;

  const existingBrands = new Set(
    [...select.options].map((option) =>
      getBrandName(option).toLocaleLowerCase(),
    ),
  );
  const otherOption = [...select.options].find(
    (option) => option.value === "Sonstige",
  );
  skiCatalog.forEach(({ brand }) => {
    const key = brand.toLocaleLowerCase();
    if (existingBrands.has(key) && key !== "sonstige") return;
    if (
      [...select.options].some(
        (option) => option.dataset.brandName?.toLocaleLowerCase() === key,
      )
    )
      return;
    const option = new Option(brand, `saved:${encodeURIComponent(brand)}`);
    option.className = "bg-card-dark";
    option.dataset.brandName = brand;
    select.add(option, otherOption || null);
    existingBrands.add(key);
  });
}

function buildSkiDetailUrl(skiId, fromPage) {
  const params = new URLSearchParams({ skiId: String(skiId) });
  if (fromPage === "wax-status") {
    params.set("from", "wax-status");
  }
  return `ski-detail.html?${params.toString()}`;
}

function getEditContext() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("edit") !== "1") {
    return { ski: null, fromPage: "overview" };
  }

  return {
    ski: getSkiById(params.get("skiId") || params.get("id")),
    fromPage: params.get("from") === "wax-status" ? "wax-status" : "overview",
  };
}

function populateEditForm(ski) {
  if (!ski) return;

  const brandSelect = document.getElementById("skiBrand");
  const customBrandInput = document.getElementById("customBrandInput");
  const typeSelect = document.getElementById("skiType");
  const modelSelect = document.getElementById("skiModelSelect");
  const purposeSelect = document.getElementById("skiPurpose");
  const customModelInput = document.getElementById("customModelInput");

  const knownBrand = [...(brandSelect?.options || [])].find(
    (option) =>
      option.value !== "Sonstige" &&
      getBrandName(option).toLocaleLowerCase() ===
        String(ski.brand || "").toLocaleLowerCase(),
  );

  if (brandSelect) {
    brandSelect.value = knownBrand ? knownBrand.value : "Sonstige";
  }
  if (typeSelect) {
    typeSelect.value = ski.type || "";
  }
  if (purposeSelect) {
    purposeSelect.value = ski.purpose || "";
  }
  if (!knownBrand && customBrandInput) {
    customBrandInput.value = ski.brand || "";
  }

  updateModelsAndState();

  const knownModel =
    modelSelect &&
    [...modelSelect.options].find(
      (option) =>
        option.value !== "custom" && getModelName(option) === ski.model,
    );
  if (knownModel && modelSelect) {
    modelSelect.value = knownModel.value;
    handleModelSelection(knownModel.value);
  } else if (customModelInput) {
    if (modelSelect && !modelSelect.disabled) {
      modelSelect.value = "custom";
    }
    customModelInput.value = ski.model || ski.name || "";
    handleModelSelection("custom");
  }

  const values = {
    skiYear: ski.year ?? "",
    skiLength: ski.length ?? "",
    skiStiffness: ski.stiffness || "",
    skiTendency: ski.tendency || "",
    skiBaseNumber: ski.baseNumber || "",
    skiConstruction: ski.construction || "",
    skiSerial: ski.serial || "",
    skiGrind: ski.grind || "",
    skiAthleteName: ski.athleteName || "",
    skiNotes: ski.notes || "",
  };
  Object.entries(values).forEach(([id, value]) => {
    const field = document.getElementById(id);
    if (!field) return;
    if (
      id === "skiGrind" &&
      value &&
      ![...field.options].some((option) => option.value === value)
    ) {
      field.add(new Option(value, value));
    }
    field.value = value;
  });
}

function initEditMode(ski, fromPage) {
  if (!ski) return;

  const detailUrl = buildSkiDetailUrl(ski.id, fromPage);
  const backLink = document.getElementById("newSkiBackLink");
  const heading = document.getElementById("newSkiPageHeading");
  const submitLabel = document.getElementById("newSkiSubmitLabel");
  const documentTitle = document.getElementById("newSkiDocumentTitle");
  if (backLink) backLink.setAttribute("href", detailUrl);
  if (heading) {
    heading.setAttribute("data-i18n", "newSki.editTitle");
    heading.textContent = t("newSki.editTitle");
  }
  if (submitLabel) {
    submitLabel.setAttribute("data-i18n", "newSki.saveChanges");
    submitLabel.textContent = t("newSki.saveChanges");
  }
  if (documentTitle) {
    documentTitle.setAttribute("data-i18n", "newSki.editPageTitle");
    documentTitle.textContent = t("newSki.editPageTitle");
  }
}

function initEditSaveButton(ski) {
  const form = document.getElementById("newSkiForm");
  const button = document.getElementById("newSkiHeaderSaveBtn");
  if (!ski || !form || !button) return;

  const fieldIds = [
    "skiBrand", "customBrandInput", "skiType", "skiModelSelect",
    "customModelInput", "skiPurpose", "skiYear", "skiLength",
    "skiStiffness", "skiTendency", "skiBaseNumber", "skiConstruction",
    "skiSerial", "skiGrind", "skiAthleteName", "skiNotes", "skiColor",
  ];
  const getValues = () =>
    JSON.stringify(fieldIds.map((id) => document.getElementById(id)?.value ?? ""));
  const initialValues = getValues();
  const updateButton = () => {
    button.classList.toggle("hidden", getValues() === initialValues);
  };

  form.addEventListener("input", updateButton);
  form.addEventListener("change", updateButton);
  form.addEventListener("click", updateButton);
  form.addEventListener("keydown", updateButton);
}

/**
 * Handles toggling the custom model text input when "custom" is selected.
 * @param {string} selectedModel
 */
function handleModelSelection(selectedModel) {
  const customModelContainer = document.getElementById("customModelContainer");
  const customModelInput = document.getElementById("customModelInput");

  if (selectedModel === "custom") {
    if (customModelContainer) customModelContainer.classList.remove("hidden");
    if (customModelInput) {
      customModelInput.required = true;
      customModelInput.focus();
    }
  } else {
    if (customModelContainer) customModelContainer.classList.add("hidden");
    if (customModelInput) customModelInput.required = false;
  }
}

function populateGrindSelect(preserveSelection = true) {
  const select = document.getElementById("skiGrind");
  if (!select) return;

  const previousValue = preserveSelection ? select.value : "";
  let html = `<option value="" disabled selected class="bg-card-dark">${escapeHtml(t("newSki.grindPlaceholder"))}</option>`;

  STANDARD_GRINDS.forEach((grind) => {
    html += `<option value="${escapeHtml(grind.value)}" class="bg-card-dark">${escapeHtml(t(grind.i18nKey))}</option>`;
  });

  try {
    const customGrinds = getCustomGrinds();
    if (customGrinds.length) {
      html += `<optgroup label="${escapeHtml(t("skiConfiguration.customEntries"))}" class="bg-card-dark font-semibold text-light-blue-info">`;
      customGrinds.forEach((grind) => {
        const range =
          Number.isFinite(grind.minTemperature) &&
          Number.isFinite(grind.maxTemperature)
            ? ` · ${grind.minTemperature} bis ${grind.maxTemperature} °C`
            : "";
        html += `<option value="${escapeHtml(grind.name)}" class="bg-card-dark text-off-white font-normal">${escapeHtml(grind.name + range)}</option>`;
      });
      html += "</optgroup>";
    }
  } catch (error) {
    console.error("Eigene Schliffe konnten nicht geladen werden:", error);
  }

  html += `<option value="${ADD_GRIND_VALUE}" class="bg-card-dark text-primary font-semibold">${escapeHtml(t("newSki.addGrindOption"))}</option>`;

  select.innerHTML = html;
  if (
    previousValue &&
    ![...select.options].some((option) => option.value === previousValue)
  ) {
    select.add(new Option(previousValue, previousValue));
  }
  if (previousValue) select.value = previousValue;
}

function initCustomGrindCreator() {
  const select = document.getElementById("skiGrind");
  const openButton = document.getElementById("openCustomGrindBtn");
  const container = document.getElementById("customGrindContainer");
  const input = document.getElementById("customGrindInput");
  const minTemperatureInput = document.getElementById(
    "customGrindMinTemperature",
  );
  const maxTemperatureInput = document.getElementById(
    "customGrindMaxTemperature",
  );
  const saveButton = document.getElementById("saveCustomGrindBtn");
  const cancelButton = document.getElementById("cancelCustomGrindBtn");
  const status = document.getElementById("customGrindStatus");

  if (
    !select ||
    !openButton ||
    !container ||
    !input ||
    !saveButton ||
    !cancelButton ||
    !status
  ) {
    return;
  }

  let previousSelection = select.value;

  const hideEditor = () => {
    container.classList.add("hidden");
    status.classList.add("hidden");
    status.textContent = "";
    input.value = "";
    if (minTemperatureInput) minTemperatureInput.value = "";
    if (maxTemperatureInput) maxTemperatureInput.value = "";
  };

  const showEditor = () => {
    container.classList.remove("hidden");
    status.classList.add("hidden");
    status.textContent = "";
    window.setTimeout(() => input.focus(), 0);
  };

  const saveGrind = () => {
    const name = input.value.trim();
    const isStandardGrind = STANDARD_GRINDS.some(
      (grind) => grind.value.toLocaleLowerCase() === name.toLocaleLowerCase(),
    );

    if (!name || isStandardGrind) {
      status.textContent = t(
        isStandardGrind
          ? "skiConfiguration.duplicate"
          : "skiConfiguration.saveError",
      );
      status.classList.remove("hidden");
      return;
    }

    if (
      minTemperatureInput?.validity?.badInput ||
      maxTemperatureInput?.validity?.badInput
    ) {
      status.textContent = t("skiConfiguration.temperatureRangeError");
      status.classList.remove("hidden");
      return;
    }

    try {
      addCustomGrind(
        name,
        minTemperatureInput?.value ?? "",
        maxTemperatureInput?.value ?? "",
      );
      populateGrindSelect(false);
      select.value = name;
      previousSelection = name;
      hideEditor();
    } catch (error) {
      console.error("Eigener Schliff konnte nicht gespeichert werden:", error);
      status.textContent = t(
        error.message === "Item already exists."
          ? "skiConfiguration.duplicate"
          : error.message === "Invalid temperature range."
            ? "skiConfiguration.temperatureRangeError"
            : "skiConfiguration.saveError",
      );
      status.classList.remove("hidden");
    }
  };

  select.addEventListener("change", () => {
    if (select.value === ADD_GRIND_VALUE) {
      select.value = previousSelection || "";
      showEditor();
      return;
    }
    previousSelection = select.value;
  });
  openButton.addEventListener("click", showEditor);
  saveButton.addEventListener("click", saveGrind);
  cancelButton.addEventListener("click", hideEditor);
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    saveGrind();
  });
}

/**
 * Sets modelHint text and keeps its `data-i18n` attribute consistent.
 * @param {HTMLElement|null} el
 * @param {string} key
 * @param {Record<string, string|number>} [params]
 */
function setModelHint(el, key, params) {
  if (!el) return;
  if (params) {
    el.removeAttribute("data-i18n");
    el.textContent = t(key, params);
  } else {
    el.setAttribute("data-i18n", key);
    el.textContent = t(key);
  }
}

/**
 * Updates model dropdown based on brand and category selection.
 * @param {{ preserveSelection?: boolean }} [options]
 */
function updateModelsAndState({ preserveSelection = false } = {}) {
  const brandSelect = document.getElementById("skiBrand");
  const customBrandContainer = document.getElementById("customBrandContainer");
  const customBrandInput = document.getElementById("customBrandInput");
  const typeSelect = document.getElementById("skiType");
  const modelSelect = document.getElementById("skiModelSelect");
  const modelHint = document.getElementById("modelHint");
  const customModelContainer = document.getElementById("customModelContainer");
  const customModelInput = document.getElementById("customModelInput");

  if (!brandSelect || !typeSelect || !modelSelect) return;

  const previousModelVal = preserveSelection ? modelSelect.value : "";
  const previousCustomModelVal = preserveSelection
    ? customModelInput?.value || ""
    : "";

  const selectedBrandValue = brandSelect.value;
  const selectedBrand = getBrandName(brandSelect.selectedOptions[0]);
  const selectedCategory = typeSelect.value;

  // "Sonstige" Marke
  if (selectedBrandValue === "Sonstige") {
    if (customBrandContainer) customBrandContainer.classList.remove("hidden");
    if (customBrandInput) customBrandInput.required = true;

    modelSelect.disabled = true;
    modelSelect.required = false;
    setModelHint(modelHint, "newSki.modelHintCustom");
    if (customModelContainer) customModelContainer.classList.remove("hidden");
    if (customModelInput) customModelInput.required = true;
    return;
  }

  // Reguläre Marke
  if (customBrandContainer) customBrandContainer.classList.add("hidden");
  if (customBrandInput) {
    customBrandInput.required = false;
    customBrandInput.value = "";
  }

  // Prüfen, ob Marke und/oder Kategorie fehlen
  if (!selectedBrand && !selectedCategory) {
    modelSelect.disabled = true;
    modelSelect.required = true;
    modelSelect.innerHTML = `<option value="" disabled selected class="bg-card-dark" data-i18n="newSki.modelSelectBothFirst">${escapeHtml(t("newSki.modelSelectBothFirst"))}</option>`;
    setModelHint(modelHint, "newSki.modelHintSelectBoth");
    if (customModelContainer) customModelContainer.classList.add("hidden");
    if (customModelInput) customModelInput.required = false;
    return;
  }

  if (!selectedBrand) {
    modelSelect.disabled = true;
    modelSelect.required = true;
    modelSelect.innerHTML = `<option value="" disabled selected class="bg-card-dark" data-i18n="newSki.modelSelectBrandFirst">${escapeHtml(t("newSki.modelSelectBrandFirst"))}</option>`;
    setModelHint(modelHint, "newSki.modelHintSelectBrand");
    if (customModelContainer) customModelContainer.classList.add("hidden");
    if (customModelInput) customModelInput.required = false;
    return;
  }

  if (!selectedCategory) {
    modelSelect.disabled = true;
    modelSelect.required = true;
    modelSelect.innerHTML = `<option value="" disabled selected class="bg-card-dark">${escapeHtml(t("newSki.modelSelectCategoryForBrand", { brand: selectedBrand }))}</option>`;
    setModelHint(modelHint, "newSki.modelHintSelectCategory");
    if (customModelContainer) customModelContainer.classList.add("hidden");
    if (customModelInput) customModelInput.required = false;
    return;
  }

  // Sowohl Marke als auch Kategorie sind ausgewählt
  const allBrandModels = Object.prototype.hasOwnProperty.call(
    brandModels,
    selectedBrand,
  )
    ? brandModels[selectedBrand]
    : [];
  const filteredModels = allBrandModels.filter(
    (m) => m.type === selectedCategory,
  );
  const knownModelNames = new Set(
    filteredModels.map((model) => model.name.toLocaleLowerCase()),
  );
  const customModels = skiCatalog.filter((item) => {
    const key = item.model.toLocaleLowerCase();
    if (
      item.brand.toLocaleLowerCase() !== selectedBrand.toLocaleLowerCase() ||
      item.type !== selectedCategory ||
      knownModelNames.has(key)
    )
      return false;
    knownModelNames.add(key);
    return true;
  });

  modelSelect.disabled = false;
  modelSelect.required = true;
  const categoryLabels = {
    skating: t("category.skating"),
    classic: t("category.classic"),
    "double-poling": t("category.doublePoling"),
  };
  const categoryLabel = categoryLabels[selectedCategory] || selectedCategory;
  setModelHint(modelHint, "newSki.modelsAvailable", {
    count: filteredModels.length + customModels.length,
    category: categoryLabel,
  });

  // Gruppen für Optgroups aufbauen
  const groups = {};
  filteredModels.forEach((m) => {
    const g = m.group || t("newSki.modelsGroupDefault");
    if (!groups[g]) groups[g] = [];
    groups[g].push(m);
  });

  const groupKeys = Object.keys(groups);
  let optionsHtml = `<option value="" disabled selected class="bg-card-dark">${escapeHtml(t("newSki.selectBrandCategoryModel", { brand: selectedBrand, category: categoryLabel }))}</option>`;

  if (groupKeys.length <= 1) {
    optionsHtml += filteredModels
      .map(
        (m) =>
          `<option value="${escapeHtml(m.name)}" data-type="${escapeHtml(m.type)}" class="bg-card-dark">${escapeHtml(m.name)}</option>`,
      )
      .join("");
  } else {
    groupKeys.forEach((g) => {
      const translatedGroup = t(`modelGroup.${g}`);
      const groupDisplay =
        translatedGroup !== `modelGroup.${g}` ? translatedGroup : g;
      optionsHtml += `<optgroup label="── ${escapeHtml(groupDisplay)} ──" class="bg-card-dark font-semibold text-light-blue-info">`;
      optionsHtml += groups[g]
        .map(
          (m) =>
            `<option value="${escapeHtml(m.name)}" data-type="${escapeHtml(m.type)}" class="bg-card-dark text-off-white font-normal">${escapeHtml(m.name)}</option>`,
        )
        .join("");
      optionsHtml += `</optgroup>`;
    });
  }
  if (customModels.length) {
    optionsHtml += `<optgroup label="${escapeHtml(t("skiConfiguration.customEntries"))}" class="bg-card-dark font-semibold text-light-blue-info">`;
    customModels.forEach(({ model }) => {
      optionsHtml += `<option value="saved:${escapeHtml(encodeURIComponent(model))}" data-model-name="${escapeHtml(model)}" class="bg-card-dark text-off-white font-normal">${escapeHtml(model)}</option>`;
    });
    optionsHtml += "</optgroup>";
  }
  optionsHtml += `<option value="custom" class="bg-card-dark" data-i18n="newSki.enterOtherModel">${escapeHtml(t("newSki.enterOtherModel"))}</option>`;
  modelSelect.innerHTML = optionsHtml;

  if (
    preserveSelection &&
    previousModelVal &&
    [...modelSelect.options].some((o) => o.value === previousModelVal)
  ) {
    modelSelect.value = previousModelVal;
    if (previousModelVal === "custom") {
      if (customModelContainer) customModelContainer.classList.remove("hidden");
      if (customModelInput) {
        customModelInput.required = true;
        customModelInput.value = previousCustomModelVal;
      }
      return;
    }
  }

  if (customModelContainer) customModelContainer.classList.add("hidden");
  if (customModelInput) {
    customModelInput.required = false;
    customModelInput.value = "";
  }
}

/**
 * Initializes brand and category selection event listeners.
 */
function initBrandAndModelSelectors() {
  const brandSelect = document.getElementById("skiBrand");
  const typeSelect = document.getElementById("skiType");
  const modelSelect = document.getElementById("skiModelSelect");

  if (brandSelect) {
    brandSelect.addEventListener("change", () => updateModelsAndState());
  }

  if (typeSelect) {
    typeSelect.addEventListener("change", () => updateModelsAndState());
  }

  if (modelSelect) {
    modelSelect.addEventListener("change", (e) => {
      handleModelSelection(e.target.value);
    });
  }
}

function getSkiFormSnapshot() {
  const fieldIds = [
    "skiBrand",
    "customBrandInput",
    "skiType",
    "skiModelSelect",
    "customModelInput",
    "skiPurpose",
    "skiYear",
    "skiLength",
    "skiStiffness",
    "skiTendency",
    "skiBaseNumber",
    "skiConstruction",
    "skiSerial",
    "skiGrind",
    "skiAthleteName",
    "skiNotes",
    "skiCondition",
    "skiWax",
    "skiTags",
  ];
  const entries = fieldIds.map((id) => [
    id,
    String(document.getElementById(id)?.value || ""),
  ]);
  const { color, colorName } = getSelectedColorInfo();
  entries.push(["selectedColor", String(color || "")]);
  entries.push(["selectedColorName", String(colorName || "")]);
  return JSON.stringify(entries);
}

/**
 * Initializes the form submit listener and validation.
 */
function initFormSubmission(editingSki = null, fromPage = "overview") {
  const form = document.getElementById("newSkiForm");
  if (!form) return;
  const initialFormSnapshot = editingSki ? getSkiFormSnapshot() : "";

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const brandSelect = document.getElementById("skiBrand");
    const customBrandInput = document.getElementById("customBrandInput");
    const typeSelect = document.getElementById("skiType");
    const modelSelect = document.getElementById("skiModelSelect");
    const purposeSelect = document.getElementById("skiPurpose");
    const customModelInput = document.getElementById("customModelInput");
    const yearInput = document.getElementById("skiYear");
    const lengthInput = document.getElementById("skiLength");
    const stiffnessInput = document.getElementById("skiStiffness");
    const tendencyInput = document.getElementById("skiTendency");
    const baseNumberInput = document.getElementById("skiBaseNumber");
    const constructionInput = document.getElementById("skiConstruction");
    const serialInput = document.getElementById("skiSerial");
    const grindSelect = document.getElementById("skiGrind");
    const athleteNameInput = document.getElementById("skiAthleteName");
    const notesInput = document.getElementById("skiNotes");
    const conditionSelect = document.getElementById("skiCondition");
    const waxSelect = document.getElementById("skiWax");
    const tagsInput = document.getElementById("skiTags");

    let brand = getBrandName(brandSelect?.selectedOptions[0]);
    if (!brand) {
      showToast(t("newSki.alertSelectBrand"));
      return;
    }
    if (brandSelect?.value === "Sonstige") {
      brand = customBrandInput?.value.trim() || t("newSki.otherBrandFallback");
      const existingBrand = [...brandSelect.options].find(
        (option) =>
          option.value !== "Sonstige" &&
          getBrandName(option).toLocaleLowerCase() ===
            brand.toLocaleLowerCase(),
      );
      if (existingBrand) brand = getBrandName(existingBrand);
    }

    const type = typeSelect?.value;
    if (!type) {
      showToast(t("newSki.alertSelectCategory"));
      return;
    }
    const purpose = purposeSelect?.value || "";

    let model = "";
    if (brandSelect?.value === "Sonstige" || modelSelect?.value === "custom") {
      model = customModelInput?.value.trim();
    } else {
      model = getModelName(modelSelect?.selectedOptions[0]);
    }

    if (!model) {
      showToast(t("newSki.alertSelectModel"));
      return;
    }

    if (!editingSki && !canAddSki()) {
      showPlanLimit("ski");
      return;
    }

    try {
      skiCatalog = rememberSkiCatalogEntry(brand, model, type);
    } catch (error) {
      console.error(
        "Skimarke und Modell konnten nicht gespeichert werden:",
        error,
      );
      showToast(t("newSki.catalogSaveError"));
      return;
    }

    const fullName = model.toLowerCase().startsWith(brand.toLowerCase())
      ? model
      : `${brand} ${model}`;

    const year = yearInput ? yearInput.value.trim() : "";
    const length = lengthInput ? lengthInput.value.trim() : "";
    const stiffness = stiffnessInput ? stiffnessInput.value.trim() : "";
    const tendency = tendencyInput ? tendencyInput.value.trim() : "";
    const baseNumber = baseNumberInput ? baseNumberInput.value.trim() : "";
    const construction = constructionInput
      ? constructionInput.value.trim()
      : "";
    const serial = serialInput ? serialInput.value.trim() : "";
    const grind = grindSelect ? grindSelect.value : "UN1";
    const athleteName = athleteNameInput ? athleteNameInput.value.trim() : "";
    const notes = notesInput ? notesInput.value.trim() : "";

    // Standardwerte für Zustand und Wachs
    let condition = conditionSelect ? conditionSelect.value : "";
    if (!condition) {
      if (grind === "C1-1") condition = "neuschnee";
      else if (grind === "K2") condition = "nass";
      else condition = "altschnee";
    }

    let waxValue = waxSelect ? waxSelect.value : "universal";
    let waxText =
      waxSelect && waxSelect.selectedIndex >= 0
        ? waxSelect.options[waxSelect.selectedIndex].text
        : "Universal (LF)";

    const tagsRaw = tagsInput ? tagsInput.value.trim() : "";
    let tags = tagsRaw
      ? tagsRaw
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    if (tags.length === 0) {
      if (condition === "neuschnee") tags = [t("tag.fineGrained")];
      else if (condition === "altschnee")
        tags = [t("tag.oldSnow"), t("tag.universal")];
      else if (condition === "nass")
        tags = [t("tag.wetSnow"), t("tag.coarseGrained")];
      else tags = [t("tag.universal")];
    }

    const { color, colorName } = getSelectedColorInfo();

    const skiProperties = {
      brand: brand,
      model: model,
      name: fullName,
      year: year,
      length: length,
      stiffness: stiffness,
      tendency: tendency,
      baseNumber: baseNumber,
      construction: construction,
      serial: serial,
      athleteName: athleteName,
      notes: notes,
      type: type,
      purpose: purpose,
      grind: grind,
      condition: condition,
      wax: waxText,
      waxKey: waxValue,
      color: color,
      colorName: colorName,
    };

    if (editingSki) {
      if (getSkiFormSnapshot() === initialFormSnapshot) {
        window.location.href = buildSkiDetailUrl(editingSki.id, fromPage);
        return;
      }
      try {
        const updatedSki = updateSkiById(editingSki.id, {
          brand,
          model,
          name: fullName,
          year,
          length,
          stiffness,
          tendency,
          baseNumber,
          construction,
          serial,
          athleteName,
          notes,
          type,
          purpose,
          grind,
          color,
          colorName,
          updatedAt: new Date().toISOString(),
        });
        if (!updatedSki) {
          return;
        }
        await flushSharedChanges();
        await showSavedScreen({
          navigateTo: buildSkiDetailUrl(updatedSki.id, fromPage),
        });
        return;
      } catch (error) {
        showToast(error.message);
        return;
      }
    }

    const newSki = {
      ...skiProperties,
      id: "ski-" + Date.now(),
      mileage: "0 km",
      rating: "★★★★☆ (4.0 / 5)",
      tags: tags,
      createdAt: new Date().toISOString(),
    };

    addSki(newSki);
    await showSavedScreen({
      navigateTo: buildSkiDetailUrl(newSki.id, fromPage),
    });
  });
}

/**
 * Initializes the entire new-ski page.
 */
export function initNewSkiPage() {
  void getSubscription();
  const { ski: editingSki, fromPage } = getEditContext();
  try {
    skiCatalog = getSkiCatalog();
    populateBrandSelect();
  } catch (error) {
    console.error("Skimarken und Modelle konnten nicht geladen werden:", error);
    showToast(t("newSki.catalogLoadError"));
    skiCatalog = [];
  }
  initBrandAndModelSelectors();
  updateModelsAndState();
  populateGrindSelect(false);
  populateEditForm(editingSki);
  initColorPicker(editingSki?.color || "");
  initEditMode(editingSki, fromPage);
  initCustomGrindCreator();
  initFormSubmission(editingSki, fromPage);
  initEditSaveButton(editingSki);

  window.addEventListener("skibase:languagechange", () => {
    updateModelsAndState({ preserveSelection: true });
    populateGrindSelect(true);
  });
}
