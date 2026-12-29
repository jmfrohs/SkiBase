import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { getLatestLogWax, setQuickWaxOptions } from '../src/js/components/log-wax-picker.js';

test('finds the last entered wax independently for each ski and wax type', () => {
  const entries = [
    { skiId: 'a', wax: { glideWaxId: 'swix-ps6', gripWaxId: 'swix-v30' } },
    { skiId: 'b', wax: { glideWaxId: 'swix-ps8' } },
    { skiId: 'a', wax: { glideWaxLabel: 'Custom glide' } },
    { skiId: 'a', wax: { glideWaxLabel: '—', gripWaxLabel: '' } },
  ];
  assert.deepEqual(getLatestLogWax(entries, 'a', 'glide'), { id: null, label: 'Custom glide' });
  assert.deepEqual(getLatestLogWax(entries, 'a', 'grip'), { id: 'swix-v30', label: '' });
  assert.equal(getLatestLogWax(entries, 'missing', 'glide'), null);
});

test('quick selection contains the recent wax and a custom option', () => {
  globalThis.document = { createElement: () => ({ value: '', textContent: '' }) };
  const select = { innerHTML: '', options: [], appendChild(option) { this.options.push(option); } };
  setQuickWaxOptions(select, ['grip', 'klister'], { id: 'swix-v30' }, 'logbook.gripWaxSelectPlaceholder', 'logbook.customGripWaxOption');
  assert.equal(select.options[0].value, 'swix-v30');
  assert.match(select.options[0].textContent, /Swix V30/);
  assert.equal(select.options[1].value, '__custom__');
});

test('both wax types have expandable search panels', async () => {
  const html = await readFile(new URL('../src/new-log-entry.html', import.meta.url), 'utf8');
  for (const kind of ['glide', 'grip']) {
    assert.match(html, new RegExp(`<details id="${kind}WaxSearchPanel"[\\s\\S]*?id="${kind}WaxSearchPicker"`));
  }
});
