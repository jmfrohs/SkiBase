import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

function fixture(t) {
  const root = mkdtempSync(path.join(tmpdir(), "skibase-version-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const dir of [
    "scripts",
    "server",
    "src",
    "docs",
    "src/vendor",
    "tests",
  ]) {
    mkdirSync(path.join(root, dir), { recursive: true });
  }
  copyFileSync(
    new URL("../scripts/update-version.js", import.meta.url),
    path.join(root, "scripts", "update-version.js"),
  );
  const write = (file, content) =>
    writeFileSync(path.join(root, file), content);
  const json = (file, data) =>
    write(file, `${JSON.stringify(data, null, 2)}\n`);
  const rootPackage = {
    name: "skibase",
    version: "1.0.0",
    scripts: { "update:version": "node scripts/update-version.js" },
    dependencies: { example: "1.0.0" },
  };
  const serverPackage = { name: "skibase-server", version: "0.9.0" };
  json("package.json", rootPackage);
  json("server/package.json", serverPackage);
  for (const [file, name, version] of [
    ["package-lock.json", "skibase", "1.0.0"],
    ["server/package-lock.json", "skibase-server", "0.9.0"],
  ]) {
    json(file, {
      name,
      version,
      lockfileVersion: 3,
      packages: {
        "": { name, version },
        "node_modules/example": { version: "1.0.0" },
      },
    });
  }
  json("src/metadata.json", { appVersion: "1.0.0", schemaVersion: "1.0.0" });
  json("src/other.json", { name: "other", version: "1.0.0" });
  write("README.md", "SkiBase: Version 1.0.0.\n");
  write("src/about.html", "<p>Version 0.9</p><p>Version 1.0.0</p>");
  write("docs/changelog.md", "Version 1.0.0\n");
  write("docs/release-1.0.md", "Version 1.0.0\n");
  write("src/vendor/lib.js", "// Version 1.0.0\n");
  write("tests/example.js", "// Version 1.0.0\n");
  write("server/.env", "VERSION_TEXT=Version 1.0.0\n");
  return root;
}

function run(root, version) {
  return spawnSync("npm", ["run", "update:version", version], {
    cwd: root,
    encoding: "utf8",
    shell: process.platform === "win32",
  });
}

test("npm version command updates application versions without changing dependencies or history", (t) => {
  const root = fixture(t);
  const result = run(root, "1.1.0");
  assert.equal(result.status, 0, result.stderr);
  const read = (file) => readFileSync(path.join(root, file), "utf8");
  const json = (file) => JSON.parse(read(file));
  assert.equal(json("package.json").version, "1.1.0");
  assert.equal(json("server/package.json").version, "1.1.0");
  assert.equal(json("package.json").dependencies.example, "1.0.0");
  for (const file of ["package-lock.json", "server/package-lock.json"]) {
    const lock = json(file);
    assert.equal(lock.version, "1.1.0");
    assert.equal(lock.packages[""].version, "1.1.0");
    assert.equal(lock.packages["node_modules/example"].version, "1.0.0");
  }
  assert.deepEqual(json("src/metadata.json"), {
    appVersion: "1.1.0",
    schemaVersion: "1.0.0",
  });
  assert.equal(json("src/other.json").version, "1.0.0");
  assert.equal(read("README.md"), "SkiBase: Version 1.1.0.\n");
  assert.equal(
    read("src/about.html"),
    "<p>Version 1.1.0</p><p>Version 1.1.0</p>",
  );
  for (const file of ["docs/changelog.md", "docs/release-1.0.md"]) {
    assert.equal(read(file), "Version 1.0.0\n");
  }
  assert.equal(read("src/vendor/lib.js"), "// Version 1.0.0\n");
  assert.equal(read("tests/example.js"), "// Version 1.0.0\n");
  assert.equal(read("server/.env"), "VERSION_TEXT=Version 1.0.0\n");
  const again = run(root, "1.1.0");
  assert.equal(again.status, 0, again.stderr);
  assert.match(again.stdout, /No version changes needed/);
});

test("invalid versions and malformed JSON fail before any file is changed", (t) => {
  const root = fixture(t);
  const original = readFileSync(path.join(root, "package.json"), "utf8");
  const invalid = run(root, "1.1");
  assert.notEqual(invalid.status, 0);
  assert.equal(readFileSync(path.join(root, "package.json"), "utf8"), original);
  writeFileSync(path.join(root, "src", "broken.json"), "{");
  const broken = run(root, "1.1.0");
  assert.notEqual(broken.status, 0);
  assert.match(broken.stderr, /Invalid JSON/);
  assert.equal(readFileSync(path.join(root, "package.json"), "utf8"), original);
});
