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

const THEME_STORAGE_KEY = "skibase_theme";
const LAYOUT_STORAGE_KEY = "skibase_layout";
const desktopLayoutQuery = window.matchMedia("(min-width: 768px)");

function applyTheme(theme) {
  const isLight = theme === "light";
  document.documentElement.dataset.theme = isLight ? "light" : "dark";
  document.documentElement.classList.toggle("dark", !isLight);
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = isLight ? "#f1f5f9" : "#12161a";
}

function applyLayout(layout) {
  document.documentElement.dataset.layout =
    layout === "desktop" || (layout !== "mobile" && desktopLayoutQuery.matches)
      ? "desktop"
      : "mobile";
}

let storedTheme;
let storedLayout;
try {
  storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
} catch (error) {
  console.error("Could not read the saved color mode.", error);
}
try {
  storedLayout = localStorage.getItem(LAYOUT_STORAGE_KEY);
} catch (error) {
  console.error("Could not read the saved layout mode.", error);
}
applyTheme(storedTheme);
applyLayout(storedLayout);

window.skiBaseTheme = {
  set(theme) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (error) {
      console.error("Could not save the color mode.", error);
      return false;
    }
    applyTheme(theme);
    return true;
  },
};

window.skiBaseLayout = {
  get() {
    return document.documentElement.dataset.layout;
  },
  getPreference() {
    return storedLayout === "desktop" || storedLayout === "mobile"
      ? storedLayout
      : "auto";
  },
  set(layout) {
    if (layout !== "desktop" && layout !== "mobile" && layout !== "auto") {
      console.error("Invalid layout mode:", layout);
      return false;
    }
    const normalizedLayout = layout === "auto" ? null : layout;
    try {
      if (normalizedLayout) {
        localStorage.setItem(LAYOUT_STORAGE_KEY, normalizedLayout);
      } else {
        localStorage.removeItem(LAYOUT_STORAGE_KEY);
      }
    } catch (error) {
      console.error("Could not save the layout mode.", error);
      return false;
    }
    storedLayout = normalizedLayout;
    applyLayout(storedLayout);
    window.dispatchEvent(new Event("skibase:layoutchange"));
    return true;
  },
};

desktopLayoutQuery.addEventListener("change", () => {
  if (window.skiBaseLayout.getPreference() !== "auto") return;
  applyLayout(storedLayout);
  window.dispatchEvent(new Event("skibase:layoutchange"));
});

window.addEventListener("storage", (event) => {
  if (event.key === THEME_STORAGE_KEY || event.key === null) {
    applyTheme(event.newValue);
    window.dispatchEvent(new Event("skibase:themechange"));
  }
  if (event.key === LAYOUT_STORAGE_KEY || event.key === null) {
    storedLayout = event.newValue;
    applyLayout(storedLayout);
    window.dispatchEvent(new Event("skibase:layoutchange"));
  }
});

const LOADING_SCREEN_STORAGE_KEY = "skibase_loading_screen_seen";

function shouldShowLoadingScreen() {
  try {
    if (sessionStorage.getItem(LOADING_SCREEN_STORAGE_KEY) === "true") {
      return false;
    }
    sessionStorage.setItem(LOADING_SCREEN_STORAGE_KEY, "true");
    return true;
  } catch (error) {
    console.error(
      "Could not access session storage for the loading screen.",
      error,
    );
    return true;
  }
}

if (shouldShowLoadingScreen()) {
  document.documentElement.classList.add("loading-screen-visible");

  function hideLoadingScreen() {
    document.documentElement.classList.add("app-loaded");
  }

  if (document.readyState === "complete") {
    hideLoadingScreen();
  } else {
    window.addEventListener("load", hideLoadingScreen, { once: true });
  }
}

const skibaseModalSkeletonMarkup = `
  <div class="skibase-modal-skeleton" aria-hidden="true">
    <div class="skibase-modal-skeleton__header"></div>
    <div class="skibase-modal-skeleton__hero">
      <div class="skibase-modal-skeleton__line skibase-modal-skeleton__line--wide"></div>
      <div class="skibase-modal-skeleton__block"></div>
      <div class="skibase-modal-skeleton__line skibase-modal-skeleton__line--medium"></div>
    </div>
    <div class="skibase-modal-skeleton__hero">
      <div class="skibase-modal-skeleton__line skibase-modal-skeleton__line--short"></div>
      <div class="skibase-modal-skeleton__block"></div>
    </div>
    <div class="skibase-modal-skeleton__footer">
      <div class="skibase-modal-skeleton__button"></div>
      <div class="skibase-modal-skeleton__button"></div>
    </div>
  </div>
`;

window.skiBaseSkeleton = {
  show(container) {
    if (!container) return null;
    const existing = container.querySelector(
      ":scope > .skibase-modal-skeleton",
    );
    if (existing) existing.remove();
    container.insertAdjacentHTML("afterbegin", skibaseModalSkeletonMarkup);
    return container.querySelector(":scope > .skibase-modal-skeleton");
  },
  hide(container, delay = 0) {
    if (!container) return;
    const skeleton = container.querySelector(
      ":scope > .skibase-modal-skeleton",
    );
    if (!skeleton) return;
    window.setTimeout(
      () => {
        skeleton.classList.add("is-leaving");
        window.setTimeout(() => skeleton.remove(), 230);
      },
      Math.max(0, delay),
    );
  },
};

function initializeModalSkeleton() {
  if (document.body?.hasAttribute("data-modal-skeleton")) {
    const appContainer = document.getElementById("app-container");
    if (appContainer) {
      window.skiBaseSkeleton.show(appContainer);
    }
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeModalSkeleton);
} else {
  initializeModalSkeleton();
}

window.addEventListener("skibase:content-ready", () => {
  window.skiBaseSkeleton.hide(document.getElementById("app-container"), 180);
});

if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((error) => {
      console.warn(
        "SkiBase Offline-Cache konnte nicht aktiviert werden:",
        error,
      );
    });
  });
}

function ensureConnectionStatus() {
  let status = document.getElementById("skibaseConnectionStatus");
  if (!status) {
    status = document.createElement("div");
    status.id = "skibaseConnectionStatus";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    document.body.appendChild(status);
  }
  return status;
}

function updateConnectionStatus() {
  if (typeof navigator === "undefined") return;
  const status = ensureConnectionStatus();
  const offline = navigator.onLine === false;
  status.className =
    "fixed left-1/2 top-[calc(env(safe-area-inset-top)+0.5rem)] z-[120] " +
    (offline ? "flex" : "hidden") +
    " -translate-x-1/2 items-center gap-2 rounded-full border border-amber-400/40 bg-amber-950 px-3 py-2 text-xs font-bold text-amber-100 shadow-xl";
  status.innerHTML = offline
    ? '<span class="material-symbols-outlined text-[16px]">cloud_off</span><span>Offline – gespeicherte Daten bleiben verfügbar</span>'
    : "";
}

window.addEventListener("offline", updateConnectionStatus);
window.addEventListener("online", updateConnectionStatus);
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", updateConnectionStatus);
} else {
  updateConnectionStatus();
}
