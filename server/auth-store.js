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

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const DATA_DIR = process.env.AUTH_DATA_DIR
  ? path.resolve(process.env.AUTH_DATA_DIR)
  : path.join(__dirname, "data");
const STORE_PATH = path.join(DATA_DIR, "users.enc.json");
const KEY_PATH = path.join(DATA_DIR, ".auth-key");

function loadEncryptionKey() {
  if (process.env.AUTH_ENCRYPTION_KEY) {
    const key = Buffer.from(process.env.AUTH_ENCRYPTION_KEY, "base64");
    if (key.length !== 32) {
      throw new Error(
        "AUTH_ENCRYPTION_KEY must be a base64-encoded 32-byte key.",
      );
    }
    return key;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  if (!fs.existsSync(KEY_PATH)) {
    fs.writeFileSync(KEY_PATH, crypto.randomBytes(32).toString("base64"), {
      encoding: "utf8",
      mode: 0o600,
      flag: "wx",
    });
  }

  const key = Buffer.from(fs.readFileSync(KEY_PATH, "utf8").trim(), "base64");
  if (key.length !== 32) {
    throw new Error("The local authentication key is invalid.");
  }
  return key;
}

function encryptStore(users, key) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(users), "utf8");
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return JSON.stringify({
    version: 1,
    iv: iv.toString("base64"),
    tag: authTag.toString("base64"),
    ciphertext: ciphertext.toString("base64"),
  });
}

function decryptStore(raw, key) {
  const payload = JSON.parse(raw);
  if (payload.version !== 1)
    throw new Error("Unsupported authentication store version.");

  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(payload.iv, "base64"),
  );
  decipher.setAuthTag(Buffer.from(payload.tag, "base64"));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, "base64")),
    decipher.final(),
  ]);
  const data = JSON.parse(plaintext.toString("utf8"));
  if (Array.isArray(data)) return { users: data, sessions: [] };
  return {
    users: Array.isArray(data.users) ? data.users : [],
    sessions: Array.isArray(data.sessions) ? data.sessions : [],
  };
}

class AuthStore {
  constructor() {
    this.key = loadEncryptionKey();
    const data = fs.existsSync(STORE_PATH)
      ? decryptStore(fs.readFileSync(STORE_PATH, "utf8"), this.key)
      : { users: [], sessions: [] };
    this.users = data.users;
    this.sessions = data.sessions;
  }

  persist() {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    const temporaryPath = `${STORE_PATH}.${process.pid}.tmp`;
    fs.writeFileSync(
      temporaryPath,
      encryptStore({ users: this.users, sessions: this.sessions }, this.key),
      {
        encoding: "utf8",
        mode: 0o600,
      },
    );
    fs.renameSync(temporaryPath, STORE_PATH);
  }

  normalizeEmail(email) {
    return String(email || "")
      .trim()
      .toLowerCase();
  }

  findByEmail(email) {
    const normalized = this.normalizeEmail(email);
    return this.users.find((user) => user.email === normalized);
  }

  findById(id) {
    return this.users.find((user) => user.id === id);
  }

  findByProvider(provider, subject) {
    return this.users.find((user) =>
      user.providers?.some(
        (account) =>
          account.provider === provider && account.subject === subject,
      ),
    );
  }

  create(user) {
    this.users.push(user);
    this.persist();
    return user;
  }

  update(id, changes) {
    const user = this.findById(id);
    if (!user) return null;
    Object.assign(user, changes);
    user.updatedAt = new Date().toISOString();
    this.persist();
    return user;
  }

  delete(id) {
    const previousLength = this.users.length;
    this.users = this.users.filter((user) => user.id !== id);
    if (this.users.length !== previousLength) this.persist();
    return this.users.length !== previousLength;
  }

  findSession(tokenHash) {
    const session = this.sessions.find(
      (item) => item.tokenHash === tokenHash && item.expiresAt > Date.now(),
    );
    if (session) return session;
    if (this.sessions.some((item) => item.tokenHash === tokenHash)) {
      this.sessions = this.sessions.filter(
        (item) => item.tokenHash !== tokenHash && item.expiresAt > Date.now(),
      );
      this.persist();
    }
    return null;
  }

  addSession(tokenHash, userId, expiresAt, remember = false) {
    this.sessions = this.sessions.filter(
      (session) => session.expiresAt > Date.now(),
    );
    this.sessions.push({
      tokenHash,
      userId,
      expiresAt,
      remember,
      createdAt: Date.now(),
    });
    this.persist();
  }

  deleteSession(tokenHash) {
    const previousLength = this.sessions.length;
    this.sessions = this.sessions.filter(
      (session) => session.tokenHash !== tokenHash,
    );
    if (this.sessions.length !== previousLength) this.persist();
  }

  deleteUserSessions(userId) {
    this.sessions = this.sessions.filter(
      (session) => session.userId !== userId,
    );
    this.persist();
  }
}

module.exports = new AuthStore();
