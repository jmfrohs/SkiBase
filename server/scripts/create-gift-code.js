/*
MIT License

Copyright (c) 2026 jmfrohs & lBader44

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

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const secret = String(process.env.GIFT_CODE_ADMIN_SECRET || "");
const origin = process.env.APP_ORIGIN || "http://localhost:3001";
const note = process.argv.slice(2).join(" ");

async function main() {
  if (secret.length < 32) {
    throw new Error(
      "Setze GIFT_CODE_ADMIN_SECRET in server/.env auf mindestens 32 Zeichen.",
    );
  }

  const response = await fetch(`${origin}/api/auth/subscription/gift-codes`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-skibase-admin-secret": secret,
    },
    body: JSON.stringify({ note }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || `HTTP ${response.status}`);

  console.log(`\nPro-Code: ${payload.giftCode.code}`);
  console.log(`Gültig bis: ${payload.giftCode.expiresAt}`);
  console.log("Der Code ist einmalig und schenkt dauerhaft SkiBase Pro.\n");
}

main().catch((error) => {
  console.error(`Code konnte nicht erstellt werden: ${error.message}`);
  process.exitCode = 1;
});
