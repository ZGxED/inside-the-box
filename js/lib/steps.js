import { $, $$ } from './util.js';
// Back / Next / Play for anything that can be drawn as step 0..n-1.
export function mountSteps(root, n, draw, { label = 'Step' } = {}) {
  let i = 0, timer = null;
  root.innerHTML = `<div class="view" aria-live="polite"></div><div class="row controls"><button class="btn" type="button" data-s="back">Back</button><button class="btn main" type="button" data-s="next">Next</button><button class="btn" type="button" data-s="play">Play</button><span class="count"></span></div>`;
  const stop = () => { clearInterval(timer); timer = null; $('[data-s=play]', root).textContent = 'Play'; };
  const show = () => { draw($('.view', root), i); $('.count', root).textContent = `${label} ${i + 1} of ${n}`; $('[data-s=back]', root).disabled = i === 0; $('[data-s=next]', root).disabled = i === n - 1; if (i === n - 1) stop(); };
  const go = (d) => { i = Math.max(0, Math.min(n - 1, i + d)); show(); };
  $$('[data-s]', root).forEach((b) => { b.onclick = () => {
    if (b.dataset.s === 'play') { if (timer) return stop(); if (i === n - 1) i = -1; go(1); timer = setInterval(() => { if (!root.isConnected) return clearInterval(timer); go(1); }, 1900); b.textContent = 'Pause'; return; }
    stop(); go(b.dataset.s === 'next' ? 1 : -1);
  }; });
  const keys = (e) => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || !root.isConnected) return; if (e.key === 'ArrowRight') { stop(); go(1); } if (e.key === 'ArrowLeft') { stop(); go(-1); } };
  addEventListener('keydown', keys); show();
  return () => { stop(); removeEventListener('keydown', keys); };
}
