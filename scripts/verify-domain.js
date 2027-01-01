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

const dns = require("dns").promises;
const https = require("https");

const origin = process.env.APP_ORIGIN || "https://skibase-app.com";
const url = new URL(origin);
let failed = false;

(async () => {
  try {
    const addresses = await dns.lookup(url.hostname, { all: true });
    console.log(
      `DNS: ${url.hostname} -> ${addresses.map((item) => item.address).join(", ")}`,
    );
  } catch (error) {
    failed = true;
    console.error(`DNS fehlgeschlagen: ${error.message}`);
  }

  await new Promise((resolve) => {
    const request = https.get(
      `${url.origin}/api/health`,
      { timeout: 10000 },
      (response) => {
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => (body += chunk));
        response.on("end", () => {
          if (response.statusCode === 200) {
            try {
              const payload = JSON.parse(body);
              if (payload.status === "ok") {
                console.log(`HTTPS Health: OK (${response.statusCode})`);
              } else {
                failed = true;
                console.error("HTTPS Health: unerwartete Antwort.");
              }
            } catch {
              failed = true;
              console.error("HTTPS Health: ungültiges JSON.");
            }
          } else {
            failed = true;
            console.error(`HTTPS Health: HTTP ${response.statusCode}`);
          }
          resolve();
        });
      },
    );
    request.on("timeout", () => {
      request.destroy();
      failed = true;
      console.error("HTTPS Health: Timeout.");
      resolve();
    });
    request.on("error", (error) => {
      failed = true;
      console.error(`HTTPS/TLS fehlgeschlagen: ${error.message}`);
      resolve();
    });
  });

  if (failed) process.exitCode = 1;
})();
