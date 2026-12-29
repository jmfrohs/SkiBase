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
 * Normalizes a string for case-insensitive, diacritic-insensitive search matching.
 * @param {string} value
 * @returns {string}
 */
export function normalizeSearchText(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Computes Damerau-Levenshtein edit distance (supports adjacent transpositions).
 * @param {string} first
 * @param {string} second
 * @returns {number}
 */
export function damerauLevenshtein(first, second) {
  const a = String(first || '');
  const b = String(second || '');
  const lenA = a.length;
  const lenB = b.length;

  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;

  const dp = Array.from({ length: lenA + 1 }, () => Array(lenB + 1).fill(0));
  for (let i = 0; i <= lenA; i += 1) dp[i][0] = i;
  for (let j = 0; j <= lenB; j += 1) dp[0][j] = j;

  for (let i = 1; i <= lenA; i += 1) {
    for (let j = 1; j <= lenB; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let dist = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        dist = Math.min(dist, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = dist;
    }
  }

  return dp[lenA][lenB];
}

/**
 * Computes Dice bigram similarity in [0, 1].
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
function bigramSimilarity(a, b) {
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
  const map = new Map();
  for (let i = 0; i < a.length - 1; i += 1) {
    const bg = a.slice(i, i + 2);
    map.set(bg, (map.get(bg) || 0) + 1);
  }
  let intersection = 0;
  for (let i = 0; i < b.length - 1; i += 1) {
    const bg = b.slice(i, i + 2);
    const count = map.get(bg) || 0;
    if (count > 0) {
      map.set(bg, count - 1);
      intersection += 1;
    }
  }
  return (2 * intersection) / (a.length - 1 + (b.length - 1));
}

function getMaxAllowedDistance(len) {
  if (len <= 2) return 0;
  if (len <= 4) return 1;
  if (len <= 8) return 2;
  return Math.min(4, Math.floor(len * 0.35));
}

/**
 * Scores a candidate text against a search query.
 * Returns null if not a match; otherwise { score, isFuzzy }.
 * @param {string} query
 * @param {string} candidateText
 * @returns {{ score: number, isFuzzy: boolean } | null}
 */
export function scoreSearchCandidate(query, candidateText) {
  const normQuery = normalizeSearchText(query);
  const normTarget = normalizeSearchText(candidateText);
  if (!normQuery || !normTarget) return null;

  if (normTarget === normQuery) {
    return { score: 1000, isFuzzy: false };
  }

  if (normTarget.startsWith(normQuery)) {
    return {
      score: 920 - Math.min(40, normTarget.length - normQuery.length),
      isFuzzy: false,
    };
  }

  const targetWords = normTarget.split(/[\s\-_/,]+/).filter(Boolean);
  for (const word of targetWords) {
    if (word.startsWith(normQuery)) {
      return {
        score: 840 - Math.min(30, word.length - normQuery.length),
        isFuzzy: false,
      };
    }
  }

  const subIndex = normTarget.indexOf(normQuery);
  if (subIndex !== -1) {
    return {
      score: 750 - Math.min(40, subIndex * 2),
      isFuzzy: false,
    };
  }

  const queryTokens = normQuery.split(' ').filter(Boolean);
  if (queryTokens.length > 1) {
    const allTokensMatch = queryTokens.every((tok) => normTarget.includes(tok));
    if (allTokensMatch) {
      return { score: 710, isFuzzy: false };
    }
  }

  // Fuzzy matching for typos / misspellings
  const maxDist = getMaxAllowedDistance(normQuery.length);
  if (maxDist === 0) return null;

  let bestFuzzyScore = null;

  const evaluateFuzzy = (targetPart) => {
    if (!targetPart) return;
    // Compare full targetPart and also prefix of targetPart matching query length
    const variants = [targetPart];
    if (targetPart.length > normQuery.length + 1) {
      variants.push(targetPart.slice(0, normQuery.length));
      variants.push(targetPart.slice(0, normQuery.length + 1));
    }
    for (const variant of variants) {
      if (Math.abs(variant.length - normQuery.length) > maxDist + 1) continue;
      const dist = damerauLevenshtein(normQuery, variant);
      if (dist <= maxDist) {
        const sim = bigramSimilarity(normQuery, variant);
        const lenDiff = Math.abs(targetPart.length - normQuery.length);
        const score = 500 - dist * 110 - lenDiff * 3 + Math.round(sim * 60);
        if (bestFuzzyScore === null || score > bestFuzzyScore) {
          bestFuzzyScore = score;
        }
      }
    }
  };

  evaluateFuzzy(normTarget);
  for (const word of targetWords) {
    if (word.length >= 2) {
      evaluateFuzzy(word);
    }
  }

  // Also handle multi-token queries where individual tokens have typos
  if (queryTokens.length > 1 && targetWords.length > 0) {
    let totalDist = 0;
    let matchedAll = true;
    for (const qTok of queryTokens) {
      const tokMaxDist = getMaxAllowedDistance(qTok.length);
      let minTokDist = Infinity;
      for (const tWord of targetWords) {
        if (tWord.includes(qTok)) {
          minTokDist = 0;
          break;
        }
        const d = damerauLevenshtein(qTok, tWord);
        if (d < minTokDist) minTokDist = d;
      }
      if (minTokDist > Math.max(1, tokMaxDist)) {
        matchedAll = false;
        break;
      }
      totalDist += minTokDist;
    }
    if (matchedAll) {
      const multiScore = 480 - totalDist * 90;
      if (bestFuzzyScore === null || multiScore > bestFuzzyScore) {
        bestFuzzyScore = multiScore;
      }
    }
  }

  if (bestFuzzyScore !== null && bestFuzzyScore > 150) {
    return { score: bestFuzzyScore, isFuzzy: true };
  }

  return null;
}

/**
 * Ranks and deduplicates suggestion candidates for a query.
 * @param {Array<{ value: string, label?: string, category?: string, icon?: string, priority?: number }>} candidates
 * @param {string} query
 * @param {{ limit?: number }} [options]
 * @returns {{ items: Array<{ value: string, label: string, category: string, icon: string, score: number, isFuzzy: boolean }>, hasOnlyFuzzy: boolean }}
 */
export function rankSearchSuggestions(candidates, query, options = {}) {
  const limit = Number.isFinite(options.limit) ? options.limit : 7;
  const normQuery = normalizeSearchText(query);
  if (!normQuery || !Array.isArray(candidates) || candidates.length === 0) {
    return { items: [], hasOnlyFuzzy: false };
  }

  const bestByValue = new Map();

  for (const candidate of candidates) {
    const rawValue = String(candidate?.value || '').trim();
    if (!rawValue) continue;

    const normVal = normalizeSearchText(rawValue);
    if (!normVal) continue;

    const match = scoreSearchCandidate(normQuery, rawValue);
    if (!match) continue;

    const priorityBoost = Number(candidate.priority || 0);
    const totalScore = match.score + priorityBoost;

    const existing = bestByValue.get(normVal);
    if (!existing || totalScore > existing.score) {
      bestByValue.set(normVal, {
        value: rawValue,
        label: String(candidate.label || rawValue),
        category: String(candidate.category || ''),
        icon: String(candidate.icon || 'search'),
        score: totalScore,
        isFuzzy: match.isFuzzy,
      });
    }
  }

  const ranked = Array.from(bestByValue.values()).sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.label.localeCompare(b.label, 'de', { sensitivity: 'base' });
  });

  const hasExactOrSubstring = ranked.some((item) => !item.isFuzzy);
  const filtered = hasExactOrSubstring
    ? ranked.filter((item) => !item.isFuzzy || item.score >= 380)
    : ranked;

  const items = filtered.slice(0, limit);
  const hasOnlyFuzzy = items.length > 0 && items.every((item) => item.isFuzzy);

  return { items, hasOnlyFuzzy };
}

/**
 * Builds deduplicated search suggestion candidates from stored skis.
 * @param {Array<object>} skis
 * @param {{
 *   resolveBrand?: (ski: object) => string,
 *   translateCategory?: (type: string) => string,
 *   labels?: Record<string, string>
 * }} [helpers]
 * @returns {Array<{ value: string, label: string, category: string, icon: string, priority: number }>}
 */
export function buildSkiSearchCandidates(skis, helpers = {}) {
  if (!Array.isArray(skis)) return [];
  const {
    resolveBrand = (s) => s.brand || '',
    translateCategory = (type) => type || '',
    labels = {},
  } = helpers;

  const candidates = [];
  const push = (value, category, icon, priority = 0) => {
    const clean = String(value || '').trim();
    if (!clean) return;
    candidates.push({ value: clean, label: clean, category, icon, priority });
  };

  for (const ski of skis) {
    if (!ski || typeof ski !== 'object') continue;
    push(ski.name, labels.ski || 'Ski', 'downhill_skiing', 20);
    push(resolveBrand(ski), labels.brand || 'Marke', 'sell', 15);
    push(ski.model, labels.model || 'Modell', 'straighten', 12);
    push(ski.grind, labels.grind || 'Schliff', 'texture', 10);
    push(ski.wax, labels.wax || 'Wachs', 'water_drop', 8);
    push(
      ski.athleteName || ski.athlete,
      labels.athlete || 'Athlet',
      'person',
      6
    );
    if (ski.type) {
      push(
        translateCategory(ski.type),
        labels.category || 'Kategorie',
        'category',
        4
      );
    }
    if (Array.isArray(ski.tags)) {
      for (const tag of ski.tags) {
        push(tag, labels.tag || 'Tag', 'label', 4);
      }
    }
  }

  return candidates;
}

/**
 * Builds deduplicated search suggestion candidates from logbook entries.
 * @param {Array<object>} entries
 * @param {{
 *   translateSnowType?: (snow: string) => string,
 *   translateTrackCondition?: (track: string) => string,
 *   translatePrecipitation?: (precip: string) => string,
 *   translateSessionType?: (session: string) => string,
 *   labels?: Record<string, string>
 * }} [helpers]
 * @returns {Array<{ value: string, label: string, category: string, icon: string, priority: number }>}
 */
export function buildLogbookSearchCandidates(entries, helpers = {}) {
  if (!Array.isArray(entries)) return [];
  const {
    translateSnowType = (s) => s || '',
    translateTrackCondition = (s) => s || '',
    translatePrecipitation = (s) => s || '',
    translateSessionType = (s) => s || '',
    labels = {},
  } = helpers;

  const candidates = [];
  const push = (value, category, icon, priority = 0) => {
    const clean = String(value || '').trim();
    if (!clean) return;
    candidates.push({ value: clean, label: clean, category, icon, priority });
  };

  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;
    push(entry.location, labels.location || 'Ort', 'location_on', 20);
    push(entry.skiName, labels.ski || 'Ski', 'downhill_skiing', 16);
    push(entry.skiBrand, labels.brand || 'Marke', 'sell', 12);
    push(entry.skiModel, labels.model || 'Modell', 'straighten', 10);
    push(entry.wax?.glideWaxLabel, labels.wax || 'Wachs', 'water_drop', 14);
    push(entry.wax?.gripWaxLabel, labels.wax || 'Wachs', 'water_drop', 12);
    push(entry.athleteName, labels.athlete || 'Athlet', 'person', 8);

    if (Array.isArray(entry.conditions?.snowTypes)) {
      for (const st of entry.conditions.snowTypes) {
        push(translateSnowType(st), labels.snow || 'Schnee', 'ac_unit', 8);
      }
    }
    if (entry.conditions?.trackCondition) {
      push(
        translateTrackCondition(entry.conditions.trackCondition),
        labels.conditions || 'Bedingungen',
        'terrain',
        6
      );
    }
    if (entry.conditions?.precipitation) {
      push(
        translatePrecipitation(entry.conditions.precipitation),
        labels.conditions || 'Bedingungen',
        'weather_snowy',
        6
      );
    }
    if (entry.sessionType) {
      push(
        translateSessionType(entry.sessionType),
        labels.session || 'Einsatzart',
        'event',
        4
      );
    }
  }

  return candidates;
}
