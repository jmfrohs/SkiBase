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

export const STANDARD_GRINDS = [
  {
    value: "C1-1",
    i18nKey: "grind.c1_1",
    minTemperature: -30,
    maxTemperature: -8,
  },
  {
    value: "UN1",
    i18nKey: "grind.un1",
    minTemperature: -10,
    maxTemperature: 0,
  },
  { value: "K2", i18nKey: "grind.k2", minTemperature: -2, maxTemperature: 10 },
  {
    value: "AM6",
    i18nKey: "grind.am6",
    minTemperature: -10,
    maxTemperature: 2,
  },
];

const STORAGE_KEY = "skibase_ski_configuration";
const COLLECTIONS = ["grinds", "handStructures"];

function normalizeItems(items) {
  if (!Array.isArray(items)) return [];

  const seen = new Set();
  return items.reduce((result, item) => {
    const id = String(item?.id || "").trim();
    const name = String(item?.name || "").trim();
    const key = name.toLocaleLowerCase();
    if (!id || !name || seen.has(key)) return result;
    seen.add(key);
    const minTemperature = Number(item?.minTemperature);
    const maxTemperature = Number(item?.maxTemperature);
    const normalized = { id, name };
    if (
      Number.isFinite(minTemperature) &&
      Number.isFinite(maxTemperature) &&
      minTemperature <= maxTemperature
    ) {
      normalized.minTemperature = minTemperature;
      normalized.maxTemperature = maxTemperature;
    }
    result.push(normalized);
    return result;
  }, []);
}

function readConfiguration() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return { grinds: [], handStructures: [] };

  const parsed = JSON.parse(stored);
  return {
    grinds: normalizeItems(parsed?.grinds),
    handStructures: normalizeItems(parsed?.handStructures),
  };
}

function saveConfiguration(configuration) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(configuration));
}

function getItems(collection) {
  if (!COLLECTIONS.includes(collection)) {
    throw new Error(`Unknown configuration collection: ${collection}`);
  }
  return readConfiguration()[collection];
}

function saveItems(collection, items) {
  const configuration = readConfiguration();
  configuration[collection] = normalizeItems(items);
  saveConfiguration(configuration);
  return configuration[collection];
}

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function validateTemperatureRange(minTemperature, maxTemperature) {
  const first = String(minTemperature ?? "").trim();
  const second = String(maxTemperature ?? "").trim();
  if (!first && !second) return {};
  if (!first || !second) throw new Error("Invalid temperature range.");

  const firstValue = Number(first);
  const secondValue = Number(second);
  if (!Number.isFinite(firstValue) || !Number.isFinite(secondValue)) {
    throw new Error("Invalid temperature range.");
  }
  return {
    minTemperature: Math.min(firstValue, secondValue),
    maxTemperature: Math.max(firstValue, secondValue),
  };
}

function addItem(collection, name, temperatureRange = {}) {
  const items = getItems(collection);
  const normalizedName = String(name || "").trim();
  const duplicate = items.some(
    (item) =>
      item.name.toLocaleLowerCase() === normalizedName.toLocaleLowerCase(),
  );

  if (!normalizedName) throw new Error("Name is required.");
  if (duplicate) throw new Error("Item already exists.");

  return saveItems(collection, [
    ...items,
    {
      id: createId(collection),
      name: normalizedName,
      ...(collection === "grinds"
        ? validateTemperatureRange(
            temperatureRange.minTemperature ?? "",
            temperatureRange.maxTemperature ?? "",
          )
        : {}),
    },
  ]);
}

function updateItem(collection, id, name, temperatureRange = {}) {
  const items = getItems(collection);
  const normalizedName = String(name || "").trim();
  const normalizedId = String(id || "");
  const duplicate = items.some(
    (item) =>
      item.id !== normalizedId &&
      item.name.toLocaleLowerCase() === normalizedName.toLocaleLowerCase(),
  );

  if (!normalizedName) throw new Error("Name is required.");
  if (duplicate) throw new Error("Item already exists.");
  if (!items.some((item) => item.id === normalizedId)) {
    throw new Error("Item does not exist.");
  }

  return saveItems(
    collection,
    items.map((item) =>
      item.id === normalizedId
        ? {
            ...item,
            name: normalizedName,
            ...(collection === "grinds" &&
            (temperatureRange.minTemperature !== undefined ||
              temperatureRange.maxTemperature !== undefined)
              ? {
                  minTemperature: undefined,
                  maxTemperature: undefined,
                  ...validateTemperatureRange(
                    temperatureRange.minTemperature ?? "",
                    temperatureRange.maxTemperature ?? "",
                  ),
                }
              : {}),
          }
        : item,
    ),
  );
}

function removeItem(collection, id) {
  const normalizedId = String(id || "");
  return saveItems(
    collection,
    getItems(collection).filter((item) => item.id !== normalizedId),
  );
}

export function getCustomGrinds() {
  return getItems("grinds");
}

export function getCustomHandStructures() {
  return getItems("handStructures");
}

export function addCustomGrind(name, minTemperature = "", maxTemperature = "") {
  return addItem("grinds", name, { minTemperature, maxTemperature });
}

export function addCustomHandStructure(name) {
  return addItem("handStructures", name);
}

export function updateCustomGrind(id, name, minTemperature, maxTemperature) {
  return updateItem("grinds", id, name, { minTemperature, maxTemperature });
}

export function updateCustomHandStructure(id, name) {
  return updateItem("handStructures", id, name);
}

export function removeCustomGrind(id) {
  return removeItem("grinds", id);
}

export function removeCustomHandStructure(id) {
  return removeItem("handStructures", id);
}

export function getGrindTemperatureRange(name) {
  const normalizedName = String(name || "")
    .trim()
    .toLocaleLowerCase();
  if (!normalizedName) return null;

  const standard = STANDARD_GRINDS.find(
    (grind) => grind.value.toLocaleLowerCase() === normalizedName,
  );
  if (standard) {
    return {
      min: standard.minTemperature,
      max: standard.maxTemperature,
    };
  }

  try {
    const custom = getCustomGrinds().find(
      (grind) => grind.name.toLocaleLowerCase() === normalizedName,
    );
    if (
      Number.isFinite(custom?.minTemperature) &&
      Number.isFinite(custom?.maxTemperature)
    ) {
      return {
        min: custom.minTemperature,
        max: custom.maxTemperature,
      };
    }
  } catch (error) {
    return null;
  }

  return null;
}
