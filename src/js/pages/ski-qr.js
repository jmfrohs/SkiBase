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

import { getSkiById } from "../data/ski-storage.js";
import { initI18n, t } from "../lang/lang.js";
import {
  buildSkiDetailUrl,
  createSkiQrImage,
  isLocalSkiBaseAddress,
} from "../utils/ski-qr.js";

export function initSkiQrPage() {
  initI18n();
  const params = new URLSearchParams(window.location.search);
  const skiId = params.get("skiId");
  const ski = skiId ? getSkiById(skiId) : null;
  const errorEl = document.getElementById("error");
  if (!ski) {
    errorEl.textContent = t("skiQr.unavailable");
    return;
  }

  const detailUrl = buildSkiDetailUrl(window.location.href, ski.id);
  const backUrl = new URL(detailUrl);
  if (params.get("from") === "wax-status") {
    backUrl.searchParams.set("from", "wax-status");
  }
  document.getElementById("backLink").href = backUrl.href;
  const skiName = ski.name || ski.model || t("common.unknown");
  document.getElementById("skiName").textContent = skiName;
  document.getElementById("printName").textContent = skiName;

  try {
    const image = createSkiQrImage(window.location.href, ski.id);
    document.getElementById("qrImage").src = image;
    document.getElementById("printImage").src = image;
    document.getElementById("downloadBtn").href = image;
    document.getElementById("qrContent").classList.remove("hidden");
  } catch (error) {
    console.error("QR-Code konnte nicht erstellt werden:", error);
    errorEl.textContent = t("skiQr.error");
    return;
  }

  if (isLocalSkiBaseAddress(window.location.hostname)) {
    document.getElementById("localHint").classList.remove("hidden");
  }
  document.getElementById("printBtn").addEventListener("click", () => {
    window.print();
  });
}

if (typeof document !== "undefined") {
  initSkiQrPage();
}
