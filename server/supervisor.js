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

// Owns the terminal and its "stop"/"restart" commands. The actual server runs
// in a child process, so a restart is a clean stop + start in the same
// terminal, and command feedback works even when the server runs with --no-logs.

const { spawn } = require("child_process");
const readline = require("readline");

const FORCE_KILL_AFTER_MS = 5000;

function run({ script, noLogs }) {
  const say = (message) => process.stdout.write(`${message}\n`);
  let worker = null;
  let killTimer = null;
  let pendingAction = null; // "stop" | "restart" | null
  let firstStart = true;

  const commandLine = readline.createInterface({ input: process.stdin });

  function startWorker() {
    worker = spawn(process.execPath, [script, ...process.argv.slice(2)], {
      cwd: process.cwd(),
      env: { ...process.env, SKIBASE_SERVER_WORKER: "1" },
      stdio: ["ignore", "inherit", "inherit", "ipc"],
    });

    worker.on("message", (message) => {
      if (!message || message.type !== "ready") return;
      if (noLogs) {
        say(
          `  SkiBase Server ${firstStart ? "running" : "restarted"} on port ${message.port} (logs disabled)`,
        );
      } else if (!firstStart) {
        say("  Server restarted.");
      }
      if (firstStart) say("  Commands: type 'stop' or 'restart'\n");
      firstStart = false;
    });

    worker.once("error", (error) => {
      say(`Server process failed: ${error.message}`);
      process.exit(1);
    });

    worker.once("exit", (code, signal) => {
      clearTimeout(killTimer);
      worker = null;
      const action = pendingAction;
      pendingAction = null;

      if (action === "restart") {
        startWorker();
        return;
      }
      if (action === "stop") {
        say("  Server stopped.");
        commandLine.close();
        process.exit(0);
      }

      say(`  Server exited unexpectedly (${signal || `code ${code}`}).`);
      commandLine.close();
      process.exit(code || 1);
    });
  }

  function requestShutdown(action) {
    if (!worker) return;
    if (pendingAction) {
      // A second "stop" during a restart should still stop for good.
      if (action === "stop") pendingAction = "stop";
      return;
    }
    pendingAction = action;
    say(
      action === "restart" ? "  Restarting server..." : "  Stopping server...",
    );
    try {
      worker.send({ type: "shutdown" });
    } catch {
      worker.kill();
    }
    killTimer = setTimeout(() => worker && worker.kill(), FORCE_KILL_AFTER_MS);
  }

  commandLine.on("line", (line) => {
    const command = line.trim().toLowerCase();
    if (command === "stop" || command === "exit") requestShutdown("stop");
    else if (command === "restart" || command === "rs")
      requestShutdown("restart");
    else if (command) say("  Unknown command. Use 'stop' or 'restart'.");
  });

  process.on("SIGINT", () => requestShutdown("stop"));
  process.on("SIGTERM", () => requestShutdown("stop"));

  startWorker();
}

module.exports = { run };
