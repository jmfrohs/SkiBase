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

const THEME_STORAGE_KEY = "skibase_theme";
const LAYOUT_STORAGE_KEY = "skibase_layout";

function applyTheme(theme) {
  const isLight = theme === "light";
  document.documentElement.dataset.theme = isLight ? "light" : "dark";
  document.documentElement.classList.toggle("dark", !isLight);
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = isLight ? "#f1f5f9" : "#12161a";
}

function applyLayout(layout) {
  document.documentElement.dataset.layout = layout === "desktop" ? "desktop" : "mobile";
}

let storedTheme;
let storedLayout;
try {
  storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
} catch (error) {
  console.error("Could not read the saved color mode.", error);
}
try {
  storedLayout = localStorage.getItem(LAYOUT_STORAGE_KEY);
} catch (error) {
  console.error("Could not read the saved layout mode.", error);
}
applyTheme(storedTheme);
applyLayout(storedLayout);

window.skiBaseTheme = {
  set(theme) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (error) {
      console.error("Could not save the color mode.", error);
      return false;
    }
    applyTheme(theme);
    return true;
  },
};

window.skiBaseLayout = {
  get() {
    return document.documentElement.dataset.layout;
  },
  set(layout) {
    const normalizedLayout = layout === "desktop" ? "desktop" : "mobile";
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, normalizedLayout);
    } catch (error) {
      console.error("Could not save the layout mode.", error);
      return false;
    }
    applyLayout(normalizedLayout);
    window.dispatchEvent(new Event("skibase:layoutchange"));
    return true;
  },
};

window.addEventListener("storage", (event) => {
  if (event.key === THEME_STORAGE_KEY || event.key === null) {
    applyTheme(event.newValue);
    window.dispatchEvent(new Event("skibase:themechange"));
  }
  if (event.key === LAYOUT_STORAGE_KEY || event.key === null) {
    applyLayout(event.newValue);
    window.dispatchEvent(new Event("skibase:layoutchange"));
  }
});
