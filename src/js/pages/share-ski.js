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

import { getSkiById } from "../data/ski-storage.js";
import {
  getDataSyncState,
  initializeDataSync,
  setDataSyncPreferences,
} from "../data/account-sync.js";
import {
  getCachedSubscription,
  getSubscription,
} from "../data/subscription-state.js";
import { renderProFeatureNotice } from "../components/plan-limit-notice.js";
import { shareRequest } from "../data/shared-skis.js";
import { initI18n, t } from "../lang/lang.js";

initI18n();
const skiId = new URLSearchParams(location.search).get("skiId");
const ski = getSkiById(skiId);
const form = document.getElementById("shareForm");
const mainSection = form?.closest("main");
const accessNotice = document.getElementById("shareAccessNotice");
const emailInput = document.getElementById("emailInput");
const emailList = document.getElementById("emailList");
const error = document.getElementById("error");
const emails = [];

function setFormDisabled(disabled) {
  if (mainSection) mainSection.inert = disabled;
  for (const element of form.elements) {
    element.disabled = disabled;
  }
}

function renderShareAccess() {
  if (!ski || ski.sharedInfo) return;
  const state = getDataSyncState();
  const isPro = getCachedSubscription().plan === "pro";

  if (!state.signedIn) {
    renderProFeatureNotice(accessNotice, {
      signedIn: false,
      title: t("share.authProTitle"),
      message: t("share.authRequired"),
      hint: t("share.proHint"),
    });
    setFormDisabled(true);
    return;
  }

  if (!isPro) {
    renderProFeatureNotice(accessNotice, {
      signedIn: true,
      title: t("share.proTitle"),
      message: t("share.proRequired"),
      hint: t("share.proHint"),
    });
    setFormDisabled(true);
    return;
  }

  accessNotice.classList.add("hidden");
  accessNotice.replaceChildren();
  setFormDisabled(false);
}

if (!ski || ski.sharedInfo) {
  form.hidden = true;
  error.textContent = t("share.skiUnavailable");
} else {
  document.getElementById("skiName").textContent = ski.name || ski.model || "";
  document.getElementById("backLink").href =
    `ski-detail.html?skiId=${encodeURIComponent(String(ski.id))}`;
  renderShareAccess();
  Promise.all([initializeDataSync(), getSubscription()]).then(
    renderShareAccess,
  );
  window.addEventListener("skibase:sync-state-changed", renderShareAccess);
}

function renderEmails() {
  emailList.replaceChildren();
  for (const email of emails) {
    const row = document.createElement("li");
    row.className =
      "flex items-center justify-between gap-2 rounded-2xl bg-off-white/5 border border-subtle px-4 py-2.5 text-sm";
    const label = document.createElement("span");
    label.className = "truncate text-off-white";
    label.textContent = email;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className =
      "text-xs font-semibold text-rose-400 hover:text-rose-300 transition-colors shrink-0";
    remove.textContent = t("share.remove");
    remove.addEventListener("click", () => {
      emails.splice(emails.indexOf(email), 1);
      renderEmails();
    });
    row.append(label, remove);
    emailList.appendChild(row);
  }
}

document.getElementById("addEmail").addEventListener("click", () => {
  error.textContent = "";
  const email = emailInput.value.trim().toLowerCase();
  if (!email || !emailInput.checkValidity() || emails.includes(email)) {
    error.textContent = t("share.invalidEmail");
    return;
  }
  emails.push(email);
  emailInput.value = "";
  renderEmails();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  error.textContent = "";
  if (!emails.length) {
    error.textContent = t("share.addRecipient");
    return;
  }
  const state = getDataSyncState();
  if (!state.signedIn || !state.preferences.skis) {
    error.textContent = t("share.syncRequired");
    return;
  }
  const includeLogbook = document.getElementById("includeLogbook").checked;
  if (includeLogbook && !state.preferences.logbook) {
    error.textContent = t("share.logSyncRequired");
    return;
  }
  const submit = document.getElementById("submitShare");
  submit.disabled = true;
  try {
    await setDataSyncPreferences(state.preferences);
    await shareRequest("", {
      method: "POST",
      body: JSON.stringify({
        skiId: String(ski.id),
        emails,
        permission: form.elements.permission.value,
        includeLogbook,
      }),
    });
    location.href = "shared-skis.html";
  } catch (requestError) {
    error.textContent = requestError.message;
    submit.disabled = false;
  }
});
