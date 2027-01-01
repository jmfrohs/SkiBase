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

import { t } from "../lang/lang.js";

let activeNotice;
let dismissActiveNotice;

export function showPlanLimitNotice(message, type) {
  dismissActiveNotice?.();
  const previousFocus = document.activeElement;

  const notice = document.createElement("div");
  notice.id = "planLimitNotice";
  notice.className = "plan-limit-overlay";
  const panel = document.createElement("div");
  panel.className = "plan-limit-dialog";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");

  const icon = document.createElement("img");
  icon.className = "plan-limit-icon";
  icon.src = "assets/logo.jpg";
  icon.alt = "";
  icon.setAttribute("aria-hidden", "true");

  const eyebrow = document.createElement("p");
  eyebrow.className = "plan-limit-eyebrow";
  eyebrow.textContent = t("subscription.limitEyebrow");

  const heading = document.createElement("h2");
  heading.id = "planLimitTitle";
  heading.className = "plan-limit-title";
  heading.textContent = t(
    type === "ski"
      ? "subscription.limitTitleSki"
      : "subscription.limitTitleLog",
  );
  panel.setAttribute("aria-labelledby", heading.id);

  const header = document.createElement("div");
  header.className = "plan-limit-header";
  header.append(icon, document.createElement("div"));
  header.children[1].append(eyebrow, heading);

  const text = document.createElement("p");
  text.className = "plan-limit-message";
  text.textContent = message;
  const hint = document.createElement("p");
  hint.className = "plan-limit-hint";
  hint.textContent = t("subscription.limitHint");
  const actions = document.createElement("div");
  actions.className = "plan-limit-actions";
  const profile = document.createElement("a");
  profile.className = "plan-limit-primary";
  profile.href = "profile.html";
  profile.textContent = t("subscription.openProfileLink");
  const close = document.createElement("button");
  close.type = "button";
  close.className = "plan-limit-secondary";
  close.textContent = t("common.close");

  const dismiss = () => {
    document.removeEventListener("keydown", handleKeydown);
    notice.remove();
    if (activeNotice === notice) {
      activeNotice = null;
      dismissActiveNotice = null;
    }
    previousFocus?.focus?.();
  };
  const handleKeydown = (event) => {
    if (event.key === "Escape") {
      dismiss();
    } else if (event.key === "Tab") {
      if (event.shiftKey && document.activeElement === profile) {
        event.preventDefault();
        close.focus();
      } else if (!event.shiftKey && document.activeElement === close) {
        event.preventDefault();
        profile.focus();
      }
    }
  };
  notice.addEventListener("click", (event) => {
    if (event.target === notice) dismiss();
  });
  close.addEventListener("click", dismiss);

  actions.append(profile, close);
  panel.append(header, text, hint, actions);
  notice.append(panel);

  document.body.append(notice);
  activeNotice = notice;
  dismissActiveNotice = dismiss;
  document.addEventListener("keydown", handleKeydown);
  profile.focus();
}

export function renderProFeatureNotice(
  container,
  { signedIn, title, message, hint, showSubscriptionLink = true },
) {
  if (!container) return;
  container.replaceChildren();
  container.classList.add("plan-limit-overlay--main");
  container.classList.remove("hidden");

  const panel = document.createElement("div");
  panel.className = "plan-limit-dialog--inline";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "false");

  const icon = document.createElement("img");
  icon.className = "plan-limit-icon";
  icon.src = "assets/logo.jpg";
  icon.alt = "";
  icon.setAttribute("aria-hidden", "true");

  const eyebrow = document.createElement("p");
  eyebrow.className = "plan-limit-eyebrow";
  eyebrow.textContent = t("subscription.limitEyebrow");

  const heading = document.createElement("h2");
  heading.className = "plan-limit-title";
  heading.textContent = title;

  const titleWrap = document.createElement("div");
  titleWrap.append(eyebrow, heading);

  const header = document.createElement("div");
  header.className = "plan-limit-header";
  header.append(icon, titleWrap);

  const text = document.createElement("p");
  text.className = "plan-limit-message";
  text.textContent = message;

  const hintEl = document.createElement("p");
  hintEl.className = "plan-limit-hint";
  hintEl.textContent = hint;

  const actions = document.createElement("div");
  actions.className = "plan-limit-actions";

  if (!signedIn) {
    const login = document.createElement("a");
    login.className = "plan-limit-primary";
    login.href = "login.html";
    login.textContent = t("settings.signIn");
    actions.append(login);
    if (showSubscriptionLink) {
      const profile = document.createElement("a");
      profile.className = "plan-limit-secondary";
      profile.href = "profile.html";
      profile.textContent = t("subscription.openProfileLink");
      actions.append(profile);
    }
  } else if (showSubscriptionLink) {
    const profile = document.createElement("a");
    profile.className = "plan-limit-primary";
    profile.href = "profile.html";
    profile.textContent = t("subscription.openProfileLink");
    actions.append(profile);
  }

  panel.append(header, text, hintEl, actions);
  container.append(panel);
}
