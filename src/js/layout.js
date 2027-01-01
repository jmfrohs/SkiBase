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

/* Persisted app layout preference shared by every SkiBase page. */
const LAYOUT_STORAGE_KEY = "skibase_layout";

function applyLayout(layout) {
  const normalizedLayout = layout === "desktop" ? "desktop" : "mobile";
  document.documentElement.dataset.layout = normalizedLayout;
  document.documentElement.classList.toggle(
    "layout-desktop",
    normalizedLayout === "desktop",
  );
  document.documentElement.classList.toggle(
    "layout-mobile",
    normalizedLayout === "mobile",
  );
}

let storedLayout;
try {
  storedLayout = localStorage.getItem(LAYOUT_STORAGE_KEY);
} catch (error) {
  console.error("Could not read the saved layout.", error);
}
applyLayout(storedLayout);

window.skiBaseLayout = {
  get() {
    return document.documentElement.dataset.layout || "mobile";
  },
  set(layout) {
    const normalizedLayout = layout === "desktop" ? "desktop" : "mobile";
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, normalizedLayout);
    } catch (error) {
      console.error("Could not save the layout.", error);
      return false;
    }
    applyLayout(normalizedLayout);
    window.dispatchEvent(new Event("skibase:layoutchange"));
    return true;
  },
};

window.addEventListener("storage", (event) => {
  if (event.key === LAYOUT_STORAGE_KEY || event.key === null) {
    applyLayout(event.newValue);
    window.dispatchEvent(new Event("skibase:layoutchange"));
  }
});
