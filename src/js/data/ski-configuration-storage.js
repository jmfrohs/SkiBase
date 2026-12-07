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

export const STANDARD_GRINDS = [
  { value: "C1-1", i18nKey: "grind.c1_1" },
  { value: "UN1", i18nKey: "grind.un1" },
  { value: "K2", i18nKey: "grind.k2" },
  { value: "AM6", i18nKey: "grind.am6" },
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
    result.push({ id, name });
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

function addItem(collection, name) {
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
    { id: createId(collection), name: normalizedName },
  ]);
}

function updateItem(collection, id, name) {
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
      item.id === normalizedId ? { ...item, name: normalizedName } : item,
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

export function addCustomGrind(name) {
  return addItem("grinds", name);
}

export function addCustomHandStructure(name) {
  return addItem("handStructures", name);
}

export function updateCustomGrind(id, name) {
  return updateItem("grinds", id, name);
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
