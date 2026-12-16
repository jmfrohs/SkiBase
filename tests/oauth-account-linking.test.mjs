import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const authDataDir = mkdtempSync(path.join(tmpdir(), "skibase-auth-"));
process.env.AUTH_DATA_DIR = authDataDir;

const store = require("../server/auth-store.js");
const { oauthUser } = require("../server/routes/auth.js");

test("a verified OAuth login securely claims a password-only account", () => {
  const now = new Date().toISOString();
  const user = store.create({
    id: "password-only-user",
    email: "victim@example.com",
    firstName: "Victim",
    lastName: "",
    passwordHash: "attacker-controlled-hash",
    providers: [],
    credentials: [{ id: "attacker-passkey" }],
    createdAt: now,
    updatedAt: now,
  });
  store.addSession("old-session-hash", user.id, Date.now() + 60_000);

  const claimed = oauthUser(
    "google",
    "verified-google-subject",
    user.email,
    user.firstName,
    user.lastName,
  );

  assert.equal(claimed.id, user.id);
  assert.equal(claimed.passwordHash, null);
  assert.deepEqual(claimed.credentials, []);
  assert.deepEqual(claimed.providers, [
    { provider: "google", subject: "verified-google-subject" },
  ]);
  assert.equal(store.findSession("old-session-hash"), null);
});

test("an OAuth provider cannot silently replace another provider", () => {
  const now = new Date().toISOString();
  const user = store.create({
    id: "google-user",
    email: "provider@example.com",
    firstName: "",
    lastName: "",
    passwordHash: null,
    providers: [{ provider: "google", subject: "google-subject" }],
    credentials: [],
    createdAt: now,
    updatedAt: now,
  });

  assert.throws(
    () =>
      oauthUser(
        "other-provider",
        "other-subject",
        "provider@example.com",
        "First",
        "Last",
      ),
    /anderen Anmeldeanbieter/,
  );
  assert.deepEqual(store.findById(user.id).providers, [
    { provider: "google", subject: "google-subject" },
  ]);
});
