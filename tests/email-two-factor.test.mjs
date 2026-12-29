import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer as createHttpServer } from "node:http";
import { createServer as createSmtpServer } from "node:net";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after, before } from "node:test";
import { scryptSync, randomBytes } from "node:crypto";

const require = createRequire(import.meta.url);
const serverRequire = createRequire(path.resolve("server", "package.json"));
const authDataDir = mkdtempSync(path.join(tmpdir(), "skibase-email-2fa-"));
let smtpServer;
let httpServer;
let baseUrl;
let store;
let smtpMessages;
let emailCode;

function startSmtpServer() {
  const messages = [];
  const server = createSmtpServer((socket) => {
    let input = "";
    let message = "";
    let readingMessage = false;
    socket.write("220 skibase.test ESMTP\r\n");
    socket.on("data", (chunk) => {
      input += chunk.toString("utf8");
      let end;
      while ((end = input.indexOf("\r\n")) !== -1) {
        const line = input.slice(0, end);
        input = input.slice(end + 2);
        if (readingMessage) {
          if (line === ".") {
            readingMessage = false;
            messages.push(message);
            message = "";
            socket.write("250 2.0.0 accepted\r\n");
          } else {
            message += `${line.replace(/^\.\./, ".")}\n`;
          }
        } else if (/^(EHLO|HELO)/i.test(line)) {
          socket.write("250 skibase.test\r\n");
        } else if (/^DATA$/i.test(line)) {
          readingMessage = true;
          socket.write("354 end with <CRLF>.<CRLF>\r\n");
        } else if (/^QUIT$/i.test(line)) {
          socket.write("221 2.0.0 bye\r\n");
          socket.end();
        } else {
          socket.write("250 2.0.0 ok\r\n");
        }
      }
    });
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      server.removeListener("error", reject);
      resolve({
        server,
        port: server.address().port,
        messages,
      });
    });
  });
}

async function post(pathname, body, cookie) {
  return fetch(`${baseUrl}/api/auth${pathname}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

function challengeCookie(response) {
  const cookie = response.headers
    .getSetCookie()
    .find((value) => /^skibase_email_code=[^;]+;/.test(value));
  assert.ok(cookie, "expected the email verification cookie");
  return cookie.split(";", 1)[0];
}

function sessionCookie(response) {
  const cookie = response.headers
    .getSetCookie()
    .find((value) => /^skibase_session=[^;]+;/.test(value));
  assert.ok(cookie, "expected the authenticated session cookie");
  return cookie.split(";", 1)[0];
}

async function waitForCode(messages, afterCount = 0) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const message = messages.slice(afterCount).join("\n");
    const match = message.match(/Dein SkiBase-Code lautet:\s*(\d{6})/);
    if (match) return match[1];
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  assert.fail(
    `SMTP server did not receive an email code: ${messages.slice(afterCount).join("\n").slice(-1200)}`,
  );
}

before(async () => {
  const smtp = await startSmtpServer();
  smtpServer = smtp.server;
  smtpMessages = smtp.messages;
  process.env.AUTH_DATA_DIR = authDataDir;
  process.env.SMTP_HOST = "127.0.0.1";
  process.env.SMTP_PORT = String(smtp.port);
  process.env.SMTP_SECURE = "false";
  process.env.SMTP_FROM = "noreply@skibase.test";
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;

  store = require("../server/auth-store.js");
  const router = require("../server/routes/auth.js");
  emailCode = waitForCode.bind(null, smtpMessages);
  const app = serverRequire("express")();
  app.use(serverRequire("express").json());
  app.use("/api/auth", router);
  httpServer = createHttpServer(app);
  await new Promise((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${httpServer.address().port}`;
});

after(async () => {
  await Promise.all(
    [httpServer, smtpServer]
      .filter(Boolean)
      .map((server) => new Promise((resolve) => server.close(resolve))),
  );
});

function createTwoFactorUser(id, email, emailTwoFactorEnabled = true) {
  const salt = randomBytes(16).toString("hex");
  return store.create({
    id,
    email,
    passwordHash: `${salt}:${scryptSync("correct horse battery", salt, 64).toString("hex")}`,
    providers: [],
    credentials: [],
    emailTwoFactorEnabled,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
}

test("email two-factor authentication can be enabled and disabled from settings", async () => {
  const user = createTwoFactorUser(
    "email-2fa-settings",
    "settings@example.test",
    false,
  );
  const login = await post("/login", {
    email: user.email,
    password: "correct horse battery",
  });
  assert.equal(login.status, 200);
  const session = sessionCookie(login);
  const messageCount = smtpMessages.length;

  const enrollment = await post(
    "/email-2fa/enable",
    { currentPassword: "correct horse battery" },
    session,
  );
  assert.equal(enrollment.status, 200);
  const challenge = challengeCookie(enrollment);
  const code = await emailCode(messageCount);
  const enabled = await post(
    "/email-2fa/enable/verify",
    { code },
    `${session}; ${challenge}`,
  );
  assert.equal(enabled.status, 200);
  assert.equal((await enabled.json()).user.hasEmailTwoFactor, true);

  const emailChange = await fetch(`${baseUrl}/api/auth/profile`, {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      cookie: session,
    },
    body: JSON.stringify({
      email: "changed@example.test",
      currentPassword: "correct horse battery",
    }),
  });
  assert.equal(emailChange.status, 409);

  const disabled = await post(
    "/email-2fa/disable",
    { currentPassword: "correct horse battery" },
    session,
  );
  assert.equal(disabled.status, 200);
  assert.equal((await disabled.json()).user.hasEmailTwoFactor, false);
});

test("password login requires a one-time email code before creating a session", async () => {
  const user = createTwoFactorUser("email-2fa-login", "login@example.test");
  const login = await post("/login", {
    email: user.email,
    password: "correct horse battery",
    remember: true,
  });

  assert.equal(login.status, 200);
  assert.deepEqual(await login.json(), {
    requiresEmailCode: true,
    email: "l***@example.test",
  });
  const cookie = challengeCookie(login);
  assert.equal(
    login.headers
      .getSetCookie()
      .some((value) => value.startsWith("skibase_session=")),
    false,
  );

  const code = await emailCode(smtpMessages.length - 1);
  const invalid = await post(
    "/email-2fa/verify-login",
    { code: code === "000000" ? "000001" : "000000" },
    cookie,
  );
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).error, "Der Code ist ungültig.");

  const verified = await post("/email-2fa/verify-login", { code }, cookie);
  assert.equal(verified.status, 200);
  assert.equal((await verified.json()).user.id, user.id);
  assert.ok(
    verified.headers
      .getSetCookie()
      .some((value) => value.startsWith("skibase_session=")),
  );

  const reused = await post("/email-2fa/verify-login", { code }, cookie);
  assert.equal(reused.status, 400);
});

test("email code verification locks the pending login after five bad attempts", async () => {
  const user = createTwoFactorUser("email-2fa-lockout", "lockout@example.test");
  const login = await post("/login", {
    email: user.email,
    password: "correct horse battery",
  });
  const cookie = challengeCookie(login);
  const code = await emailCode(smtpMessages.length - 1);
  const wrongCode = code === "000000" ? "000001" : "000000";

  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const response = await post(
      "/email-2fa/verify-login",
      { code: wrongCode },
      cookie,
    );
    assert.equal(response.status, 400);
    const payload = await response.json();
    assert.equal(
      payload.error,
      attempt === 5
        ? "Zu viele falsche Eingaben. Bitte starte die Anmeldung erneut."
        : "Der Code ist ungültig.",
    );
  }
});
