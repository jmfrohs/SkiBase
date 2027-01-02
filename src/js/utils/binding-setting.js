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

export function normalizeBindingSetting(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isInteger(number) && number >= -3 && number <= 3
    ? number
    : null;
}

export function formatBindingSetting(value) {
  const setting = normalizeBindingSetting(value);
  return setting === null ? "" : setting > 0 ? `+${setting}` : String(setting);
}

export function setBindingSlider(value) {
  const slider = getBindingElement("[data-binding-slider]", "bindingSetting");
  const output = getBindingElement("[data-binding-output]", null);
  if (!slider || !output) return;
  const numeric = normalizeBindingSetting(value) ?? 0;
  slider.value = String(numeric);
  const label = formatBindingSetting(slider.value);
  output.textContent = label;
  slider.setAttribute("aria-valuetext", label);
  const pct = ((numeric + 3) / 6) * 100;
  slider.style?.setProperty?.("--slider-pct", `${pct}%`);
  slider.style?.setProperty?.("--slider-color", "#2563eb");
}

export function initBindingSlider() {
  const slider = getBindingElement("[data-binding-slider]", "bindingSetting");
  if (!slider) return;
  slider.addEventListener("input", () => setBindingSlider(slider.value));
  setBindingSlider(slider.value);
}

function getBindingElement(selector, id) {
  if (typeof document.querySelector === "function") {
    return document.querySelector(selector);
  }
  if (id && typeof document.getElementById === "function") {
    return document.getElementById(id);
  }
  return null;
}
