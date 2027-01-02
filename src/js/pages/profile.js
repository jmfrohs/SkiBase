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

import { getLanguage, t } from "../lang/lang.js";
import { createAvatarDataUrl, renderAvatar } from "../utils/avatar.js";
import { apiUrl, isNativeApp } from "../utils/api-url.js";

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
let allowUnload = false;
let pendingNavigationHref = "";
const backLink = document.getElementById("profileBackLink");
const unsavedChangesDialog = document.getElementById("unsavedChangesDialog");
const unsavedSaveButton = document.getElementById("unsavedSaveButton");
const unsavedDiscardButton = document.getElementById("unsavedDiscardButton");
const unsavedCancelButton = document.getElementById("unsavedCancelButton");
const subscriptionSection = document.getElementById("subscriptionSection");
const subscriptionStatus = document.getElementById("subscriptionStatus");
const subscriptionHint = document.getElementById("subscriptionHint");
const subscriptionUsage = document.getElementById("subscriptionUsage");
const subscriptionAction = document.getElementById("subscriptionAction");
const billingPanel = document.getElementById("billingPanel");
const manageBilling = document.getElementById("manageBilling");
const checkoutButtons = [
  {
    interval: "month",
    button: document.getElementById("checkoutMonthly"),
    price: document.getElementById("priceMonthly"),
    priceKey: "profile.priceMonth",
  },
  {
    interval: "year",
    button: document.getElementById("checkoutYearly"),
    price: document.getElementById("priceYearly"),
    priceKey: "profile.priceYear",
  },
];
let billingConfig = { enabled: false, plans: [] };
const giftCodePanel = document.getElementById("giftCodePanel");
const giftCodeInput = document.getElementById("giftCodeInput");
const redeemGiftCode = document.getElementById("redeemGiftCode");
const giftCodeStatus = document.getElementById("giftCodeStatus");
passkeyButton.closest("section")?.classList.toggle("hidden", isNativeApp());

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
  status.hidden = false;
  status.classList.toggle("text-red-300", isError);
  status.classList.toggle("text-emerald-400", !isError);
  statusTimeout = window.setTimeout(() => {
    status.textContent = "";
    status.hidden = true;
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
  renderSubscription(profile.subscription);
}

function formatPrice(plan) {
  if (!Number.isFinite(plan?.amount) || !plan.currency) return "";
  return new Intl.NumberFormat(getLanguage(), {
    style: "currency",
    currency: plan.currency.toUpperCase(),
  }).format(plan.amount / 100);
}

function formatBillingDate(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? date.toLocaleDateString(getLanguage())
    : "";
}

function billingHint(billing) {
  if (billing?.status === "past_due") return t("profile.billingPastDue");
  const date = formatBillingDate(billing?.currentPeriodEnd);
  if (!date) return t("profile.planProHint");
  return `${t("profile.planProHint")} ${t(
    billing.cancelAtPeriodEnd ? "profile.billingEnds" : "profile.billingRenews",
    { date },
  )}`;
}

function renderBilling(subscription, plan) {
  const canSubscribe = billingConfig.enabled && plan !== "pro";
  billingPanel.classList.toggle("hidden", !canSubscribe);
  manageBilling.classList.toggle("hidden", !subscription.billing?.manageable);
  for (const { interval, button, price, priceKey } of checkoutButtons) {
    const planConfig = billingConfig.plans.find(
      (item) => item.interval === interval,
    );
    button.classList.toggle("hidden", !planConfig);
    const formatted = formatPrice(planConfig);
    price.textContent = formatted ? t(priceKey, { price: formatted }) : "";
  }
}

function renderSubscription(subscription) {
  if (!subscription) return;
  subscriptionSection.classList.toggle(
    "hidden",
    subscription.freePremiumMode && !subscription.billing?.manageable,
  );
  const plan = subscription.plan || "free";
  subscriptionStatus.textContent = t(
    `profile.plan${plan[0].toUpperCase()}${plan.slice(1)}`,
  );
  subscriptionHint.textContent =
    plan === "trial"
      ? t("profile.planTrialHint", {
          days: subscription.trialDaysRemaining ?? 14,
        })
      : plan === "pro"
        ? billingHint(subscription.billing)
        : t("profile.planFreeHint");
  subscriptionUsage.textContent =
    plan === "pro" ? t("profile.planProUsage") : t("profile.planLimitedUsage");
  const showAction = plan === "trial";
  subscriptionAction.classList.toggle("hidden", !showAction);
  subscriptionAction.textContent =
    plan === "trial" ? t("profile.chooseFree") : t("profile.subscriptionSoon");
  subscriptionAction.disabled = plan !== "trial";
  subscriptionAction.classList.toggle("opacity-50", plan !== "trial");
  subscriptionAction.classList.toggle("cursor-not-allowed", plan !== "trial");
  renderBilling(subscription, plan);
  giftCodePanel.classList.toggle(
    "hidden",
    plan === "pro" || !billingConfig.enabled,
  );
  if (plan === "pro") {
    giftCodeInput.value = "";
    giftCodeStatus.textContent = "";
  }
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

function hasUnsavedProfileChanges() {
  if (!currentUser) return false;
  return (
    firstName.value !== (currentUser.firstName || "") ||
    lastName.value !== (currentUser.lastName || "") ||
    email.value !== (currentUser.email || "") ||
    password.value !== ""
  );
}

async function saveProfile() {
  if (!form.reportValidity()) return false;
  try {
    const requiresConfirmation =
      email.value.trim().toLowerCase() !== currentUser.email ||
      Boolean(password.value);
    const currentPassword = requiresConfirmation
      ? currentPasswordFor("die sicheren Kontodaten zu ändern")
      : "";
    if (requiresConfirmation && currentPassword === null) return false;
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
    return true;
  } catch (error) {
    console.error("Profil konnte nicht gespeichert werden:", error);
    showStatus(error.message || t("profile.saveError"), true);
    return false;
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  await saveProfile();
});

function setUnsavedDialogBusy(busy) {
  unsavedSaveButton.disabled = busy;
  unsavedDiscardButton.disabled = busy;
  unsavedCancelButton.disabled = busy;
}

backLink?.addEventListener("click", (event) => {
  if (!hasUnsavedProfileChanges()) return;
  event.preventDefault();
  pendingNavigationHref = backLink.href;
  setUnsavedDialogBusy(false);
  unsavedChangesDialog.showModal();
});

unsavedSaveButton?.addEventListener("click", async () => {
  setUnsavedDialogBusy(true);
  const saved = await saveProfile();
  setUnsavedDialogBusy(false);
  unsavedChangesDialog.close();
  if (saved && pendingNavigationHref) {
    allowUnload = true;
    window.location.assign(pendingNavigationHref);
  }
  pendingNavigationHref = "";
});

unsavedDiscardButton?.addEventListener("click", () => {
  const target = pendingNavigationHref;
  pendingNavigationHref = "";
  unsavedChangesDialog.close();
  if (target) {
    allowUnload = true;
    window.location.assign(target);
  }
});

unsavedCancelButton?.addEventListener("click", () => {
  pendingNavigationHref = "";
  unsavedChangesDialog.close();
});

unsavedChangesDialog?.addEventListener("click", (event) => {
  if (event.target === unsavedChangesDialog) {
    pendingNavigationHref = "";
    unsavedChangesDialog.close();
  }
});

window.addEventListener("beforeunload", (event) => {
  if (allowUnload || !hasUnsavedProfileChanges()) return;
  event.preventDefault();
  event.returnValue = "";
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

subscriptionAction.addEventListener("click", async () => {
  if (currentUser?.subscription?.plan !== "trial") return;
  if (!window.confirm(t("profile.chooseFreeConfirm"))) return;
  subscriptionAction.disabled = true;
  try {
    const { user } = await api("/subscription/free", {
      method: "POST",
      body: "{}",
    });
    currentUser = user;
    renderSubscription(user.subscription);
    showStatus(t("profile.planFreeSelected"));
  } catch (error) {
    showStatus(error.message || t("profile.saveError"), true);
  } finally {
    renderSubscription(currentUser?.subscription);
  }
});

async function openStripe(path, body, buttons) {
  buttons.forEach((button) => (button.disabled = true));
  try {
    const { url } = await api(path, {
      method: "POST",
      body: JSON.stringify(body),
    });
    window.location.assign(url);
  } catch (error) {
    showStatus(error.message || t("profile.billingError"), true);
    buttons.forEach((button) => (button.disabled = false));
  }
}

checkoutButtons.forEach(({ interval, button }) => {
  button.addEventListener("click", () => {
    void openStripe(
      "/billing/checkout",
      { interval },
      checkoutButtons.map((item) => item.button),
    );
  });
});

manageBilling.addEventListener("click", () => {
  void openStripe("/billing/portal", {}, [manageBilling]);
});

async function handleBillingReturn() {
  const params = new URLSearchParams(window.location.search);
  const result = params.get("billing");
  if (!result) return;
  window.history.replaceState(null, "", window.location.pathname);

  if (result === "cancelled") {
    showStatus(t("profile.billingCancelled"));
    return;
  }
  // Der Stripe-Webhook kann wenige Sekunden nach der Weiterleitung eintreffen.
  for (let attempt = 0; attempt < 10; attempt += 1) {
    if (currentUser?.subscription?.plan === "pro") {
      showStatus(t("profile.billingSuccess"));
      return;
    }
    await new Promise((resolve) => window.setTimeout(resolve, 2000));
    try {
      const { user } = await api("/me");
      currentUser = user;
      renderSubscription(user.subscription);
    } catch (error) {
      console.error("Abo-Status konnte nicht aktualisiert werden:", error);
    }
  }
  if (currentUser?.subscription?.plan === "pro") {
    showStatus(t("profile.billingSuccess"));
  } else {
    showStatus(t("profile.billingPending"));
  }
}

redeemGiftCode.addEventListener("click", async () => {
  const code = giftCodeInput.value.trim();
  if (!code) {
    giftCodeStatus.textContent = t("profile.giftCodeRequired");
    giftCodeStatus.className = "min-h-4 text-xs leading-relaxed text-red-300";
    giftCodeInput.focus();
    return;
  }

  redeemGiftCode.disabled = true;
  giftCodeInput.disabled = true;
  giftCodeStatus.textContent = "";
  try {
    const { user } = await api("/subscription/redeem", {
      method: "POST",
      body: JSON.stringify({ code }),
    });
    currentUser = user;
    renderSubscription(user.subscription);
    showStatus(t("profile.giftCodeSuccess"));
  } catch (error) {
    giftCodeStatus.textContent = error.message;
    giftCodeStatus.className = "min-h-4 text-xs leading-relaxed text-red-300";
  } finally {
    redeemGiftCode.disabled = false;
    giftCodeInput.disabled = false;
  }
});

document.getElementById("logoutProfile").addEventListener("click", async () => {
  try {
    await api("/logout", { method: "POST", body: "{}" });
    allowUnload = true;
    window.location.assign("index.html");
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
    allowUnload = true;
    window.location.assign("index.html");
  } catch (error) {
    showStatus(error.message || t("profile.deleteError"), true);
  }
});

window.addEventListener("skibase:languagechange", () => {
  if (!firstName.value.trim() && !lastName.value.trim()) updatePreview();
  resetPasswordVisibility();
  renderSubscription(currentUser?.subscription);
});

async function initialize() {
  try {
    const config = await api("/config");
    billingConfig = config.billing || billingConfig;
  } catch (error) {
    console.error("Zahlungskonfiguration konnte nicht geladen werden:", error);
  }
  try {
    const { user } = await api("/me");
    currentUser = user;
    fillForm(user);
    void handleBillingReturn();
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
