const dns = require("dns").promises;
const https = require("https");

const origin = process.env.APP_ORIGIN || "https://skibase-app.com";
const url = new URL(origin);
let failed = false;

(async () => {
  try {
    const addresses = await dns.lookup(url.hostname, { all: true });
    console.log(`DNS: ${url.hostname} -> ${addresses.map((item) => item.address).join(", ")}`);
  } catch (error) {
    failed = true;
    console.error(`DNS fehlgeschlagen: ${error.message}`);
  }

  await new Promise((resolve) => {
    const request = https.get(`${url.origin}/api/health`, { timeout: 10000 }, (response) => {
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
    });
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
