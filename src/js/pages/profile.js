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

export const PROFILE_STORAGE_KEY = "skibase_profile";

function readProfile() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(PROFILE_STORAGE_KEY) || "{}",
    );
    return {
      firstName: typeof stored.firstName === "string" ? stored.firstName : "",
      lastName: typeof stored.lastName === "string" ? stored.lastName : "",
      email: typeof stored.email === "string" ? stored.email : "",
    };
  } catch (error) {
    console.error("Profil konnte nicht geladen werden:", error);
    return { firstName: "", lastName: "", email: "" };
  }
}

function saveProfile(profile) {
  localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
}

function removeProfile() {
  localStorage.removeItem(PROFILE_STORAGE_KEY);
}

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

let statusTimeout;

function showStatus(message, isError = false) {
  window.clearTimeout(statusTimeout);
  status.textContent = message;
  status.classList.toggle("text-red-300", isError);
  status.classList.toggle("text-emerald-400", !isError);
  statusTimeout = window.setTimeout(() => {
    status.textContent = "";
  }, 4000);
}

function updatePreview() {
  const fullName = `${firstName.value.trim()} ${lastName.value.trim()}`.trim();
  previewName.textContent = fullName || t("profile.account");
}

function fillForm(profile) {
  firstName.value = profile.firstName;
  lastName.value = profile.lastName;
  email.value = profile.email;
  password.value = "";
  updatePreview();
}

function resetPasswordVisibility() {
  password.type = "password";
  passwordVisibilityIcon.textContent = "visibility";
  togglePassword.title = t("profile.showPassword");
  togglePassword.setAttribute("aria-label", t("profile.showPassword"));
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  try {
    saveProfile({
      firstName: firstName.value.trim(),
      lastName: lastName.value.trim(),
      email: email.value.trim(),
    });
    updatePreview();
    password.value = "";
    resetPasswordVisibility();
    showStatus(t("profile.saved"));
  } catch (error) {
    console.error("Profil konnte nicht gespeichert werden:", error);
    showStatus(t("profile.saveError"), true);
  }
});

[firstName, lastName].forEach((field) => {
  field.addEventListener("input", updatePreview);
});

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

document.getElementById("resetProfile").addEventListener("click", () => {
  if (!window.confirm(t("profile.resetConfirm"))) return;

  try {
    removeProfile();
    fillForm({ firstName: "", lastName: "", email: "" });
    resetPasswordVisibility();
    showStatus(t("profile.resetComplete"));
  } catch (error) {
    console.error("Profil konnte nicht zurückgesetzt werden:", error);
    showStatus(t("profile.resetError"), true);
  }
});

document.getElementById("deleteProfile").addEventListener("click", () => {
  if (!window.confirm(t("profile.deleteConfirm"))) return;

  try {
    removeProfile();
    fillForm({ firstName: "", lastName: "", email: "" });
    resetPasswordVisibility();
    showStatus(t("profile.deleteComplete"));
  } catch (error) {
    console.error("Account konnte nicht gelöscht werden:", error);
    showStatus(t("profile.deleteError"), true);
  }
});

window.addEventListener("skibase:languagechange", () => {
  if (!firstName.value.trim() && !lastName.value.trim()) updatePreview();
  resetPasswordVisibility();
});

fillForm(readProfile());
