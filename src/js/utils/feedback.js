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

import { escapeHtml } from "./dom.js";

let toastContainer;

function ensureToastContainer() {
  if (toastContainer?.isConnected) return toastContainer;
  toastContainer = document.createElement("div");
  toastContainer.className =
    "fixed z-[100] left-1/2 bottom-[calc(env(safe-area-inset-bottom)+1rem)] w-[calc(100%-2rem)] max-w-[398px] -translate-x-1/2 pointer-events-none";
  toastContainer.setAttribute("aria-live", "polite");
  toastContainer.setAttribute("aria-atomic", "true");
  document.body.appendChild(toastContainer);
  return toastContainer;
}

export function showToast(message, { type = "error", duration = 4000 } = {}) {
  if (
    typeof document === "undefined" ||
    typeof document.createElement !== "function"
  ) {
    if (typeof globalThis.alert === "function") globalThis.alert(message);
    return;
  }
  const container = ensureToastContainer();
  const toast = document.createElement("div");
  const tone =
    type === "success"
      ? "border-emerald-400/40 bg-emerald-950 text-emerald-100"
      : type === "warning"
        ? "border-amber-400/40 bg-amber-950 text-amber-100"
        : "border-rose-400/40 bg-rose-950 text-rose-100";
  toast.className =
    `pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-2xl shadow-black/50 ${tone} ` +
    "animate-[feedbackIn_.18s_ease-out]";
  toast.innerHTML =
    `<span class="material-symbols-outlined mt-px text-[20px]" aria-hidden="true">${type === "success" ? "check_circle" : type === "warning" ? "warning" : "error"}</span>` +
    `<span class="min-w-0 flex-1 text-sm font-semibold leading-relaxed">${escapeHtml(message)}</span>`;
  container.replaceChildren(toast);
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.remove(), duration);
}

export function showSavedScreen({
  loadingDuration = 650,
  duration = 1150,
  navigateTo,
} = {}) {
  if (
    typeof document === "undefined" ||
    typeof document.createElement !== "function" ||
    !document.body
  ) {
    if (navigateTo && typeof window !== "undefined") {
      window.location.href = navigateTo;
    }
    return Promise.resolve();
  }

  const isLightTheme = document.documentElement?.dataset?.theme === "light";
  const overlay = document.createElement("div");
  overlay.style.cssText = `position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:${isLightTheme ? "#f1f5f9" : "#000"};color:${isLightTheme ? "#0f172a" : "#fff"};font-family:Inter,system-ui,sans-serif;`;
  overlay.setAttribute("role", "status");
  overlay.setAttribute("aria-live", "assertive");

  const circle = document.createElement("span");
  circle.style.cssText =
    "display:grid;width:88px;height:88px;place-items:center;border-radius:50%;background:transparent;transition:background .22s ease,box-shadow .22s ease;";
  circle.setAttribute("aria-hidden", "true");
  const trackStroke = isLightTheme
    ? "rgba(15,23,42,0.14)"
    : "rgba(255,255,255,0.16)";
  circle.innerHTML = `<svg viewBox="0 0 48 48" width="88" height="88" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="20" stroke="${trackStroke}" stroke-width="4"/><circle cx="24" cy="24" r="20" stroke="#22c55e" stroke-width="4" stroke-linecap="round" stroke-dasharray="90 126"><animateTransform attributeName="transform" type="rotate" from="0 24 24" to="360 24 24" dur="0.8s" repeatCount="indefinite"/></circle></svg>`;

  const label = document.createElement("span");
  label.textContent = "Saving...";
  label.style.cssText = "font-size:22px;font-weight:600;letter-spacing:.02em;";

  overlay.append(circle, label);
  document.body.appendChild(overlay);

  const showSavedState = () => {
    circle.style.cssText =
      "display:grid;width:88px;height:88px;place-items:center;border-radius:50%;background:#22c55e;box-shadow:0 0 42px rgba(34,197,94,.35);transition:background .22s ease,box-shadow .22s ease;";
    circle.innerHTML =
      '<svg viewBox="0 0 24 24" width="48" height="48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="m5 12.5 4.5 4.5L19 7" stroke="white" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    label.textContent = "Saved";
  };

  return new Promise((resolve) => {
    const finish = () => {
      if (navigateTo) {
        window.location.href = navigateTo;
      } else {
        overlay.remove();
      }
      resolve();
    };

    if (loadingDuration > 0) {
      window.setTimeout(() => {
        showSavedState();
        window.setTimeout(finish, duration);
      }, loadingDuration);
    } else {
      showSavedState();
      window.setTimeout(finish, duration);
    }
  });
}

export function showConfirm(
  message,
  {
    confirmText = "Löschen",
    cancelText = "Abbrechen",
    destructive = true,
  } = {},
) {
  if (
    typeof document === "undefined" ||
    typeof document.createElement !== "function"
  ) {
    if (typeof globalThis.confirm === "function") {
      return Promise.resolve(globalThis.confirm(message));
    }
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    const previousFocus = document.activeElement;
    const backdrop = document.createElement("div");
    backdrop.className = "feedback-confirm-backdrop";
    backdrop.setAttribute("role", "presentation");
    backdrop.innerHTML = `
      <section role="dialog" aria-modal="true" aria-labelledby="feedback-confirm-message" class="feedback-confirm-dialog">
        <p id="feedback-confirm-message">${escapeHtml(message)}</p>
        <div class="feedback-confirm-actions">
          <button type="button" data-confirm-action="cancel" class="feedback-confirm-cancel">${escapeHtml(cancelText)}</button>
          <button type="button" data-confirm-action="confirm" class="feedback-confirm-submit${destructive ? " is-destructive" : ""}">${escapeHtml(confirmText)}</button>
        </div>
      </section>`;
    document.body.appendChild(backdrop);
    const cancelButton = backdrop.querySelector(
      '[data-confirm-action="cancel"]',
    );
    const confirmButton = backdrop.querySelector(
      '[data-confirm-action="confirm"]',
    );
    const finish = (value) => {
      document.removeEventListener("keydown", handleKeydown);
      backdrop.remove();
      if (previousFocus?.isConnected) previousFocus.focus();
      resolve(value);
    };
    const handleKeydown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        finish(false);
      } else if (event.key === "Tab") {
        if (event.shiftKey && document.activeElement === cancelButton) {
          event.preventDefault();
          confirmButton.focus();
        } else if (
          !event.shiftKey &&
          document.activeElement === confirmButton
        ) {
          event.preventDefault();
          cancelButton.focus();
        }
      }
    };
    cancelButton.addEventListener("click", () => finish(false));
    confirmButton.addEventListener("click", () => finish(true));
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) finish(false);
    });
    document.addEventListener("keydown", handleKeydown);
    cancelButton.focus();
  });
}
