import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('loads weather while searching for trails and falls back after an invalid response', async () => {
  const html = await readFile(new URL('../src/wax-suggestions.html', import.meta.url), 'utf8');
  const elements = new Map(
    [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => [
      match[1],
      {
        value: '',
        textContent: '',
        innerHTML: '',
        listeners: {},
        classList: { add() {}, remove() {} },
        addEventListener(type, listener) {
          this.listeners[type] = listener;
        },
        querySelectorAll() {
          return [];
        },
      },
    ])
  );
  const documentListeners = {};
  const mapListeners = {};
  const requests = [];
  let releaseTrailSearch;
  const trailSearch = new Promise((resolve) => {
    releaseTrailSearch = resolve;
  });
  const map = {
    setView() {
      return this;
    },
    on(type, listener) {
      mapListeners[type] = listener;
      return this;
    },
    fitBounds() {
      return this;
    },
  };
  const layer = () => ({
    addTo() {
      return this;
    },
    bindPopup() {
      return this;
    },
    bindTooltip() {
      return this;
    },
    on() {
      return this;
    },
    clearLayers() {},
    getBounds() {
      return { isValid: () => true, pad() { return this; } };
    },
  });

  globalThis.document = {
    readyState: 'loading',
    documentElement: { lang: 'de' },
    getElementById: (id) => elements.get(id) || null,
    querySelectorAll: () => [],
    addEventListener(type, listener) {
      (documentListeners[type] ||= []).push(listener);
    },
  };
  globalThis.window = {
    setTimeout,
    clearTimeout,
    addEventListener() {},
    L: {
      map: () => map,
      tileLayer: layer,
      featureGroup: layer,
      marker: layer,
      polyline: layer,
    },
  };
  globalThis.localStorage = { getItem: () => null };
  globalThis.fetch = async (url) => {
    requests.push(String(url));
    if (String(url).includes('ovp.dresel.systems')) {
      await trailSearch;
      return {
        ok: true,
        headers: new Headers({ 'Content-Type': 'application/json' }),
        json: async () => ({ remark: 'query timed out', elements: [] }),
      };
    }
    return {
      ok: true,
      headers: new Headers({ 'Content-Type': 'application/json' }),
      json: async () =>
        String(url).includes('overpass.private.coffee')
          ? {
              osm3s: { timestamp_osm_base: '2026-01-01T09:00:00Z' },
              elements: [{
                type: 'way',
                id: 1,
                tags: { name: 'Testloipe' },
                geometry: [{ lat: 50.7, lon: 10.7 }, { lat: 50.71, lon: 10.71 }],
              }],
            }
          : {
              current: { temperature_2m: -3, time: '2026-01-01T10:00' },
              hourly: { time: ['2026-01-01T10:00'] },
            },
    };
  };

  await import('../src/js/wax-suggestions.js');
  for (const listener of documentListeners.DOMContentLoaded) listener();

  elements.get('manualSnowTemperature').value = '-6';
  elements.get('manualSnowTemperature').listeners.input();
  assert.match(elements.get('recommendationBasis').textContent, /-6 °C/);
  assert.match(elements.get('recommendationList').innerHTML, /Swix|Toko/);

  mapListeners.click({ latlng: { lat: 50.7, lng: 10.7 } });
  for (let attempt = 0; attempt < 10 && !elements.get('weatherUpdatedAt').textContent; attempt += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
  assert.match(elements.get('weatherUpdatedAt').textContent, /Kartenpunkt/);
  assert.ok(requests.some((url) => url.includes('ovp.dresel.systems')));
  assert.ok(!requests.some((url) => url.includes('overpass.private.coffee')));

  releaseTrailSearch();
  for (let attempt = 0; attempt < 10 && !elements.get('weatherUpdatedAt').textContent.includes('Testloipe'); attempt += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
  assert.ok(requests.some((url) => url.includes('overpass.private.coffee')));
  assert.match(elements.get('trailList').innerHTML, /Testloipe/);
  assert.match(elements.get('weatherUpdatedAt').textContent, /Testloipe/);
  assert.match(elements.get('locationStatus').textContent, /2026-01-01T09:00:00Z/);
});
