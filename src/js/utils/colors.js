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

/**
 * Standard preset colors available for ski cards.
 */
export const presetColors = [
  { value: '', hex: '#1a2026', label: 'Standard', labelKey: 'color.default' },
  { value: '#3b82f6', hex: '#3b82f6', label: 'Blau', labelKey: 'color.blue' },
  { value: '#22c55e', hex: '#22c55e', label: 'Grün', labelKey: 'color.green' },
  { value: '#eab308', hex: '#eab308', label: 'Gelb', labelKey: 'color.yellow' },
  { value: '#ef4444', hex: '#ef4444', label: 'Rot', labelKey: 'color.red' },
  {
    value: '#a855f7',
    hex: '#a855f7',
    label: 'Violett',
    labelKey: 'color.purple',
  },
];

/**
 * Normalizes a raw string to a valid 6-character lowercase hex code (e.g. #3b82f6), or null if invalid.
 * @param {string|null|undefined} raw
 * @returns {string|null}
 */
export function normalizeHexColor(raw) {
  if (!raw) return null;
  let cleaned = String(raw).trim();
  if (!cleaned.startsWith('#')) cleaned = '#' + cleaned;
  if (/^#[0-9a-fA-F]{3}$/.test(cleaned)) {
    cleaned =
      '#' +
      cleaned[1] +
      cleaned[1] +
      cleaned[2] +
      cleaned[2] +
      cleaned[3] +
      cleaned[3];
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  return cleaned.toLowerCase();
}

/**
 * Determines whether a hex color is perceived as light (luminance > 175) to choose suitable foreground text.
 * @param {string} hex
 * @returns {boolean}
 */
export function isLightHex(hex) {
  const norm = normalizeHexColor(hex);
  if (!norm) return false;
  const r = parseInt(norm.slice(1, 3), 16);
  const g = parseInt(norm.slice(3, 5), 16);
  const b = parseInt(norm.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 175;
}
