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

/**
 * Edit mode for the "Weitere" section of the menu page: lets the user
 * reorder the entries via drag & drop (same feel as the ski overview).
 * The custom order is persisted in localStorage.
 */

const STORAGE_KEY = "skibase.menu.moreOrder";

const ITEM_SELECTOR = "[data-menu-item]";

function readSavedOrder() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeSavedOrder(order) {
  try {
    if (order) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(order));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    /* storage unavailable – order just won't persist */
  }
}

/**
 * Smoothly animates position changes of the list items using FLIP.
 * @param {HTMLElement} list
 * @param {() => void} mutateDom
 */
function animateFlip(list, mutateDom) {
  const prevTops = new Map();
  list.querySelectorAll(ITEM_SELECTOR).forEach((el) => {
    prevTops.set(el, el.getBoundingClientRect().top);
  });

  mutateDom();

  const moved = [];
  list.querySelectorAll(ITEM_SELECTOR).forEach((el) => {
    if (el.classList.contains("menu-item--placeholder")) return;
    if (!prevTops.has(el)) return;
    const deltaY = prevTops.get(el) - el.getBoundingClientRect().top;
    if (Math.abs(deltaY) < 0.5) return;
    el.style.transition = "none";
    el.style.transform = `translate3d(0, ${deltaY}px, 0)`;
    moved.push(el);
  });

  if (moved.length === 0) return;
  void list.offsetHeight;

  moved.forEach((el) => {
    el.style.transition = "transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)";
    el.style.transform = "";
    const cleanup = (ev) => {
      if (ev.propertyName !== "transform") return;
      el.style.transition = "";
      el.removeEventListener("transitionend", cleanup);
    };
    el.addEventListener("transitionend", cleanup);
  });
}

/**
 * Returns the layout top of an element, ignoring an active translateY.
 * @param {HTMLElement} el
 */
function getLayoutBounds(el) {
  const rect = el.getBoundingClientRect();
  const transformVal = window.getComputedStyle(el).transform;
  let translateY = 0;
  if (transformVal && transformVal !== "none") {
    try {
      translateY = new DOMMatrixReadOnly(transformVal).m42;
    } catch {
      translateY = 0;
    }
  }
  return { top: rect.top - translateY, height: rect.height };
}

export function initMenuOrder() {
  const list = document.getElementById("menuMoreList");
  const editBtn = document.getElementById("menuEditBtn");
  const finishBtn = document.getElementById("menuFinishEditBtn");
  const resetBtn = document.getElementById("menuResetOrderBtn");
  if (!list || !editBtn || !finishBtn || !resetBtn) return;

  const getItems = () => [...list.querySelectorAll(ITEM_SELECTOR)];
  const getOrder = () => getItems().map((el) => el.dataset.menuItem);
  const defaultOrder = getOrder();

  let isEditMode = false;
  let finishPendingDrop = null;

  const isDefaultOrder = () =>
    getOrder().every((id, index) => id === defaultOrder[index]);

  const applyOrder = (order) => {
    const byId = new Map(getItems().map((el) => [el.dataset.menuItem, el]));
    const ids = [
      ...order.filter((id) => byId.has(id)),
      ...defaultOrder.filter((id) => !order.includes(id)),
    ];
    ids.forEach((id) => list.appendChild(byId.get(id)));
  };

  const persistOrder = () => {
    writeSavedOrder(isDefaultOrder() ? null : getOrder());
    resetBtn.disabled = isDefaultOrder();
  };

  const saved = readSavedOrder();
  if (saved) applyOrder(saved);

  const setEditMode = (enabled) => {
    if (typeof finishPendingDrop === "function") finishPendingDrop();
    isEditMode = Boolean(enabled);
    list.classList.toggle("is-edit-mode", isEditMode);
    editBtn.classList.toggle("hidden", isEditMode);
    finishBtn.classList.toggle("hidden", !isEditMode);
    resetBtn.classList.toggle("hidden", !isEditMode);
    resetBtn.disabled = isDefaultOrder();
    editBtn.setAttribute("aria-pressed", String(isEditMode));
    getItems().forEach((el) => {
      if (isEditMode) {
        el.setAttribute("aria-disabled", "true");
        el.setAttribute("tabindex", "-1");
      } else {
        el.removeAttribute("aria-disabled");
        el.removeAttribute("tabindex");
      }
    });
  };

  editBtn.addEventListener("click", () => setEditMode(true));
  finishBtn.addEventListener("click", () => setEditMode(false));
  resetBtn.addEventListener("click", () => {
    if (typeof finishPendingDrop === "function") finishPendingDrop();
    animateFlip(list, () => applyOrder(defaultOrder));
    persistOrder();
  });

  // Links must not navigate while editing.
  list.addEventListener(
    "click",
    (e) => {
      if (isEditMode) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );
  list.addEventListener("dragstart", (e) => {
    if (isEditMode) e.preventDefault();
  });

  list.addEventListener("pointerdown", (e) => {
    if (!isEditMode) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    const isHandle = Boolean(e.target.closest("[data-drag-handle]"));
    if (e.pointerType === "touch" && !isHandle) return;

    const item = e.target.closest(ITEM_SELECTOR);
    if (!item || getItems().length < 2) return;

    if (typeof finishPendingDrop === "function") finishPendingDrop();
    e.preventDefault();

    const pointerId = e.pointerId;
    const initialRect = item.getBoundingClientRect();
    const originY = e.clientY;
    let currentY = originY;

    const ghost = document.createElement("div");
    ghost.className = "menu-drag-ghost";
    ghost.style.left = `${initialRect.left}px`;
    ghost.style.top = `${initialRect.top}px`;
    ghost.style.width = `${initialRect.width}px`;
    ghost.style.transform = "translate3d(0, 0, 0)";

    const ghostInner = document.createElement("div");
    ghostInner.className = "menu-drag-ghost-inner bg-card-dark";
    const clone = item.cloneNode(true);
    clone.removeAttribute("data-menu-item");
    clone.style.transform = "";
    clone.style.transition = "";
    ghostInner.appendChild(clone);
    ghost.appendChild(ghostInner);
    document.body.appendChild(ghost);

    item.classList.add("menu-item--placeholder");
    void ghostInner.offsetHeight;
    ghostInner.classList.add("is-lifted");

    const updatePosition = () => {
      const listRect = list.getBoundingClientRect();
      const rawTop = initialRect.top + (currentY - originY);
      const minTop = listRect.top - 8;
      const maxTop = Math.max(minTop, listRect.bottom - initialRect.height + 8);
      const clampedTop = Math.max(minTop, Math.min(maxTop, rawTop));
      ghost.style.transform = `translate3d(0, ${clampedTop - initialRect.top}px, 0)`;

      const centerY = clampedTop + initialRect.height / 2;
      const siblings = getItems().filter((el) => el !== item);
      const insertBeforeEl =
        siblings.find((sib) => {
          const bounds = getLayoutBounds(sib);
          return centerY < bounds.top + bounds.height / 2;
        }) || null;

      if (insertBeforeEl !== item.nextElementSibling) {
        animateFlip(list, () => list.insertBefore(item, insertBeforeEl));
      }
    };

    const onMove = (moveEvent) => {
      if (moveEvent.pointerId !== pointerId) return;
      moveEvent.preventDefault();
      currentY = moveEvent.clientY;
      updatePosition();
    };

    const finish = (endEvent) => {
      if (endEvent.pointerId !== pointerId) return;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);

      persistOrder();

      const targetTop = item.getBoundingClientRect().top - initialRect.top;
      let settled = false;
      let timer = null;

      const settle = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (finishPendingDrop === settle) finishPendingDrop = null;
        ghost.remove();
        item.classList.remove("menu-item--placeholder");
      };

      finishPendingDrop = settle;
      ghost.classList.add("is-dropping");
      ghostInner.classList.remove("is-lifted");
      ghost.style.transform = `translate3d(0, ${targetTop}px, 0)`;
      timer = setTimeout(settle, 230);
    };

    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  });
}
