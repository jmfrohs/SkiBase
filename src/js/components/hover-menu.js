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
 * Enables mouse-hover opening and closing for a header dropdown menu.
 * Ignores non-mouse pointers (e.g. touch) so tap-to-toggle keeps working cleanly.
 *
 * @param {object} options
 * @param {HTMLElement|null} options.container
 * @param {HTMLElement|null} options.button
 * @param {HTMLElement|null} options.menu
 * @param {() => boolean} options.isOpen
 * @param {(open: boolean) => void} options.setOpen
 * @param {() => void} [options.onBeforeOpen]
 * @param {number} [options.closeDelayMs=160]
 * @returns {{ shouldIgnoreClick: () => boolean }}
 */
export function bindMenuHover({
  container,
  button,
  menu,
  isOpen,
  setOpen,
  onBeforeOpen,
  closeDelayMs = 160,
}) {
  let closeTimer = null;
  let hoverOpenedAt = 0;

  const cancelClose = () => {
    if (closeTimer !== null) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
  };

  const scheduleClose = () => {
    cancelClose();
    closeTimer = setTimeout(() => {
      closeTimer = null;
      if (isOpen()) {
        setOpen(false);
      }
    }, closeDelayMs);
  };

  const handleMouseEnterButton = (event) => {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    if (!button || button.classList.contains('hidden')) return;
    cancelClose();
    if (!isOpen()) {
      hoverOpenedAt = Date.now();
      if (onBeforeOpen) onBeforeOpen();
      setOpen(true);
    }
  };

  const handleMouseEnterMenu = (event) => {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    cancelClose();
  };

  const handleMouseLeave = (event) => {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    if (!isOpen()) return;
    scheduleClose();
  };

  if (button) {
    button.addEventListener('pointerenter', handleMouseEnterButton);
  }
  if (menu) {
    menu.addEventListener('pointerenter', handleMouseEnterMenu);
  }
  if (container) {
    container.addEventListener('pointerleave', handleMouseLeave);
  }

  return {
    shouldIgnoreClick: () => Date.now() - hoverOpenedAt < 300,
  };
}
