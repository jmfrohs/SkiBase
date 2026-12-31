import test from 'node:test';
import assert from 'node:assert/strict';
import { bindMenuHover } from '../src/js/components/hover-menu.js';

function createMockElement({ hidden = false } = {}) {
  const listeners = new Map();
  return {
    classList: {
      contains: (cls) => cls === 'hidden' && hidden,
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatch(type, event = {}) {
      for (const fn of listeners.get(type) || []) {
        fn(event);
      }
    },
  };
}

test('bindMenuHover opens on mouse hover, stays open when moving into menu, and closes on leave', async () => {
  const container = createMockElement();
  const button = createMockElement();
  const menu = createMockElement();
  let open = false;
  let beforeOpenCalls = 0;

  const hover = bindMenuHover({
    container,
    button,
    menu,
    isOpen: () => open,
    setOpen: (next) => {
      open = Boolean(next);
    },
    onBeforeOpen: () => {
      beforeOpenCalls += 1;
    },
    closeDelayMs: 30,
  });

  // Touch pointers should not open on pointerenter
  button.dispatch('pointerenter', { pointerType: 'touch' });
  assert.equal(open, false);

  // Mouse hover opens immediately
  button.dispatch('pointerenter', { pointerType: 'mouse' });
  assert.equal(open, true);
  assert.equal(beforeOpenCalls, 1);
  assert.equal(hover.shouldIgnoreClick(), true);

  // Moving across gap into menu cancels scheduled close
  container.dispatch('pointerleave', { pointerType: 'mouse' });
  menu.dispatch('pointerenter', { pointerType: 'mouse' });
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(open, true);

  // Leaving container without re-entering menu closes after delay
  container.dispatch('pointerleave', { pointerType: 'mouse' });
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(open, false);
});

test('bindMenuHover does not open when button is hidden', () => {
  const container = createMockElement();
  const button = createMockElement({ hidden: true });
  const menu = createMockElement();
  let open = false;

  bindMenuHover({
    container,
    button,
    menu,
    isOpen: () => open,
    setOpen: (next) => {
      open = Boolean(next);
    },
  });

  button.dispatch('pointerenter', { pointerType: 'mouse' });
  assert.equal(open, false);
});
