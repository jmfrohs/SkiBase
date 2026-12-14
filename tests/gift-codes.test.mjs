import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
process.env.AUTH_DATA_DIR = mkdtempSync(path.join(tmpdir(), "skibase-gifts-"));
const store = require("../server/auth-store.js");

function createUser(id) {
  const now = new Date().toISOString();
  return store.create({
    id,
    email: `${id}@example.com`,
    firstName: "Gift",
    lastName: "Tester",
    passwordHash: null,
    providers: [],
    credentials: [],
    subscription: { plan: "free", trialStartedAt: now },
    createdAt: now,
    updatedAt: now,
  });
}

test("gift codes redeem once and permanently enable Pro", () => {
  const user = createUser("gift-user");
  const giftCode = store.createGiftCode("test friend");

  assert.match(giftCode.code, /^SKB-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/);
  assert.equal(giftCode.codeHash, undefined);

  const redeemed = store.redeemGiftCode(
    giftCode.code.toLowerCase().replaceAll("-", " "),
    user.id,
  );
  assert.equal(redeemed.subscription.plan, "pro");
  assert.equal(redeemed.subscription.source, "gift-code");
  assert.equal(redeemed.subscription.giftCodeId, giftCode.id);

  assert.throws(
    () => store.redeemGiftCode(giftCode.code, createUser("second-user").id),
    /gift-code-used/,
  );
});

test("gift codes expire exactly 24 hours after creation", () => {
  const expired = store.createGiftCode(
    "expired code",
    Date.now() - 24 * 60 * 60 * 1000 - 1,
  );
  assert.throws(
    () => store.redeemGiftCode(expired.code, createUser("expired-user").id),
    /gift-code-expired/,
  );
});

test("unknown gift codes cannot enable Pro", () => {
  const user = createUser("invalid-code-user");
  assert.throws(
    () => store.redeemGiftCode("SKB-NOT-VALID", user.id),
    /gift-code-invalid/,
  );
  assert.equal(store.findById(user.id).subscription.plan, "free");
});

test("gift codes can be listed without exposing their hash and removed by id", () => {
  const giftCode = store.createGiftCode("managed code");
  const listed = store.listGiftCodes();
  const found = listed.find((item) => item.id === giftCode.id);

  assert.equal(found.note, "managed code");
  assert.equal(found.status, "active");
  assert.equal(found.codeHash, undefined);
  assert.equal(found.code, undefined);
  assert.equal(store.removeGiftCode(giftCode.id), true);
  assert.equal(store.removeGiftCode(giftCode.id), false);
  assert.equal(
    store.listGiftCodes().some((item) => item.id === giftCode.id),
    false,
  );
});
