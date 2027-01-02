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

import { apiUrl, isNativeApp } from "../utils/api-url.js";

const form = document.getElementById("authForm");
const email = document.getElementById("email");
const password = document.getElementById("password");
const remember = document.getElementById("remember");
const status = document.getElementById("authStatus");
const submitButton = document.getElementById("submitButton");
const loginMode = document.getElementById("loginMode");
const registerMode = document.getElementById("registerMode");
const passkeySetupOption = document.getElementById("passkeySetupOption");
const passkeyLogin = document.getElementById("passkeyLogin");
const emailCodeFields = document.getElementById("emailCodeFields");
const emailCode = document.getElementById("emailCode");
const emailCodeAddress = document.getElementById("emailCodeAddress");
const resendEmailCode = document.getElementById("resendEmailCode");
const emailField = document.getElementById("emailField");
const passwordField = document.getElementById("passwordField");
const rememberField = document.getElementById("rememberField");
const rememberInput = document.getElementById("remember");
const authModeTabs = document.getElementById("authModeTabs");
const socialLoginDivider = document.getElementById("socialLoginDivider");
const socialLoginOptions = document.getElementById("socialLoginOptions");
let mode = "login";
let stage = "credentials";
let passkeysEnabled = true;

function setStatus(message, isError = true) {
  status.textContent = message;
  status.classList.toggle("text-red-300", isError);
  status.classList.toggle("text-emerald-400", !isError);
}

async function api(path, options = {}) {
  const response = await fetch(apiUrl(`/api/auth${path}`), {
    headers: { "content-type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  if (response.status === 204) return null;
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error(
      "Der SkiBase-Server ist nicht erreichbar. Bitte starte die App mit `npm start`.",
    );
  }
  const payload = await response.json();
  if (!response.ok)
    throw new Error(payload.error || "Die Anfrage ist fehlgeschlagen.");
  return payload;
}

function setMode(nextMode) {
  showCredentialStage();
  mode = nextMode;
  const registering = mode === "register";
  loginMode.classList.toggle("bg-primary", !registering);
  loginMode.classList.toggle("text-white", !registering);
  loginMode.classList.toggle("text-off-white/55", registering);
  registerMode.classList.toggle("bg-primary", registering);
  registerMode.classList.toggle("text-white", registering);
  registerMode.classList.toggle("text-off-white/55", !registering);
  loginMode.setAttribute("aria-selected", String(!registering));
  registerMode.setAttribute("aria-selected", String(registering));
  submitButton.textContent = registering ? "Konto erstellen" : "Anmelden";
  password.autocomplete = registering ? "new-password" : "current-password";
  passkeySetupOption.classList.add("hidden");
  passkeySetupOption.classList.remove("flex");
  setStatus("");
}

function showEmailCodeStage(maskedEmail = "") {
  stage = "emailCode";
  emailField.hidden = true;
  passwordField.hidden = true;
  rememberField.hidden = true;
  passkeySetupOption.hidden = true;
  passkeyLogin.hidden = true;
  authModeTabs.hidden = true;
  socialLoginDivider.hidden = true;
  socialLoginOptions.hidden = true;
  emailCodeAddress.textContent =
    maskedEmail || "deine hinterlegte E-Mail-Adresse";
  emailCodeFields.classList.remove("hidden");
  emailCode.required = true;
  email.disabled = true;
  password.disabled = true;
  password.value = "";
  rememberInput.disabled = true;
  submitButton.textContent = "Code bestätigen";
  emailCode.focus();
}

function showCredentialStage() {
  stage = "credentials";
  emailField.hidden = false;
  passwordField.hidden = false;
  rememberField.hidden = false;
  passkeySetupOption.hidden = false;
  passkeyLogin.hidden = !passkeysEnabled;
  authModeTabs.hidden = false;
  socialLoginDivider.hidden = false;
  socialLoginOptions.hidden = false;
  emailCodeFields.classList.add("hidden");
  emailCode.required = false;
  emailCode.value = "";
  email.disabled = false;
  password.disabled = false;
  rememberInput.disabled = false;
  submitButton.textContent =
    mode === "register" ? "Konto erstellen" : "Anmelden";
}

function bufferToBase64url(buffer) {
  let binary = "";
  new Uint8Array(buffer).forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

function base64urlToBuffer(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0)).buffer;
}

function prepareRequestOptions(options) {
  options.challenge = base64urlToBuffer(options.challenge);
  options.allowCredentials = (options.allowCredentials || []).map(
    (credential) => ({
      ...credential,
      id: base64urlToBuffer(credential.id),
    }),
  );
  return options;
}

function credentialToJSON(credential) {
  return {
    id: credential.id,
    rawId: bufferToBase64url(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: bufferToBase64url(credential.response.clientDataJSON),
      ...(credential.response.attestationObject
        ? {
            attestationObject: bufferToBase64url(
              credential.response.attestationObject,
            ),
          }
        : {}),
      ...(credential.response.authenticatorData
        ? {
            authenticatorData: bufferToBase64url(
              credential.response.authenticatorData,
            ),
            signature: bufferToBase64url(credential.response.signature),
            userHandle: credential.response.userHandle
              ? bufferToBase64url(credential.response.userHandle)
              : null,
          }
        : {}),
    },
    clientExtensionResults: credential.getClientExtensionResults(),
    authenticatorAttachment: credential.authenticatorAttachment,
  };
}

loginMode.addEventListener("click", () => setMode("login"));
registerMode.addEventListener("click", () => setMode("register"));

document.getElementById("togglePassword").addEventListener("click", () => {
  const show = password.type === "password";
  password.type = show ? "text" : "password";
  document.getElementById("passwordIcon").textContent = show
    ? "visibility_off"
    : "visibility";
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  submitButton.disabled = true;
  try {
    if (stage === "emailCode") {
      setStatus("Code wird geprüft …", false);
      await api("/email-2fa/verify-login", {
        method: "POST",
        body: JSON.stringify({ code: emailCode.value }),
      });
      window.location.assign("profile.html");
      return;
    }

    setStatus(
      mode === "register" ? "Konto wird erstellt …" : "Anmeldung läuft …",
      false,
    );
    const payload = await api(`/${mode}`, {
      method: "POST",
      body: JSON.stringify({
        email: email.value,
        password: password.value,
        remember: remember.checked,
      }),
    });
    if (mode === "register") {
      password.value = "";
      setMode("login");
      setStatus(payload.message, false);
      return;
    }
    if (payload.requiresEmailCode) {
      showEmailCodeStage(payload.email);
      setStatus("Bitte bestätige den Code aus deiner E-Mail.", false);
      return;
    }
    window.location.assign("profile.html");
  } catch (error) {
    setStatus(error.message);
  } finally {
    submitButton.disabled = false;
  }
});

resendEmailCode.addEventListener("click", async () => {
  resendEmailCode.disabled = true;
  try {
    const payload = await api("/email-2fa/resend-login", {
      method: "POST",
      body: "{}",
    });
    setStatus(payload.message, false);
  } catch (error) {
    setStatus(error.message);
  } finally {
    resendEmailCode.disabled = false;
  }
});

document
  .getElementById("cancelEmailCode")
  .addEventListener("click", async () => {
    try {
      await api("/email-2fa/cancel-login", {
        method: "POST",
        body: "{}",
      });
    } catch (error) {
      setStatus(error.message);
      return;
    }
    showCredentialStage();
    setStatus("");
  });

passkeyLogin.addEventListener("click", async () => {
  if (!window.PublicKeyCredential) {
    setStatus("Dieser Browser unterstützt keine Face ID-/Passkey-Anmeldung.");
    return;
  }
  if (!email.value.trim()) {
    setStatus("Bitte gib zuerst deine E-Mail-Adresse ein.");
    email.focus();
    return;
  }
  passkeyLogin.disabled = true;
  try {
    const options = await api("/webauthn/login/options", {
      method: "POST",
      body: JSON.stringify({ email: email.value }),
    });
    const credential = await navigator.credentials.get({
      publicKey: prepareRequestOptions(options),
    });
    const result = await api("/webauthn/login/verify", {
      method: "POST",
      body: JSON.stringify({
        email: email.value,
        remember: remember.checked,
        response: credentialToJSON(credential),
      }),
    });
    if (result.requiresEmailCode) {
      showEmailCodeStage(result.email);
      setStatus("Bitte bestätige den Code aus deiner E-Mail.", false);
      return;
    }
    window.location.assign("profile.html");
  } catch (error) {
    setStatus(
      error.name === "NotAllowedError"
        ? "Die Passkey-Anmeldung wurde abgebrochen."
        : error.message,
    );
  } finally {
    passkeyLogin.disabled = false;
  }
});

const googleLogin = document.getElementById("googleLogin");
googleLogin.addEventListener("click", (event) => {
  if (event.currentTarget.dataset.disabled === "true") {
    event.preventDefault();
    setStatus("Diese Anmeldung ist noch nicht auf dem Server konfiguriert.");
  }
});

async function initialize() {
  setMode("login");
  if (isNativeApp()) {
    passkeysEnabled = false;
    passkeyLogin.hidden = true;
    googleLogin.hidden = true;
    socialLoginDivider.hidden = true;
    socialLoginOptions.hidden = true;
  }
  const error = new URLSearchParams(window.location.search).get("oauth");
  if (error) {
    setStatus(
      error === "unavailable"
        ? "Diese Anmeldung ist noch nicht auf dem Server konfiguriert."
        : "Die externe Anmeldung konnte nicht abgeschlossen werden.",
    );
  }
  try {
    const config = await api("/config");
    if (!config.googleEnabled) googleLogin.dataset.disabled = "true";
    if (!config.passkeysEnabled || isNativeApp()) {
      passkeysEnabled = false;
      passkeyLogin.hidden = true;
    }
  } catch (error) {
    console.error("Anmeldekonfiguration konnte nicht geladen werden:", error);
  }
  const emailTwoFactor = new URLSearchParams(window.location.search).get(
    "email2fa",
  );
  if (emailTwoFactor === "required") {
    showEmailCodeStage();
    setStatus("Bitte bestätige den Code aus deiner E-Mail.", false);
  } else if (emailTwoFactor === "unavailable") {
    setStatus(
      "Der E-Mail-Code konnte nicht zugestellt werden. Bitte versuche es später erneut.",
    );
  }
}

initialize();
