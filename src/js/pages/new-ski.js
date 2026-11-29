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

import { brandModels } from '../data/ski-models.js';
import { addSki } from '../data/ski-storage.js';
import {
  initColorPicker,
  getSelectedColorInfo,
} from '../components/color-picker.js';
import { t } from '../lang/lang.js';
import { escapeHtml } from '../utils/dom.js';

/**
 * Handles toggling the custom model text input when "custom" is selected.
 * @param {string} selectedModel
 */
function handleModelSelection(selectedModel) {
  const customModelContainer = document.getElementById('customModelContainer');
  const customModelInput = document.getElementById('customModelInput');

  if (selectedModel === 'custom') {
    if (customModelContainer) customModelContainer.classList.remove('hidden');
    if (customModelInput) {
      customModelInput.required = true;
      customModelInput.focus();
    }
  } else {
    if (customModelContainer) customModelContainer.classList.add('hidden');
    if (customModelInput) customModelInput.required = false;
  }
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
    el.removeAttribute('data-i18n');
    el.textContent = t(key, params);
  } else {
    el.setAttribute('data-i18n', key);
    el.textContent = t(key);
  }
}

/**
 * Updates model dropdown based on brand and category selection.
 * @param {{ preserveSelection?: boolean }} [options]
 */
function updateModelsAndState({ preserveSelection = false } = {}) {
  const brandSelect = document.getElementById('skiBrand');
  const customBrandContainer = document.getElementById('customBrandContainer');
  const customBrandInput = document.getElementById('customBrandInput');
  const typeSelect = document.getElementById('skiType');
  const modelSelect = document.getElementById('skiModelSelect');
  const modelHint = document.getElementById('modelHint');
  const customModelContainer = document.getElementById('customModelContainer');
  const customModelInput = document.getElementById('customModelInput');

  if (!brandSelect || !typeSelect || !modelSelect) return;

  const previousModelVal = preserveSelection ? modelSelect.value : '';
  const previousCustomModelVal = preserveSelection
    ? customModelInput?.value || ''
    : '';

  const selectedBrand = brandSelect.value;
  const selectedCategory = typeSelect.value;

  // "Sonstige" Marke
  if (selectedBrand === 'Sonstige') {
    if (customBrandContainer) customBrandContainer.classList.remove('hidden');
    if (customBrandInput) customBrandInput.required = true;

    modelSelect.disabled = true;
    modelSelect.required = false;
    setModelHint(modelHint, 'newSki.modelHintCustom');
    if (customModelContainer) customModelContainer.classList.remove('hidden');
    if (customModelInput) customModelInput.required = true;
    return;
  }

  // Reguläre Marke
  if (customBrandContainer) customBrandContainer.classList.add('hidden');
  if (customBrandInput) {
    customBrandInput.required = false;
    customBrandInput.value = '';
  }

  // Prüfen, ob Marke und/oder Kategorie fehlen
  if (!selectedBrand && !selectedCategory) {
    modelSelect.disabled = true;
    modelSelect.required = true;
    modelSelect.innerHTML = `<option value="" disabled selected class="bg-card-dark" data-i18n="newSki.modelSelectBothFirst">${escapeHtml(t('newSki.modelSelectBothFirst'))}</option>`;
    setModelHint(modelHint, 'newSki.modelHintSelectBoth');
    if (customModelContainer) customModelContainer.classList.add('hidden');
    if (customModelInput) customModelInput.required = false;
    return;
  }

  if (!selectedBrand) {
    modelSelect.disabled = true;
    modelSelect.required = true;
    modelSelect.innerHTML = `<option value="" disabled selected class="bg-card-dark" data-i18n="newSki.modelSelectBrandFirst">${escapeHtml(t('newSki.modelSelectBrandFirst'))}</option>`;
    setModelHint(modelHint, 'newSki.modelHintSelectBrand');
    if (customModelContainer) customModelContainer.classList.add('hidden');
    if (customModelInput) customModelInput.required = false;
    return;
  }

  if (!selectedCategory) {
    modelSelect.disabled = true;
    modelSelect.required = true;
    modelSelect.innerHTML = `<option value="" disabled selected class="bg-card-dark">${escapeHtml(t('newSki.modelSelectCategoryForBrand', { brand: selectedBrand }))}</option>`;
    setModelHint(modelHint, 'newSki.modelHintSelectCategory');
    if (customModelContainer) customModelContainer.classList.add('hidden');
    if (customModelInput) customModelInput.required = false;
    return;
  }

  // Sowohl Marke als auch Kategorie sind ausgewählt
  const allBrandModels = brandModels[selectedBrand] || [];
  const filteredModels = allBrandModels.filter(
    (m) => m.type === selectedCategory
  );

  modelSelect.disabled = false;
  modelSelect.required = true;
  const categoryLabels = {
    skating: t('category.skating'),
    classic: t('category.classic'),
    'double-poling': t('category.doublePoling'),
  };
  const categoryLabel = categoryLabels[selectedCategory] || selectedCategory;
  setModelHint(modelHint, 'newSki.modelsAvailable', {
    count: filteredModels.length,
    category: categoryLabel,
  });

  // Gruppen für Optgroups aufbauen
  const groups = {};
  filteredModels.forEach((m) => {
    const g = m.group || t('newSki.modelsGroupDefault');
    if (!groups[g]) groups[g] = [];
    groups[g].push(m);
  });

  const groupKeys = Object.keys(groups);
  let optionsHtml = `<option value="" disabled selected class="bg-card-dark">${escapeHtml(t('newSki.selectBrandCategoryModel', { brand: selectedBrand, category: categoryLabel }))}</option>`;

  if (groupKeys.length <= 1) {
    optionsHtml += filteredModels
      .map(
        (m) =>
          `<option value="${escapeHtml(m.name)}" data-type="${escapeHtml(m.type)}" class="bg-card-dark">${escapeHtml(m.name)}</option>`
      )
      .join('');
  } else {
    groupKeys.forEach((g) => {
      const translatedGroup = t(`modelGroup.${g}`);
      const groupDisplay =
        translatedGroup !== `modelGroup.${g}` ? translatedGroup : g;
      optionsHtml += `<optgroup label="── ${escapeHtml(groupDisplay)} ──" class="bg-card-dark font-semibold text-light-blue-info">`;
      optionsHtml += groups[g]
        .map(
          (m) =>
            `<option value="${escapeHtml(m.name)}" data-type="${escapeHtml(m.type)}" class="bg-card-dark text-off-white font-normal">${escapeHtml(m.name)}</option>`
        )
        .join('');
      optionsHtml += `</optgroup>`;
    });
  }
  optionsHtml += `<option value="custom" class="bg-card-dark" data-i18n="newSki.enterOtherModel">${escapeHtml(t('newSki.enterOtherModel'))}</option>`;
  modelSelect.innerHTML = optionsHtml;

  if (
    preserveSelection &&
    previousModelVal &&
    [...modelSelect.options].some((o) => o.value === previousModelVal)
  ) {
    modelSelect.value = previousModelVal;
    if (previousModelVal === 'custom') {
      if (customModelContainer) customModelContainer.classList.remove('hidden');
      if (customModelInput) {
        customModelInput.required = true;
        customModelInput.value = previousCustomModelVal;
      }
      return;
    }
  }

  if (customModelContainer) customModelContainer.classList.add('hidden');
  if (customModelInput) {
    customModelInput.required = false;
    customModelInput.value = '';
  }
}

/**
 * Initializes brand and category selection event listeners.
 */
function initBrandAndModelSelectors() {
  const brandSelect = document.getElementById('skiBrand');
  const typeSelect = document.getElementById('skiType');
  const modelSelect = document.getElementById('skiModelSelect');

  if (brandSelect) {
    brandSelect.addEventListener('change', () => updateModelsAndState());
  }

  if (typeSelect) {
    typeSelect.addEventListener('change', () => updateModelsAndState());
  }

  if (modelSelect) {
    modelSelect.addEventListener('change', (e) => {
      handleModelSelection(e.target.value);
    });
  }
}

/**
 * Initializes the form submit listener and validation.
 */
function initFormSubmission() {
  const form = document.getElementById('newSkiForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const brandSelect = document.getElementById('skiBrand');
    const customBrandInput = document.getElementById('customBrandInput');
    const typeSelect = document.getElementById('skiType');
    const modelSelect = document.getElementById('skiModelSelect');
    const customModelInput = document.getElementById('customModelInput');
    const serialInput = document.getElementById('skiSerial');
    const grindSelect = document.getElementById('skiGrind');
    const athleteNameInput = document.getElementById('skiAthleteName');
    const notesInput = document.getElementById('skiNotes');
    const conditionSelect = document.getElementById('skiCondition');
    const waxSelect = document.getElementById('skiWax');
    const tagsInput = document.getElementById('skiTags');

    let brand = brandSelect?.value;
    if (!brand) {
      alert(t('newSki.alertSelectBrand'));
      return;
    }
    if (brand === 'Sonstige') {
      brand = customBrandInput?.value.trim() || t('newSki.otherBrandFallback');
    }

    const type = typeSelect?.value;
    if (!type) {
      alert(t('newSki.alertSelectCategory'));
      return;
    }

    let model = '';
    if (brandSelect?.value === 'Sonstige' || modelSelect?.value === 'custom') {
      model = customModelInput?.value.trim();
    } else {
      model = modelSelect?.value;
    }

    if (!model) {
      alert(t('newSki.alertSelectModel'));
      return;
    }

    const fullName = model.toLowerCase().startsWith(brand.toLowerCase())
      ? model
      : `${brand} ${model}`;

    const serial = serialInput ? serialInput.value.trim() : '';
    const grind = grindSelect ? grindSelect.value : 'UN1';
    const athleteName = athleteNameInput ? athleteNameInput.value.trim() : '';
    const notes = notesInput ? notesInput.value.trim() : '';

    // Standardwerte für Zustand und Wachs
    let condition = conditionSelect ? conditionSelect.value : '';
    if (!condition) {
      if (grind === 'C1-1') condition = 'neuschnee';
      else if (grind === 'K2') condition = 'nass';
      else condition = 'altschnee';
    }

    let waxValue = waxSelect ? waxSelect.value : 'universal';
    let waxText =
      waxSelect && waxSelect.selectedIndex >= 0
        ? waxSelect.options[waxSelect.selectedIndex].text
        : 'Universal (LF)';

    const tagsRaw = tagsInput ? tagsInput.value.trim() : '';
    let tags = tagsRaw
      ? tagsRaw
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    if (tags.length === 0) {
      if (condition === 'neuschnee')
        tags = [t('tag.coldPowder'), t('tag.fineGrained')];
      else if (condition === 'altschnee')
        tags = [t('tag.oldSnow'), t('tag.universal')];
      else if (condition === 'nass')
        tags = [t('tag.wetSnow'), t('tag.coarseGrained')];
      else tags = [t('tag.universal')];
    }

    const { color, colorName } = getSelectedColorInfo();

    const newSki = {
      id: 'ski-' + Date.now(),
      brand: brand,
      model: model,
      name: fullName,
      serial: serial,
      athleteName: athleteName,
      notes: notes,
      type: type,
      grind: grind,
      condition: condition,
      wax: waxText,
      waxKey: waxValue,
      color: color,
      colorName: colorName,
      mileage: '0 km',
      rating: '★★★★☆ (4.0 / 5)',
      tags: tags,
      createdAt: new Date().toISOString(),
    };

    addSki(newSki);
    window.location.href = 'index.html';
  });
}

/**
 * Initializes the entire new-ski page.
 */
export function initNewSkiPage() {
  initBrandAndModelSelectors();
  initColorPicker();
  initFormSubmission();
  updateModelsAndState();

  window.addEventListener('skibase:languagechange', () => {
    updateModelsAndState({ preserveSelection: true });
  });
}
