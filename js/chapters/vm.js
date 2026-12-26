import { $, $$, choices, onChoice, colorOf, fmt } from '../lib/util.js';
import { chapter } from '../lib/chapter.js';
import { mountSteps } from '../lib/steps.js';
import { problemSet, rnd, pick } from '../lib/problems.js';
import { POL, replace, eatTlb, eatFault, workingSet, bits } from '../engine/vm.js';
import { translatePage } from '../engine/memory.js';
import { WRITTEN, TERMS, COMPARE, TRAPS, QUIZ, RULE } from './vm-data.js';

/* ------------------------------------ the picture: a small desk, a big bookcase */
const book = (p, x, y, w, h, extra = '') => `<g ${extra}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${colorOf(p)}" stroke="#12292B" stroke-width="2.5"/><path d="M${x + 7} ${y}v${h}" stroke="#12292B" stroke-width="2"/><text class="on bk" x="${x + w / 2 + 3}" y="${y + h / 2 + 7}" text-anchor="middle">${p}</text></g>`;
// frames: [{page, use}|null]; pages: every page of the program; the bookcase is the disk
export function desk(frames, pages, { round = false, hand = 0, hot = null, click = false } = {}) {
  const n = frames.length, on = frames.filter(Boolean).map((f) => f.page), per = Math.min(5, Math.ceil(pages.length / 2)), shelfX = 500;
  const spot = (i) => { if (!round) { const w = Math.min(84, 380 / n); return [225 + (i - (n - 1) / 2) * w, 118]; } const a = (i / n) * 2 * Math.PI - Math.PI / 2; return [225 + 108 * Math.cos(a), 130 + 74 * Math.sin(a)]; };
  const k = click ? 'tabindex="0" role="button"' : '';
  const hx = spot(hand);
  return `<svg class="picture desk5" viewBox="0 0 760 270" role="group" aria-label="Desk with ${on.length ? `pages ${on.join(', ')}` : 'no pages'}">
    ${round ? '<ellipse class="wood" cx="225" cy="128" rx="172" ry="122"/>' : '<rect class="wood" x="20" y="70" width="410" height="100" rx="8"/><path class="legs" d="M52 170v72M398 170v72"/>'}
    ${frames.map((f, i) => { const [x, y] = spot(i); return `${f ? book(f.page, x - 27, y - 34, 54, 68, `class="${hot === f.page ? 'hot' : ''}" data-desk="${f.page}" ${k} aria-label="Page ${f.page} on the desk"`) : `<rect class="empty" x="${x - 27}" y="${y - 34}" width="54" height="68" rx="4"/>`}${round && f ? `<circle class="use ${f.use ? 'one' : ''}" cx="${x + 27}" cy="${y - 34}" r="12"/><text class="on small" x="${x + 27}" y="${y - 29}" text-anchor="middle">${f.use}</text>` : ''}`; }).join('')}
    ${round ? `<path class="hand" d="M225 128L${225 + (hx[0] - 225) * .55} ${128 + (hx[1] - 128) * .5}"/><circle class="hub" cx="225" cy="128" r="8"/>` : ''}
    <text x="225" y="262" text-anchor="middle">Desk = RAM</text><rect class="case5" x="${shelfX}" y="14" width="240" height="226" rx="6"/><path class="shelf5" d="M${shelfX} 122h240M${shelfX} 232h240"/>
    ${pages.map((p, i) => { const x = shelfX + 14 + (i % per) * (212 / per), y = i < per ? 40 : 148; return on.includes(p) ? `<rect class="gone" x="${x}" y="${y}" width="36" height="82" rx="4"/>` : book(p, x, y, 36, 82, `data-shelf="${p}" ${k} aria-label="Page ${p} in the bookcase"`); }).join('')}
    <text x="${shelfX + 120}" y="262" text-anchor="middle">Bookcase = disk</text></svg>`;
}
const uniq = (r) => [...new Set(r)].sort((a, b) => a - b);

/* you do it: fetch pages yourself */
function fetchGame(root) {
  let fr = [null, null, null], want = null, faults = 0, hits = 0, msg = 'You need page 1 first. Click a book in the bookcase to bring it to the desk.';
  const pages = [0, 1, 2, 3, 4, 5, 6, 7];
  const draw = () => {
    root.innerHTML = `${desk(fr, pages, { click: true, hot: want })}<p class="verdict" role="status">${msg}</p><p class="mut">Walks to the bookcase (page faults): <b>${faults}</b>. Already on the desk: <b>${hits}</b>.</p>`;
    const act = (sel, fn) => $$(sel, root).forEach((g) => { const go = () => fn(+(g.dataset.shelf ?? g.dataset.desk)); g.onclick = go; g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
    act('[data-shelf]', (p) => { const i = fr.indexOf(null); if (i < 0) { want = p; msg = `The desk is full. Click the book that should make room for page ${p}.`; } else { fr[i] = { page: p }; faults++; want = null; msg = `Page fault: page ${p} was not on the desk, so you walked to get it.`; } draw(); });
    act('[data-desk]', (p) => { if (want !== null) { fr[fr.findIndex((f) => f.page === p)] = { page: want }; faults++; msg = `Page ${p} went back, page ${want} took its place. Choosing who leaves is the job of the replacement policy.`; want = null; } else { hits++; msg = `Page ${p} is already on the desk. No walk needed.`; } draw(); });
  }; draw();
}

/* replacement player: desk, rule and the exam table together */
function trace(r, upto) {
  const n = r.steps[0].frames.length;
  return `<div class="scroll"><table class="tr"><tbody><tr><th>Page</th>${r.steps.map((s, i) => `<td class="${i === upto ? 'now' : ''}"><b>${s.page}</b></td>`).join('')}</tr>${[...Array(n).keys()].map((f) => `<tr><th>Frame ${f + 1}</th>${r.steps.map((s, i) => `<td class="${i === upto ? 'now' : ''} ${i <= upto && !s.hit && s.slot === f ? 'new' : ''}">${i <= upto && s.frames[f] ? `${s.frames[f].page}${r.clock && s.frames[f].use ? '*' : ''}` : ''}</td>`).join('')}</tr>`).join('')}<tr><th>Fault?</th>${r.steps.map((s, i) => `<td class="${i === upto ? 'now' : ''}">${i <= upto ? (s.hit ? '' : '<b class="bad">F</b>') : ''}</td>`).join('')}</tr></tbody></table></div>`;
}
function why(s, how) {
  if (s.hit) return `Page ${s.page} is on the desk. No fault.${how === 'clock' ? ' Its use bit becomes 1, and the hand stays where it is.' : how === 'fifo' ? ' FIFO does not care about this use.' : ''}`;
  if (s.fill) return `Page ${s.page} is missing and there is an empty place. Page fault.`;
  const r = { opt: `${s.out} is needed latest in the future, or never again`, lru: `${s.out} has not been used for the longest time`, fifo: `${s.out} has been on the desk the longest`, clock: `${s.passed.length ? `the hand passed ${s.passed.join(', ')} and set their bits to 0. Then ` : ''}${s.out} had use bit 0` }[how];
  return `Page fault, and the desk is full. Page <b>${s.out}</b> leaves: ${r}.`;
}
function player(root, refs, n, how, { guess = false } = {}) {
  const r = replace(refs, n, how); r.clock = how === 'clock'; const pages = uniq(refs); let i = -1, asked = false, score = [0, 0];
  root.innerHTML = '<div class="pv"></div><div class="row controls"><button class="btn" data-k="back" type="button">Back</button><button class="btn main" data-k="next" type="button">Next page</button><button class="btn" data-k="end" type="button">Show all</button><span class="count"></span></div><div class="tv"></div>';
  const draw = (note) => {
    const s = r.steps[i], cur = s ? s.frames : Array(n).fill(null), nx = r.steps[i + 1]; asked = guess && !note && nx && !nx.hit && !nx.fill;
    $('.pv', root).innerHTML = `${desk(asked ? r.steps[i].frames : cur, pages, { round: how === 'clock', hand: s ? s.hand : 0, hot: s?.page })}<p class="verdict">${asked ? `Next is page ${nx.page}. The desk is full. Which page leaves?` : s ? `Page ${s.page}` : `The program will ask for: ${refs.join(' ')}`}</p>${asked ? `<div class="row ask">${nx.before.map((f) => `<button class="pchip" style="--c:${colorOf(f.page)}" data-g="${f.page}" type="button">Page ${f.page}</button>`).join('')}</div>` : `<p class="why">${note ?? ''}${s ? why(s, how) : 'The desk is empty at the start.'}</p>`}`;
    $('.tv', root).innerHTML = `${trace(r, i)}${i === refs.length - 1 ? `<p><b>${r.total} page faults</b> in total, ${r.after} after the desk was full. ${r.hits} of ${refs.length} were already there: hit ratio ${fmt((r.hits / refs.length) * 100)}%.</p>` : ''}${how === 'clock' ? '<p class="mut">* means use bit 1.</p>' : ''}`;
    $('.count', root).textContent = `${i + 1} of ${refs.length}${guess && score[1] ? `. Your guesses: ${score[0]} of ${score[1]}` : ''}`; $('[data-k=back]', root).disabled = i < 0; $('[data-k=next]', root).disabled = i === refs.length - 1 || asked; $('[data-k=end]', root).disabled = i === refs.length - 1;
    $$('[data-g]', root).forEach((b) => { b.onclick = () => { const ok = +b.dataset.g === nx.out; score[1]++; if (ok) score[0]++; i++; draw(ok ? '<b class="good">Right.</b> ' : `<b class="bad">Not page ${b.dataset.g}.</b> `); }; });
    const t = $('.tr td.now', root), sc = $('.tv .scroll', root); if (t && sc) sc.scrollLeft = t.offsetLeft - sc.clientWidth / 2;
  };
  $$('[data-k]', root).forEach((b) => { b.onclick = () => { const k = b.dataset.k; i = k === 'back' ? i - 1 : k === 'next' ? i + 1 : refs.length - 1; draw(k === 'next' && guess ? '' : undefined); if (k === 'next' && guess) { const nx = r.steps[i + 1]; if (nx && !nx.hit && !nx.fill) { const row = document.createElement('p'); row.innerHTML = `<button class="btn main" type="button">Guess the next one</button>`; $('.pv', root).append(row); $('button', row).onclick = () => draw(); $('[data-k=next]', root).disabled = true; } } }; });
  draw(); return () => {};
}

/* ------------------------------------------------------------------ learn */
const FAULT = [
  ['cpu', 'The program asks for page 5', 'The CPU splits the address into a page number and an offset.'],
  ['table', 'Look in the page table', 'The entry for page 5 says: <b>present bit 0</b>. The page is not in RAM. This is a <b>page fault</b>.'],
  ['os', 'The operating system takes over', 'The hardware causes an interrupt. The program is <b>blocked</b>, and another one gets the CPU.'],
  ['ram', 'Find an empty frame', 'If there is none, a page must leave. If that page was changed (<b>modify bit 1</b>), it must be written to disk first.'],
  ['disk', 'Read page 5 from the disk', 'This is very slow compared with RAM. That is why other programs run meanwhile.'],
  ['table', 'Update the page table', 'Write down the frame number and set the present bit to 1. The program moves to the <b>ready</b> queue.'],
  ['cpu', 'Run the same instruction again', 'Now the page is there. The program never notices that anything happened.'],
];
const flow = (on) => `<div class="flow5" role="img" aria-label="${on} is active">${[['cpu', 'CPU'], ['table', 'Page table'], ['os', 'Operating system'], ['ram', 'RAM'], ['disk', 'Disk']].map(([k, t]) => `<span class="${k === on ? 'on5' : ''}">${t}</span>`).join('')}</div>`;
const STR = [2, 3, 2, 1, 5, 2, 4, 5, 3, 2, 5, 2];
const LESSONS = [
  ['A small desk', (el) => {
    el.innerHTML = `<p>You study at a small desk. All your books stand in a big bookcase across the room. You only keep the few books you need right now on the desk, and fetch others when you need them.</p><div class="g"></div>
      <p>RAM is the desk, the disk is the bookcase, and the books are the <b>pages</b> of a program. This is <b>virtual memory</b>: only part of a program has to be in RAM while it runs. That part is called its <b>resident set</b>.</p><ul><li>More programs fit in RAM, so the CPU is more often busy.</li><li>A program can be larger than the whole RAM.</li></ul><p>It works because of two things: addresses are translated while the program runs, and a program can be cut into pieces that do not have to lie next to each other.</p>`; fetchGame($('.g', el));
  }],
  ['A page fault, step by step', (el) => {
    el.innerHTML = '<p>What happens when a page is not on the desk?</p><div class="s"></div>';
    return mountSteps($('.s', el), FAULT.length, (v, i) => { v.innerHTML = `${flow(FAULT[i][0])}<div class="stage short"><h3>${i + 1}. ${FAULT[i][1]}</h3><p class="why">${FAULT[i][2]}</p></div>`; });
  }],
  ['Locality and thrashing', (el) => {
    el.innerHTML = `<p>Why is this not terribly slow? Because programs stay with the same few pages for a while, such as a loop and its data. This is the <b>principle of locality</b>. So the system can guess well which pages will be needed next.</p><p>But if too many programs share the desk, each one gets too few books. Everyone keeps walking, and nobody works. This is <b>thrashing</b>.</p><label class="slide">Programs in RAM <input type="range" min="1" max="12" value="3"><output></output></label><div class="t"></div>`;
    const f = (n) => Math.round(100 * (1 - Math.pow(.62, n)) * (n <= 6 ? 1 : Math.pow(.58, n - 6)));
    const d = () => { const n = +$('input', el).value; $('output', el).textContent = n; const X = (k) => 50 + (k - 1) * 48, Y = (v) => 190 - v * 1.6; $('.t', el).innerHTML = `<svg class="picture" viewBox="0 0 640 230" role="img" aria-label="CPU use ${f(n)} percent"><path class="axis" d="M44 20v172h560"/><path class="gline" d="M${[...Array(12).keys()].map((k) => `${X(k + 1)} ${Y(f(k + 1))}`).join('L')}"/><circle class="gdot" cx="${X(n)}" cy="${Y(f(n))}" r="9"/><text x="54" y="22">CPU use</text><text x="604" y="216" text-anchor="end">Programs in RAM</text></svg><p class="verdict ${n > 7 ? 'bad' : ''}">${n < 4 ? 'Few programs. Sometimes all of them are waiting, and the CPU has nothing to do.' : n < 8 ? 'A good number. Someone is nearly always ready to run.' : 'Thrashing. The system spends its time moving pages, not running programs.'}</p><p class="mut">The curve shows the idea. It is not measured data.</p>`; }; $('input', el).oninput = d; d();
  }],
  ['Bigger page tables', (el) => {
    el.innerHTML = `<p>Each entry of the page table holds the frame number and some control bits:</p><dl class="deflist note"><dt>Present (P)</dt><dd>1 if the page is in RAM.</dd><dt>Modify (M)</dt><dd>1 if the page was changed. If it is 0, the page does not have to be written back when it leaves.</dd></dl><p>The table itself can become huge. With 32-bit addresses and pages of 4 KB there are 2²⁰ pages. With 4 bytes per entry, that is <b>4 MB per process</b>. There are two ways out:</p>${choices([['two', 'Two levels'], ['inv', 'Inverted table']], 'two', 'Kind of table')}<div class="p"></div>`;
    const T = { two: `<p>Cut the page table itself into pages. A small <b>root table</b> says where the parts are. The root always stays in RAM, and the other parts can be on the disk.</p><p class="bits"><span class="ch">10 bits</span><span>10 bits</span><span>12 bits</span></p><p>First 10 bits: which part of the table. Next 10 bits: which entry in it. Last 12 bits: the offset. <b>Price:</b> one more memory access for each address.</p>`, inv: `<p>Turn it around: one table for the whole system, with one line per <b>frame</b> instead of per page. Its size depends only on the RAM, not on the number of programs.</p><p>Each line says which process and which page is in that frame. To search quickly, a <b>hash</b> of the page number points to the first line to check. If several pages land on the same line, they are linked in a <b>chain</b>.</p>` };
    const show = (v) => { $('.p', el).innerHTML = T[v]; }; onChoice($('.choices', el), show); show('two');
  }],
  ['The sticky note: TLB', (el) => {
    el.innerHTML = `<p>The page table is in RAM too. So every address costs two trips to RAM: one for the table, one for the data. That would make everything half as fast.</p><p>The solution is a sticky note with the last few translations. This is the <b>TLB</b> (translation lookaside buffer), a small and very fast memory in the CPU.</p><ul><li><b>TLB hit:</b> the note has it. Go straight to the data.</li><li><b>TLB miss:</b> look in the page table, then write it on the note.</li></ul><p>TLB: 20 ns. RAM: 100 ns. How often is the note right?</p><label class="slide">Hit ratio <input type="range" min="0" max="100" value="80"><output></output></label><div class="e"></div><p>The TLB holds only some of the entries, so it cannot be searched by position. Each entry also stores its page number, and the hardware compares all of them at once. This is <b>associative</b> lookup.</p><p>A TLB miss is not a page fault. The page may well be in RAM.</p>`;
    const d = () => { const h = +$('input', el).value / 100, e = eatTlb(h, 20, 100); $('output', el).textContent = `${Math.round(h * 100)}%`; $('.e', el).innerHTML = `<div class="stage short"><p>Hit: 20 + 100 = <b>120 ns</b>. Miss: 20 + 100 + 100 = <b>220 ns</b>.</p><p>Average: ${fmt(h)} × 120 + ${fmt(1 - h)} × 220 = <b class="big-num">${fmt(e)} ns</b></p><p class="why">${e < 200 ? `Without a TLB it would be 200 ns, so this is ${fmt((1 - e / 200) * 100)}% faster.` : 'Without a TLB it would be 200 ns. With so few hits, the note does not help.'}</p></div>`; }; $('input', el).oninput = d; d();
  }],
  ['Page size and segments', (el) => {
    el.innerHTML = `<h3>How large should a page be?</h3>${choices([['s', 'Small pages'], ['l', 'Large pages']], 's', 'Page size')}<div class="p"></div><h3>Pages and segments together</h3><p>Segments are good for protection and sharing. Pages are good for using memory well. So combine them: cut each segment into pages. An address then has three parts.</p><p class="bits"><span class="ch">segment</span><span>page</span><span>offset</span></p><p>The segment table points to a page table for that segment, and the page table gives the frame. Segments bring the meaning, pages remove the gaps.</p>`;
    const T = { s: '<ul><li>Little waste in the last page.</li><li>But many pages, so the page table is large.</li><li>Many small pages fit in RAM, and they hold just what is in use. Few faults.</li></ul>', l: '<ul><li>Small page table, and the TLB covers more memory.</li><li>Disks like large blocks: one long read is cheaper than many short ones.</li><li>But more waste in the last page, and pages carry things you do not need.</li></ul>' }; const show = (v) => { $('.p', el).innerHTML = T[v]; }; onChoice($('.choices', el), show); show('s');
  }],
  ['Which book must leave?', (el) => {
    el.innerHTML = `<p>The desk is full and you need another book. The best choice is the one you will not need for the longest time. Real systems cannot see the future, so they guess from the past.</p>${choices(Object.entries(POL), 'opt', 'Policy')}<div class="ru"></div><div class="pl"></div>`;
    const show = (v) => { $('.ru', el).innerHTML = `<p>${RULE[v]}</p>`; player($('.pl', el), STR, 3, v); }; onChoice($('.choices', el), show); show('opt');
  }],
  ['How many books on the desk?', (el) => {
    const refs = [1, 2, 1, 2, 3, 3, 3, 6, 7, 6, 7, 7, 6, 6];
    el.innerHTML = `<p>The <b>working set</b> is the set of pages a program used in its last Δ steps. Give a program that many frames and it runs well. If the working sets of all programs do not fit, stop one of them.</p><label class="slide">Window Δ <input type="range" min="1" max="7" value="4" data-d><output></output></label><label class="slide">Now at step <input type="range" min="1" max="${refs.length}" value="7" data-t><output></output></label><div class="w"></div>
      <h3>Who decides how many frames?</h3><dl class="deflist"><dt>Fixed allocation</dt><dd>Every program keeps the same number.</dd><dt>Variable allocation</dt><dd>The number changes while it runs.</dd><dt>Local scope</dt><dd>On a fault, one of its own pages leaves.</dd><dt>Global scope</dt><dd>On a fault, a page of any program may leave.</dd></dl><p>Fixed allocation with global scope is impossible: taking a frame from someone else changes both numbers.</p>
      <h3>Simpler than the working set</h3><ul><li><b>PFF</b> (page fault frequency): watch the time between two faults. Short: give more frames. Long: remove pages that were not used.</li><li><b>VSWS</b>: check the use bits at certain moments, and sooner if many faults occur. It copes better when a program moves on to new pages.</li></ul>`;
    const d = () => { const D = +$('[data-d]', el).value, t = +$('[data-t]', el).value - 1, ws = workingSet(refs, t, D); $$('output', el)[0].textContent = D; $$('output', el)[1].textContent = t + 1; $('.w', el).innerHTML = `<div class="refs">${refs.map((p, i) => `<span class="${i <= t && i > t - D ? 'in5' : ''} ${i > t ? 'later' : ''}" style="--c:${colorOf(p)}">${p}</span>`).join('')}</div><p>Working set: <b>{ ${ws.join(', ')} }</b>, so it needs <b>${ws.length}</b> frame${ws.length > 1 ? 's' : ''}.</p>`; }; $$('input', el).forEach((x) => { x.oninput = d; }); d();
  }],
  ['The other decisions', (el) => {
    el.innerHTML = `<p>Replacement is only one of six decisions the system makes about pages.</p><dl class="deflist"><dt>Fetch</dt><dd>When to bring a page in. <b>Demand paging</b>: only when it is asked for. <b>Prepaging</b>: bring some neighbours too, since the disk is already there. This is wasted if they are not used.</dd><dt>Placement</dt><dd>Where to put it. With paging, any frame is as good as another. It matters for segments, and when some memory is closer to a CPU than other memory (NUMA).</dd><dt>Replacement</dt><dd>Which page leaves. Some frames are <b>locked</b> and may never be chosen, such as the kernel and I/O buffers.</dd><dt>Resident set</dt><dd>How many frames a program gets, and from whom.</dd><dt>Cleaning</dt><dd>When to write a changed page back. <b>Demand cleaning</b>: when it is chosen to leave. <b>Precleaning</b>: earlier, in groups.</dd><dt>Load control</dt><dd>How many programs stay in RAM. Too few: the CPU has nothing to do. Too many: thrashing. Then one is <b>suspended</b>, for example the one with the lowest priority or the one that just had a fault.</dd></dl>
      <div class="note"><h3>Page buffering</h3><p>Do not throw a page away at once. Put it on a list first: the <b>free list</b> if it was not changed, the <b>modified list</b> if it was. If it is needed again soon, it comes back without a trip to the disk. Even simple FIFO works well with this.</p></div>`;
  }],
];

/* ------------------------------------------------------- watch and sandbox */
function watch(root, sub) {
  let how = POL[sub] ? sub : 'lru', guess = false;
  root.innerHTML = `<h2>Watch the desk</h2>${choices(Object.entries(POL), how, 'Policy')}<label class="check"><input type="checkbox"> Let me guess which page leaves</label><div class="ru"></div><div class="pl"></div>`;
  const go = () => { $('.ru', root).innerHTML = `<p>${RULE[how]}</p>`; player($('.pl', root), STR, 3, how, { guess }); }; onChoice($('.choices', root), (v) => { how = v; go(); }); $('.check input', root).onchange = (e) => { guess = e.target.checked; go(); }; go();
}
const PRE = { a: ['A normal program', '7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1', 3], b: ['More frames, more faults', '1 2 3 4 1 2 5 1 2 3 4 5', 3], c: ['A loop that is one page too long', '1 2 3 4 1 2 3 4 1 2 3 4', 3], d: ['Strong locality', '1 1 2 1 2 2 5 5 6 5 6 6', 2] };
function sandbox(root) {
  root.innerHTML = `<h2>Try your own pages</h2><form><label class="field wide"><span>Pages the program asks for</span><input inputmode="text" data-r></label><label class="field"><span>Places on the desk</span><input type="number" min="1" max="7" data-n></label><div class="row"><button class="btn main">Run</button><label>Example <select>${Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select></label></div></form><p class="msg bad" role="alert"></p><div class="out"></div>`;
  const set = (k) => { $('[data-r]', root).value = PRE[k][1]; $('[data-n]', root).value = PRE[k][2]; go(); };
  function go() {
    const raw = $('[data-r]', root).value.trim().split(/[\s,]+/).filter(Boolean), refs = raw.map(Number), n = +$('[data-n]', root).value, bad = !raw.length || raw.length > 30 || refs.some((x) => !Number.isInteger(x) || x < 0 || x > 99) ? 'Enter 1 to 30 page numbers between 0 and 99, separated by spaces.' : uniq(refs).length > 10 ? 'Use at most 10 different pages.' : !(Number.isInteger(n) && n >= 1 && n <= 7) ? 'Enter 1 to 7 places on the desk.' : '';
    $('.msg', root).textContent = bad; if (bad) { $('.out', root).innerHTML = ''; return; }
    const all = Object.keys(POL).map((k) => [k, replace(refs, n, k).total]), best = Math.min(...all.map((x) => x[1])), curve = (k) => [...Array(7).keys()].map((i) => replace(refs, i + 1, k).total), odd = ['fifo', 'clock'].map((k) => [k, curve(k)]).find(([, c]) => c.some((v, i) => i && v > c[i - 1]));
    $('.out', root).innerHTML = `<h3>Page faults with ${n} place${n > 1 ? 's' : ''}</h3><table class="res"><tbody>${all.map(([k, t]) => `<tr><th>${POL[k]}</th><td class="${t === best ? 'best' : ''}">${t}</td><td class="bar pc"><span style="width:${(t / refs.length) * 100}%"></span></td></tr>`).join('')}</tbody></table>
      <h3>What if the desk were larger?</h3><div class="scroll"><table class="res"><thead><tr><th>Places</th>${[1, 2, 3, 4, 5, 6, 7].map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${Object.keys(POL).map((k) => `<tr><th>${POL[k]}</th>${curve(k).map((v, i, c) => `<td class="${i && v > c[i - 1] ? 'bad' : ''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${odd ? `<p class="callout">With ${POL[odd[0]]}, a larger desk causes <b>more</b> faults here. This is <b>Belady’s anomaly</b>. It never happens with OPT or LRU.</p>` : ''}<h3>Step through it</h3>${choices(Object.entries(POL), 'fifo', 'Policy')}<div class="pl"></div>`;
    const p = (k) => player($('.pl', root), refs, n, k); onChoice($('.out .choices', root), p); p('fifo');
  }
  $('form', root).onsubmit = (e) => { e.preventDefault(); go(); }; $('select', root).onchange = (e) => set(e.target.value); set('a');
}

/* --------------------------------------------------------------- problems */
const problems = problemSet('Draw the table on paper: one column per page, one row per frame.', [
  { id: 'rep', name: 'Page replacement', make() {
    const how = pick(Object.keys(POL)), n = rnd(3, 4), refs = []; while (refs.length < 14) { const x = Math.random() < .35 && refs.length > 2 ? refs.at(-rnd(2, 3)) : rnd(0, 6); if (x !== refs.at(-1)) refs.push(x); } const r = replace(refs, n, how); r.clock = how === 'clock';
    return { ask: `<p>Pages asked for: <b>${refs.join(' ')}</b></p><p>There are <b>${n} frames</b>, all empty at the start. Use <b>${POL[how]}</b>.${how === 'clock' ? ' A new page gets use bit 1, and the hand moves only on a fault.' : how === 'opt' ? ' If several pages are never used again, take the lowest frame number.' : ''}</p>`, fields: [{ label: 'Page faults in total', value: r.total }, { label: 'Faults after the frames are full', value: r.after }, { label: 'Hit ratio in %', value: (r.hits / refs.length) * 100, tol: .6 }], solution: `<p>${RULE[how]}</p>${trace(r, refs.length - 1)}<p>${r.hits} hits out of ${refs.length}.</p>` };
  } },
  { id: 'addr', name: 'Address or fault', make() {
    const size = pick([1024, 2048, 4096]), tbl = [...Array(12).keys()].sort(() => Math.random() - .5).slice(0, 5).map((f) => (Math.random() < .35 ? null : f)), p = rnd(0, 4), a = p * size + rnd(1, size - 1), r = translatePage(a, size, tbl);
    return { ask: `<p>Page size: <b>${size} bytes</b>. Virtual address: <b>${a}</b>. If there is a page fault, enter 0 as the physical address.</p><table class="res"><thead><tr><th>Page</th><th>Present</th><th>Frame</th></tr></thead><tbody>${tbl.map((f, i) => `<tr><td>${i}</td><td>${f === null ? 0 : 1}</td><td>${f ?? ''}</td></tr>`).join('')}</tbody></table>`, fields: [{ label: 'Page number', value: r.page }, { label: 'Offset', value: r.offset }, { label: 'Result', options: ['In RAM', 'Page fault'], value: r.trap ? 'Page fault' : 'In RAM' }, { label: 'Physical address', value: r.phys ?? 0 }], solution: `<p>${a} ÷ ${size} = page ${r.page}, offset ${r.offset}. ${r.trap ? 'Its present bit is 0, so the page must be loaded from the disk.' : `Frame ${r.frame}: ${r.frame} × ${size} + ${r.offset} = ${r.phys}.`}</p>` };
  } },
  { id: 'tlb', name: 'Access time with a TLB', make() {
    const t = pick([5, 10, 20]), m = pick([80, 100, 120, 200]), h = pick([70, 75, 80, 90, 95, 98]), e = eatTlb(h / 100, t, m);
    return { ask: `<p>TLB lookup: <b>${t} ns</b>. Memory access: <b>${m} ns</b>. TLB hit ratio: <b>${h}%</b>. The page table has one level and all pages are in RAM.</p>`, fields: [{ label: 'Time for a hit (ns)', value: t + m }, { label: 'Time for a miss (ns)', value: t + 2 * m }, { label: 'Effective access time (ns)', value: e, tol: .06 }], solution: `<ul><li>Hit: ${t} + ${m} = ${t + m}.</li><li>Miss: ${t} + ${m} + ${m} = ${t + 2 * m}.</li><li>${h / 100} × ${t + m} + ${fmt(1 - h / 100)} × ${t + 2 * m} = ${fmt(e)}.</li></ul>` };
  } },
  { id: 'pf', name: 'Cost of page faults', make() {
    const m = pick([100, 200]), s = pick([4, 5, 8, 10]), k = pick([1000, 2000, 5000, 10000]), e = eatFault(1 / k, m, s * 1e6);
    return { ask: `<p>Memory access: <b>${m} ns</b>. Handling a page fault: <b>${s} ms</b>. One access in <b>${k}</b> causes a fault.</p>`, fields: [{ label: 'Effective access time (ns)', value: e, tol: 1 }, { label: 'How many times slower than RAM?', value: e / m, tol: .1 }], solution: `<ul><li>${s} ms = ${s * 1e6} ns.</li><li>(1 − 1/${k}) × ${m} + (1/${k}) × ${s * 1e6} = ${fmt(e)} ns.</li><li>${fmt(e)} ÷ ${m} = ${fmt(e / m)}.</li></ul><p>Even very rare faults are expensive.</p>` };
  } },
  { id: 'size', name: 'Size of a page table', make() {
    const a = pick([20, 24, 32]), k = pick([1, 2, 4]), ent = 4, off = bits(k * 1024), pn = a - off, kb = (2 ** pn * ent) / 1024;
    return { ask: `<p>Virtual addresses have <b>${a} bits</b>. Page size: <b>${k} KB</b>. Each page table entry takes <b>${ent} bytes</b>.</p>`, fields: [{ label: 'Bits in the offset', value: off }, { label: 'Bits in the page number', value: pn }, { label: 'Size of the page table (KB)', value: kb, tol: .001 }], solution: `<ul><li>${k} KB = 2^${off} bytes, so the offset has ${off} bits.</li><li>${a} − ${off} = ${pn} bits for the page number, so there are 2^${pn} = ${2 ** pn} pages.</li><li>${2 ** pn} × ${ent} bytes = ${2 ** pn * ent} bytes = ${kb} KB.</li></ul>` };
  } },
]);
export const render = chapter({ id: 'vm', lessons: LESSONS, watch, sandbox, problems, data: { WRITTEN, TERMS, COMPARE, TRAPS, QUIZ } });
