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

const fs = require("fs");
const path = require("path");

const COLORS = {
  reset: "[0m",
  green: "[32m",
  red: "[31m",
  yellow: "[33m",
  bold: "[1m",
};

const REPORTS_ROOT_DIR = path.join(process.cwd(), "tests-outputs");

function stripAnsi(text = "") {
  return String(text).replace(/\[[0-9;]*m/g, "");
}

function clearReportsDirectory() {
  try {
    if (fs.existsSync(REPORTS_ROOT_DIR)) {
      fs.rmSync(REPORTS_ROOT_DIR, { recursive: true, force: true });
    }

    fs.mkdirSync(REPORTS_ROOT_DIR, { recursive: true });
    console.log(
      `${COLORS.green}${COLORS.bold}Cleared reports directory: ${REPORTS_ROOT_DIR}${COLORS.reset}`,
    );
  } catch (err) {
    console.error(
      `${COLORS.red}${COLORS.bold}ERROR while clearing reports directory: ${err.message}${COLORS.reset}`,
    );
    process.exitCode = 1;
  }
}

class TestLogger {
  constructor(reportName = "tests") {
    this.reportName = reportName;
    this.outputDir = REPORTS_ROOT_DIR;
    this.init();
  }

  init() {
    try {
      if (!fs.existsSync(this.outputDir)) {
        fs.mkdirSync(this.outputDir, { recursive: true });
      }

      const now = new Date();
      const timestamp = now
        .toISOString()
        .replace(/T/, "_")
        .replace(/\..+/, "")
        .replace(/:/g, "-");

      this.filePath = path.join(this.outputDir, `${timestamp}.txt`);

      fs.writeFileSync(
        this.filePath,
        `REPORT: ${this.reportName}
`,
      );
      fs.appendFileSync(
        this.filePath,
        `GENERATED: ${now.toLocaleString()}
`,
      );
      fs.appendFileSync(this.filePath, "=".repeat(80) + "\n\n");

      console.log(`${COLORS.green}${COLORS.bold}Report generated: ${this.filePath}${COLORS.reset}
`);
    } catch (err) {
      console.error(`${COLORS.red}${COLORS.bold}ERROR: while generating report: ${err.message}${COLORS.reset}
`);
    }
  }

  success(message = "") {
    console.log(`${COLORS.green}${message}${COLORS.reset}`);
    fs.appendFileSync(
      this.filePath,
      `SUCCESS: ${stripAnsi(message)}
`,
    );
  }

  log(message = "") {
    console.log(message);
    fs.appendFileSync(this.filePath, stripAnsi(message) + "\n");
  }

  error(message = "") {
    console.error(`${COLORS.red}${message}${COLORS.reset}`);
    fs.appendFileSync(
      this.filePath,
      `ERROR: ${stripAnsi(message)}
`,
    );
  }

  write(message = "") {
    process.stdout.write(message);
    fs.appendFileSync(this.filePath, stripAnsi(message));
  }

  writeToFile(message = "") {
    fs.appendFileSync(this.filePath, stripAnsi(message));
  }

  writeError(message = "") {
    process.stderr.write(`${COLORS.red}${message}${COLORS.reset}`);
    fs.appendFileSync(this.filePath, stripAnsi(message));
  }

  // Write raw stderr chunk only to file
  writeErrorToFile(message = "") {
    fs.appendFileSync(this.filePath, stripAnsi(message));
  }
}

if (require.main === module) {
  if ((process.argv[2] || "").toLowerCase() === "clear") {
    clearReportsDirectory();
  } else {
    new TestLogger();
  }
}

module.exports = TestLogger;
