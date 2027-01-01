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

import {
  shareRequest,
  sharedSkiId,
  subscribeShareEvents,
} from "../data/shared-skis.js";
import { getDataSyncState, initializeDataSync } from "../data/account-sync.js";
import {
  getCachedSubscription,
  getSubscription,
} from "../data/subscription-state.js";
import { renderProFeatureNotice } from "../components/plan-limit-notice.js";
import { initI18n, t } from "../lang/lang.js";

initI18n();
const error = document.getElementById("error");
const accessNotice = document.getElementById("sharedSkisNotice");
const mainSection = error?.closest("main");

function actionButton(label, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className =
    "rounded-xl bg-off-white/10 border border-subtle px-3.5 py-2 text-xs font-semibold text-off-white hover:bg-off-white/15 active:scale-95 transition-all";
  button.textContent = label;
  button.addEventListener("click", async () => {
    button.disabled = true;
    error.textContent = "";
    try {
      await action();
      await render();
    } catch (requestError) {
      error.textContent = requestError.message;
      button.disabled = false;
    }
  });
  return button;
}

function renderList(container, shares, incoming) {
  container.replaceChildren();
  if (!shares.length) {
    container.textContent = t("share.none");
    container.className = "text-sm text-off-white/50";
    return;
  }
  container.className = "space-y-2.5";
  for (const share of shares) {
    const card = document.createElement("article");
    card.className =
      "rounded-2xl bg-off-white/5 border border-subtle p-4 space-y-3";
    const title = document.createElement("h3");
    title.className = "font-bold text-off-white";
    title.textContent = share.skiName || t("share.invitation");
    const description = document.createElement("p");
    description.className = "text-xs leading-relaxed text-off-white/60";
    description.textContent = [
      incoming ? share.ownerEmail : share.recipientEmail,
      t(share.permission === "edit" ? "share.edit" : "share.view"),
      t(share.status === "pending" ? "share.pending" : "share.accepted"),
      share.includeLogbook ? t("share.logbookIncluded") : "",
    ]
      .filter(Boolean)
      .join(" · ");
    const buttons = document.createElement("div");
    buttons.className = "flex flex-wrap gap-2";
    if (incoming && share.status === "pending") {
      buttons.appendChild(
        actionButton(t("share.accept"), () =>
          shareRequest(`/${encodeURIComponent(share.id)}/accept`, {
            method: "POST",
          }),
        ),
      );
    }
    if (incoming && share.status === "accepted") {
      const link = document.createElement("a");
      link.className =
        "rounded-xl bg-primary hover:bg-primary/90 px-3.5 py-2 text-xs font-bold text-white active:scale-95 transition-all";
      link.textContent = t("share.open");
      link.href = `ski-detail.html?skiId=${encodeURIComponent(sharedSkiId(share.id))}`;
      buttons.appendChild(link);
    }
    buttons.appendChild(
      actionButton(
        t(
          incoming && share.status === "pending"
            ? "share.decline"
            : "share.remove",
        ),
        () =>
          shareRequest(`/${encodeURIComponent(share.id)}`, {
            method: "DELETE",
          }),
      ),
    );
    card.append(title, description, buttons);
    container.appendChild(card);
  }
}

function updateAccessNotice() {
  const state = getDataSyncState();
  const isPro = getCachedSubscription().plan === "pro";

  if (!state.signedIn) {
    if (mainSection) mainSection.inert = true;
    error.textContent = "";
    renderProFeatureNotice(accessNotice, {
      signedIn: false,
      title: t("share.authProTitle"),
      message: t("share.sharedSkisAuthRequired"),
      hint: t("share.proHint"),
    });
    return false;
  }

  if (!isPro) {
    if (mainSection) mainSection.inert = true;
    error.textContent = "";
    renderProFeatureNotice(accessNotice, {
      signedIn: true,
      title: t("share.proTitle"),
      message: t("share.sharedSkisProRequired"),
      hint: t("share.proHint"),
    });
    return false;
  }

  if (mainSection) mainSection.inert = false;
  accessNotice.classList.add("hidden");
  accessNotice.replaceChildren();
  return true;
}

async function render() {
  if (!updateAccessNotice()) return;
  const { incoming, outgoing } = await shareRequest();
  renderList(document.getElementById("incoming"), incoming, true);
  renderList(document.getElementById("outgoing"), outgoing, false);
}

Promise.all([initializeDataSync(), getSubscription()]).then(() => {
  render().catch((requestError) => {
    error.textContent = requestError.message;
  });
});
window.addEventListener("skibase:sync-state-changed", () => {
  render().catch((requestError) => {
    error.textContent = requestError.message;
  });
});
subscribeShareEvents(() => {
  render().catch((requestError) => {
    error.textContent = requestError.message;
  });
});
