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

import { t } from "../lang/lang.js";

const themeSwitch = document.getElementById("theme-switch");
const darkLabel = document.getElementById("theme-dark-label");
const lightLabel = document.getElementById("theme-light-label");
const layoutSwitch = document.getElementById("layout-switch");
const layoutAutoSwitch = document.getElementById("layout-auto-switch");
const mobileLabel = document.getElementById("layout-mobile-label");
const desktopLabel = document.getElementById("layout-desktop-label");

function syncThemeSwitch() {
  const isLight = document.documentElement.dataset.theme === "light";
  themeSwitch.checked = isLight;
  darkLabel.hidden = isLight;
  lightLabel.hidden = !isLight;
}

themeSwitch.addEventListener("change", () => {
  if (!window.skiBaseTheme.set(themeSwitch.checked ? "light" : "dark")) {
    alert(t("guiSettings.saveError"));
  }
  syncThemeSwitch();
});

function syncLayoutSwitch() {
  const isDesktop = window.skiBaseLayout.get() === "desktop";
  layoutSwitch.checked = isDesktop;
  mobileLabel.hidden = isDesktop;
  desktopLabel.hidden = !isDesktop;
  layoutAutoSwitch.checked = window.skiBaseLayout.getPreference() === "auto";
}

layoutSwitch.addEventListener("change", () => {
  if (!window.skiBaseLayout.set(layoutSwitch.checked ? "desktop" : "mobile")) {
    alert(t("guiSettings.layoutSaveError"));
  }
  syncLayoutSwitch();
});

layoutAutoSwitch.addEventListener("change", () => {
  const layout = layoutAutoSwitch.checked ? "auto" : window.skiBaseLayout.get();
  if (!window.skiBaseLayout.set(layout)) {
    alert(t("guiSettings.layoutSaveError"));
  }
  syncLayoutSwitch();
});

window.addEventListener("skibase:themechange", syncThemeSwitch);
window.addEventListener("skibase:layoutchange", syncLayoutSwitch);
syncThemeSwitch();
syncLayoutSwitch();
