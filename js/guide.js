import { $ } from './lib/util.js';
// First visit: point at the real thing and let the student use it. Three stops, can be skipped.
const STOPS = [
  ['[data-part=cpu]', 'Click the CPU', 'Every part of this PC opens a piece of the course. Try this one.', 'part'],
  ['[data-part=deadlock]', 'The screen works too', 'Each window is a topic about running software. Click the frozen one.', 'part'],
  ['.info .btn', 'Then open its chapter', 'Read a little, watch it move, try your own numbers, then practise for the exam. If you are new, follow the numbered list in order.', 'end'],
];
export function startGuide(main, onEnd) {
  let i = 0, target = null;
  const tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role', 'dialog'); tip.setAttribute('aria-label', 'How to use this site'); $('.home', main).append(tip);
  const clicked = () => { if (STOPS[i][3] === 'part') setTimeout(() => show(i + 1), 60); };
  const release = () => { target?.classList.remove('spot'); target?.removeEventListener('click', clicked); target?.removeEventListener('keyup', keyed); };
  const keyed = (e) => { if (e.key === 'Enter' || e.key === ' ') clicked(); };
  const ro = new ResizeObserver(() => { if (target) { put(); tip.scrollIntoView({ block: 'nearest' }); } }); // fonts load late and can move the PC
  function end() { ro.disconnect(); release(); tip.remove(); removeEventListener('resize', put); removeEventListener('keydown', esc); onEnd(); }
  const esc = (e) => { if (e.key === 'Escape') end(); };
  function put() {
    const t = target.getBoundingClientRect(), h = $('.home', main).getBoundingClientRect(), w = tip.offsetWidth, gap = 14;
    const below = STOPS[i][3] !== 'end', x = Math.max(12, Math.min(h.width - w - 12, t.left - h.left + t.width / 2 - w / 2));
    tip.classList.toggle('above', !below); tip.style.left = `${x}px`; tip.style.top = `${below ? t.bottom - h.top + gap : t.top - h.top - tip.offsetHeight - gap}px`;
    tip.style.setProperty('--x', `${Math.max(18, Math.min(w - 18, t.left - h.left + t.width / 2 - x))}px`);
  }
  function show(n) {
    release(); i = n; const [sel, t, d, kind] = STOPS[i]; target = $(sel, main); if (!target) return end();
    target.classList.add('spot'); target.addEventListener('click', clicked); target.addEventListener('keyup', keyed);
    tip.innerHTML = `<h2>${t}</h2><p>${d}</p><div class="row"><button type="button" class="btn ${kind === 'end' ? 'main' : ''}" data-end>${kind === 'end' ? 'Got it' : 'Skip the tour'}</button><span class="count">${i + 1} of ${STOPS.length}</span></div>`;
    $('[data-end]', tip).onclick = end; put();
    setTimeout(() => tip.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 80); // after the page has settled at the top
  }
  addEventListener('resize', put); addEventListener('keydown', esc); show(0); ro.observe($('.home', main)); ro.observe($('.intro', main));
  return end;
}
