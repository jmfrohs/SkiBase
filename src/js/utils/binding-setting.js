export function normalizeBindingSetting(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isInteger(number) && number >= -3 && number <= 3 ? number : null;
}

export function formatBindingSetting(value) {
  const setting = normalizeBindingSetting(value);
  return setting === null ? '' : setting > 0 ? `+${setting}` : String(setting);
}

export function setBindingSlider(value) {
  const slider = document.querySelector('[data-binding-slider]');
  const output = document.querySelector('[data-binding-output]');
  if (!slider || !output) return;
  slider.value = String(normalizeBindingSetting(value) ?? 0);
  const label = formatBindingSetting(slider.value);
  output.textContent = label;
  slider.setAttribute('aria-valuetext', label);
}

export function initBindingSlider() {
  const slider = document.querySelector('[data-binding-slider]');
  if (!slider) return;
  slider.addEventListener('input', () => setBindingSlider(slider.value));
  setBindingSlider(slider.value);
}
