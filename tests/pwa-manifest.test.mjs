import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

test("web manifest contains install metadata and local screenshots", () => {
  const manifestPath = new URL("../src/manifest.json", import.meta.url);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));

  assert.equal(manifest.id, "/");
  assert.equal(manifest.orientation, "portrait-primary");
  assert.deepEqual(manifest.categories, [
    "sports",
    "lifestyle",
    "utilities",
  ]);
  assert.equal(manifest.icons.length >= 2, true);
  assert.equal(manifest.screenshots.length >= 1, true);

  for (const screenshot of manifest.screenshots) {
    const screenshotPath = new URL(
      `../src/${screenshot.src}`,
      import.meta.url,
    );
    assert.equal(existsSync(screenshotPath), true);
  }
});
