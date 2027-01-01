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

import { getStoredSkis } from "../data/ski-storage.js";
import { initI18n, t } from "../lang/lang.js";
import { createSkiQrImage, isLocalSkiBaseAddress } from "../utils/ski-qr.js";

initI18n();

const list = document.getElementById("qrList");
const printLabels = document.getElementById("printLabels");
const printButton = document.getElementById("printAllBtn");
const empty = document.getElementById("empty");
const errorEl = document.getElementById("error");

function renderCodes() {
  const skis = getStoredSkis();
  list.replaceChildren();
  printLabels.replaceChildren();
  errorEl.textContent = "";
  printButton.classList.add("hidden");
  empty.classList.toggle("hidden", skis.length !== 0);

  try {
    for (const ski of skis) {
      const name = ski.name || ski.model || t("common.unknown");
      const image = createSkiQrImage(window.location.href, ski.id);
      const card = document.createElement("a");
      card.href = `ski-qr.html?${new URLSearchParams({ skiId: String(ski.id) })}`;
      card.className =
        "block bg-card-dark rounded-[28px] border border-subtle p-5 space-y-4 shadow-xl text-center";
      const title = document.createElement("p");
      title.className = "text-base font-bold text-light-blue-info";
      title.textContent = name;
      const img = document.createElement("img");
      img.src = image;
      img.alt = "QR-Code";
      img.className = "w-full max-w-[240px] mx-auto rounded-2xl";
      card.append(title, img);
      list.appendChild(card);

      const label = document.createElement("article");
      const printImage = document.createElement("img");
      printImage.src = image;
      printImage.alt = "QR-Code";
      const printName = document.createElement("p");
      printName.textContent = name;
      label.append(printImage, printName);
      printLabels.appendChild(label);
    }
    printButton.classList.toggle("hidden", skis.length === 0);
  } catch (error) {
    list.replaceChildren();
    printLabels.replaceChildren();
    console.error("QR-Codes konnten nicht erstellt werden:", error);
    errorEl.textContent = t("skiQr.allError");
  }
}

if (isLocalSkiBaseAddress(window.location.hostname)) {
  document.getElementById("localHint").classList.remove("hidden");
}
printButton.addEventListener("click", () => window.print());
window.addEventListener("skibase:shared-updated", renderCodes);
window.addEventListener("skibase:sync-updated", renderCodes);
renderCodes();
