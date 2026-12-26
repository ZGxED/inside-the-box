import { $, $$, esc, fmt, choices, onChoice, load, save, colorOf } from '../lib/util.js';
import { ALGOS, simulate, predict } from '../engine/scheduling.js';
import { mountSched } from '../lib/schedview.js';
import { chapter } from '../lib/chapter.js';
import { POLICIES, QUIZ, WRITTEN, TERMS, COMPARE, TRAPS } from './cpu-data.js';

const mk = (rows) => rows.map(([id, arrival, service, priority = 1, group = 'F']) => ({ id, arrival, service, priority, group }));
export const DEMO = mk([['A', 0, 3, 3, 'B'], ['B', 2, 6, 1, 'F'], ['C', 4, 4, 4, 'B'], ['D', 6, 5, 2, 'F'], ['E', 8, 2, 5, 'F']]);
const DEFAULT = { quantum: 2, lowFirst: true, quanta: [1, 2, 4], stayAlone: false };

/* ------------------------------------------------------------------ learn */
const LESSONS = [
  ['The problem', (el) => {
    el.innerHTML = `<p>Think of a kitchen with one cook. Orders keep coming in. The cook can only make one dish at a time, so someone has to choose the next order.</p>
    <p>The <b>CPU</b> is the cook. Each running program, called a <b>process</b>, is an order. The orders waiting on the counter are the <b>ready queue</b>. Choosing the next one is <b>CPU scheduling</b>.</p>
    <p>Why keep many programs in memory at all? Because a process often stops to wait for something slow, such as the disk. If another process is ready, the CPU can work on that one instead of doing nothing. This is <b>multiprogramming</b>.</p>
    <h3>A process switches between computing and waiting</h3>${choices([['io', 'A text editor'], ['cpu', 'A video export']], 'io', 'Kind of program')}<div class="bursts"></div>`;
    const draw = (v) => {
      const seq = v === 'io' ? [1, 6, 1, 7, 2, 6, 1, 6] : [11, 2, 9, 1, 7];
      $('.bursts', el).innerHTML = `<div class="burst-row">${seq.map((n, i) => `<span class="${i % 2 ? 'io' : 'cpu'}" style="flex:${n}">${n > 1 ? (i % 2 ? 'waiting' : 'CPU') : ''}</span>`).join('')}</div>
      <p>${v === 'io' ? 'Short <b>CPU bursts</b>, long waits for the keyboard and disk. This is an <b>I/O-bound</b> process.' : 'Long CPU bursts and few waits. This is a <b>CPU-bound</b> (processor-bound) process.'}</p>`;
    };
    draw('io'); onChoice($('.choices', el), draw);
  }],
  ['Three schedulers', (el) => {
    const W = {
      long: ['Long-term scheduler', 'Decides which new programs are let into the system. It controls how many processes exist at once, called the <b>degree of multiprogramming</b>. It runs rarely.'],
      medium: ['Medium-term scheduler', 'Moves processes out to the disk when memory is crowded, and brings them back later. This is <b>swapping</b>.'],
      short: ['Short-term scheduler', 'Picks which ready process gets the CPU next. It runs the most often, so it must be fast. Some books call it the <b>dispatcher</b>.'],
    };
    el.innerHTML = `<p>Three different decisions are made about a process, at three different speeds. Pick one to see which move it controls.</p>${choices([['long', 'Long-term'], ['medium', 'Medium-term'], ['short', 'Short-term']], 'long', 'Scheduler')}
    <svg class="states" viewBox="0 0 640 310" role="img" aria-label="Process states and the scheduler that controls each move">
      <defs>${['', 'on'].map((k) => `<marker id="ah${k}" class="${k}" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="14" markerHeight="14" orient="auto"><path d="M0 0L10 5L0 10z"/></marker>`).join('')}</defs>
      <path class="e e-long" d="M97 50H199"/><path class="e e-long" d="M60 72V270H193"/><path class="e e-short" d="M309 42H423"/><path class="e" d="M425 58H311"/><path class="e" d="M527 50H577"/>
      <path class="e" d="M476 72V138"/><path class="e" d="M424 148L306 76"/>
      <path class="e e-medium" d="M240 72V248"/><path class="e e-medium" d="M270 250V74"/><path class="e e-medium" d="M462 182V248"/><path class="e e-medium" d="M490 250V184"/><path class="e" d="M414 270H319"/>
      ${[['New', 60, 50, 72], ['Ready', 255, 50, 108], ['Running', 476, 50, 100], ['Exit', 606, 50, 54], ['Blocked', 476, 160, 100], ['Ready, on disk', 255, 270, 122], ['Blocked, on disk', 476, 270, 124]].map(([t, x, y, w]) => `<rect x="${x - w / 2}" y="${y - 20}" width="${w}" height="40" rx="8"/><text x="${x}" y="${y + 5}" text-anchor="middle">${t}</text>`).join('')}
    </svg><div class="note"></div>`;
    const draw = (v) => { $('.note', el).innerHTML = `<h3>${W[v][0]}</h3><p>${W[v][1]}</p>`; $$('.e', el).forEach((p) => p.classList.toggle('on', p.classList.contains('e-' + v))); };
    draw('long'); onChoice($('.choices', el), draw);
  }],
  ['When does it choose?', (el) => {
    const M = [
      ['It waits for I/O', 'Running to waiting', 'The process gave up the CPU itself, so a new one must be chosen.', 'both'],
      ['It is interrupted', 'Running to ready', 'For example the timer went off. Only a preemptive scheduler acts here.', 'pre'],
      ['Its I/O finishes', 'Waiting to ready', 'A more urgent process may now be ready. Only a preemptive scheduler acts here.', 'pre'],
      ['It ends', 'Running to finished', 'The CPU is free, so a new one must be chosen.', 'both'],
    ];
    el.innerHTML = `<p>There are four moments when the scheduler could step in.</p>${choices([['non', 'Non-preemptive'], ['pre', 'Preemptive']], 'non', 'Kind of scheduler')}<p class="note-line"></p>
    <ul class="moments">${M.map((m) => `<li data-k="${m[3]}"><b>${m[0]}</b><small>${m[1]}</small><p>${m[2]}</p></li>`).join('')}</ul>
    <h3>The dispatcher does the actual switch</h3><p>Once a process is chosen, the <b>dispatcher</b> saves the old process and loads the new one (switching context), changes to user mode, and jumps to the right place in the program. The time this takes is the <b>dispatch latency</b>. No useful work happens during it.</p>`;
    const draw = (v) => {
      $('.note-line', el).innerHTML = v === 'non' ? '<b>Non-preemptive:</b> once a process has the CPU, it keeps it until it ends or waits for I/O.' : '<b>Preemptive:</b> the operating system can take the CPU away. Better for users, but harder to build: a process can be stopped halfway through changing shared data.';
      $$('.moments li', el).forEach((l) => l.classList.toggle('on', v === 'pre' || l.dataset.k === 'both'));
    };
    draw('non'); onChoice($('.choices', el), draw);
  }],
  ['Measuring it', (el) => {
    const M = {
      tat: ['Turnaround time', 'Finish − arrival', '14 − 2 = 12', [2, 14], 'How long from “I asked for it” to “it is done”.'],
      wait: ['Waiting time', 'Turnaround − service', '12 − 6 = 6', [2, 5, 8, 11], 'Only the time spent in the ready queue. Here that is 3 + 3.'],
      resp: ['Response time', 'First time on the CPU − arrival', '5 − 2 = 3', [2, 5], 'How long before anything happens at all. This is what a user feels.'],
    };
    el.innerHTML = `<p>Here is one process, B. It arrives at 2, needs 6 units of CPU, and has to share. Pick a measure to see it on the timeline.</p>${choices([['tat', 'Turnaround'], ['wait', 'Waiting'], ['resp', 'Response']], 'tat', 'Measure')}<div class="meas"></div>
    <h3>Two measures for the whole system</h3><ul class="plain"><li><b>CPU utilization</b> is the share of time the CPU is busy: busy time ÷ total time.</li><li><b>Throughput</b> is how many processes finish per unit of time.</li></ul>
    <p class="callout"><b>Check your course’s formula.</b> Some courses write utilization as total service ÷ total turnaround. That gives a different, smaller number. The sandbox shows both.</p>
    <p>A good scheduler wants utilization and throughput high, and turnaround, waiting and response low. It cannot win all of them at once.</p>`;
    const X = (t) => 20 + t * 38;
    const draw = (v) => {
      const m = M[v], span = []; for (let i = 0; i < m[3].length; i += 2) span.push([m[3][i], m[3][i + 1]]);
      $('.meas', el).innerHTML = `<div class="scroll"><svg viewBox="0 0 600 150" style="min-width:480px" role="img" aria-label="${m[0]}: ${m[2]}">
        ${[[5, 8], [11, 14]].map(([a, b]) => `<rect class="run" x="${X(a)}" y="40" width="${X(b) - X(a)}" height="34" rx="4" style="fill:var(--p2)"/><text class="in" x="${X((a + b) / 2)}" y="62" text-anchor="middle">B runs</text>`).join('')}
        ${[[2, 5], [8, 11]].map(([a, b]) => `<rect class="wait" x="${X(a)}" y="52" width="${X(b) - X(a)}" height="10"/>`).join('')}
        <path class="arr" d="M${X(2)} 32v50"/><text class="tick" x="${X(2)}" y="24" text-anchor="middle">arrives</text><text class="tick" x="${X(14)}" y="24" text-anchor="middle">finishes</text>
        ${span.map(([a, b]) => `<path class="span" d="M${X(a) + 1} 92v14H${X(b) - 1}v-14"/>`).join('')}
        ${Array.from({ length: 15 }, (_, t) => `<text class="tick" x="${X(t)}" y="136" text-anchor="middle">${t}</text>`).join('')}</svg></div>
        <div class="note"><h3>${m[0]} = ${m[1]}</h3><p class="big">${m[2]}</p><p>${m[4]}</p></div>`;
    };
    draw('tat'); onChoice($('.choices', el), draw);
  }],
  ['The policies', (el) => {
    el.innerHTML = `<p>A <b>policy</b> is the rule for choosing. Each one is a sensible idea with a weak spot.</p>${choices(POLICIES.map((p) => [p.id, p.short]), 'fcfs', 'Policy')}<div class="note policy"></div>`;
    const draw = (v) => {
      const p = POLICIES.find((x) => x.id === v);
      $('.policy', el).innerHTML = `<h3>${p.name}</h3><p class="big">${p.rule}</p><p>${p.like}</p><dl><dt>Type</dt><dd>${p.type}</dd><dt>Good</dt><dd>${p.good}</dd><dt>Weak spot</dt><dd>${p.bad}</dd><dt>Starvation?</dt><dd>${p.starve}</dd></dl><a class="btn main" href="#/cpu/watch/${p.id}">Watch ${p.short} run</a>`;
    };
    draw('fcfs'); onChoice($('.choices', el), draw);
  }],
  ['Guessing the future', (el) => {
    const T = [6, 4, 6, 4, 13, 13, 13];
    el.innerHTML = `<p>Shortest-first policies need to know how long the next CPU burst will be. Nobody knows that, so the system guesses from the past.</p>
    <p class="big">next guess = α × last real burst + (1 − α) × last guess</p>
    <label class="slide">α = <output>0.5</output><input type="range" min="0" max="1" step="0.1" value="0.5" aria-label="Alpha"></label><div class="pred"></div>
    <p>This is <b>exponential averaging</b>. Older bursts still count, but less and less.</p>`;
    const inp = $('input', el);
    const draw = () => {
      const a = Number(inp.value), s = predict(T, 10, a); $('output', el).textContent = a.toFixed(1);
      const X = (i) => 40 + i * 72, Y = (v) => 170 - v * 10.5;
      $('.pred', el).innerHTML = `<div class="scroll"><svg viewBox="0 0 580 210" style="min-width:460px" role="img" aria-label="Real bursts as bars and guesses as a line">
        ${T.map((v, i) => `<rect class="run" x="${X(i) - 18}" y="${Y(v)}" width="36" height="${170 - Y(v)}" rx="3" style="fill:var(--p2)"/><text class="in" x="${X(i)}" y="${166}" text-anchor="middle">${v}</text>`).join('')}
        <path class="gline" d="M${s.map((v, i) => `${X(i)} ${Y(v)}`).join('L')}"/>${s.map((v, i) => `<circle class="gdot" cx="${X(i)}" cy="${Y(v)}" r="5"/><text class="tick strong" x="${X(i) + (i === 7 ? 0 : 0)}" y="${Y(v) - 11}" text-anchor="middle">${fmt(v)}</text>`).join('')}
        ${T.map((_, i) => `<text class="tick" x="${X(i)}" y="190" text-anchor="middle">burst ${i + 1}</text>`).join('')}<text class="tick" x="${X(7)}" y="190" text-anchor="middle">next</text></svg></div>
        <p class="key"><span class="k-run"></span> real burst <span class="k-line"></span> guess made before it</p>
        <p>${a === 0 ? 'With α = 0 the real bursts are ignored. The first guess never changes.' : a === 1 ? 'With α = 1 only the last burst counts.' : `The first new guess is ${a.toFixed(1)} × 6 + ${(1 - a).toFixed(1)} × 10 = ${fmt(s[1])}. ${a >= 0.7 ? 'A high α reacts fast when the program changes.' : a <= 0.3 ? 'A low α is steady but slow to notice a change.' : 'This is a common middle choice.'}`}</p>`;
    };
    inp.oninput = draw; draw();
  }],
  ['Going further', (el) => {
    el.innerHTML = `<p>Three ideas that build on the basic policies. Know what each one is for.</p>
    <h3>Virtual round robin</h3><p>In plain round robin, an I/O-bound process gives up the CPU early, then waits behind CPU-bound processes that use their full quantum. That is unfair. Virtual round robin adds a second, <b>auxiliary queue</b> for processes coming back from I/O. They go first, but only for the part of the quantum they had not used.</p>
    <h3>Fair-share scheduling</h3><p>If you run ten programs and your friend runs one, plain policies give you ten times the CPU. Fair share looks at <b>groups of processes</b>, such as all the programs of one user, and gives each group its share. A process’s priority gets worse as it uses CPU, and also as its whole group uses CPU.</p>
    <h3>Traditional UNIX scheduling</h3><p>It uses multilevel feedback, with round robin inside each priority queue. If a process does not block or finish within one second, it is preempted. Priorities are recomputed every second:</p>
    <p class="big">CPU(i) = CPU(i − 1) ÷ 2<br>Priority(i) = base + CPU(i) ÷ 2 + nice</p>
    <p>A smaller number means a more important process. Recent CPU use makes your number bigger, and halving it each second slowly forgives you. <b>nice</b> is an adjustment the user controls. The base keeps processes inside fixed groups called bands, such as the swapper and disk control at the top and user processes at the bottom.</p>`;
  }],
];

/* ---------------------------------------------------------- shared options */
function optionsHTML(algo, o) {
  const a = ALGOS[algo];
  return `${a.quantum ? `<label>Quantum <input type="number" min="1" max="99" value="${o.quantum}" data-o="quantum"></label>` : ''}
    ${a.priority ? `<label>Most important <select data-o="lowFirst"><option value="1" ${o.lowFirst ? 'selected' : ''}>smallest number</option><option value="0" ${o.lowFirst ? '' : 'selected'}>largest number</option></select></label>` : ''}
    ${a.levels ? `<label>Quantum of each queue <select data-o="quanta">${[['1,2,4', '1, 2, 4 (doubles)'], ['1,1,1', '1, 1, 1'], ['1,1,1,1,1,1,1,1', '1 each, many queues'], ['8,16,inf', '8, 16, then FCFS']].map(([v, t]) => `<option value="${v}" ${v === o.quanta.map((q) => (q === Infinity ? 'inf' : q)).join() ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>If nobody else is ready <select data-o="stayAlone"><option value="0" ${o.stayAlone ? '' : 'selected'}>still move down</option><option value="1" ${o.stayAlone ? 'selected' : ''}>stay in the same queue</option></select></label>` : ''}`;
}
function readOption(e, o) {
  const k = e.target.dataset?.o; if (!k) return false;
  const v = e.target.value;
  if (k === 'quantum') { const n = Math.floor(Number(v)); if (!(n >= 1 && n <= 99)) { e.target.value = o.quantum; return false; } o.quantum = n; }
  else if (k === 'quanta') o.quanta = v.split(',').map((x) => (x === 'inf' ? Infinity : Number(x)));
  else o[k] = v === '1';
  return true;
}

/* ------------------------------------------------------------------ watch */
function watch(root, sub) {
  let algo = ALGOS[sub] ? sub : 'fcfs'; const o = { ...DEFAULT };
  root.innerHTML = `<h2>Watch the scheduler work</h2><p>Five processes, one CPU. Pick a policy and press Next, or use the arrow keys.</p>
    ${choices(POLICIES.map((p) => [p.id, p.short]), algo, 'Policy')}<p class="rule big"></p><div class="opts-row"></div><div class="view"></div>`;
  const view = mountSched($('.view', root), { procs: DEMO, algo, opts: o });
  const head = () => { $('.rule', root).textContent = POLICIES.find((p) => p.id === algo).rule; $('.opts-row', root).innerHTML = optionsHTML(algo, o); };
  head();
  onChoice($('.choices', root), (v) => { algo = v; head(); view.set({ algo, opts: o }); });
  $('.opts-row', root).onchange = (e) => { if (readOption(e, o)) view.set({ opts: o }); };
  return () => view.destroy();
}

/* ---------------------------------------------------------------- sandbox */
const PRESETS = {
  demo: ['The five from Watch', DEMO],
  convoy: ['One long job arrives first', mk([['A', 0, 20], ['B', 1, 2], ['C', 2, 2], ['D', 3, 1]])],
  starve: ['A long job among short ones', mk([['A', 0, 3], ['B', 1, 12, 5, 'B'], ['C', 2, 3], ['D', 4, 3], ['E', 7, 3], ['F', 9, 3]])],
  idle: ['The CPU gets a break', mk([['A', 0, 3], ['B', 7, 4], ['C', 8, 2]])],
};
const NAMES = 'ABCDEFGH';
function sandbox(root) {
  const kept = load('sandbox', null);
  let procs = Array.isArray(kept) && kept.length ? kept : DEMO.map((p) => ({ ...p })), algo = 'rr'; const o = { ...DEFAULT };
  root.innerHTML = `<h2>Try your own numbers</h2><div class="opts-row"><label>Start from <select data-preset><option value="">choose an example</option>${Object.entries(PRESETS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select></label><button class="btn" data-rand type="button">Random numbers</button></div>
    <div class="edit"></div><p class="msg bad" role="status"></p><h3>Run it with</h3>${choices(POLICIES.map((p) => [p.id, p.short]), algo, 'Policy')}<div class="opts-row o2"></div><div class="view"></div>
    <h3>All policies on these numbers</h3><div class="cmp"></div>`;
  const edit = $('.edit', root), msg = $('.msg', root);
  const view = mountSched($('.view', root), { procs, algo, opts: o });
  function table() {
    const a = ALGOS[algo];
    edit.innerHTML = `<div class="scroll"><table class="res"><thead><tr><th>Process</th><th>Arrives</th><th>Needs (service)</th>${a.priority ? '<th>Priority</th>' : ''}${a.group ? '<th>Queue</th>' : ''}<th></th></tr></thead><tbody>${procs.map((p, i) => `<tr><th><span class="tag" style="background:${colorOf(i)}">${p.id}</span></th>
      <td><input type="number" min="0" max="99" value="${p.arrival}" data-i="${i}" data-k="arrival" aria-label="${p.id} arrives"></td><td><input type="number" min="1" max="99" value="${p.service}" data-i="${i}" data-k="service" aria-label="${p.id} service time"></td>
      ${a.priority ? `<td><input type="number" min="0" max="99" value="${p.priority}" data-i="${i}" data-k="priority" aria-label="${p.id} priority"></td>` : ''}${a.group ? `<td><select data-i="${i}" data-k="group" aria-label="${p.id} queue"><option value="F" ${p.group === 'F' ? 'selected' : ''}>foreground</option><option value="B" ${p.group === 'B' ? 'selected' : ''}>background</option></select></td>` : ''}
      <td>${procs.length > 1 ? `<button class="link" type="button" data-del="${i}" aria-label="Remove ${p.id}">Remove</button>` : ''}</td></tr>`).join('')}</tbody></table></div>${procs.length < 8 ? '<button class="btn" type="button" data-add>Add a process</button>' : '<p>Eight processes is the most that stays readable.</p>'}`;
  }
  function compare() {
    const rows = POLICIES.map((p) => [p, simulate(procs, p.id, o)]), best = (k) => Math.min(...rows.map(([, r]) => r.avg[k])), max = Math.max(...rows.map(([, r]) => r.avg.tat));
    const cell = (r, k) => `<td class="${r.avg[k] - best(k) < 1e-9 ? 'best' : ''}">${fmt(r.avg[k])}</td>`;
    $('.cmp', root).innerHTML = `<div class="scroll"><table class="res"><thead><tr><th>Policy</th><th>Average turnaround</th><th>Average waiting</th><th>Average response</th><th>Switches</th></tr></thead><tbody>${rows.map(([p, r]) => `<tr><th>${p.short}</th><td class="bar ${r.avg.tat - best('tat') < 1e-9 ? 'best' : ''}"><span style="width:${(r.avg.tat / max) * 60}%"></span>${fmt(r.avg.tat)}</td>${cell(r, 'wait')}${cell(r, 'resp')}<td>${r.switches}</td></tr>`).join('')}</tbody></table></div><p class="key">Lowest in each column is in bold green. Policies that use a quantum use ${o.quantum}. Feedback uses its own quanta.</p>`;
  }
  const refresh = (t = true) => { if (t) table(); save('sandbox', procs); msg.textContent = ''; view.set({ procs, algo, opts: o }); compare(); };
  $('.o2', root).innerHTML = optionsHTML(algo, o); table(); compare();
  onChoice($('.choices', root), (v) => { algo = v; $('.o2', root).innerHTML = optionsHTML(algo, o); refresh(); });
  $('.o2', root).onchange = (e) => { if (readOption(e, o)) refresh(false); };
  $('[data-preset]', root).onchange = (e) => { if (e.target.value) { procs = PRESETS[e.target.value][1].map((p) => ({ ...p })); refresh(); } };
  $('[data-rand]', root).onclick = () => { procs = randomSet(5); refresh(); };
  edit.onchange = (e) => {
    const { i, k } = e.target.dataset; if (i === undefined) return;
    if (k === 'group') { procs[i].group = e.target.value; return refresh(false); }
    const n = Number(e.target.value), min = k === 'service' ? 1 : 0;
    if (e.target.value === '' || !Number.isInteger(n) || n < min || n > 99) { e.target.value = procs[i][k]; msg.textContent = `Use a whole number from ${min} to 99.`; return; }
    procs[i][k] = n; refresh(false);
  };
  edit.onclick = (e) => {
    const d = e.target.dataset;
    if (d.del !== undefined) { procs = procs.filter((_, n) => n !== Number(d.del)).map((p, n) => ({ ...p, id: NAMES[n] })); refresh(); }
    if (d.add !== undefined) { procs = [...procs, { id: NAMES[procs.length], arrival: 0, service: 3, priority: 1, group: 'F' }]; refresh(); }
  };
  return () => view.destroy();
}
function randomSet(n) {
  const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); let t = 0;
  const pr = [1, 2, 3, 4, 5, 6, 7, 8].slice(0, n).sort(() => Math.random() - 0.5);
  return Array.from({ length: n }, (_, i) => { if (i) t += r(1, 3); return { id: NAMES[i], arrival: t, service: r(1, 7), priority: pr[i], group: r(0, 1) ? 'F' : 'B' }; });
}

/* ------------------------------------------------------------------- exam */
function problems(root) {
  let algo = 'fcfs', o = { ...DEFAULT }, procs, run, view = null;
  root.innerHTML = `<h2>Solve a problem</h2><p>Draw the Gantt chart on paper, fill in the table, then check. There is always another problem.</p>${choices(POLICIES.map((p) => [p.id, p.short]), algo, 'Policy')}<div class="prob"></div>`;
  const box = $('.prob', root);
  function fresh() {
    procs = randomSet(algo === 'fb' ? 4 : 5); o = { ...DEFAULT, quantum: 2 + Math.floor(Math.random() * 3) }; run = simulate(procs, algo, o); draw();
  }
  function draw() {
    view?.destroy(); view = null; const a = ALGOS[algo];
    const rules = [a.quantum && `The quantum is ${o.quantum}. A process that arrives exactly when a quantum ends joins the queue first.`, a.priority && 'A smaller number is more important.', a.levels && 'Three queues with quanta 1, 2 and 4. Using a whole quantum always moves a process down one queue. The last queue is round robin. New arrivals do not interrupt a running quantum.', a.group && 'Foreground uses round robin and always goes first, even interrupting the background. Background uses FCFS.', ['spn', 'srt', 'hrrn'].includes(algo) && 'If two are equal, the one that joined the queue first runs.'].filter(Boolean).join(' ');
    box.innerHTML = `<p><b>${a.name}.</b> ${rules || 'Find the finish, turnaround and waiting time of every process.'}</p><form><div class="scroll"><table class="res"><thead><tr><th>Process</th><th>Arrival</th><th>Service</th>${a.priority ? '<th>Priority</th>' : ''}${a.group ? '<th>Queue</th>' : ''}<th>Finish</th><th>Turnaround</th><th>Waiting</th></tr></thead><tbody>${run.results.map((r, i) => `<tr><th><span class="tag" style="background:${colorOf(i)}">${r.id}</span></th><td>${r.arrival}</td><td>${r.service}</td>${a.priority ? `<td>${r.priority}</td>` : ''}${a.group ? `<td>${r.group === 'B' ? 'background' : 'foreground'}</td>` : ''}${['finish', 'tat', 'wait'].map((k) => `<td><input inputmode="numeric" autocomplete="off" data-r="${i}" data-k="${k}" aria-label="${r.id} ${{ finish: 'finish', tat: 'turnaround', wait: 'waiting' }[k]}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="row"><button class="btn main" type="submit">Check my answers</button><button class="btn" type="button" data-sol>Show the solution</button><button class="btn" type="button" data-new>New problem</button></div><p class="fb" role="status"></p></form><div class="sol"></div>`;
    $('form', box).onsubmit = (e) => {
      e.preventDefault(); let ok = 0, blank = 0; const ins = $$('form input', box);
      ins.forEach((x) => { const v = x.value.trim(), good = v !== '' && Number(v) === run.results[x.dataset.r][x.dataset.k]; x.classList.toggle('ok', good); x.classList.toggle('no', !good && v !== ''); x.toggleAttribute('aria-invalid', !good && v !== ''); if (good) ok++; if (v === '') blank++; });
      const badFinish = ins.some((x) => x.dataset.k === 'finish' && x.classList.contains('no'));
      $('.fb', box).textContent = ok === ins.length ? 'All correct. Try another one.' : blank === ins.length ? 'Fill in the table first. Start with the finish times from your Gantt chart.' : `${ok} of ${ins.length} correct. ${badFinish ? 'Fix the finish times first, the other columns depend on them.' : 'Remember: turnaround = finish − arrival, waiting = turnaround − service.'}`;
    };
    $('[data-new]', box).onclick = fresh;
    $('[data-sol]', box).onclick = () => { view?.destroy(); view = mountSched($('.sol', box), { procs, algo, opts: o, showAll: true }); $('.sol', box).scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  }
  onChoice($('.choices', root), (v) => { algo = v; fresh(); });
  fresh();
  return () => view?.destroy();
}

export const render = chapter({ id: 'cpu', lessons: LESSONS, watch, sandbox, problems, data: { WRITTEN, TERMS, COMPARE, TRAPS, QUIZ } });
