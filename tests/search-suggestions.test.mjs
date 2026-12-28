import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  normalizeSearchText,
  damerauLevenshtein,
  scoreSearchCandidate,
  rankSearchSuggestions,
  buildSkiSearchCandidates,
  buildLogbookSearchCandidates,
} from '../src/js/utils/search-suggestions.js';

test('normalizeSearchText handles umlauts, eszett, accents, and whitespace', () => {
  assert.equal(normalizeSearchText('  Größe   Ötztal  '), 'grosse otztal');
  assert.equal(normalizeSearchText('Kästle RX10'), 'kastle rx10');
});

test('damerauLevenshtein counts transpositions as single edit', () => {
  assert.equal(damerauLevenshtein('fischer', 'fihscer'), 2);
  assert.equal(damerauLevenshtein('swix', 'swxi'), 1);
  assert.equal(damerauLevenshtein('oberhof', 'oberhoff'), 1);
});

test('rankSearchSuggestions prioritizes exact and prefix matches over substring and fuzzy matches', () => {
  const candidates = [
    { value: 'Salomon S/Lab Carbon', category: 'Ski' },
    { value: 'Fischer Speedmax 3D', category: 'Ski' },
    { value: 'Fischer', category: 'Marke' },
    { value: 'Speedmax', category: 'Modell' },
  ];

  const exact = rankSearchSuggestions(candidates, 'fisch');
  assert.equal(exact.hasOnlyFuzzy, false);
  assert.equal(exact.items[0].value, 'Fischer');
  assert.equal(exact.items[1].value, 'Fischer Speedmax 3D');
});

test('rankSearchSuggestions finds best fuzzy matches for misspelled queries', () => {
  const candidates = [
    { value: 'Fischer', category: 'Marke' },
    { value: 'Salomon', category: 'Marke' },
    { value: 'Oberhof', category: 'Ort' },
    { value: 'Ruhpolding', category: 'Ort' },
    { value: 'Swix PS6', category: 'Wachs' },
  ];

  const typoBrand = rankSearchSuggestions(candidates, 'Fiscer');
  assert.equal(typoBrand.hasOnlyFuzzy, true);
  assert.equal(typoBrand.items[0].value, 'Fischer');

  const typoPlace = rankSearchSuggestions(candidates, 'Oberhoff');
  assert.equal(typoPlace.hasOnlyFuzzy, true);
  assert.equal(typoPlace.items[0].value, 'Oberhof');

  const transposed = rankSearchSuggestions(candidates, 'Swxi');
  assert.equal(transposed.hasOnlyFuzzy, true);
  assert.equal(transposed.items[0].value, 'Swix PS6');
});

test('rankSearchSuggestions deduplicates candidates by normalized value', () => {
  const candidates = [
    { value: 'Fischer', category: 'Marke', priority: 15 },
    { value: 'fischer', category: 'Ski', priority: 5 },
  ];
  const res = rankSearchSuggestions(candidates, 'fischer');
  assert.equal(res.items.length, 1);
  assert.equal(res.items[0].category, 'Marke');
});

test('scoreSearchCandidate returns null for unrelated short queries', () => {
  assert.equal(scoreSearchCandidate('xy', 'Fischer'), null);
  assert.equal(scoreSearchCandidate('zzzzzz', 'Oberhof'), null);
});

test('buildSkiSearchCandidates and buildLogbookSearchCandidates extract searchable fields', () => {
  const skiCandidates = buildSkiSearchCandidates([
    {
      name: 'Wettkampf 1',
      brand: 'Fischer',
      model: 'Speedmax 3D',
      grind: 'TZ1',
      wax: 'Swix PS6',
      athleteName: 'Max',
      type: 'skating',
    },
  ]);
  const skiValues = skiCandidates.map((c) => c.value);
  assert.ok(skiValues.includes('Wettkampf 1'));
  assert.ok(skiValues.includes('Fischer'));
  assert.ok(skiValues.includes('TZ1'));
  assert.ok(skiValues.includes('Swix PS6'));

  const logCandidates = buildLogbookSearchCandidates([
    {
      location: 'Seefeld',
      skiName: 'Wettkampf 1',
      wax: { glideWaxLabel: 'Toko HF Red', gripWaxLabel: 'Rode Multigrade' },
      conditions: { snowTypes: ['fresh'], trackCondition: 'firm' },
      sessionType: 'race',
    },
  ]);
  const logValues = logCandidates.map((c) => c.value);
  assert.ok(logValues.includes('Seefeld'));
  assert.ok(logValues.includes('Toko HF Red'));
  assert.ok(logValues.includes('Rode Multigrade'));
});

test('index.html and logbook.html include searchSuggestions container', () => {
  const indexHtml = fs.readFileSync(
    path.resolve('src/index.html'),
    'utf8'
  );
  const logbookHtml = fs.readFileSync(
    path.resolve('src/logbook.html'),
    'utf8'
  );
  assert.match(indexHtml, /id="searchSuggestions"/);
  assert.match(logbookHtml, /id="searchSuggestions"/);
});
