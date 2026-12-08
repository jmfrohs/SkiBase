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

import { t } from "../lang/lang.js";
import { createAvatarDataUrl, renderAvatar } from "../utils/avatar.js";

const form = document.getElementById("profileForm");
const firstName = document.getElementById("firstName");
const lastName = document.getElementById("lastName");
const email = document.getElementById("email");
const password = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const passwordVisibilityIcon = document.getElementById(
  "passwordVisibilityIcon",
);
const previewName = document.getElementById("profilePreviewName");
const status = document.getElementById("profileStatus");
const passkeyButton = document.getElementById("setupPasskey");
const passkeyStatus = document.getElementById("passkeyStatus");
const profileAvatar = document.getElementById("profileAvatar");
const profileAvatarFallback = document.getElementById("profileAvatarFallback");
const avatarEditor = document.getElementById("avatarEditor");
const avatarEditorPreview = document.getElementById("avatarEditorPreview");
const avatarEditorFallback = document.getElementById("avatarEditorFallback");
const avatarFile = document.getElementById("avatarFile");
const saveAvatar = document.getElementById("saveAvatar");
const removeAvatar = document.getElementById("removeAvatar");
const avatarStatus = document.getElementById("avatarStatus");
let currentUser = null;
let statusTimeout;
let pendingAvatar = "";

async function api(path, options = {}) {
  const response = await fetch(`/api/auth${path}`, {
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
  if (!response.ok) {
    const error = new Error(payload.error || "Die Anfrage ist fehlgeschlagen.");
    error.status = response.status;
    throw error;
  }
  return payload;
}

function currentPasswordFor(action) {
  if (!currentUser?.hasPassword) return "";
  return window.prompt(
    `Bitte gib dein aktuelles Passwort ein, um ${action} zu bestätigen.`,
  );
}

function showStatus(message, isError = false) {
  window.clearTimeout(statusTimeout);
  status.textContent = message;
  status.classList.toggle("text-red-300", isError);
  status.classList.toggle("text-emerald-400", !isError);
  statusTimeout = window.setTimeout(() => {
    status.textContent = "";
  }, 4500);
}

function updatePreview() {
  const fullName = `${firstName.value.trim()} ${lastName.value.trim()}`.trim();
  previewName.textContent = fullName || t("profile.account");
}

function fillForm(profile) {
  firstName.value = profile.firstName || "";
  lastName.value = profile.lastName || "";
  email.value = profile.email || "";
  password.value = "";
  updatePreview();
  renderAvatar(profileAvatar, profileAvatarFallback, profile.avatar);
  passkeyStatus.textContent = profile.hasPasskey
    ? "Für dieses Konto ist bereits ein Passkey gespeichert."
    : "Face ID oder Passkey für dieses Konto einrichten.";
  passkeyButton.textContent = profile.hasPasskey
    ? "Weiteren Passkey einrichten"
    : "Face ID / Passkey einrichten";
}

function setAvatarBusy(busy) {
  saveAvatar.disabled = busy || !pendingAvatar;
  removeAvatar.disabled = busy || !currentUser?.avatar;
  document.getElementById("chooseAvatar").disabled = busy;
}

function showAvatarError(error) {
  const messages = {
    "image-type": t("profile.avatarTypeError"),
    "image-size": t("profile.avatarSizeError"),
    "image-invalid": t("profile.avatarInvalid"),
  };
  avatarStatus.textContent =
    messages[error.message] || error.message || t("profile.avatarInvalid");
}

document.getElementById("editProfileAvatar").addEventListener("click", () => {
  pendingAvatar = "";
  avatarFile.value = "";
  avatarStatus.textContent = "";
  renderAvatar(
    avatarEditorPreview,
    avatarEditorFallback,
    currentUser?.avatar || "",
  );
  setAvatarBusy(false);
  avatarEditor.showModal();
});

document.getElementById("closeAvatarEditor").addEventListener("click", () => {
  avatarEditor.close();
});

document.getElementById("chooseAvatar").addEventListener("click", () => {
  avatarFile.click();
});

avatarFile.addEventListener("change", async () => {
  const [file] = avatarFile.files;
  if (!file) return;
  avatarStatus.textContent = "";
  try {
    setAvatarBusy(true);
    pendingAvatar = await createAvatarDataUrl(file);
    renderAvatar(avatarEditorPreview, avatarEditorFallback, pendingAvatar);
  } catch (error) {
    pendingAvatar = "";
    showAvatarError(error);
  } finally {
    setAvatarBusy(false);
  }
});

saveAvatar.addEventListener("click", async () => {
  if (!pendingAvatar) return;
  setAvatarBusy(true);
  avatarStatus.textContent = "";
  try {
    const { user } = await api("/avatar", {
      method: "PATCH",
      body: JSON.stringify({ avatar: pendingAvatar }),
    });
    currentUser = user;
    fillForm(user);
    avatarEditor.close();
    showStatus(t("profile.avatarSaved"));
  } catch (error) {
    showAvatarError(error);
  } finally {
    setAvatarBusy(false);
  }
});

removeAvatar.addEventListener("click", async () => {
  if (!currentUser?.avatar) return;
  setAvatarBusy(true);
  avatarStatus.textContent = "";
  try {
    const { user } = await api("/avatar", { method: "DELETE" });
    currentUser = user;
    fillForm(user);
    avatarEditor.close();
    showStatus(t("profile.avatarRemoved"));
  } catch (error) {
    showAvatarError(error);
  } finally {
    setAvatarBusy(false);
  }
});

function resetPasswordVisibility() {
  password.type = "password";
  passwordVisibilityIcon.textContent = "visibility";
  togglePassword.title = t("profile.showPassword");
  togglePassword.setAttribute("aria-label", t("profile.showPassword"));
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

function credentialToJSON(credential) {
  return {
    id: credential.id,
    rawId: bufferToBase64url(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: bufferToBase64url(credential.response.clientDataJSON),
      attestationObject: bufferToBase64url(
        credential.response.attestationObject,
      ),
    },
    clientExtensionResults: credential.getClientExtensionResults(),
    authenticatorAttachment: credential.authenticatorAttachment,
  };
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  try {
    const requiresConfirmation =
      email.value.trim().toLowerCase() !== currentUser.email ||
      Boolean(password.value);
    const currentPassword = requiresConfirmation
      ? currentPasswordFor("die sicheren Kontodaten zu ändern")
      : "";
    if (requiresConfirmation && currentPassword === null) return;
    const { user } = await api("/profile", {
      method: "PATCH",
      body: JSON.stringify({
        firstName: firstName.value,
        lastName: lastName.value,
        email: email.value,
        ...(requiresConfirmation ? { currentPassword } : {}),
        ...(password.value ? { password: password.value } : {}),
      }),
    });
    currentUser = user;
    fillForm(user);
    resetPasswordVisibility();
    showStatus(t("profile.saved"));
  } catch (error) {
    console.error("Profil konnte nicht gespeichert werden:", error);
    showStatus(error.message || t("profile.saveError"), true);
  }
});

[firstName, lastName].forEach((field) =>
  field.addEventListener("input", updatePreview),
);

togglePassword.addEventListener("click", () => {
  const shouldShow = password.type === "password";
  password.type = shouldShow ? "text" : "password";
  passwordVisibilityIcon.textContent = shouldShow
    ? "visibility_off"
    : "visibility";
  const label = t(shouldShow ? "profile.hidePassword" : "profile.showPassword");
  togglePassword.title = label;
  togglePassword.setAttribute("aria-label", label);
});

passkeyButton.addEventListener("click", async () => {
  if (!window.PublicKeyCredential) {
    showStatus(
      "Dieser Browser unterstützt keine Face ID-/Passkey-Anmeldung.",
      true,
    );
    return;
  }
  passkeyButton.disabled = true;
  try {
    const currentPassword = currentPasswordFor(
      "einen neuen Passkey einzurichten",
    );
    if (currentPassword === null) return;
    const options = await api("/webauthn/register/options", {
      method: "POST",
      body: JSON.stringify({ currentPassword }),
    });
    options.challenge = base64urlToBuffer(options.challenge);
    options.user.id = base64urlToBuffer(options.user.id);
    options.excludeCredentials = (options.excludeCredentials || []).map(
      (credential) => ({
        ...credential,
        id: base64urlToBuffer(credential.id),
      }),
    );
    const credential = await navigator.credentials.create({
      publicKey: options,
    });
    await api("/webauthn/register/verify", {
      method: "POST",
      body: JSON.stringify(credentialToJSON(credential)),
    });
    currentUser.hasPasskey = true;
    fillForm(currentUser);
    showStatus("Face ID / Passkey wurde sicher gespeichert.");
  } catch (error) {
    showStatus(
      error.name === "NotAllowedError"
        ? "Die Passkey-Einrichtung wurde abgebrochen."
        : error.message,
      true,
    );
  } finally {
    passkeyButton.disabled = false;
  }
});

document.getElementById("logoutProfile").addEventListener("click", async () => {
  try {
    await api("/logout", { method: "POST", body: "{}" });
    window.location.assign("login.html");
  } catch (error) {
    showStatus(error.message, true);
  }
});

document.getElementById("resetProfile").addEventListener("click", async () => {
  if (!window.confirm(t("profile.resetConfirm"))) return;
  try {
    const { user } = await api("/profile", {
      method: "PATCH",
      body: JSON.stringify({
        firstName: "",
        lastName: "",
        email: currentUser.email,
      }),
    });
    currentUser = user;
    fillForm(user);
    showStatus(t("profile.resetComplete"));
  } catch (error) {
    showStatus(error.message || t("profile.resetError"), true);
  }
});

document.getElementById("deleteProfile").addEventListener("click", async () => {
  if (!window.confirm(t("profile.deleteConfirm"))) return;
  const currentPassword = currentPasswordFor("dein Konto zu löschen");
  if (currentPassword === null) return;
  try {
    await api("/account", {
      method: "DELETE",
      body: JSON.stringify({ currentPassword }),
    });
    window.location.assign("login.html");
  } catch (error) {
    showStatus(error.message || t("profile.deleteError"), true);
  }
});

window.addEventListener("skibase:languagechange", () => {
  if (!firstName.value.trim() && !lastName.value.trim()) updatePreview();
  resetPasswordVisibility();
});

async function initialize() {
  try {
    const { user } = await api("/me");
    currentUser = user;
    fillForm(user);
  } catch (error) {
    if (error.status === 401) {
      window.location.replace("login.html");
      return;
    }
    console.error("Profil konnte nicht geladen werden:", error);
    showStatus(t("profile.saveError"), true);
  }
}

initialize();
