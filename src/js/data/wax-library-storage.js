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

import { WAX_CATALOG } from "./wax-catalog.js";

const STORAGE_KEY = "skibase_owned_waxes";
const STORAGE_VERSION_KEY = "skibase_owned_waxes_version";
const STORAGE_VERSION = "2";
const VALID_IDS = new Set(WAX_CATALOG.map((wax) => wax.id));

/** Returns the selected IDs. An empty collection means no wax is available yet. */
export function getOwnedWaxIds() {
  try {
    if (localStorage.getItem(STORAGE_VERSION_KEY) !== STORAGE_VERSION) {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.setItem(STORAGE_VERSION_KEY, STORAGE_VERSION);
      return [];
    }

    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === null) return [];
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((id) => VALID_IDS.has(id)))];
  } catch {
    return [];
  }
}

export function saveOwnedWaxIds(ids) {
  const validIds = [
    ...new Set(
      (Array.isArray(ids) ? ids : []).filter((id) => VALID_IDS.has(id)),
    ),
  ];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(validIds));
  return validIds;
}

/** Clear the selection so the user can start choosing their waxes again. */
export function resetOwnedWaxIds() {
  localStorage.removeItem(STORAGE_KEY);
}
