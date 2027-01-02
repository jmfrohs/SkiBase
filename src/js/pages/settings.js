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

import { getLanguage, setLanguage, t } from "../lang/lang.js";
import { apiUrl } from "../utils/api-url.js";

const languageSelect = document.getElementById("languageSelect");
const securityStatus = document.getElementById("emailTwoFactorStatus");
const enableButton = document.getElementById("enableEmailTwoFactor");
const disableButton = document.getElementById("disableEmailTwoFactor");
const loginLink = document.getElementById("emailTwoFactorLogin");
const enrollment = document.getElementById("emailTwoFactorEnrollment");
const codeInput = document.getElementById("emailTwoFactorCode");
const verifyButton = document.getElementById("verifyEmailTwoFactorCode");
const resendButton = document.getElementById("resendEmailTwoFactorCode");
let account = null;
let emailOtpAvailable = false;

async function api(path, options = {}) {
  const response = await fetch(apiUrl(`/api/auth${path}`), {
    headers: {
      "content-type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });
  if (response.status === 204) return null;
  const payload = await response.json();
  if (!response.ok) {
    const error = new Error(payload.error || t("settings.securityError"));
    error.status = response.status;
    throw error;
  }
  return payload;
}

function renderSecurity() {
  if (!account) return;
  enableButton.classList.toggle(
    "hidden",
    account.hasEmailTwoFactor || !emailOtpAvailable,
  );
  disableButton.classList.toggle("hidden", !account.hasEmailTwoFactor);
  securityStatus.textContent = account.hasEmailTwoFactor
    ? t("settings.emailTwoFactorActive")
    : emailOtpAvailable
      ? t("settings.emailTwoFactorInactive")
      : t("settings.emailTwoFactorUnavailable");
  securityStatus.classList.toggle(
    "text-emerald-400",
    account.hasEmailTwoFactor,
  );
  securityStatus.classList.toggle(
    "text-off-white/55",
    !account.hasEmailTwoFactor,
  );
  securityStatus.classList.remove("text-red-300");
}

function currentPassword() {
  if (!account.hasPassword) return "";
  const password = window.prompt(t("settings.confirmPassword"));
  if (password === null) return null;
  if (!password) {
    securityStatus.textContent = t("settings.passwordRequired");
    securityStatus.classList.add("text-red-300");
    return null;
  }
  return password;
}

async function loadSecurity() {
  try {
    const [me, config] = await Promise.all([api("/me"), api("/config")]);
    account = me.user;
    emailOtpAvailable = config.emailOtpAvailable;
    renderSecurity();
  } catch (error) {
    if (error.status === 401) {
      securityStatus.textContent = t("settings.signInForSecurity");
      loginLink.classList.remove("hidden");
    } else {
      securityStatus.textContent = error.message || t("settings.securityError");
    }
    securityStatus.classList.add("text-red-300");
  }
}

enableButton.addEventListener("click", async () => {
  const password = currentPassword();
  if (password === null) return;
  enableButton.disabled = true;
  try {
    await api("/email-2fa/enable", {
      method: "POST",
      body: JSON.stringify({ currentPassword: password }),
    });
    enrollment.classList.remove("hidden");
    enableButton.classList.add("hidden");
    codeInput.focus();
    securityStatus.textContent = t("settings.emailCodeSent");
    securityStatus.classList.remove("text-red-300");
  } catch (error) {
    securityStatus.textContent = error.message;
    securityStatus.classList.add("text-red-300");
  } finally {
    enableButton.disabled = false;
  }
});

verifyButton.addEventListener("click", async () => {
  if (!codeInput.reportValidity()) return;
  verifyButton.disabled = true;
  try {
    const result = await api("/email-2fa/enable/verify", {
      method: "POST",
      body: JSON.stringify({ code: codeInput.value }),
    });
    account = result.user;
    enrollment.classList.add("hidden");
    codeInput.value = "";
    renderSecurity();
  } catch (error) {
    securityStatus.textContent = error.message;
    securityStatus.classList.add("text-red-300");
  } finally {
    verifyButton.disabled = false;
  }
});

resendButton.addEventListener("click", async () => {
  resendButton.disabled = true;
  try {
    const result = await api("/email-2fa/enable/resend", {
      method: "POST",
      body: "{}",
    });
    securityStatus.textContent = result.message;
    securityStatus.classList.remove("text-red-300");
  } catch (error) {
    securityStatus.textContent = error.message;
    securityStatus.classList.add("text-red-300");
  } finally {
    resendButton.disabled = false;
  }
});

document
  .getElementById("cancelEmailTwoFactor")
  .addEventListener("click", async () => {
    try {
      await api("/email-2fa/enable/cancel", {
        method: "POST",
        body: "{}",
      });
      enrollment.classList.add("hidden");
      enableButton.classList.remove("hidden");
      codeInput.value = "";
      securityStatus.textContent = t("settings.emailTwoFactorInactive");
      securityStatus.classList.remove("text-red-300");
    } catch (error) {
      securityStatus.textContent = error.message;
      securityStatus.classList.add("text-red-300");
    }
  });

disableButton.addEventListener("click", async () => {
  const password = currentPassword();
  if (password === null) return;
  disableButton.disabled = true;
  try {
    const result = await api("/email-2fa/disable", {
      method: "POST",
      body: JSON.stringify({ currentPassword: password }),
    });
    account = result.user;
    renderSecurity();
  } catch (error) {
    securityStatus.textContent = error.message;
    securityStatus.classList.add("text-red-300");
  } finally {
    disableButton.disabled = false;
  }
});

languageSelect.value = getLanguage();
languageSelect.addEventListener("change", () => {
  setLanguage(languageSelect.value);
  renderSecurity();
});

const layoutButtons = [
  [document.getElementById("settings-layout-mobile"), "mobile"],
  [document.getElementById("settings-layout-desktop"), "desktop"],
];

function syncLayoutButtons() {
  const currentLayout = window.skiBaseLayout.get();
  for (const [button, layout] of layoutButtons) {
    const selected = currentLayout === layout;
    button.setAttribute("aria-pressed", String(selected));
    button.classList.toggle("border-primary", selected);
    button.classList.toggle("bg-primary/10", selected);
  }
}

for (const [button, layout] of layoutButtons) {
  button.addEventListener("click", () => {
    if (!window.skiBaseLayout.set(layout)) {
      alert(t("guiSettings.layoutSaveError"));
      return;
    }
    syncLayoutButtons();
  });
}

window.addEventListener("skibase:layoutchange", syncLayoutButtons);
syncLayoutButtons();
loadSecurity();
