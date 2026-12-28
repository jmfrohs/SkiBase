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

import { getLanguage, setLanguage, t } from "../lang/lang.js";

const languageSelect = document.getElementById("languageSelect");
languageSelect.value = getLanguage();
languageSelect.addEventListener("change", () => setLanguage(languageSelect.value));

const layoutButtons = [
  [document.getElementById("settings-layout-mobile"), "mobile"],
  [document.getElementById("settings-layout-desktop"), "desktop"],
];

function syncLayoutButtons() {
  const currentLayout = window.skiBaseLayout.get();
  for (const [button, layout] of layoutButtons) {
    const selected = currentLayout === layout;
    button.setAttribute("aria-pressed", String(selected));
    button.classList.toggle("border-primary", selected);
    button.classList.toggle("bg-primary/10", selected);
  }
}

for (const [button, layout] of layoutButtons) {
  button.addEventListener("click", () => {
    if (!window.skiBaseLayout.set(layout)) {
      alert(t("guiSettings.layoutSaveError"));
      return;
    }
    syncLayoutButtons();
  });
}

window.addEventListener("skibase:layoutchange", syncLayoutButtons);
syncLayoutButtons();
