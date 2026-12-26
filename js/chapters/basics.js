import { $, $$, choices, onChoice, colorOf, fmt } from '../lib/util.js';
import { chapter } from '../lib/chapter.js';
import { mountSteps } from '../lib/steps.js';
import { timeline } from '../lib/timeline.js';
import { problemSet, rnd, pick } from '../lib/problems.js';
import * as E from '../engine/basics.js';
import { WRITTEN, TERMS, COMPARE, TRAPS, QUIZ } from './basics-data.js';

/* ------------------------- the picture: a worker, numbered boxes and a doorbell */
const isNum = (v) => typeof v === 'number';
export function office(s) {
  const at = s.phase === 'execute' ? s.from : s.pc, box = (a) => `<div class="bx ${isNum(s.mem[a]) ? 'data' : ''} ${+a === at && !s.done ? 'at' : ''} ${+a === s.touch ? 'touch' : ''}"><small>${a}</small><b>${s.mem[a]}</b></div>`, part = (f) => Object.keys(s.mem).filter((a) => f(+a)).map(box).join('');
  return `<div class="office"><div class="wrk ${s.stack.length ? 'busy' : ''}"><h4>The worker (CPU)</h4><dl><div><dt>Next box <abbr title="Program counter">PC</abbr></dt><dd>${s.pc}</dd></div><div><dt>Card in hand <abbr title="Instruction register">IR</abbr></dt><dd>${s.ir ?? 'none'}</dd></div><div><dt>Notepad <abbr title="Accumulator">AC</abbr></dt><dd>${s.ac}</dd></div></dl><p class="pile">${s.stack.length ? `Put aside: PC ${s.stack[0].pc}, AC ${s.stack[0].ac}` : 'Nothing put aside'}</p></div>
    <div class="wallb"><h4>The boxes (memory)</h4><div class="bxs">${part((a) => a < 20)}</div><div class="bxs">${part((a) => a >= 20 && a < 50)}</div><p class="mut">For the doorbell:</p><div class="bxs">${part((a) => a >= 50)}</div></div></div>`;
}
const SAY = {
  start: () => 'The program is in boxes 1 to 6. Its numbers are in boxes 20 to 23.',
  fetch: (s) => `<b>Fetch.</b> Take the card from box ${s.from}: “${s.ir}”. The pointer already moves on to ${s.pc}.`,
  execute: (s) => { const [o, a] = s.ir.split(' '); return `<b>Execute.</b> ${{ LOAD: `Copy the number in box ${a} to the notepad: ${s.ac}.`, ADD: `Add the number in box ${a}. The notepad now says ${s.ac}.`, STORE: `Write the notepad (${s.ac}) into box ${a}.`, STOP: 'The program is finished.', TAKE: `Open the door and take the letter. That makes ${s.letters}.`, RETURN: `Pick up what was put aside. Go on at box ${s.pc} with ${s.ac} on the notepad.` }[o]}`; },
  check: (s) => `<b>Check the doorbell.</b> ${s.bell ? 'It rang, but the worker is already at the door. It has to wait.' : 'Nobody rang. Go on.'}`,
  save: (s) => `<b>The doorbell rang.</b> Write down PC ${s.stack[0].pc} and AC ${s.stack[0].ac}, then jump to box ${s.pc}, where the instructions for the door are.`,
};
function worker(root, withBell) {
  let hist = [E.boot()];
  root.innerHTML = `<div class="o"></div><div class="row controls"><button class="btn" data-k="back" type="button">Back</button><button class="btn main" data-k="go" type="button">Next step</button>${withBell ? '<button class="btn bell5" data-k="bell" type="button">Ring the doorbell</button>' : ''}<button class="btn" data-k="new" type="button">Start again</button></div>`;
  const draw = () => { const s = hist.at(-1); $('.o', root).innerHTML = `${office(s)}<p class="why say5">${SAY[s.last](s)}${s.bell && s.last !== 'check' ? ' <b>The bell is ringing.</b> The worker finishes this instruction first.' : ''}</p>`; $('[data-k=back]', root).disabled = hist.length < 2; $('[data-k=go]', root).disabled = s.done; if (withBell) $('[data-k=bell]', root).disabled = s.done || s.bell; };
  $$('[data-k]', root).forEach((b) => { b.onclick = () => { const k = b.dataset.k, s = hist.at(-1); if (k === 'go') hist.push(E.tick(s)); if (k === 'bell') hist.push(E.ring(s)); if (k === 'back') hist.pop(); if (k === 'new') hist = [E.boot()]; draw(); }; }); draw();
}

/* ------------------------------------------------------- several interrupts */
const DEV = [{ id: 'Printer', at: 10, time: 10, pri: 2 }, { id: 'Network', at: 15, time: 10, pri: 5 }, { id: 'Disk', at: 20, time: 10, pri: 4 }], hue = (id, list = DEV) => colorOf(list.findIndex((d) => d.id === id));
function bells(list, mode) {
  const segs = E.nest(list, mode), total = segs.at(-1).to, rows = ['Program', ...list.map((d) => d.id)].map((n) => ({ name: n, segs: segs.filter((s) => s.id === n) }));
  return `${timeline(rows, total, (id) => ({ c: id === 'Program' ? 'var(--steel)' : hue(id, list), k: 'run', t: '' }))}<p>Order on the CPU: ${segs.map((s) => `${s.id} (${s.from} to ${s.to})`).join(', ')}.</p>`;
}

/* ------------------------------------------------------------------ learn */
const LEVELS = [['Registers', 'inside the CPU', 'under 1 KB', '0.3 ns', 'In your hands'], ['Cache', 'next to the CPU', 'a few MB', '1 to 10 ns', 'On your desk'], ['RAM', 'main memory', 'many GB', '100 ns', 'On the shelf in the room'], ['Drive', 'secondary memory', 'hundreds of GB', '0.1 to 10 ms', 'In a shop across town']];
const LESSONS = [
  ['Four parts', (el) => {
    el.innerHTML = `<p>A computer needs only four kinds of parts. Click one.</p><div class="parts5"></div><p class="verdict"></p><p class="why"></p><h3>The worker</h3><p>In this chapter the CPU is a <b>worker</b> who can do only one simple thing at a time. Memory is a wall of <b>numbered boxes</b>. Each box holds either an instruction or a number, and nothing on the box tells you which.</p>`;
    const P = [['Processor (CPU)', 'Runs the instructions and does the calculations. If there is only one, it is often called the CPU.'], ['Main memory', 'Holds programs and data while they are used. It is <b>volatile</b>: without power, everything is gone.'], ['I/O modules', 'Connect the outside world: drives, keyboard, screen, network.'], ['System bus', 'The wires that let the other three talk to each other.']];
    const show = (i) => { $('.parts5', el).innerHTML = P.map(([n], k) => `<button type="button" aria-pressed="${k === i}" class="${k === 3 ? 'bus5' : ''}">${n}</button>`).join(''); $('.verdict', el).textContent = P[i][0]; $('.why', el).innerHTML = P[i][1]; $$('.parts5 button', el).forEach((b, k) => { b.onclick = () => { show(k); $$('.parts5 button', el)[k].focus(); }; }); }; show(0);
  }],
  ['Fetch, then execute', (el) => {
    el.innerHTML = `<p>The worker repeats two things until the program stops: <b>fetch</b> the next instruction, then <b>execute</b> it. Both together are one <b>instruction cycle</b>.</p><div class="g"></div><h3>Four kinds of instructions</h3><dl class="deflist"><dt>Processor and memory</dt><dd>Move data between them.</dd><dt>Processor and I/O</dt><dd>Move data to or from a device.</dd><dt>Data processing</dt><dd>Calculate or compare.</dd><dt>Control</dt><dd>Go on at another place, by changing the PC.</dd></dl>`; worker($('.g', el), false);
  }],
  ['The registers', (el) => {
    el.innerHTML = `<p>Registers are the few places inside the CPU. They are the fastest memory there is.</p><dl class="deflist"><dt>PC</dt><dd><b>Program counter:</b> the address of the next instruction.</dd><dt>IR</dt><dd><b>Instruction register:</b> the instruction being executed now.</dd><dt>AC</dt><dd><b>Accumulator:</b> holds results for a moment.</dd><dt>MAR</dt><dd><b>Memory address register:</b> which box to open.</dd><dt>MBR</dt><dd><b>Memory buffer register:</b> what goes into the box, or came out of it.</dd><dt>I/O AR, I/O BR</dt><dd>The same two for a device: which one, and what data.</dd><dt>PSW</dt><dd><b>Program status word:</b> the mode (user or kernel), whether interrupts are allowed, and results of comparisons.</dd></dl><div class="note"><h3>One trip to memory</h3><div class="s"></div></div>`;
    const S = [['MAR', '20', 'The CPU wants box 20. It writes 20 into the <b>MAR</b>.'], ['Bus', 'read', 'It sends a read signal over the bus.'], ['MBR', '3', 'Memory puts the content of box 20 into the <b>MBR</b>.'], ['AC', '3', 'The CPU copies it to the accumulator.']];
    return mountSteps($('.s', el), S.length, (v, i) => { v.innerHTML = `<div class="flow5">${S.map(([n, x], k) => `<span class="${k === i ? 'on5' : ''}">${n}${k <= i ? `: ${x}` : ''}</span>`).join('')}</div><p class="why">${S[i][2]}</p>`; });
  }],
  ['The doorbell: interrupts', (el) => {
    el.innerHTML = `<p>Devices are thousands of times slower than the CPU. Instead of making the worker wait, a device <b>rings the doorbell</b> when it is ready. That is an <b>interrupt</b>. Ring it whenever you like, and see if you can make the program go wrong.</p><div class="g"></div><p>The program always gives the same result, because the worker finishes the current instruction, writes down where they were, and comes back later. The instructions for the door are the <b>interrupt handler</b>.</p><h3>Who rings?</h3><dl class="deflist"><dt>Program</dt><dd>An error, such as dividing by zero.</dd><dt>Timer</dt><dd>A clock in the CPU. It lets the system act regularly.</dd><dt>I/O</dt><dd>A device is finished, or has a problem.</dd><dt>Hardware failure</dt><dd>For example a power failure.</dd></dl>`; worker($('.g', el), true);
  }],
  ['What exactly happens', (el) => {
    const S = [['Hardware', 'The device sends an interrupt signal.'], ['Hardware', 'The CPU <b>finishes the current instruction</b>.'], ['Hardware', 'It tells the device: signal received.'], ['Hardware', 'It pushes the <b>PSW and the PC</b> on the stack.'], ['Hardware', 'It loads the address of the handler into the PC. The <b>interrupt vector</b> is the table with these addresses.'], ['Software', 'The handler saves the <b>rest of the registers</b>.'], ['Software', 'It deals with the interrupt.'], ['Software', 'It brings back the registers.'], ['Software', 'It brings back the PSW and the PC. The program goes on.']];
    el.innerHTML = '<p>Exams like this order. The hardware does the first part, software the rest.</p><div class="s"></div>';
    return mountSteps($('.s', el), S.length, (v, i) => { v.innerHTML = `<ol class="seq5">${S.map(([w, t], k) => `<li class="${k === i ? 'now' : k > i ? 'later' : ''}"><span>${w}</span><div>${t}</div></li>`).join('')}</ol>`; });
  }],
  ['Two bells at once', (el) => {
    el.innerHTML = `<p>The printer rings. While the worker is at the door, the network rings, and then the disk. What now?</p>${choices([['seq', 'One after the other'], ['pri', 'The important one first']], 'seq', 'Rule')}<div class="b"></div><table class="res"><thead><tr><th>Device</th><th>Rings at</th><th>Needs</th><th>Priority</th></tr></thead><tbody>${DEV.map((d) => `<tr><th>${d.id}</th><td>${d.at}</td><td>${d.time}</td><td>${d.pri}</td></tr>`).join('')}</tbody></table>`;
    const T = { seq: 'During a handler, other interrupts are <b>switched off</b>. They stay pending and are handled later, in order. This is simple, but an urgent one has to wait.', pri: 'A more important interrupt may <b>interrupt a handler</b>. At 15 the network (5) stops the printer (2). At 20 the disk (4) has to wait, because 4 is less than 5.' }; const show = (m) => { $('.b', el).innerHTML = `<p>${T[m]}</p>${bells(DEV, m)}`; }; onChoice($('.choices', el), show); show('seq');
  }],
  ['Fast, large or cheap', (el) => {
    el.innerHTML = `<p>Nobody can build memory that is fast, large <b>and</b> cheap. So a computer uses several kinds, one below the other. This is the <b>memory hierarchy</b>.</p><div class="pyr">${LEVELS.map(([n], i) => `<button type="button" style="width:${40 + i * 20}%" data-i="${i}">${n}</button>`).join('')}</div><div class="d"></div><p>Going down, memory becomes <b>cheaper per bit</b>, <b>larger</b>, <b>slower</b>, and is <b>used less often</b>.</p>`;
    const show = (i) => { $$('.pyr button', el).forEach((b, k) => b.setAttribute('aria-pressed', k === i)); const [n, w, s, t, p] = LEVELS[i]; $('.d', el).innerHTML = `<div class="stage short"><h3>${n}, ${w}</h3><p>Typical size: ${s}. Typical access time: ${t}.</p><p class="why">If you want a pencil: <b>${p.toLowerCase()}</b>.</p></div>`; }; $$('.pyr button', el).forEach((b) => { b.onclick = () => show(+b.dataset.i); }); show(0);
  }],
  ['Cache: why it works', (el) => {
    el.innerHTML = `<p>The <b>cache</b> keeps copies of the parts of memory that were used lately. The CPU looks there first. A <b>hit</b> is fast. A <b>miss</b> costs both: the look into the cache and the trip to RAM.</p><p>Cache: 1 ns. RAM: 100 ns.</p><label class="slide">Hit ratio <input type="range" min="0" max="100" value="95"><output></output></label><div class="e"></div><p>Hits are common because of <b>locality of reference</b>: programs repeat loops and use neighbouring data, so they stay in the same area for a while.</p>
      <h3>Decisions in a cache</h3><dl class="deflist"><dt>Cache size</dt><dd>Even a small one helps a lot.</dd><dt>Block size</dt><dd>How much is moved at once. Neighbours come along.</dd><dt>Mapping function</dt><dd>Which place in the cache a block may use.</dd><dt>Replacement algorithm</dt><dd>Which block leaves when the cache is full.</dd><dt>Write policy</dt><dd>When a changed block is written back to RAM.</dd></dl>`;
    const d = () => { const h = +$('input', el).value / 100, a = E.average(h, 1, 100); $('output', el).textContent = `${Math.round(h * 100)}%`; $('.e', el).innerHTML = `<div class="stage short"><p>${fmt(h)} × 1 + ${fmt(1 - h)} × (1 + 100) = <b class="big-num">${fmt(a)} ns</b></p><p class="why">${a < 100 ? `RAM alone needs 100 ns, so this is ${fmt(100 / a)} times as fast.` : 'With no hits, the cache only costs extra time.'}</p></div>`; }; $('input', el).oninput = d; d();
  }],
  ['More than one worker', (el) => {
    el.innerHTML = `<p>One worker can only get so fast. So modern machines have several.</p>${choices([['smp', 'Symmetric (SMP)'], ['asym', 'Asymmetric'], ['core', 'Multicore'], ['clu', 'Cluster']], 'smp', 'Kind')}<div class="d"></div><h3>Why several processors?</h3><dl class="deflist"><dt>Performance</dt><dd>Work that can be split runs at the same time.</dd><dt>Availability</dt><dd>If one fails, the machine goes on more slowly. This is <b>graceful degradation</b>.</dd><dt>Growth</dt><dd>Add another processor when you need it.</dd><dt>Scaling</dt><dd>The same product can be sold in several sizes.</dd></dl><p>With <i>n</i> processors you get less than <i>n</i> times the speed, because they must coordinate. And each has its own cache, so the hardware must keep the copies equal. This is <b>cache coherence</b>.</p>`;
    const T = { smp: 'All processors are <b>equal</b>. They share memory and devices, and each can run the operating system. This is the usual kind.', asym: 'One is the <b>boss</b> and gives work to the others. Simpler, but if the boss fails, everything stops.', core: 'Several processors (<b>cores</b>) on <b>one chip</b>. They communicate faster and use less power than separate chips.', clu: 'Several <b>complete computers</b> work together over a network and often share storage. If one fails, another takes over.' }; const show = (v) => { $('.d', el).innerHTML = `<div class="stage short"><p>${T[v]}</p></div>`; }; onChoice($('.choices', el), show); show('smp');
  }],
];

function watch(root, sub) {
  const cur = ['run', 'bell', 'many'].includes(sub) ? sub : 'run';
  root.innerHTML = `<h2>Watch the worker</h2>${choices([['run', 'A whole program'], ['bell', 'With a doorbell'], ['many', 'Three bells']], cur, 'Scene')}<div class="v"></div>`; let stop;
  const show = (k) => { stop?.(); const v = $('.v', root); v.innerHTML = '';
    if (k === 'many') { const T = Object.entries({ pri: 'Priority', seq: 'One after the other' }); v.innerHTML = T.map(([m, t]) => `<h3>${t}</h3>${bells(DEV, m)}`).join(''); stop = null; return; }
    const all = [E.boot()]; let n = 0; while (!all.at(-1).done && n < 80) { let s = all.at(-1); if (k === 'bell' && n === 4) { s = E.ring(s); } all.push(E.tick(s)); n++; }
    stop = mountSteps(v, all.length, (el, i) => { const s = all[i]; el.innerHTML = `${office(s)}<p class="why say5">${SAY[s.last](s)}${k === 'bell' && s.bell && s.last !== 'check' ? ' <b>The bell is ringing now.</b>' : ''}</p>`; }); };
  onChoice($('.choices', root), show); show(cur); return () => stop?.();
}

function sandbox(root) {
  let list = structuredClone(DEV), mode = 'pri';
  root.innerHTML = `<h2>Ring your own bells</h2><p>Change when the devices ring, how long they need and how important they are. A higher number is more important.</p><form><div class="scroll"><table class="res ed5"><thead><tr><th>Device</th><th>Rings at</th><th>Needs</th><th>Priority</th></tr></thead><tbody>${list.map((d, i) => `<tr><th><span class="tag" style="background:${hue(d.id)}">${d.id[0]}</span> ${d.id}</th>${['at', 'time', 'pri'].map((k) => `<td><input type="number" min="${k === 'at' ? 0 : 1}" max="${k === 'pri' ? 9 : 40}" value="${d[k]}" data-i="${i}" data-k="${k}" aria-label="${d.id}, ${{ at: 'rings at', time: 'needs', pri: 'priority' }[k]}"></td>`).join('')}</tr>`).join('')}</tbody></table></div></form>${choices([['pri', 'The important one first'], ['seq', 'One after the other']], mode, 'Rule')}<p class="msg bad" role="alert"></p><div class="out"></div>
    <h2>Build your own cache</h2><div class="row"><label class="slide">Cache <input type="range" min="1" max="20" value="2" data-c="t1"><output></output></label><label class="slide">RAM <input type="range" min="20" max="200" step="10" value="100" data-c="t2"><output></output></label><label class="slide">Hits <input type="range" min="0" max="100" value="90" data-c="h"><output></output></label></div><p class="av"></p>`;
  const go = () => { let bad = ''; $$('[data-i]', root).forEach((x) => { const v = +x.value; if (!Number.isInteger(v) || x.value === '' || v < +x.min || v > +x.max) bad = `Enter whole numbers from ${x.min} to ${x.max}.`; else list[x.dataset.i][x.dataset.k] = v; }); $('.msg', root).textContent = bad; $('.out', root).innerHTML = bad ? '' : bells(list, mode) + `<ul class="facts">${list.map((d) => { const s = E.nest(list, mode).filter((x) => x.id === d.id); return `<li><b>${d.id}:</b> finished at ${s.at(-1).to}, after ${s.at(-1).to - d.at}</li>`; }).join('')}</ul>`; };
  $('form', root).onsubmit = (e) => e.preventDefault(); $('form', root).oninput = go; onChoice($('.choices', root), (m) => { mode = m; go(); }); go();
  const av = () => { const v = {}; $$('[data-c]', root).forEach((x) => { v[x.dataset.c] = +x.value; x.nextElementSibling.textContent = x.value + (x.dataset.c === 'h' ? '%' : ' ns'); }); const a = E.average(v.h / 100, v.t1, v.t2); $('.av', root).innerHTML = `Average time: <b class="big-num">${fmt(a)} ns</b>. RAM alone: ${v.t2} ns.${a >= v.t2 ? ' <b class="bad">This cache makes things slower.</b>' : ''}`; }; $$('[data-c]', root).forEach((x) => { x.oninput = av; }); av();
}

const problems = problemSet('Use paper first. The solution shows every step.', [
  { id: 'cyc', name: 'Follow a program', make() {
    const a = rnd(2, 15), b = rnd(2, 15), start = pick([100, 200, 300]), m = { [start]: 'LOAD 940', [start + 1]: 'ADD 941', [start + 2]: 'ADD 941', [start + 3]: 'STORE 942', 940: a, 941: b, 942: 0 }, n = rnd(2, 4), acs = [a, a + b, a + 2 * b, a + 2 * b];
    return { ask: `<table class="res"><thead><tr><th>Address</th><th>Content</th></tr></thead><tbody>${Object.entries(m).map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</tbody></table><p>The PC starts at ${start}. LOAD copies a number to the AC, ADD adds to the AC, STORE writes the AC to memory. Give the values after <b>${n}</b> complete instruction cycles.</p>`, fields: [{ label: 'PC', value: start + n }, { label: 'AC', value: acs[n - 1] }, { label: 'Content of 942', value: n === 4 ? acs[3] : 0 }], solution: `<ol>${acs.slice(0, n).map((v, i) => `<li>${m[start + i]}: AC = ${v}, PC = ${start + i + 1}</li>`).join('')}</ol><p>The PC already points to the next instruction.${n < 4 ? ' STORE has not run yet, so 942 is still 0.' : ''}</p>` };
  } },
  { id: 'cache', name: 'Average access time', make() {
    const t1 = pick([1, 2, 5, 10]), t2 = pick([50, 100, 200]), h = pick([80, 90, 95, 98]), v = E.average(h / 100, t1, t2);
    return { ask: `<p>Cache: <b>${t1} ns</b>. RAM: <b>${t2} ns</b>. Hit ratio: <b>${h}%</b>. On a miss, the data is first brought into the cache and then read there, so both times count.</p>`, fields: [{ label: 'Time for a hit (ns)', value: t1 }, { label: 'Time for a miss (ns)', value: t1 + t2 }, { label: 'Average (ns)', value: v }], solution: `<p>${h / 100} × ${t1} + ${fmt(1 - h / 100)} × (${t1} + ${t2}) = <b>${fmt(v)} ns</b></p>` };
  } },
  { id: 'nest', name: 'Several interrupts', make() {
    const p = [1, 2, 3, 4, 5].sort(() => Math.random() - .5), l = ['Printer', 'Network', 'Disk'].map((id, i) => ({ id, at: 10 + i * 5, time: pick([5, 10]), pri: p[i] })), mode = pick(['pri', 'seq']), s = E.nest(l, mode), end = (id) => s.filter((x) => x.id === id).at(-1).to;
    return { ask: `<p>A program starts at 0. ${mode === 'pri' ? 'A <b>higher priority</b> may interrupt a running handler.' : 'Interrupts are <b>switched off</b> during a handler, and the others are handled in the order they arrived.'}</p><table class="res"><thead><tr><th>Device</th><th>Rings at</th><th>Needs</th>${mode === 'pri' ? '<th>Priority</th>' : ''}</tr></thead><tbody>${l.map((d) => `<tr><td>${d.id}</td><td>${d.at}</td><td>${d.time}</td>${mode === 'pri' ? `<td>${d.pri}</td>` : ''}</tr>`).join('')}</tbody></table><p>When is each one finished?</p>`, fields: l.map((d) => ({ label: d.id, value: end(d.id) })), solution: bells(l, mode) };
  } },
]);
export const render = chapter({ id: 'basics', lessons: LESSONS, watch, sandbox, problems, data: { WRITTEN, TERMS, COMPARE, TRAPS, QUIZ } });
