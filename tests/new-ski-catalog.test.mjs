import assert from 'node:assert/strict';
import test from 'node:test';
import { createSkiCard } from '../src/js/components/ski-card.js';
import { getWaxStateVisuals } from '../src/js/components/wax-ski-card.js';
import { initNewSkiPage } from '../src/js/pages/new-ski.js';
import { renderSkiDetail } from '../src/js/pages/ski-detail.js';

class FakeOption {
  constructor(text, value) {
    this.text = text;
    this.value = value;
    this.dataset = {};
  }
}

class FakeElement {
  constructor(options = []) {
    this.options = options;
    this._value = options[0]?.value || '';
    this.listeners = {};
    this.dataset = {};
    const classes = new Set();
    this.classList = {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name),
      toggle: (name, force) => {
        const enabled = force ?? !classes.has(name);
        if (enabled) classes.add(name);
        else classes.delete(name);
        return enabled;
      },
    };
  }

  get value() {
    return this._value;
  }

  set value(value) {
    this._value = String(value);
  }

  get selectedOptions() {
    const option = this.options.find((item) => item.value === this.value);
    return option ? [option] : [];
  }

  set innerHTML(html) {
    this.options = [...html.matchAll(/<option\b([^>]*)>(.*?)<\/option>/gs)].map(
      ([, attributes, text]) => {
        const decode = (value) => value
          .replaceAll('&quot;', '"')
          .replaceAll('&#39;', "'")
          .replaceAll('&lt;', '<')
          .replaceAll('&gt;', '>')
          .replaceAll('&amp;', '&');
        const value = attributes.match(/\bvalue="([^"]*)"/)?.[1] || '';
        const option = new FakeOption(decode(text), decode(value));
        const modelName = attributes.match(/\bdata-model-name="([^"]*)"/)?.[1];
        if (modelName !== undefined) option.dataset.modelName = decode(modelName);
        return option;
      }
    );
    this._value = this.options[0]?.value || '';
  }

  add(option, before) {
    const index = this.options.indexOf(before);
    this.options.splice(index < 0 ? this.options.length : index, 0, option);
  }

  addEventListener(type, callback) {
    (this.listeners[type] ||= []).push(callback);
  }

  dispatch(type) {
    for (const callback of this.listeners[type] || []) {
      callback({ target: this, preventDefault() {} });
    }
  }

  setAttribute() {}
  removeAttribute() {}
  focus() {}
}

function setup(storage, search = '') {
  const elements = new Map();
  for (const id of [
    'newSkiForm', 'customBrandInput', 'customBrandContainer', 'customModelInput',
    'customModelContainer', 'modelHint', 'skiGrind', 'skiBaseNumber',
    'skiConstruction', 'skiYear', 'skiColor', 'newSkiHeaderSaveBtn',
  ]) elements.set(id, new FakeElement());
  elements.get('newSkiHeaderSaveBtn').classList.add('hidden');
  elements.set('skiBrand', new FakeElement([
    new FakeOption('', ''), new FakeOption('Fischer', 'Fischer'),
    new FakeOption('Andere', 'Sonstige'),
  ]));
  elements.set('skiType', new FakeElement([
    new FakeOption('', ''), new FakeOption('Skating', 'skating'),
    new FakeOption('Klassisch', 'classic'),
  ]));
  elements.set('skiPurpose', new FakeElement([
    new FakeOption('Auswählen...', ''), new FakeOption('Trainingsski', 'training'),
    new FakeOption('Wettkampfski', 'race'),
  ]));
  elements.set('skiModelSelect', new FakeElement());

  globalThis.Option = FakeOption;
  globalThis.document = { getElementById: (id) => elements.get(id) || null };
  globalThis.window = {
    location: { search, href: '' },
    addEventListener() {},
    setTimeout,
  };
  globalThis.localStorage = storage;
  const alerts = [];
  globalThis.alert = (message) => alerts.push(message);
  initNewSkiPage();
  return { elements, alerts };
}

function makeStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
}

function choose(element, value) {
  element.value = value;
  element.dispatch('change');
}

test('custom brands and models remain available by brand and category after deletion', async () => {
  const storage = makeStorage();
  let { elements } = setup(storage);
  choose(elements.get('skiBrand'), 'Sonstige');
  elements.get('customBrandInput').value = ' Eigene Marke ';
  choose(elements.get('skiType'), 'skating');
  elements.get('customModelInput').value = ' Eigenes Modell ';
  elements.get('skiGrind').value = 'UN1';
  elements.get('newSkiForm').dispatch('submit');

  await new Promise((resolve) => setImmediate(resolve));
  const saved = JSON.parse(storage.getItem('skibase_skis'));
  assert.equal(window.location.href, `ski-detail.html?skiId=${saved[0].id}`);
  assert.equal(saved[0].brand, 'Eigene Marke');
  assert.equal(saved[0].model, 'Eigenes Modell');
  storage.removeItem('skibase_skis');

  ({ elements } = setup(storage));
  const brand = elements.get('skiBrand').options.find(
    (option) => option.dataset.brandName === 'Eigene Marke'
  );
  assert.ok(brand);
  choose(elements.get('skiBrand'), brand.value);
  choose(elements.get('skiType'), 'classic');
  assert.equal(elements.get('skiModelSelect').options.some(
    (option) => option.dataset.modelName === 'Eigenes Modell'
  ), false);
  choose(elements.get('skiType'), 'skating');
  const model = elements.get('skiModelSelect').options.find(
    (option) => option.dataset.modelName === 'Eigenes Modell'
  );
  assert.ok(model);
  choose(elements.get('skiModelSelect'), model.value);
  elements.get('newSkiForm').dispatch('submit');
  assert.equal(JSON.parse(storage.getItem('skibase_skis'))[0].model, 'Eigenes Modell');
});

test('existing skis and edits provide reusable custom models without duplicates', () => {
  const storage = makeStorage({
    skibase_skis: JSON.stringify([{
      id: 'existing', brand: 'Fischer', model: 'Altmodell', type: 'classic',
      grind: 'UN1',
    }]),
  });
  let { elements } = setup(storage, '?edit=1&skiId=existing');
  assert.equal(elements.get('skiBrand').value, 'Fischer');
  assert.equal(elements.get('skiModelSelect').selectedOptions[0].dataset.modelName, 'Altmodell');
  choose(elements.get('skiModelSelect'), 'custom');
  elements.get('customModelInput').value = 'Neues Modell';
  elements.get('newSkiForm').dispatch('submit');
  assert.equal(JSON.parse(storage.getItem('skibase_skis'))[0].model, 'Neues Modell');

  ({ elements } = setup(storage));
  choose(elements.get('skiBrand'), 'Fischer');
  choose(elements.get('skiType'), 'classic');
  const options = elements.get('skiModelSelect').options;
  assert.equal(options.filter((option) => option.dataset.modelName === 'Altmodell').length, 1);
  assert.equal(options.filter((option) => option.dataset.modelName === 'Neues Modell').length, 1);
});

test('saved names with special characters and reserved option names remain selectable', () => {
  const storage = makeStorage({
    skibase_skis: JSON.stringify([{
      id: 'existing', brand: 'Sonstige', model: 'custom', type: 'skating',
      grind: 'UN1',
    }]),
  });
  let { elements } = setup(storage, '?edit=1&skiId=existing');
  assert.equal(elements.get('skiBrand').selectedOptions[0].dataset.brandName, 'Sonstige');
  assert.equal(elements.get('skiModelSelect').selectedOptions[0].dataset.modelName, 'custom');
  elements.get('newSkiForm').dispatch('submit');

  ({ elements } = setup(storage));
  choose(elements.get('skiBrand'), 'Sonstige');
  elements.get('customBrandInput').value = 'Marke & <Co>';
  choose(elements.get('skiType'), 'skating');
  elements.get('customModelInput').value = 'Modell "A" & B';
  elements.get('newSkiForm').dispatch('submit');

  ({ elements } = setup(storage));
  const brand = elements.get('skiBrand').options.find(
    (option) => option.dataset.brandName === 'Marke & <Co>'
  );
  choose(elements.get('skiBrand'), brand.value);
  choose(elements.get('skiType'), 'skating');
  const model = elements.get('skiModelSelect').options.find(
    (option) => option.dataset.modelName === 'Modell "A" & B'
  );
  assert.ok(model);
  choose(elements.get('skiModelSelect'), model.value);
  elements.get('newSkiForm').dispatch('submit');
  const skis = JSON.parse(storage.getItem('skibase_skis'));
  assert.equal(skis.at(-1).model, 'Modell "A" & B');
});

test('catalog storage failures stop ski submission and notify the user', () => {
  const storage = makeStorage();
  storage.setItem = () => { throw new Error('Storage unavailable'); };
  const { elements, alerts } = setup(storage);
  choose(elements.get('skiBrand'), 'Sonstige');
  elements.get('customBrandInput').value = 'Test';
  choose(elements.get('skiType'), 'skating');
  elements.get('customModelInput').value = 'Model';
  elements.get('newSkiForm').dispatch('submit');
  assert.equal(window.location.href, '');
  assert.equal(alerts.length, 1);
  assert.equal(storage.getItem('skibase_skis'), null);
});

test('optional base number and construction persist, display, and can be cleared', () => {
  const storage = makeStorage();
  let { elements } = setup(storage);
  choose(elements.get('skiBrand'), 'Sonstige');
  elements.get('customBrandInput').value = 'Test';
  choose(elements.get('skiType'), 'skating');
  elements.get('customModelInput').value = 'Model';
  elements.get('skiBaseNumber').value = '  00-A  ';
  elements.get('skiConstruction').value = ' Cold  ';
  elements.get('newSkiForm').dispatch('submit');

  const ski = JSON.parse(storage.getItem('skibase_skis'))[0];
  assert.equal(ski.baseNumber, '00-A');
  assert.equal(ski.construction, 'Cold');
  const detail = new Map([
    ['skiDetailBaseNumberRow', new FakeElement()],
    ['skiDetailBaseNumber', new FakeElement()],
    ['skiDetailConstructionRow', new FakeElement()],
    ['skiDetailConstruction', new FakeElement()],
  ]);
  globalThis.document = { getElementById: (id) => detail.get(id) || null };
  renderSkiDetail(ski.id);
  assert.equal(detail.get('skiDetailBaseNumber').textContent, '00-A');
  assert.equal(detail.get('skiDetailConstruction').textContent, 'Cold');
  assert.equal(detail.get('skiDetailBaseNumberRow').classList.contains('hidden'), false);
  assert.equal(detail.get('skiDetailConstructionRow').classList.contains('hidden'), false);

  ({ elements } = setup(storage, `?edit=1&skiId=${ski.id}`));
  assert.equal(elements.get('skiBaseNumber').value, '00-A');
  assert.equal(elements.get('skiConstruction').value, 'Cold');
  elements.get('skiBaseNumber').value = '';
  elements.get('skiConstruction').value = '';
  elements.get('newSkiForm').dispatch('submit');

  globalThis.document = { getElementById: (id) => detail.get(id) || null };
  renderSkiDetail(ski.id);
  assert.equal(detail.get('skiDetailBaseNumberRow').classList.contains('hidden'), true);
  assert.equal(detail.get('skiDetailConstructionRow').classList.contains('hidden'), true);
});

test('ski purpose persists through edits and appears in detail and before wax status on cards', () => {
  const storage = makeStorage();
  let { elements } = setup(storage);
  choose(elements.get('skiBrand'), 'Sonstige');
  elements.get('customBrandInput').value = 'Test';
  choose(elements.get('skiType'), 'skating');
  elements.get('customModelInput').value = 'Model';
  choose(elements.get('skiPurpose'), 'race');
  elements.get('newSkiForm').dispatch('submit');

  const ski = JSON.parse(storage.getItem('skibase_skis'))[0];
  assert.equal(ski.purpose, 'race');

  const detail = new Map([
    ['skiDetailPurposeRow', new FakeElement()],
    ['skiDetailPurpose', new FakeElement()],
  ]);
  globalThis.document = { getElementById: (id) => detail.get(id) || null };
  renderSkiDetail(ski.id);
  assert.equal(detail.get('skiDetailPurpose').textContent, 'Wettkampfski');
  assert.equal(detail.get('skiDetailPurposeRow').classList.contains('hidden'), false);

  globalThis.document = {
    getElementById: (id) => detail.get(id) || null,
    createElement: () => ({
      style: { setProperty() {}, removeProperty() {} },
      classList: {
        add() {},
        toggle() {},
        contains() { return false; },
      },
      setAttribute() {},
      addEventListener() {},
      innerHTML: '',
    }),
  };
  const card = createSkiCard(ski, () => {});
  const purposePosition = card.innerHTML.indexOf('Wettkampfski');
  const waxStatusPosition = card.innerHTML.indexOf(getWaxStateVisuals('none').label);
  assert.ok(purposePosition >= 0);
  assert.ok(waxStatusPosition > purposePosition);

  ({ elements } = setup(storage, `?edit=1&skiId=${ski.id}`));
  assert.equal(elements.get('skiPurpose').value, 'race');
  choose(elements.get('skiPurpose'), 'training');
  elements.get('newSkiForm').dispatch('submit');
  const skis = JSON.parse(storage.getItem('skibase_skis'));
  assert.equal(skis.length, 1);
  assert.equal(skis[0].purpose, 'training');
});

test('header save button appears only for changed skis, including color changes', async () => {
  const storage = makeStorage({
    skibase_skis: JSON.stringify([{
      id: 'existing', brand: 'Fischer', model: 'Altmodell', type: 'classic',
      grind: 'UN1', year: '2024',
    }]),
  });
  let { elements } = setup(storage);
  const newButton = elements.get('newSkiHeaderSaveBtn');
  elements.get('skiYear').value = '2025';
  elements.get('newSkiForm').dispatch('input');
  assert.equal(newButton.classList.contains('hidden'), true);

  ({ elements } = setup(storage, '?edit=1&skiId=existing'));
  const button = elements.get('newSkiHeaderSaveBtn');
  const form = elements.get('newSkiForm');
  assert.equal(button.classList.contains('hidden'), true);
  elements.get('skiYear').value = '2025';
  form.dispatch('input');
  assert.equal(button.classList.contains('hidden'), false);
  elements.get('skiYear').value = '2024';
  form.dispatch('input');
  assert.equal(button.classList.contains('hidden'), true);
  elements.get('skiColor').value = '#14b8a6';
  form.dispatch('click');
  assert.equal(button.classList.contains('hidden'), false);
  elements.get('skiColor').value = '';
  form.dispatch('click');
  assert.equal(button.classList.contains('hidden'), true);
  elements.get('skiColor').value = '#14b8a6';
  form.dispatch('keydown');
  assert.equal(button.classList.contains('hidden'), false);
  form.dispatch('submit');
  const ski = JSON.parse(storage.getItem('skibase_skis'))[0];
  assert.equal(ski.color, '#14b8a6');
  await new Promise(setImmediate);
  assert.equal(window.location.href, 'ski-detail.html?skiId=existing');
});
