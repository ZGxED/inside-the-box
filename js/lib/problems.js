import { $, $$, esc, choices, onChoice, fmt } from './util.js';
export const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = (a) => a[rnd(0, a.length - 1)];
// kinds: [{ id, name, make() -> { ask: html, fields: [{ label, value, options?, tol? }], solution: html } }]
export const problemSet = (intro, kinds) => (root) => {
  let kind = kinds[0], p;
  root.innerHTML = `<h2>Solve a problem</h2><p>${intro}</p>${choices(kinds.map((k) => [k.id, k.name]), kind.id, 'Kind of problem')}<div class="prob"></div>`;
  const box = $('.prob', root);
  function fresh() {
    p = kind.make();
    box.innerHTML = `<div class="asked">${p.ask}</div><form>${p.fields.map((f, i) => `<label class="field"><span>${f.label}</span>${f.options ? `<select data-i="${i}"><option value="">Choose</option>${f.options.map((o) => `<option>${esc(o)}</option>`).join('')}</select>` : `<input inputmode="decimal" autocomplete="off" data-i="${i}">`}</label>`).join('')}
      <div class="row"><button class="btn main" type="submit">Check my answers</button><button class="btn" type="button" data-sol>Show the solution</button><button class="btn" type="button" data-new>New problem</button></div><p class="fb" role="status"></p></form><div class="sol"></div>`;
    $('form', box).onsubmit = (e) => {
      e.preventDefault(); let ok = 0, blank = 0; const ins = $$('[data-i]', box);
      ins.forEach((x) => { const f = p.fields[x.dataset.i], v = x.value.trim(), good = v !== '' && (f.options ? v === f.value : Math.abs(Number(v.replace(',', '.')) - f.value) <= (f.tol ?? 0.011)); if (v === '') blank++; if (good) ok++; x.classList.toggle('ok', good); x.classList.toggle('no', !good && v !== ''); x.toggleAttribute('aria-invalid', !good && v !== ''); });
      $('.fb', box).textContent = ok === ins.length ? 'All correct. Try another one.' : blank === ins.length ? 'Fill in an answer first.' : `${ok} of ${ins.length} correct. Fix the marked ones, or open the solution.`;
    };
    $('[data-new]', box).onclick = fresh;
    $('[data-sol]', box).onclick = () => { $('.sol', box).innerHTML = `<div class="note"><h3>Solution</h3>${p.solution}<p><b>Answer:</b> ${p.fields.map((f) => `${f.label}: ${f.options ? f.value : fmt(f.value)}`).join('; ')}.</p></div>`; };
  }
  onChoice($('.choices', root), (v) => { kind = kinds.find((k) => k.id === v); fresh(); });
  fresh();
};
