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

import { getStoredSkis } from './ski-storage.js';

const STORAGE_KEY = 'skibase_custom_ski_catalog';

function normalizeEntry(entry) {
  const brand = typeof entry?.brand === 'string' ? entry.brand.trim() : '';
  const model = typeof entry?.model === 'string' ? entry.model.trim() : '';
  const type = typeof entry?.type === 'string' ? entry.type.trim() : '';
  return brand && model && type ? { brand, model, type } : null;
}

function mergeEntries(entries) {
  const result = [];
  const seen = new Set();
  entries.forEach((item) => {
    const entry = normalizeEntry(item);
    if (!entry) return;
    const key = JSON.stringify([
      entry.brand.toLocaleLowerCase(),
      entry.model.toLocaleLowerCase(),
      entry.type,
    ]);
    if (seen.has(key)) return;
    seen.add(key);
    result.push(entry);
  });
  return result;
}

function readCatalog() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  const entries = JSON.parse(raw);
  if (!Array.isArray(entries)) throw new Error('Invalid ski catalog');
  return entries;
}

export function getSkiCatalog() {
  return mergeEntries([...readCatalog(), ...getStoredSkis()]);
}

export function rememberSkiCatalogEntry(brand, model, type) {
  const entry = normalizeEntry({ brand, model, type });
  if (!entry) throw new Error('Brand, model and category are required');
  const entries = mergeEntries([...readCatalog(), ...getStoredSkis(), entry]);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  return entries;
}
