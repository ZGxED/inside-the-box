export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (x) => (Number.isInteger(x) ? String(x) : (Math.round((x + Number.EPSILON) * 100) / 100).toFixed(2));
export const colorOf = (i) => `var(--p${(i % 8) + 1})`;
export function load(key, fallback) { try { const v = localStorage.getItem('itb:' + key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } }
export function save(key, v) { try { localStorage.setItem('itb:' + key, JSON.stringify(v)); } catch { /* private mode */ } }

// A row of choice buttons where exactly one is on.
export function choices(items, current, label) {
  return `<div class="choices" role="group" aria-label="${esc(label)}">${items.map(([v, t]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${v === current}">${esc(t)}</button>`).join('')}</div>`;
}
export function onChoice(root, fn) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]');
    if (!b || !root.contains(b)) return;
    $$('button[data-v]', root).forEach((x) => x.setAttribute('aria-pressed', x === b));
    fn(b.dataset.v);
  });
}
