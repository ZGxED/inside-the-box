import { $, $$, load, save } from './lib/util.js';
import { PARTS, byId } from './chapters.js';
import { monitor, pc } from './lib/pc.js';
import { CASES } from './fix-data.js';

const G = ['CPU', 'RAM', 'Disk'];
const calm = (p, [c, r, d]) => ({ cpu: `Busy ${c}% of the time.`, ram: `${r}% full.`, disk: d ? `Working ${d}% of the time.` : 'Quiet.', board: 'All signals arrive as they should.', ports: 'All devices answer.', power: 'The PC started normally.', processes: 'Nothing unusual.', threads: 'It is not doing anything unusual.', sync: 'Nobody else is using this file.', deadlock: 'This window has nothing to do with it.' }[p]);

export function render(main, ch, tab) {
  let k = Math.max(0, CASES.findIndex((c) => c.id === tab)), stage, part, wrong, ways, note;
  main.innerHTML = `<div class="wrap fixit"><a class="back" href="#/">Back to the PC</a><h1>Fix a broken PC</h1><p class="lead">Someone brings you a PC. Click its parts, find the cause, and repair it.</p>
    <div class="fx"><section class="desk"><blockquote></blockquote><div class="gauges" role="group" aria-label="How busy the parts are"></div><div class="scene">${monitor}${pc}</div></section><section class="bench" aria-live="polite"></section></div>
    <h2>Other PCs</h2><ol class="jobs"></ol></div>`;
  const bench = $('.bench', main), scene = $('.scene', main);
  const start = (n) => { k = n; stage = 'look'; part = null; wrong = 0; note = ''; ways = CASES[k].ways.map((w, i) => ({ t: w[0], why: w[1], ok: !i, used: false })).sort(() => Math.random() - .5); draw(); };
  function draw() {
    const c = CASES[k], ok = stage === 'done', g = ok ? c.fixed : c.now, solved = load('fixed', []);
    $('blockquote', main).textContent = `“${c.say}”`;
    $('.gauges', main).innerHTML = G.map((n, i) => `<div><b>${n}</b><span><i style="width:${g[i]}%"></i></span><b>${g[i]}%</b></div>`).join('');
    scene.classList.toggle('spin', g[2] >= 80); $$('[data-part]', scene).forEach((x) => { x.classList.toggle('on', x.dataset.part === part); x.classList.toggle('dead', !ok && c.dead.includes(x.dataset.part)); });
    if (stage === 'look') bench.innerHTML = part
      ? `<h2>${PARTS[part].name}</h2><p>${c.look[part] || calm(part, g)}</p>${note}<div class="row"><button class="btn main" type="button" data-blame>This is the cause</button></div><p class="mut">Or click another part and compare.</p>`
      : '<h2>What is wrong here?</h2><p>Read the complaint and look at the three bars. Then click a part of the PC to look closer.</p>';
    if (stage === 'repair') bench.innerHTML = `<h2>Found it: ${c.name.charAt(0).toLowerCase() + c.name.slice(1)}</h2><p>${c.look[c.part]}</p><h3>What do you do?</h3><div class="ways">${ways.map((w, i) => `<button class="btn" type="button" data-w="${i}" ${w.used ? 'disabled' : ''}>${w.t}</button>${w.used ? `<p class="bad">${w.why}</p>` : ''}`).join('')}</div>`;
    if (ok) bench.innerHTML = `<h2 class="good">It works again</h2><p><b>${c.ways[0][0]}.</b> ${c.ways[0][1]}</p><div class="note"><h3>In the exam</h3><p>${c.exam}</p></div><div class="row"><button class="btn main" type="button" data-next>Next PC</button><a class="btn" href="#/${c.go[0]}">See it in ${byId(c.go[0].split('/')[0]).title}</a></div>`;
    $('.jobs', main).innerHTML = CASES.map((x, i) => `<li><button type="button" data-j="${i}" ${i === k ? 'aria-current="true"' : ''}>${x.say}</button>${solved.includes(x.id) ? `<small>Fixed: ${x.name}</small>` : ''}</li>`).join('');
    $('[data-blame]', bench)?.addEventListener('click', () => { if (part === c.part) { stage = 'repair'; } else { wrong++; note = `<p class="bad">Not the cause. ${wrong > 1 ? c.hint : 'Look at other parts, too.'}</p>`; } draw(); (stage === 'repair' ? $('[data-w]', bench) : $('[data-blame]', bench))?.focus({ preventScroll: true }); });
    $$('[data-w]', bench).forEach((b) => { b.onclick = () => { const w = ways[+b.dataset.w]; if (w.ok) { stage = 'done'; part = c.part; save('fixed', [...new Set([...solved, c.id])]); } else w.used = true; draw(); (stage === 'done' ? $('[data-next]', bench) : $('[data-w]:not(:disabled)', bench))?.focus({ preventScroll: true }); }; });
    $('[data-next]', bench)?.addEventListener('click', () => go((k + 1) % CASES.length));
    $$('[data-j]', main).forEach((b) => { b.onclick = () => go(+b.dataset.j); });
  }
  const go = (n) => { start(n); history.replaceState(null, '', `#/fix/${CASES[n].id}`); $('blockquote', main).scrollIntoView({ block: 'center' }); };
  const choose = (p) => { if (stage !== 'look') return; part = p; note = ''; draw(); if (innerWidth < 900) bench.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  $$('[data-part]', scene).forEach((x) => { x.onclick = () => choose(x.dataset.part); x.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(x.dataset.part); } }; });
  start(k); return null;
}
