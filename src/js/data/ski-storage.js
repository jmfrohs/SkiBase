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

export const STORAGE_KEY = 'skibase_skis';

/**
 * Retrieves all stored skis from localStorage.
 * @returns {Array<object>}
 */
export function getStoredSkis() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('Fehler beim Lesen aus localStorage:', e);
    return [];
  }
}

/**
 * Saves the given array of skis to localStorage.
 * @param {Array<object>} skis
 */
export function saveSkisToStorage(skis) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(skis));
  } catch (e) {
    console.error('Fehler beim Speichern in localStorage:', e);
  }
}

/**
 * Adds a new ski to localStorage and returns the updated array.
 * @param {object} ski
 * @returns {Array<object>}
 */
export function addSki(ski) {
  const currentSkis = getStoredSkis();
  currentSkis.push(ski);
  saveSkisToStorage(currentSkis);
  return currentSkis;
}

/**
 * Removes a ski by its ID and persists the updated list.
 * @param {string} id
 * @returns {Array<object>} The updated ski list
 */
export function deleteSkiById(id) {
  const currentSkis = getStoredSkis();
  const updatedSkis = currentSkis.filter((ski) => ski.id !== id);
  saveSkisToStorage(updatedSkis);
  return updatedSkis;
}
