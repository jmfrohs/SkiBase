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
  presetColors,
  normalizeHexColor,
  isLightHex,
} from "../utils/colors.js";
import {
  getStoredCustomColors,
  saveCustomColors,
} from "../data/color-storage.js";
import { t } from "../lang/lang.js";

let customColors = [];

/**
 * Renders the color swatches and updates active selections.
 */
export function renderColorSwatches() {
  const skiColorInput = document.getElementById("skiColor");
  const colorSwatchesContainer = document.getElementById(
    "colorSwatchesContainer",
  );
  const selectedColorLabel = document.getElementById("selectedColorLabel");
  const removeCustomColorBtn = document.getElementById("removeCustomColorBtn");
  const customColorContainer = document.getElementById("customColorContainer");

  if (!skiColorInput || !colorSwatchesContainer) return;

  const currentVal = skiColorInput.value;
  colorSwatchesContainer.innerHTML = "";

  const allColors = [
    ...presetColors.map((c) => ({
      ...c,
      label: c.labelKey ? t(c.labelKey) : c.label,
      isCustom: false,
    })),
    ...customColors.map((hex) => ({
      value: hex,
      hex: hex,
      label: t("color.customHex", { hex: hex.toUpperCase() }),
      isCustom: true,
    })),
  ];

  const activeColorObj =
    allColors.find((c) => c.value === currentVal) || allColors[0];
  if (selectedColorLabel) {
    selectedColorLabel.textContent = activeColorObj.label;
    if (activeColorObj.labelKey) {
      selectedColorLabel.setAttribute("data-i18n", activeColorObj.labelKey);
    } else {
      selectedColorLabel.removeAttribute("data-i18n");
    }
  }

  if (removeCustomColorBtn) {
    if (activeColorObj.isCustom) {
      removeCustomColorBtn.classList.remove("hidden");
    } else {
      removeCustomColorBtn.classList.add("hidden");
    }
  }

  allColors.forEach((colorItem) => {
    const isSelected = colorItem.value === currentVal;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.title = colorItem.label;
    btn.setAttribute(
      "aria-label",
      t("color.ariaColor", { color: colorItem.label }),
    );
    btn.className = [
      "w-9 h-9 rounded-full flex items-center justify-center transition-all shrink-0 active:scale-90",
      colorItem.value === ""
        ? "border border-off-white/25"
        : "border border-white/15",
      isSelected
        ? "ring-2 ring-off-white ring-offset-2 ring-offset-card-dark scale-110 shadow-md"
        : "opacity-85 hover:opacity-100 hover:scale-105",
    ].join(" ");
    btn.style.backgroundColor = colorItem.hex;

    if (isSelected) {
      const checkColorClass =
        colorItem.value !== "" && isLightHex(colorItem.hex)
          ? "text-zinc-950"
          : "text-off-white";
      btn.innerHTML = `<span class="material-symbols-outlined text-[18px] font-bold ${checkColorClass}">check</span>`;
    } else if (colorItem.value === "") {
      btn.innerHTML = `<span class="material-symbols-outlined text-[16px] text-off-white/40">format_color_reset</span>`;
    }

    btn.addEventListener("click", () => {
      skiColorInput.value = colorItem.value;
      renderColorSwatches();
    });

    colorSwatchesContainer.appendChild(btn);
  });

  // Plus-Button für neue Farbe
  if (customColorContainer) {
    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.title = t("color.addNewTitle");
    addBtn.setAttribute("aria-label", t("color.addNewTitle"));
    const isPickerOpen = !customColorContainer.classList.contains("hidden");
    addBtn.className = [
      "w-9 h-9 rounded-full border border-dashed flex items-center justify-center transition-all shrink-0 active:scale-90",
      isPickerOpen
        ? "border-primary bg-primary/20 text-light-blue-info"
        : "border-off-white/30 bg-off-white/5 text-off-white/70 hover:text-off-white hover:border-off-white/60",
    ].join(" ");
    addBtn.innerHTML = `<span class="material-symbols-outlined text-[18px]">${isPickerOpen ? "close" : "add"}</span>`;
    addBtn.addEventListener("click", () => {
      customColorContainer.classList.toggle("hidden");
      renderColorSwatches();
    });

    colorSwatchesContainer.appendChild(addBtn);
  }
}

/**
 * Handles adding a custom hex color.
 */
function handleAddCustomColor() {
  const customColorInput = document.getElementById("customColorInput");
  const customColorHexInput = document.getElementById("customColorHexInput");
  const customColorContainer = document.getElementById("customColorContainer");
  const skiColorInput = document.getElementById("skiColor");

  const normalized =
    normalizeHexColor(customColorHexInput?.value) ||
    normalizeHexColor(customColorInput?.value);

  if (!normalized) {
    alert(t("color.invalidHexAlert"));
    return;
  }

  const existsInPresets = presetColors.some(
    (c) => c.value.toLowerCase() === normalized,
  );
  if (!existsInPresets && !customColors.includes(normalized)) {
    customColors.push(normalized);
    saveCustomColors(customColors);
  }

  if (skiColorInput) {
    skiColorInput.value = normalized;
  }
  if (customColorContainer) {
    customColorContainer.classList.add("hidden");
  }
  renderColorSwatches();
}

/**
 * Initializes the color picker component and binds event listeners.
 * @param {string} [initialColor='']
 */
export function initColorPicker(initialColor = "") {
  customColors = getStoredCustomColors();

  const customColorInput = document.getElementById("customColorInput");
  const customColorHexInput = document.getElementById("customColorHexInput");
  const addCustomColorBtn = document.getElementById("addCustomColorBtn");
  const removeCustomColorBtn = document.getElementById("removeCustomColorBtn");
  const skiColorInput = document.getElementById("skiColor");
  const normalizedInitialColor = normalizeHexColor(initialColor) || "";

  if (
    normalizedInitialColor &&
    !presetColors.some((color) => color.value === normalizedInitialColor) &&
    !customColors.includes(normalizedInitialColor)
  ) {
    customColors.push(normalizedInitialColor);
  }

  if (skiColorInput) {
    skiColorInput.value = normalizedInitialColor;
  }

  if (customColorInput && customColorHexInput) {
    customColorInput.addEventListener("input", (e) => {
      customColorHexInput.value = e.target.value.toUpperCase();
    });

    customColorHexInput.addEventListener("input", (e) => {
      const normalized = normalizeHexColor(e.target.value);
      if (normalized) {
        customColorInput.value = normalized;
      }
    });

    customColorHexInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleAddCustomColor();
      }
    });
  }

  if (addCustomColorBtn) {
    addCustomColorBtn.addEventListener("click", handleAddCustomColor);
  }

  if (removeCustomColorBtn) {
    removeCustomColorBtn.addEventListener("click", () => {
      const val = skiColorInput?.value;
      if (!val) return;
      customColors = customColors.filter((c) => c !== val);
      saveCustomColors(customColors);
      if (skiColorInput) skiColorInput.value = "";
      renderColorSwatches();
    });
  }

  window.addEventListener("skibase:languagechange", () => {
    renderColorSwatches();
  });

  renderColorSwatches();
}

/**
 * Returns formatted color hex and display name for saving with the ski.
 * @returns {{ color: string, colorName: string }}
 */
export function getSelectedColorInfo() {
  const skiColorInput = document.getElementById("skiColor");
  const selectedColor = normalizeHexColor(skiColorInput?.value) || "";
  const matchedPreset = presetColors.find((c) => c.value === selectedColor);
  const colorName = selectedColor
    ? matchedPreset
      ? matchedPreset.labelKey
        ? t(matchedPreset.labelKey)
        : matchedPreset.label
      : selectedColor.toUpperCase()
    : "";

  return { color: selectedColor, colorName };
}
