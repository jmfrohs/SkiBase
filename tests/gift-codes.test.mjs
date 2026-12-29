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

test("removing a redeemed gift code revokes and persists its Pro grant", () => {
  const user = createUser("revoked-user");
  const giftCode = store.createGiftCode();
  store.redeemGiftCode(giftCode.code, user.id);

  assert.equal(store.removeGiftCode(giftCode.id), true);
  assert.equal(user.subscription.plan, "free");
  assert.ok(user.subscription.freeSelectedAt);
  assert.equal(user.subscription.giftCodeId, undefined);
  assert.equal(user.subscription.giftedAt, undefined);

  delete require.cache[require.resolve("../server/auth-store.js")];
  const reloaded = require("../server/auth-store.js");
  assert.equal(reloaded.findById(user.id).subscription.plan, "free");
  assert.equal(
    reloaded.listGiftCodes().some((item) => item.id === giftCode.id),
    false,
  );
});

test("removing an already deleted code repairs its remaining Pro grant", () => {
  const user = createUser("legacy-revoked-user");
  delete user.subscription.trialStartedAt;
  const giftCode = store.createGiftCode();
  store.redeemGiftCode(giftCode.code, user.id);
  store.giftCodes = store.giftCodes.filter((item) => item.id !== giftCode.id);
  store.persist();

  assert.equal(store.removeGiftCode(giftCode.id), true);
  assert.equal(user.subscription.plan, "free");
  assert.ok(user.subscription.trialStartedAt);
  assert.ok(user.subscription.freeSelectedAt);
  assert.equal(store.removeGiftCode(giftCode.id), false);
});

test("removing a gift code preserves unrelated or active paid Pro", () => {
  const paidUser = createUser("paid-gift-user");
  const paidGift = store.createGiftCode();
  store.redeemGiftCode(paidGift.code, paidUser.id);
  paidUser.subscription.billing = {
    subscriptionId: "sub_paid",
    status: "active",
  };

  const otherUser = createUser("other-pro-user");
  const otherGift = store.createGiftCode();
  store.redeemGiftCode(otherGift.code, otherUser.id);
  otherUser.subscription.source = "stripe";

  assert.equal(store.removeGiftCode(paidGift.id), true);
  assert.equal(paidUser.subscription.plan, "pro");
  assert.equal(paidUser.subscription.source, "stripe");
  assert.equal(store.removeGiftCode(otherGift.id), true);
  assert.equal(otherUser.subscription.plan, "pro");
  assert.equal(otherUser.subscription.source, "stripe");
});
