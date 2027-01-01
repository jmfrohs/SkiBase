import assert from "node:assert/strict";
import test from "node:test";
import jsQR from "jsqr";
import {
  buildSkiDetailUrl,
  drawSkiQr,
  isLocalSkiBaseAddress,
} from "../src/js/utils/ski-qr.js";

function renderPixels(url) {
  const canvas = {
    getContext() {
      const pixels = new Uint8ClampedArray(this.width * this.height * 4);
      this.pixels = pixels;
      return {
        fillStyle: "",
        fillRect(x, y, width, height) {
          const value = this.fillStyle === "#fff" ? 255 : 0;
          for (let row = y; row < y + height; row++) {
            for (let col = x; col < x + width; col++) {
              const offset = (row * canvas.width + col) * 4;
              pixels[offset] = pixels[offset + 1] = pixels[offset + 2] = value;
              pixels[offset + 3] = 255;
            }
          }
        },
      };
    },
  };
  drawSkiQr(canvas, url);
  return canvas;
}

test("QR codes decode to the correct ski detail URL including encoded IDs", () => {
  for (const id of ["ski 1/ä", "shared:share-123"]) {
    const url = buildSkiDetailUrl(
      "https://example.test/app/ski-qr-codes.html?old=1",
      id,
    );
    const canvas = renderPixels(url);
    const decoded = jsQR(canvas.pixels, canvas.width, canvas.height);
    assert.ok(decoded);
    assert.equal(decoded.data, url);
    const target = new URL(decoded.data);
    assert.equal(target.pathname, "/app/ski-detail.html");
    assert.equal(target.searchParams.get("skiId"), id);
    assert.equal(target.searchParams.size, 1);
  }
});

test("QR rendering reports an unavailable canvas", () => {
  assert.throws(
    () => drawSkiQr({ getContext: () => null }, "https://example.test"),
    /Canvas/,
  );
});

test("local addresses are identified for the scanning warning", () => {
  assert.equal(isLocalSkiBaseAddress("localhost"), true);
  assert.equal(isLocalSkiBaseAddress("192.168.1.2"), true);
  assert.equal(isLocalSkiBaseAddress("example.test"), false);
});
