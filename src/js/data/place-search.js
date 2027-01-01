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

export async function searchPlaces(query, language = "de") {
  return fetchPlaces(query, language, 5);
}

async function fetchPlaces(query, language, count) {
  const searchParams = new URLSearchParams({
    name: query.trim(),
    count: String(count),
    language,
    format: "json",
  });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?${searchParams}`,
      { signal: controller.signal },
    );
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return (Array.isArray(data.results) ? data.results : [])
      .map((place) => {
        const latitude = Number(place.latitude);
        const longitude = Number(place.longitude);
        const label = [place.name, place.admin1, place.country]
          .filter((part, index, parts) => part && parts.indexOf(part) === index)
          .join(", ");
        return {
          display_name: label,
          latitude,
          longitude,
        };
      })
      .filter(
        (place) =>
          place.display_name &&
          Number.isFinite(place.latitude) &&
          Number.isFinite(place.longitude),
      );
  } finally {
    clearTimeout(timeout);
  }
}

function normalizePlaceName(value) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function editDistance(first, second) {
  const rows = Array.from({ length: first.length + 1 }, () =>
    Array(second.length + 1).fill(0),
  );
  for (let i = 0; i <= first.length; i += 1) rows[i][0] = i;
  for (let j = 0; j <= second.length; j += 1) rows[0][j] = j;
  for (let i = 1; i <= first.length; i += 1) {
    for (let j = 1; j <= second.length; j += 1) {
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + (first[i - 1] === second[j - 1] ? 0 : 1),
      );
      if (
        i > 1 &&
        j > 1 &&
        first[i - 1] === second[j - 2] &&
        first[i - 2] === second[j - 1]
      ) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[first.length][second.length];
}

export async function searchSimilarPlaces(
  query,
  language = "de",
  shouldContinue = () => true,
) {
  const name = query.split(",")[0].trim();
  const normalized = normalizePlaceName(name);
  if (normalized.length < 5 || normalized.length > 80) return [];

  const prefixLength = Math.max(3, name.length - 2);
  const prefixes = [name.slice(0, prefixLength), name.slice(0, 3)];
  for (let index = 3; index < Math.min(6, prefixLength + 1); index += 1) {
    prefixes.push(
      (name.slice(0, index) + name.slice(index + 1)).slice(0, prefixLength),
    );
  }
  prefixes.push(
    name[1] + name[0] + name[2],
    name[0] + name[2] + name[1],
    name.slice(1, 4),
    name[0] + name.slice(2, 4),
    name.slice(0, 2) + name[3],
  );
  const maxDistance = normalized.length >= 6 ? 2 : 1;
  const ranked = [];
  const seen = new Set();
  const uniquePrefixes = [...new Set(prefixes)];
  const searched = new Set();
  function collect(places) {
    for (const place of places) {
      const key = `${place.display_name}|${place.latitude}|${place.longitude}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const candidate = normalizePlaceName(place.display_name.split(",")[0]);
      if (Math.abs(candidate.length - normalized.length) > maxDistance)
        continue;
      const distance = editDistance(normalized, candidate);
      if (distance > 0 && distance <= maxDistance)
        ranked.push({ place, distance });
    }
  }
  for (let index = 0; index < uniquePrefixes.length; index += 1) {
    if (!shouldContinue()) return [];
    const prefix = uniquePrefixes[index];
    searched.add(prefix.toLowerCase());
    const places = await fetchPlaces(prefix, language, 100);
    if (!shouldContinue()) return [];
    collect(places);
    if (index >= 1 && ranked.some(({ distance }) => distance === 1)) break;
  }
  ranked.sort((a, b) => a.distance - b.distance);
  if (ranked[0]?.distance === 1) {
    const bestName = ranked[0].place.display_name.split(",")[0];
    if (!searched.has(bestName.toLowerCase())) {
      if (!shouldContinue()) return [];
      const places = await fetchPlaces(bestName, language, 100);
      if (!shouldContinue()) return [];
      collect(places);
      ranked.sort((a, b) => a.distance - b.distance);
    }
  }
  return ranked.slice(0, 5).map(({ place }) => place);
}
