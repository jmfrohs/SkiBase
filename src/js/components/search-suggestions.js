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

import { escapeHtml } from '../utils/dom.js';
import { rankSearchSuggestions } from '../utils/search-suggestions.js';

/**
 * Attaches a live fuzzy-search suggestions dropdown to a search input.
 * @param {{
 *   inputEl: HTMLInputElement | null,
 *   containerEl: HTMLElement | null,
 *   getCandidates: () => Array<{ value: string, label?: string, category?: string, icon?: string, priority?: number }>,
 *   onSelect?: (value: string) => void,
 *   getStrings?: () => { didYouMean?: string }
 * }} options
 */
export function attachSearchSuggestions({
  inputEl,
  containerEl,
  getCandidates,
  onSelect,
  getStrings = () => ({}),
}) {
  if (!inputEl || !containerEl) {
    return { refresh: () => {}, hide: () => {} };
  }

  let currentItems = [];
  let activeIndex = -1;

  function hide() {
    currentItems = [];
    activeIndex = -1;
    containerEl.classList.add('hidden');
    containerEl.innerHTML = '';
    inputEl.setAttribute('aria-expanded', 'false');
    inputEl.removeAttribute('aria-activedescendant');
  }

  function applySelection(index) {
    const item = currentItems[index];
    if (!item) return;
    inputEl.value = item.value;
    hide();
    if (typeof onSelect === 'function') {
      onSelect(item.value);
    } else {
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  function updateActiveHighlight() {
    const buttons = containerEl.querySelectorAll('[data-suggestion-index]');
    buttons.forEach((btn, idx) => {
      const isActive = idx === activeIndex;
      btn.classList.toggle('bg-white/10', isActive);
      btn.classList.toggle('text-off-white', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
    if (activeIndex >= 0 && buttons[activeIndex]) {
      inputEl.setAttribute('aria-activedescendant', buttons[activeIndex].id);
      buttons[activeIndex].scrollIntoView({ block: 'nearest' });
    } else {
      inputEl.removeAttribute('aria-activedescendant');
    }
  }

  function render() {
    if (inputEl.disabled) {
      hide();
      return;
    }

    const query = inputEl.value || '';
    if (!query.trim()) {
      hide();
      return;
    }

    const candidates = typeof getCandidates === 'function' ? getCandidates() : [];
    const { items, hasOnlyFuzzy } = rankSearchSuggestions(candidates, query, {
      limit: 7,
    });

    if (!items.length) {
      hide();
      return;
    }

    currentItems = items;
    activeIndex = -1;

    const strings = getStrings() || {};
    const headerHtml = hasOnlyFuzzy
      ? `<p class="px-3 py-1 text-[11px] font-medium text-off-white/55">${escapeHtml(
          strings.didYouMean || 'Meintest du …?'
        )}</p>`
      : '';

    const listHtml = items
      .map(
        (item, index) => `
          <button
            id="${escapeHtml(containerEl.id || 'searchSuggestions')}-opt-${index}"
            type="button"
            role="option"
            aria-selected="false"
            data-suggestion-index="${index}"
            class="w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left text-xs text-off-white/85 hover:bg-white/10 transition-colors"
          >
            <span class="flex items-center gap-2 min-w-0">
              <span class="material-symbols-outlined text-[16px] text-primary/80 shrink-0" aria-hidden="true">${escapeHtml(item.icon)}</span>
              <span class="truncate font-medium">${escapeHtml(item.label)}</span>
            </span>
            ${
              item.category
                ? `<span class="shrink-0 rounded-full bg-white/5 border border-white/10 px-2 py-0.5 text-[10px] font-medium text-off-white/55">${escapeHtml(item.category)}</span>`
                : ''
            }
          </button>`
      )
      .join('');

    containerEl.innerHTML = headerHtml + listHtml;
    containerEl.classList.remove('hidden');
    inputEl.setAttribute('aria-expanded', 'true');

    containerEl
      .querySelectorAll('[data-suggestion-index]')
      .forEach((button) => {
        button.addEventListener('mousedown', (event) => {
          event.preventDefault();
        });
        button.addEventListener('click', () => {
          applySelection(Number(button.dataset.suggestionIndex));
        });
      });
  }

  inputEl.addEventListener('input', render);

  inputEl.addEventListener('focus', () => {
    if ((inputEl.value || '').trim()) {
      render();
    }
  });

  inputEl.addEventListener('keydown', (event) => {
    if (containerEl.classList.contains('hidden') || !currentItems.length) {
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      activeIndex = (activeIndex + 1) % currentItems.length;
      updateActiveHighlight();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      activeIndex =
        activeIndex <= 0 ? currentItems.length - 1 : activeIndex - 1;
      updateActiveHighlight();
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      applySelection(activeIndex);
    } else if (event.key === 'Escape') {
      hide();
    }
  });

  document.addEventListener('click', (event) => {
    if (
      event.target !== inputEl &&
      !containerEl.contains(event.target)
    ) {
      hide();
    }
  });

  return { refresh: render, hide };
}
