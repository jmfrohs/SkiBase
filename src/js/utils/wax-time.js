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

import { getLanguage, t } from '../lang/lang.js';

/**
 * Formats an ISO date string into a localized date + time string (e.g. "28.11.2026, 14:30").
 * @param {string|null|undefined} isoString
 * @param {'de'|'en'} [langOverride]
 * @returns {string}
 */
export function formatWaxDateTime(isoString, langOverride) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  const lang = langOverride || getLanguage();
  const locale = lang === 'en' ? 'en-US' : 'de-DE';

  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * Formats an ISO date string into a compact date string (e.g. "28.11.2026").
 * @param {string|null|undefined} isoString
 * @param {'de'|'en'} [langOverride]
 * @returns {string}
 */
export function formatWaxShortDate(isoString, langOverride) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  const lang = langOverride || getLanguage();
  const locale = lang === 'en' ? 'en-US' : 'de-DE';

  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

/**
 * Computes a human-readable relative duration since `isoString` (e.g. "vor 3 Tagen").
 * @param {string|null|undefined} isoString
 * @param {Date} [now=new Date()]
 * @param {'de'|'en'} [langOverride]
 * @returns {string}
 */
export function formatRelativeWaxAge(isoString, now = new Date(), langOverride) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = now.getTime() - date.getTime();
  if (diffMs < 60 * 1000) {
    return t('waxTime.justNow', {}, langOverride);
  }

  const totalMinutes = Math.floor(diffMs / (60 * 1000));
  if (totalMinutes < 60) {
    return t('waxTime.minutesAgo', { count: totalMinutes }, langOverride);
  }

  const totalHours = Math.floor(totalMinutes / 60);
  if (totalHours < 24) {
    if (totalHours === 1) {
      return t('waxTime.oneHourAgo', {}, langOverride);
    }
    return t('waxTime.hoursAgo', { count: totalHours }, langOverride);
  }

  const totalDays = Math.floor(totalHours / 24);
  if (totalDays === 1) {
    return t('waxTime.oneDayAgo', {}, langOverride);
  }

  if (totalDays < 60) {
    return t('waxTime.daysAgo', { count: totalDays }, langOverride);
  }

  if (totalDays < 365) {
    const months = Math.floor(totalDays / 30);
    return t(
      'waxTime.monthsAgo',
      { months, days: totalDays },
      langOverride
    );
  }

  const years = Math.floor(totalDays / 365);
  return t('waxTime.yearsAgo', { years, days: totalDays }, langOverride);
}

/**
 * Formats a Date object as `YYYY-MM-DDTHH:mm` in local time for `<input type="datetime-local">`.
 * @param {Date} [date=new Date()]
 * @returns {string}
 */
export function toLocalDatetimeInputValue(date = new Date()) {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/**
 * Parses a `datetime-local` input string into an ISO 8601 string, falling back to now.
 * @param {string|null|undefined} rawValue
 * @returns {string}
 */
export function parseDatetimeInputToIso(rawValue) {
  if (!rawValue || typeof rawValue !== 'string') {
    return new Date().toISOString();
  }
  const parsed = new Date(rawValue);
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toISOString();
  }
  return parsed.toISOString();
}
