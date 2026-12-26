import { $, $$, choices, onChoice, colorOf, fmt } from '../lib/util.js';
import { chapter } from '../lib/chapter.js';
import { mountSteps } from '../lib/steps.js';
import { problemSet, rnd, pick } from '../lib/problems.js';
import * as M from '../engine/memory.js';
import { WRITTEN, TERMS, COMPARE, TRAPS, QUIZ } from './memory-data.js';

/* --------------------------------------------- the picture: a parking street */
const hue = (id) => colorOf(/\d/.test(id) ? parseInt(id.replace(/\D/g, ''), 10) - 1 : id.charCodeAt(0) - 65);
// Every block is a car (process) or a gap (free memory), drawn to scale.
export function street(blocks, { unit = 'M', click = false, ends = true } = {}) {
  const total = blocks.at(-1).at + blocks.at(-1).size, w = (n) => `${(n / total) * 100}%`;
  return `<div class="street" role="group" aria-label="Memory from 0 to ${total}${unit}">${blocks.map((b) => {
    const small = b.size / total < 0.075, t = b.id === null ? `${b.size}${unit} free` : b.id === 'OS' ? `Operating system, ${b.size}${unit}` : `${b.id}, ${b.size}${unit}`;
    const inner = b.id === null ? `<small>${b.size}${small ? '' : ' free'}</small>` : `<b>${b.id}</b><small>${b.asked ?? b.size}${b.asked && !small ? ` in ${b.size}` : ''}</small>`;
    const cls = `${b.id === null ? 'gap' : b.id === 'OS' ? 'os' : 'carb'} ${small ? 'tiny' : ''}`, st = `style="width:${w(b.size)};${b.id && b.id !== 'OS' ? `--c:${hue(b.id)};` : ''}${b.asked ? `--full:${(b.asked / b.size) * 100}%` : ''}"`;
    return click && b.id && b.id !== 'OS' ? `<button type="button" class="${cls}" ${st} data-car="${b.id}" title="${t}" aria-label="${t}. Remove">${inner}</button>` : `<div class="${cls}" ${st} title="${t}">${inner}</div>`;
  }).join('')}</div>${ends ? `<div class="kerb" aria-hidden="true">${blocks.map((b) => `<span style="width:${w(b.size)}"><em>${b.at}</em></span>`).join('')}<i>${total}${unit}</i></div>` : ''}`;
}
const stats = (b, u = 'M') => `<p class="mut">Free in total: <b>${M.freeTotal(b)}${u}</b>. Largest gap: <b>${M.biggest(b)}${u}</b>.</p>`;

/* ---------------------------------------------------------------- stories */
function dynStory(withCompaction) {
  let b = M.fresh(64, 8); const out = [[b, 'The street is 64M long. The operating system always keeps the first 8M.']];
  const load = (id, n, t) => { b = M.place(b, id, n).blocks; out.push([b, t]); }, go = (id, t) => { b = M.release(b, id); out.push([b, t]); };
  load('P1', 12, 'P1 (12M) parks in the first gap.'); load('P2', 8, 'P2 (8M) parks right behind it.'); load('P3', 16, 'P3 (16M) is next.'); load('P4', 10, 'P4 (10M) too. Now 10M is left at the end.');
  go('P2', 'P2 leaves. There are two gaps now: 8M and 10M.'); out.push([b, 'P5 needs 14M. 18M is free in total, but no single gap is big enough. This is <b>external fragmentation</b>.']);
  if (withCompaction) { const c = M.compact(b); b = c.blocks; out.push([b, `<b>Compaction:</b> everyone rolls forward until the gaps meet. P3 and P4 moved, which means ${c.moved}M was copied.`]); load('P5', 14, 'P5 parks at once. The price was the copying, and P3 and P4 were paused while they moved.'); }
  else { load('P6', 6, 'P6 (6M) comes and takes the first gap that fits. P5 is still waiting.'); go('P1', 'P1 leaves. 24M is free now, but in three pieces. Still nothing for P5.'); go('P6', 'P6 leaves. Its space joins the gaps on both sides, which makes one gap of 20M.'); load('P5', 14, 'At last P5 fits. It waited a long time although there was enough space from the start.'); }
  return out;
}
function buddyStory() {
  let b = M.fresh(1024); const out = [[b, 'One block of 1024K. Blocks are always a power of two. The smallest allowed is 64K.']];
  for (const [id, n] of [['A', 70], ['B', 35], ['C', 80], ['D', 140]]) { const r = M.buddyPlace(b, id, n, 64); b = r.blocks; out.push([b, `<b>${id} asks for ${n}K.</b> Round up to ${r.size}K. ${r.splits.length ? `Split in half: ${r.splits.map((s) => s[1]).concat(r.size).join(' → ')}.` : 'A free block of that size exists.'} ${r.waste}K of the block stays unused.`]); }
  for (const id of ['B', 'A', 'C', 'D']) { const r = M.buddyFree(b, id); b = r.blocks; out.push([b, `<b>${id} leaves.</b> ${r.merges.length ? `Its other half is free too, so they join: ${r.merges.map((m) => `${m[0]} + ${m[0]} = ${m[0] * 2}`).join(', then ')}.` : 'Its other half is still busy or split, so nothing joins.'}`]); }
  return out;
}
const playStory = (root, s, unit = 'M') => mountSteps(root, s.length, (el, i) => { el.innerHTML = `<div class="stage">${street(s[i][0], { unit })}${stats(s[i][0], unit)}<p class="why">${s[i][1]}</p></div>`; });

/* --------------------------------------------------------- address machine */
const TBL = [5, 2, 9, 4], SEG = [[4000, 1200], [9000, 700], [2500, 400], [6000, 1500]];
function pageMachine(root) {
  root.innerHTML = `<label class="slide">Logical address <input type="range" min="0" max="4600" value="2300"><output></output></label><div class="m"></div>`;
  const draw = () => { const a = +$('input', root).value, r = M.translatePage(a, 1024, TBL); $('output', root).textContent = a;
    $('.m', root).innerHTML = `<div class="mach"><div><h4>1. Split it</h4><p>${a} ÷ 1024 = <b>${r.page}</b>, remainder <b>${r.offset}</b></p><p class="mut">Page ${r.page}, offset ${r.offset}</p></div><div><h4>2. Look it up</h4><table class="res"><thead><tr><th>Page</th><th>Frame</th></tr></thead><tbody>${TBL.map((f, p) => `<tr class="${p === r.page ? 'now' : ''}"><td>${p}</td><td>${f}</td></tr>`).join('')}</tbody></table></div><div><h4>3. Put it together</h4><p>${r.trap ? '<b class="bad">This process has no such page. The hardware stops it.</b>' : `${r.frame} × 1024 + ${r.offset} = <b class="big-num">${r.phys}</b>`}</p></div></div>${r.trap ? '' : `<p class="bits"><span>${r.page.toString(2).padStart(2, '0')}</span><span>${r.offset.toString(2).padStart(10, '0')}</span> becomes <span class="ch">${r.frame.toString(2).padStart(4, '0')}</span><span>${r.offset.toString(2).padStart(10, '0')}</span></p><p class="mut">In binary, only the page number is swapped for the frame number. The offset never changes.</p>`}`; };
  $('input', root).oninput = draw; draw();
}
function segMachine(root) {
  root.innerHTML = `${choices([[0, 'Segment 0'], [1, 'Segment 1'], [2, 'Segment 2'], [3, 'Segment 3']], 1, 'Segment')}<label class="slide">Offset <input type="range" min="0" max="1600" value="650"><output></output></label><div class="m"></div>`; let s = 1;
  const draw = () => { const o = +$('input', root).value, r = M.translateSeg(s, o, SEG); $('output', root).textContent = o; $('.m', root).innerHTML = `<div class="mach"><div><h4>1. Look it up</h4><table class="res"><thead><tr><th>Seg.</th><th>Base</th><th>Limit</th></tr></thead><tbody>${SEG.map(([b, l], i) => `<tr class="${i === s ? 'now' : ''}"><td>${i}</td><td>${b}</td><td>${l}</td></tr>`).join('')}</tbody></table></div><div><h4>2. Check the limit</h4><p>Is ${o} &lt; ${r.limit}? <b class="${r.trap ? 'bad' : 'good'}">${r.trap ? 'No. Error.' : 'Yes.'}</b></p></div><div><h4>3. Add the base</h4><p>${r.trap ? 'Not reached. The hardware stops the process.' : `${r.base} + ${o} = <b class="big-num">${r.phys}</b>`}</p></div></div>`; };
  onChoice($('.choices', root), (v) => { s = +v; draw(); }); $('input', root).oninput = draw; draw();
}

/* ------------------------------------------------------------------ learn */
const HOLES = [6, 5, 16, 30, 8, 11, 20, 9];
const JOBS = [['A', 1.5], ['B', 3.5], ['C', 3], ['D', 5.2], ['E', 14]].map(([id, size]) => ({ id, size })), PARTS = [2, 4, 6, 8, 8, 12, 16];
const LESSONS = [
  ['The parking street', (el) => {
    el.innerHTML = `<p>RAM is one long street. Programs are cars of different lengths. A program must be parked here before the CPU can run it. The operating system is the parking attendant.</p>${street([{ at: 0, size: 8, id: 'OS' }, { at: 8, size: 12, id: 'P1' }, { at: 20, size: 8, id: null }, { at: 28, size: 16, id: 'P3' }, { at: 44, size: 10, id: 'P4' }, { at: 54, size: 10, id: null }])}
      <div class="note"><h3>The attendant has five jobs</h3><dl class="deflist"><dt>Relocation</dt><dd>A program may come back to a different place, and must still work.</dd><dt>Protection</dt><dd>No program may touch another one’s space without permission.</dd><dt>Sharing</dt><dd>But some should be able to share, for example one copy of the same code.</dd><dt>Logical organization</dt><dd>Programs are written in modules, memory is one flat line. Bridge the two.</dd><dt>Physical organization</dt><dd>Move things between small fast RAM and the big slow disk.</dd></dl></div>
      <h3>How can a program move and still work?</h3><p>The program counts from its own start: this is a <b>logical</b> (relative) address. The CPU adds the <b>base</b> register, where the program begins now. The <b>bounds</b> register stops it from going too far.</p><label class="slide">Park the program at <input type="range" min="1000" max="9000" step="500" value="4000" data-b><output></output></label><p class="r"></p>`;
    const d = () => { const b = +$('[data-b]', el).value; $('output', el).textContent = b; $('.r', el).innerHTML = `The program says “address 250”. The CPU goes to ${b} + 250 = <b class="big-num">${b + 250}</b>. The program itself did not change.`; }; $('[data-b]', el).oninput = d; d();
  }],
  ['Painted bays: fixed partitions', (el) => {
    el.innerHTML = `<p>The simplest plan: paint bays once, when the system starts. One car per bay, however small it is. The empty rest of the bay is wasted. This is <b>internal fragmentation</b>.</p><p>With bays of equal size, any free bay will do. With bays of different sizes, there are two ways to queue:</p>${choices([['each', 'One queue per bay size'], ['one', 'One queue for all']], 'each', 'Queue')}<div class="f"></div><p><b>Problems that stay:</b> the number of bays limits how many programs can run, and a program larger than the largest bay does not fit. It then needs <b>overlays</b>: the programmer loads parts by hand.</p>`;
    const show = (q) => { const r = M.fixed(PARTS, JOBS, q); $('.f', el).innerHTML = `<div class="bays">${PARTS.map((p, i) => { const j = r.rows.find((x) => x.part === i); return `<div style="flex:${p}"><div class="bay">${j ? `<div class="carb ${p < 5 ? 'tiny' : ''}" style="--c:${hue(j.id)};width:${(j.size / p) * 100}%"><b>${j.id}</b></div>` : ''}</div><small>${p}M</small></div>`; }).join('')}</div><p>${r.rows.map((j) => `${j.id} needs ${j.size}M: ${j.part === null ? '<b>waits</b>' : `${PARTS[j.part]}M bay`}`).join('. ')}.</p><p><b>Wasted: ${r.waste}M.</b> ${q === 'each' ? 'Little waste, but C waits although larger bays are empty.' : 'Nobody waits, but more space is wasted.'}</p>`; };
    onChoice($('.choices', el), show); show('each');
  }],
  ['No bays: dynamic partitions', (el) => {
    el.innerHTML = `<p>Now remove the paint. Each car takes exactly the length it needs. Nothing is wasted inside, but when cars leave, they leave gaps between the others.</p>${choices([['wait', 'Just wait'], ['comp', 'Push them together']], 'wait', 'Story')}<div class="s"></div>`;
    let stop; const show = (v) => { stop?.(); stop = playStory($('.s', el), dynStory(v === 'comp')); }; onChoice($('.choices', el), show); show('wait'); return () => stop?.();
  }],
  ['Which gap to take?', (el) => {
    el.innerHTML = `<p>A program needs <b>10M</b>. These are the gaps, in address order. The last one that was used is the 11M gap.</p>${choices(Object.entries(M.FITS), 'first', 'Method')}<div class="h"></div><p class="verdict"></p><div class="note"><h3>Which one is best?</h3><p><b>First-fit</b> is the simplest, and usually the best and fastest. <b>Next-fit</b> is a little worse: it breaks up the big gap at the end. <b>Best-fit</b> usually does worst, because it leaves tiny gaps nobody can use. <b>Worst-fit</b> leaves large rests but uses up the big gaps.</p></div>`;
    let at = 0; const bl = HOLES.flatMap((s) => { const r = [{ at, size: s, id: null }, { at: at + s, size: 1, id: 'x' }]; at += s + 1; return r; }), last = bl[10].at + 11;
    const T = { first: 'Start at the beginning. 6 and 5 are too small, 16 fits.', next: 'Start after the last used gap (11). The next one, 20, fits.', best: 'Check all of them. 11 is the smallest that fits.', worst: 'Check all of them. 30 is the largest.' };
    const show = (v) => { const c = M.choose(bl, 10, v, last), i = bl.indexOf(c) / 2; $('.h', el).innerHTML = `<div class="gaps">${HOLES.map((h, k) => `<div class="${k === i ? 'pick' : ''}" style="flex:${h}">${k === i ? `<div class="carb" style="--c:${colorOf(2)};width:${(10 / h) * 100}%"><b>10</b></div>` : ''}<small>${h}M${k === 5 ? '<br>last used' : ''}</small></div>`).join('')}</div>`; $('.verdict', el).textContent = `${T[v]} ${c.size - 10}M is left over.`; };
    onChoice($('.choices', el), show); show('first');
  }],
  ['The buddy system', (el) => {
    el.innerHTML = `<p>A mix of both ideas. The street is one block. To park a car, cut the block in half, and in half again, until the piece only just fits. The two halves are <b>buddies</b>.</p><p>When a car leaves and its buddy is empty too, the halves join again. This is quick, because a block always knows its buddy.</p><div class="s"></div><p><b>Find the buddy:</b> address XOR size. The block at 128 with size 64 has its buddy at 192.</p>`;
    return playStory($('.s', el), buddyStory(), 'K');
  }],
  ['Paging: cut everything equally', (el) => {
    el.innerHTML = `<p>A long car needs a long gap. A group on scooters does not: each one takes any free spot. So cut the program into equal small pieces.</p><ul><li>A piece of the program is a <b>page</b>.</li><li>A spot in memory is a <b>frame</b>, of the same size.</li><li>The <b>page table</b> of each process remembers which page is in which frame.</li></ul><p>A program of 18,000 bytes with pages of 4,096 bytes needs 5 pages:</p><div class="frames">${[...Array(16).keys()].map((f) => { const p = [1, 3, 4, 7, 8].indexOf(f); return `<div class="${p >= 0 ? 'mine' : [10, 12, 13].includes(f) ? '' : 'busy'}"><small>${f}</small>${p >= 0 ? `<b>page ${p}</b>` : [10, 12, 13].includes(f) ? 'free' : 'in use'}</div>`; }).join('')}</div><p>No external fragmentation, ever. Only the last page is partly empty: 5 × 4,096 − 18,000 = <b>2,480 bytes</b> of internal fragmentation.</p><h3>Find the real address</h3><p>Pages of 1,024 bytes. Move the slider.</p><div class="pm"></div>`; pageMachine($('.pm', el));
  }],
  ['Segmentation: cut by meaning', (el) => {
    el.innerHTML = `<p>Pages are cut without looking at what is inside. <b>Segments</b> follow the program: main code, a function, the stack, the data. Each one has its own length.</p><p>An address now has two parts: the <b>segment number</b> and the <b>offset</b> inside it. The segment table holds a <b>base</b> (where it starts) and a <b>limit</b> (how long it is).</p><div class="sm"></div><p>Because lengths differ, gaps appear between segments again: external fragmentation is back. In return, protection and sharing are easy, since a segment has a meaning. For example, share the code and protect the data.</p>`; segMachine($('.sm', el));
  }],
];

/* ------------------------------------------------------- watch and sandbox */
function watch(root, sub) {
  const W = { wait: ['Gaps on the street', () => [dynStory(false), 'M']], comp: ['Compaction', () => [dynStory(true), 'M']], buddy: ['Buddy system', () => [buddyStory(), 'K']], page: ['Page address', null], seg: ['Segment address', null] }, cur = W[sub] ? sub : 'wait';
  root.innerHTML = `<h2>Watch the street</h2>${choices(Object.entries(W).map(([k, v]) => [k, v[0]]), cur, 'What to watch')}<div class="s"></div>`; let stop;
  const show = (k) => { stop?.(); stop = null; const el = $('.s', root); if (k === 'page') return pageMachine(el); if (k === 'seg') return segMachine(el); stop = playStory(el, ...W[k][1]()); }; onChoice($('.choices', root), show); show(cur); return () => stop?.();
}
function sandbox(root) {
  let mode = 'dyn', how = 'first', b, n, last, msg;
  root.innerHTML = `<h2>Run your own street</h2><p>Park cars, click one to let it leave, and see how long you can avoid a mess.</p>${choices([['dyn', 'Dynamic partitions'], ['bud', 'Buddy system']], mode, 'System')}<form class="row"><label>Size of the next car <input type="number" min="1" max="1024" value="12"></label><label data-how>Method <select>${Object.entries(M.FITS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><button class="btn main">Park it</button><button class="btn" type="button" data-c>Push together</button><button class="btn" type="button" data-r>Empty the street</button></form><div class="st"></div><p class="verdict" role="status"></p><div class="x"></div>`;
  const unit = () => (mode === 'dyn' ? 'M' : 'K'), num = $('input', root);
  const reset = () => { b = mode === 'dyn' ? M.fresh(64, 8) : M.fresh(1024); n = 0; last = 0; msg = 'The street is empty. Park something.'; num.value = mode === 'dyn' ? 12 : 100; $('[data-how]', root).hidden = $('[data-c]', root).hidden = mode === 'bud'; draw(); };
  function draw() {
    $('.st', root).innerHTML = street(b, { unit: unit(), click: true }); $('.verdict', root).textContent = msg; const used = b.reduce((a, x) => a + (x.asked ? x.size - x.asked : 0), 0);
    $('.x', root).innerHTML = stats(b, unit()) + (mode === 'bud' ? `<p class="mut">Wasted inside blocks: <b>${used}K</b>.</p>` : ''); $('.btn.main', root).disabled = n >= 26;
    $$('[data-car]', root).forEach((c) => { c.onclick = () => { const id = c.dataset.car; if (mode === 'dyn') { b = M.release(b, id); msg = `${id} left.`; } else { const r = M.buddyFree(b, id); b = r.blocks; msg = r.merges.length ? `${id} left. ${r.merges.length === 1 ? 'Two halves joined' : `Halves joined ${r.merges.length} times`} again.` : `${id} left. Its buddy is busy, so nothing joined.`; } draw(); }; });
  }
  $('form', root).onsubmit = (e) => { e.preventDefault(); const s = Math.round(+num.value); if (!(s > 0)) { msg = 'Enter a whole number above 0.'; return draw(); } const id = mode === 'dyn' ? `P${n + 1}` : String.fromCharCode(65 + n);
    const r = mode === 'dyn' ? M.place(b, id, s, how, last) : M.buddyPlace(b, id, s, 64);
    if (!r) msg = M.freeTotal(b) >= s ? `${s}${unit()} does not fit in any single gap, although ${M.freeTotal(b)}${unit()} is free in total.${mode === 'dyn' ? ' That is external fragmentation. Try “Push together”.' : ''}` : `Not enough space: only ${M.freeTotal(b)}${unit()} is free.`;
    else { b = r.blocks; n++; last = r.end; msg = mode === 'dyn' ? `${id} parked at ${r.at}.` : `${id} got a block of ${r.size}K at ${r.at}. ${r.waste}K of it is unused.`; } draw(); };
  $('select', root).onchange = (e) => { how = e.target.value; }; $('[data-r]', root).onclick = reset; $('[data-c]', root).onclick = () => { const c = M.compact(b); b = c.blocks; last = 0; msg = c.moved ? `Everyone rolled forward. ${c.moved}M was copied.` : 'Nothing to move.'; draw(); };
  onChoice($('.choices', root), (v) => { mode = v; reset(); }); reset();
}

/* --------------------------------------------------------------- problems */
const problems = problemSet('Do the steps on paper, then check.', [
  { id: 'gap', name: 'Choose a gap', make() {
    let hs, need, r; const how = pick(Object.keys(M.FITS)); let last, li;
    do { hs = [...Array(7)].map(() => rnd(3, 30)); need = rnd(6, 16); let at = 0; const bl = hs.flatMap((s) => { const x = [{ at, size: s, id: null }, { at: at + s, size: 1, id: 'x' }]; at += s + 1; return x; }); li = rnd(1, 4); last = bl[li * 2].at + 1; r = M.choose(bl, need, how, last); } while (!r || new Set(hs).size < 7);
    return { ask: `<p>Free gaps in address order: <b>${hs.join('M, ')}M</b>.</p><p>A process needs <b>${need}M</b>. The method is <b>${M.FITS[how].toLowerCase()}</b>.${how === 'next' ? ` The last allocation was in the ${hs[li]}M gap, so start after it.` : ''}</p>`, fields: [{ label: 'Size of the gap it takes (M)', value: r.size }, { label: 'Left over (M)', value: r.size - need }], solution: `<p>${{ first: 'Go from the start and take the first gap that is large enough.', next: 'Start after the last used gap. If you reach the end, go on from the beginning.', best: 'Check every gap and take the smallest one that fits.', worst: 'Take the largest gap.' }[how]} Gaps that fit: ${hs.filter((h) => h >= need).join('M, ')}M.</p>` };
  } },
  { id: 'bud', name: 'Buddy system', make() {
    const reqs = [rnd(20, 60), rnd(65, 250), rnd(65, 250)]; let b = M.fresh(1024), waste = 0; const log = []; reqs.forEach((q, i) => { const r = M.buddyPlace(b, 'ABC'[i], q, 32); b = r.blocks; waste += r.waste; log.push([q, r]); });
    return { ask: `<p>Memory is one block of 1024K. The smallest block is 32K. Requests in this order:</p><ol>${reqs.map((q, i) => `<li>${'ABC'[i]}: ${q}K</li>`).join('')}</ol><p>Always use the lowest address and the smallest free block that fits.</p>`, fields: log.map(([, r], i) => ({ label: `Block for ${'ABC'[i]} (K)`, value: r.size })).concat({ label: 'Start address of C (K)', value: log[2][1].at }, { label: 'Total internal fragmentation (K)', value: waste }), solution: `${street(b, { unit: 'K' })}<ul>${log.map(([q, r], i) => `<li>${'ABC'[i]}: ${q} rounds up to ${r.size}. Unused: ${r.waste}.</li>`).join('')}</ul>` };
  } },
  { id: 'page', name: 'Page address', make() {
    const size = pick([512, 1024, 2048, 4096]), n = 5, tbl = [...Array(16).keys()].sort(() => Math.random() - .5).slice(0, n), p = rnd(0, n - 1), a = p * size + rnd(1, size - 1), r = M.translatePage(a, size, tbl);
    return { ask: `<p>Page size: <b>${size} bytes</b>. Logical address: <b>${a}</b>.</p><table class="res"><thead><tr><th>Page</th><th>Frame</th></tr></thead><tbody>${tbl.map((f, i) => `<tr><td>${i}</td><td>${f}</td></tr>`).join('')}</tbody></table>`, fields: [{ label: 'Page number', value: r.page }, { label: 'Offset', value: r.offset }, { label: 'Physical address', value: r.phys }, { label: 'Bits in the offset', value: Math.log2(size) }], solution: `<ul><li>Page = ${a} ÷ ${size} = ${r.page}, remainder ${r.offset}.</li><li>Page ${r.page} is in frame ${r.frame}.</li><li>${r.frame} × ${size} + ${r.offset} = ${r.phys}.</li><li>${size} = 2^${Math.log2(size)}, so the offset has ${Math.log2(size)} bits.</li></ul>` };
  } },
  { id: 'seg', name: 'Segment address', make() {
    const t = [...Array(4)].map(() => [rnd(10, 95) * 100, rnd(3, 15) * 100]), s = rnd(0, 3), bad = Math.random() < .35, o = bad ? t[s][1] + (Math.random() < .4 ? 0 : rnd(1, 300)) : rnd(0, t[s][1] - 1), r = M.translateSeg(s, o, t);
    return { ask: `<table class="res"><thead><tr><th>Segment</th><th>Base</th><th>Limit</th></tr></thead><tbody>${t.map(([b, l], i) => `<tr><td>${i}</td><td>${b}</td><td>${l}</td></tr>`).join('')}</tbody></table><p>Logical address: segment <b>${s}</b>, offset <b>${o}</b>. If it is not allowed, enter 0 as the physical address.</p>`, fields: [{ label: 'Is it allowed?', options: ['Yes', 'No'], value: r.trap ? 'No' : 'Yes' }, { label: 'Physical address', value: r.phys ?? 0 }], solution: `<p>The limit is ${r.limit}. ${o} ${r.trap ? `is not smaller than ${r.limit}, so it is an addressing error. Offsets run from 0 to limit − 1.` : `is smaller, so ${r.base} + ${o} = ${r.phys}.`}</p>` };
  } },
  { id: 'frag', name: 'Paging waste', make() {
    const size = pick([1024, 2048, 4096]), k = rnd(3, 8), len = k * size - rnd(1, size - 1);
    return { ask: `<p>A process is <b>${len} bytes</b> long. The page size is <b>${size} bytes</b>.</p>`, fields: [{ label: 'Pages needed', value: k }, { label: 'Internal fragmentation (bytes)', value: k * size - len }], solution: `<ul><li>${len} ÷ ${size} = ${fmt(len / size)}, rounded up: ${k} pages.</li><li>${k} × ${size} − ${len} = ${k * size - len} bytes unused in the last page.</li></ul>` };
  } },
]);
export const render = chapter({ id: 'memory', lessons: LESSONS, watch, sandbox, problems, data: { WRITTEN, TERMS, COMPARE, TRAPS, QUIZ } });
