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
const { TextDecoder } = require("util");

const ROOT_DIR = path.resolve(__dirname, "..");
const IGNORED_DIRS = new Set([
  ".git",
  ".idea",
  ".vscode",
  "node_modules",
  "vendor",
  "backups",
  "coverage",
  "tests",
  "tests-outputs",
]);
const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const VERSION_PATTERN =
  /\b(Version[ \t]+)\d+\.\d+(?:\.\d+)?(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?![\w+-]|\.\d)/g;
const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

function collectTextFiles(dirPath, rootDir = dirPath) {
  const files = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    const relativePath = path.relative(rootDir, fullPath);
    if (entry.isDirectory()) {
      if (
        IGNORED_DIRS.has(entry.name) ||
        relativePath === path.join("server", "data")
      )
        continue;
      files.push(...collectTextFiles(fullPath, rootDir));
    } else if (entry.isFile()) {
      if (
        /^\.env(?:\.|$)/i.test(entry.name) ||
        /^changelog(?:\.[^.]+)?$/i.test(entry.name) ||
        (path.dirname(relativePath) === "docs" &&
          /^release-[\d.]+\.md$/i.test(entry.name))
      )
        continue;
      files.push(fullPath);
    }
  }
  return files;
}

function updateJson(content, filePath, newVersion) {
  let data;
  try {
    data = JSON.parse(content);
  } catch (error) {
    throw new Error(`Invalid JSON in ${filePath}: ${error.message}`);
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return content;

  let changed = false;
  for (const key of ["appVersion", "skibaseVersion"]) {
    if (typeof data[key] === "string" && data[key] !== newVersion) {
      data[key] = newVersion;
      changed = true;
    }
  }
  if (typeof data.name === "string" && /^skibase(?:$|-)/i.test(data.name)) {
    if (typeof data.version === "string" && data.version !== newVersion) {
      data.version = newVersion;
      changed = true;
    }
    const rootPackage = data.packages?.[""];
    if (
      rootPackage &&
      (!rootPackage.name || rootPackage.name === data.name) &&
      typeof rootPackage.version === "string" &&
      rootPackage.version !== newVersion
    ) {
      rootPackage.version = newVersion;
      changed = true;
    }
  }
  if (!changed) return content;
  const newline = content.includes("\r\n") ? "\r\n" : "\n";
  const trailingNewline = content.endsWith("\n") ? newline : "";
  return (
    JSON.stringify(data, null, 2).replace(/\n/g, newline) + trailingNewline
  );
}

function updateVersionInDir(targetDir, newVersion) {
  if (!SEMVER.test(newVersion)) {
    throw new Error("Version must be a valid semantic version, e.g. 1.1.0.");
  }
  const files = collectTextFiles(targetDir);
  const updatedFiles = [];
  const matchedFiles = [];
  const changes = [];

  for (const filePath of files) {
    const bytes = fs.readFileSync(filePath);
    if (bytes.includes(0)) continue;
    let content;
    try {
      content = decoder.decode(bytes);
    } catch (error) {
      if (error instanceof TypeError) continue;
      throw error;
    }
    let updatedContent;
    if (path.extname(filePath).toLowerCase() === ".json") {
      updatedContent = updateJson(content, filePath, newVersion);
    } else {
      updatedContent = content.replace(
        VERSION_PATTERN,
        (_, label) => `${label}${newVersion}`,
      );
    }
    if (updatedContent === content) {
      continue;
    }
    matchedFiles.push(filePath);
    changes.push({ filePath, updatedContent });
  }
  for (const { filePath, updatedContent } of changes) {
    fs.writeFileSync(filePath, updatedContent, "utf8");
    updatedFiles.push(filePath);
  }

  return { scannedCount: files.length, matchedFiles, updatedFiles };
}

function main() {
  const rawVersion = process.argv[2];
  const version = typeof rawVersion === "string" ? rawVersion.trim() : "";

  if (!SEMVER.test(version)) {
    console.error("Usage: npm run update:version <version>");
    console.error("Example: npm run update:version 1.1.0");
    console.error("The version must be a valid semantic version.");
    process.exit(1);
  }

  const { scannedCount, updatedFiles } = updateVersionInDir(ROOT_DIR, version);

  if (updatedFiles.length === 0) {
    console.log(`Scanned ${scannedCount} files. No version changes needed.`);
    return;
  }

  for (const filePath of updatedFiles) {
    console.log(
      `Updated: ${path.relative(ROOT_DIR, filePath)} -> Version ${version}`,
    );
  }

  console.log(
    `Done. Scanned ${scannedCount} files, updated ${updatedFiles.length} file(s).`,
  );
}

if (require.main === module) {
  main();
}

module.exports = { collectTextFiles, updateVersionInDir };
