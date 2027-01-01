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

import { qrcode } from "../../vendor/qrcode.mjs";

export function buildSkiDetailUrl(pageUrl, skiId) {
  const url = new URL("ski-detail.html", pageUrl);
  url.searchParams.set("skiId", String(skiId));
  return url.href;
}

export function drawSkiQr(canvas, url) {
  const qr = qrcode(0, "M");
  qr.addData(url);
  qr.make();

  const cellSize = 10;
  const quietZone = 4;
  const count = qr.getModuleCount();
  canvas.width = canvas.height = (count + quietZone * 2) * cellSize;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D context is unavailable");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#000";
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) {
        context.fillRect(
          (col + quietZone) * cellSize,
          (row + quietZone) * cellSize,
          cellSize,
          cellSize,
        );
      }
    }
  }
}

export function createSkiQrImage(pageUrl, skiId) {
  const canvas = document.createElement("canvas");
  drawSkiQr(canvas, buildSkiDetailUrl(pageUrl, skiId));
  return canvas.toDataURL("image/png");
}

export function isLocalSkiBaseAddress(hostname) {
  return (
    hostname === "localhost" ||
    hostname === "[::1]" ||
    hostname.endsWith(".local") ||
    /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(hostname)
  );
}
