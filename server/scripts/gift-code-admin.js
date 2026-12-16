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
const action = process.argv[2];

function adminHeaders() {
  if (secret.length < 32) {
    throw new Error(
      "Setze GIFT_CODE_ADMIN_SECRET in server/.env auf mindestens 32 Zeichen.",
    );
  }
  return {
    "content-type": "application/json",
    "x-skibase-admin-secret": secret,
  };
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { ...adminHeaders(), ...(options.headers || {}) },
  });
  if (response.status === 204) return null;
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || `HTTP ${response.status}`);
  return payload;
}

function printGiftCodes(giftCodes) {
  if (!giftCodes.length) {
    console.log("Keine Pro-Codes vorhanden.");
    return;
  }

  console.table(
    giftCodes.map((giftCode) => ({
      ID: giftCode.id,
      Notiz: giftCode.note || "-",
      Status: giftCode.status,
      Erstellt: giftCode.createdAt,
      "Gültig bis": giftCode.expiresAt,
      Eingelöst: giftCode.redeemedAt || "-",
      Benutzer: giftCode.redeemedBy || "-",
    })),
  );
}

async function main() {
  if (action === "list") {
    const { giftCodes } = await request(
      `${origin}/api/auth/subscription/gift-codes`,
    );
    printGiftCodes(giftCodes);
    return;
  }

  if (action === "remove") {
    const id = process.argv[3];
    if (!id) throw new Error("Verwendung: npm run gift-code:remove -- <id>");
    await request(
      `${origin}/api/auth/subscription/gift-codes/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    );
    console.log(
      `Pro-Code ${id} wurde entfernt; eine zugehörige Pro-Freischaltung wurde gegebenenfalls widerrufen.`,
    );
    return;
  }

  throw new Error("Unbekannte Aktion. Verwende list oder remove.");
}

main().catch((error) => {
  console.error(`Pro-Code-Verwaltung fehlgeschlagen: ${error.message}`);
  process.exitCode = 1;
});
