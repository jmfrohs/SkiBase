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

import { shareRequest, sharedSkiId } from "../data/shared-skis.js";
import { initI18n, t } from "../lang/lang.js";

initI18n();
const error = document.getElementById("error");
let challengeShareId = null;

function actionButton(label, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "rounded-xl bg-off-white/10 px-3 py-2 text-sm font-semibold";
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
    container.className = "text-sm text-off-white/60";
    return;
  }
  container.className = "space-y-2";
  for (const share of shares) {
    const card = document.createElement("article");
    card.className = "rounded-2xl bg-card-dark border border-subtle p-4 space-y-3";
    const title = document.createElement("h3");
    title.className = "font-bold";
    title.textContent = share.skiName || t("share.invitation");
    const description = document.createElement("p");
    description.className = "text-sm text-off-white/60";
    description.textContent = [incoming ? share.ownerEmail : share.recipientEmail, t(share.permission === "edit" ? "share.edit" : "share.view"), t(share.status === "pending" ? "share.pending" : "share.accepted"), share.includeLogbook ? t("share.logbookIncluded") : ""].filter(Boolean).join(" · ");
    const buttons = document.createElement("div");
    buttons.className = "flex flex-wrap gap-2";
    if (incoming && share.status === "pending") {
      buttons.appendChild(actionButton(t("share.accept"), async () => {
        await shareRequest(`/${encodeURIComponent(share.id)}/accept`, { method: "POST" });
        challengeShareId = share.id;
      }));
    }
    if (incoming && share.status === "accepted") {
      const link = document.createElement("a");
      link.className = "rounded-xl bg-primary px-3 py-2 text-sm font-semibold";
      link.textContent = t("share.open");
      link.href = `ski-detail.html?skiId=${encodeURIComponent(sharedSkiId(share.id))}`;
      buttons.appendChild(link);
    }
    buttons.appendChild(actionButton(t(incoming && share.status === "pending" ? "share.decline" : "share.remove"), () =>
      shareRequest(`/${encodeURIComponent(share.id)}`, { method: "DELETE" })));
    card.append(title, description, buttons);
    if (incoming && share.id === challengeShareId) {
      const form = document.createElement("form");
      form.className = "space-y-2";
      const label = document.createElement("label");
      label.className = "block text-sm";
      label.textContent = t("share.enterCode");
      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = "numeric";
      input.autocomplete = "one-time-code";
      input.pattern = "[0-9]{6}";
      input.required = true;
      input.className = "w-full rounded-xl bg-deep-charcoal border border-subtle text-off-white";
      label.appendChild(input);
      const submit = document.createElement("button");
      submit.type = "submit";
      submit.className = "rounded-xl bg-primary px-3 py-2 text-sm font-semibold";
      submit.textContent = t("share.verify");
      form.append(label, submit);
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        submit.disabled = true;
        error.textContent = "";
        try {
          await shareRequest(`/${encodeURIComponent(share.id)}/verify`, {
            method: "POST", body: JSON.stringify({ code: input.value }),
          });
          challengeShareId = null;
          await render();
        } catch (requestError) {
          error.textContent = requestError.message;
          submit.disabled = false;
        }
      });
      card.appendChild(form);
    }
    container.appendChild(card);
  }
}

async function render() {
  const { incoming, outgoing } = await shareRequest();
  renderList(document.getElementById("incoming"), incoming, true);
  renderList(document.getElementById("outgoing"), outgoing, false);
}

render().catch((requestError) => { error.textContent = requestError.message; });
