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

const CLOSED_CLASSES = ["bg-card-dark", "border-white/20", "text-off-white/75"];
const OPEN_CLASSES = [
  "bg-emerald-400",
  "border-emerald-300/50",
  "text-zinc-950",
  "shadow-lg",
  "shadow-emerald-950/25",
];

/**
 * Wires an info button (same behaviour as in the wax library) that toggles a help panel.
 * @param {string} buttonId
 * @param {string} panelId
 * @param {string} iconId
 */
export function initInfoToggle(
  buttonId = "pageInfoButton",
  panelId = "pageInfo",
  iconId = "pageInfoIcon",
) {
  const button = document.getElementById(buttonId);
  const panel = document.getElementById(panelId);
  const icon = document.getElementById(iconId);
  if (!button || !panel) return;

  button.addEventListener("click", (event) => {
    event.stopPropagation();
    const open = panel.hidden;
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    CLOSED_CLASSES.forEach((name) => button.classList.toggle(name, !open));
    OPEN_CLASSES.forEach((name) => button.classList.toggle(name, open));
    if (icon) {
      icon.textContent = open ? "check" : "info";
      icon.classList.toggle("font-bold", open);
    }
  });
}
