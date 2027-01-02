import assert from "node:assert/strict";
import test from "node:test";
import { apiUrl, isNativeApp } from "../src/js/utils/api-url.js";

test("API paths stay relative in the PWA", () => {
  const previousCapacitor = globalThis.Capacitor;
  delete globalThis.Capacitor;

  try {
    assert.equal(isNativeApp(), false);
    assert.equal(apiUrl("/api/auth/me"), "/api/auth/me");
  } finally {
    if (previousCapacitor === undefined) delete globalThis.Capacitor;
    else globalThis.Capacitor = previousCapacitor;
  }
});

test("API paths use the production server in the native app", () => {
  const previousCapacitor = globalThis.Capacitor;
  globalThis.Capacitor = { isNativePlatform: () => true };

  try {
    assert.equal(isNativeApp(), true);
    assert.equal(
      apiUrl("/api/auth/me"),
      "https://skibase-app.duckdns.org/api/auth/me",
    );
  } finally {
    if (previousCapacitor === undefined) delete globalThis.Capacitor;
    else globalThis.Capacitor = previousCapacitor;
  }
});
