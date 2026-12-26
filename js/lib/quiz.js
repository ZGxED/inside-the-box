import { $, $$, esc, load, save } from './util.js';
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// bank: [{ q, o: [[text, reason], ...], a: index of the right option }]
export function mountQuiz(root, id, bank, onDone) {
  let set, i, right, wrong;
  function start(list) { set = shuffle(list).map((x) => ({ ...x, order: shuffle(x.o.map((_, n) => n)) })); i = 0; right = 0; wrong = []; ask(); }
  function ask() {
    const x = set[i];
    root.innerHTML = `<div class="quiz"><p class="count">Question ${i + 1} of ${set.length}</p><h2 tabindex="-1">${esc(x.q)}</h2><div class="opts">${x.order.map((n) => `<button type="button" data-n="${n}">${esc(x.o[n][0])}</button>`).join('')}</div><div class="after" aria-live="polite"></div></div>`;
    $('h2', root).focus({ preventScroll: true });
    $$('.opts button', root).forEach((b) => { b.onclick = () => {
      const n = Number(b.dataset.n), ok = n === x.a;
      if (ok) right++; else wrong.push(bank.find((y) => y.q === x.q));
      $$('.opts button', root).forEach((o) => { const m = Number(o.dataset.n); o.disabled = true; o.classList.toggle('ok', m === x.a); o.classList.toggle('no', m === n && !ok); o.innerHTML = `<b>${esc(x.o[m][0])}</b><small>${esc(x.o[m][1])}</small>`; });
      $('.after', root).innerHTML = `<p class="${ok ? 'good' : 'bad'}">${ok ? 'Correct.' : 'Not this one. Read why under each option.'}</p><button class="btn main" type="button">${i + 1 < set.length ? 'Next question' : 'See my result'}</button>`;
      const nx = $('.after button', root); nx.focus({ preventScroll: true }); nx.onclick = () => { i++; i < set.length ? ask() : end(); };
    }; });
  }
  function end() {
    const best = Math.max(load('quiz:' + id, 0), set.length === bank.length ? right : 0); save('quiz:' + id, best);
    const good = right / set.length >= 0.8;
    root.innerHTML = `<div class="quiz"><h2>${right} of ${set.length} correct</h2><p>${good ? 'You are ready to move on.' : 'Go through the ones you missed, then try again.'}</p><div class="row">${wrong.length ? `<button class="btn main" data-r>Retry the ${wrong.length} I missed</button>` : ''}<button class="btn" data-all>Start again</button></div></div>`;
    const w = wrong; if (w.length) $('[data-r]', root).onclick = () => start(w); $('[data-all]', root).onclick = () => start(bank);
    if (good && set.length === bank.length) onDone?.();
  }
  start(bank);
}
