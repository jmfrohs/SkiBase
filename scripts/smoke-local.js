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

const baseUrl = process.env.SMOKE_BASE_URL || "http://127.0.0.1:3001";

async function check(pathname, expectedStatus) {
  const response = await fetch(`${baseUrl}${pathname}`);
  if (!response.ok && response.status !== expectedStatus) {
    throw new Error(`${pathname}: HTTP ${response.status}`);
  }
  console.log(`PASS ${pathname}: HTTP ${response.status}`);
  return response;
}

(async () => {
  await check("/api/health", 200);
  await check("/api/auth/config", 200);
  await check("/login.html", 200);
  await check("/settings.html", 200);
  await check("/profile.html", 200);
  console.log("Lokaler HTTP-Smoke-Test erfolgreich.");
})().catch((error) => {
  console.error(`Lokaler HTTP-Smoke-Test fehlgeschlagen: ${error.message}`);
  process.exitCode = 1;
});
