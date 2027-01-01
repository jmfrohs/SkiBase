#!/usr/bin/env node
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

// MIT License
//
// Copyright (c) 2026 jmfrohs & lBader44
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.

const fs = require("fs");
const path = require("path");

const ROOT_DIR = path.resolve(__dirname, "..");
const SRC_DIR = path.join(ROOT_DIR, "src");
const TEXT_EXTENSIONS = new Set([
  ".html",
  ".js",
  ".css",
  ".json",
  ".svg",
  ".txt",
  ".md",
]);
const VERSION_PATTERN = /\bVersion\s+(\d[^\s<>"'`]*)/g;

function collectTextFiles(dirPath) {
  const files = [];
  if (!fs.existsSync(dirPath)) {
    return files;
  }

  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTextFiles(fullPath));
    } else if (
      entry.isFile() &&
      TEXT_EXTENSIONS.has(path.extname(entry.name).toLowerCase())
    ) {
      files.push(fullPath);
    }
  }
  return files;
}

function updateVersionInDir(targetDir, newVersion) {
  const files = collectTextFiles(targetDir);
  const updatedFiles = [];
  const matchedFiles = [];

  for (const filePath of files) {
    const content = fs.readFileSync(filePath, "utf8");
    if (!VERSION_PATTERN.test(content)) {
      continue;
    }
    VERSION_PATTERN.lastIndex = 0;

    matchedFiles.push(filePath);
    const updatedContent = content.replace(
      VERSION_PATTERN,
      `Version ${newVersion}`,
    );
    if (updatedContent !== content) {
      fs.writeFileSync(filePath, updatedContent, "utf8");
      updatedFiles.push(filePath);
    }
  }

  return { scannedCount: files.length, matchedFiles, updatedFiles };
}

function main() {
  const rawVersion = process.argv[2];
  const version = typeof rawVersion === "string" ? rawVersion.trim() : "";

  if (!version || /[\s<>"'`]/.test(version)) {
    console.error("Usage: npm run update:version <version>");
    console.error("Example: npm run update:version 1.0");
    process.exit(1);
  }

  const { scannedCount, matchedFiles, updatedFiles } = updateVersionInDir(
    SRC_DIR,
    version,
  );

  if (matchedFiles.length === 0) {
    console.log(
      `Scanned ${scannedCount} files in src/. No "Version ..." occurrences found.`,
    );
    return;
  }

  for (const filePath of updatedFiles) {
    console.log(
      `Updated: ${path.relative(ROOT_DIR, filePath)} -> Version ${version}`,
    );
  }

  const unchangedCount = matchedFiles.length - updatedFiles.length;
  console.log(
    `Done. Scanned ${scannedCount} files, updated ${updatedFiles.length} file(s)` +
      (unchangedCount > 0
        ? ` (${unchangedCount} already at ${version}).`
        : "."),
  );
}

if (require.main === module) {
  main();
}

module.exports = { collectTextFiles, updateVersionInDir };
