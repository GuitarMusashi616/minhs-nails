import { esc } from './nails.js';

export const $ = (id) => document.getElementById(id);

// Redraws an area without losing keyboard focus.
export function paint(el, html) {
  const key = el.contains(document.activeElement) ? document.activeElement.dataset.k : null;
  el.innerHTML = html;
  if (key) el.querySelector(`[data-k="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
}
export const btn = (cls, act, value, on, label, extra = '') =>
  `<button type="button" class="${cls}" data-act="${act}" data-v="${esc(value)}" data-k="${act}:${esc(value)}" aria-pressed="${Boolean(on)}" ${extra}>${label}</button>`;
