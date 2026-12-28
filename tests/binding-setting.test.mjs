import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { formatBindingSetting, initBindingSlider, normalizeBindingSetting, setBindingSlider } from '../src/js/utils/binding-setting.js';
import { getSkiById, STORAGE_KEY, updateSkiWaxStatus, updateSkiWaxHistoryEntry } from '../src/js/data/ski-storage.js';
import { addLogEntry, getLogEntryById, updateLogEntry } from '../src/js/data/logbook-storage.js';

test('accepts all seven positions and preserves zero', () => {
  for (let value = -3; value <= 3; value += 1) {
    assert.equal(normalizeBindingSetting(String(value)), value);
    assert.equal(formatBindingSetting(value), value > 0 ? `+${value}` : String(value));
  }
  for (const value of [null, undefined, '', 4, -4, 1.5, 'invalid']) {
    assert.equal(normalizeBindingSetting(value), null);
  }
});

test('slider output follows input and restored values', () => {
  const slider = { value: '0', addEventListener(type, fn) { this[type] = fn; }, setAttribute(key, value) { this[key] = value; } };
  const output = {};
  globalThis.document = { querySelector: (selector) => selector.includes('slider') ? slider : output };
  initBindingSlider();
  slider.value = '2';
  slider.input();
  assert.equal(output.textContent, '+2');
  assert.equal(slider['aria-valuetext'], '+2');
  setBindingSlider(-3);
  assert.equal(slider.value, '-3');
  assert.equal(output.textContent, '-3');
});

test('wax history and log entries retain binding settings when saved and edited', () => {
  const values = new Map([[STORAGE_KEY, JSON.stringify([{ id: 'ski-1' }])]]);
  globalThis.localStorage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)) };
  const ski = updateSkiWaxStatus('ski-1', { state: 'fresh', bindingSetting: 0 });
  assert.equal(ski.bindingSetting, 0);
  assert.equal(ski.waxHistory[0].bindingSetting, 0);
  updateSkiWaxHistoryEntry('ski-1', ski.waxHistory[0].id, { bindingSetting: -2 });
  assert.equal(getSkiById('ski-1').bindingSetting, -2);
  const entry = addLogEntry({ skiId: 'ski-1', bindingSetting: 3 });
  updateLogEntry(entry.id, { bindingSetting: 1 });
  assert.equal(getLogEntryById(entry.id).bindingSetting, 1);
});

test('both forms expose the seven slider positions', async () => {
  for (const page of ['new-wax-entry.html', 'new-log-entry.html']) {
    const html = await readFile(new URL(`../src/${page}`, import.meta.url), 'utf8');
    assert.match(html, /data-binding-slider type="range" min="-3" max="3" step="1"/);
    assert.match(html, /data-binding-output/);
  }
});
