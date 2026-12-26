import { $, $$, choices, onChoice, colorOf } from '../lib/util.js';
import { chapter } from '../lib/chapter.js';
import { mountSteps } from '../lib/steps.js';
import { problemSet, rnd, pick } from '../lib/problems.js';
import { need, safety, detect, request, graph } from '../engine/deadlock.js';
import { WRITTEN, TERMS, COMPARE, TRAPS, QUIZ } from './deadlock-data.js';

/* ------------------------------------------------ the picture: a crossing */
const CARS = [['A', 170, 180, 0, 'x'], ['B', 230, 180, -90, 'y'], ['C', 230, 120, 180, 'x'], ['D', 170, 120, 90, 'y']];
const OUT = [[480, 180], [230, -70], [-80, 120], [170, 370]], BACK = [[60, 180], [230, 262], [340, 120], [170, 40]];
function crossing(root) {
  const FIX = {
    none: ['Everyone holds one square and wants the next one. Nobody can move, and nobody will.', null],
    mutex: ['Break mutual exclusion: build a bridge, so two cars can use one square. This is rarely possible. A printer or a file being written cannot be shared.', []],
    hold: ['Break hold and wait: a car may enter only if both of its squares are free. It is safe, but cars wait longer than they need to, and you must know in advance what you need.', [3]],
    preempt: ['Allow preemption: tell D to reverse and give its square back. This only works if the state is easy to save, as with the CPU or memory.', [3]],
    circular: ['Break the circle: number the squares, and always take the lower number first. D needs 1 and 4, so it must ask for 1 first. That one is taken, so D waits outside and holds nothing.', [3]],
  };
  root.innerHTML = `<svg class="picture cross" viewBox="0 0 400 300" role="img" aria-label="Four cars at a crossing"><path class="road" d="M0 90h400v120H0zM140 0h120v300H140z"/><path class="mid" d="M0 150h135M265 150h135M200 0v85M200 215v85"/>
    ${[[140, 150, 1], [200, 150, 2], [200, 90, 3], [140, 90, 4]].map(([x, y, n]) => `<rect class="sq" x="${x}" y="${y}" width="60" height="60"/><text class="sqn" x="${x + 8}" y="${y + 19}">${n}</text>`).join('')}
    ${CARS.map(([n], i) => `<g class="car" data-c="${i}"><rect x="-25" y="-16" width="50" height="32" rx="9" fill="${colorOf(i)}" stroke="#12292B" stroke-width="2.5"/><path d="M8 -11v22" stroke="#12292B" stroke-width="4"/><text class="on" x="-8" y="5" text-anchor="middle">${n}</text></g>`).join('')}</svg>
    ${choices([['none', 'Stuck'], ['mutex', 'Share a square'], ['hold', 'Both squares or none'], ['preempt', 'Tell one to reverse'], ['circular', 'Number the squares']], 'none', 'What if')}<p class="verdict" role="status"></p>`;
  let t = [];
  const at = (i, [x, y]) => { $(`[data-c="${i}"]`, root).style.transform = `translate(${x}px,${y}px) rotate(${CARS[i][3]}deg)`; };
  const show = (k) => {
    t.forEach(clearTimeout); t = []; const [text, back] = FIX[k];
    CARS.forEach((c, i) => at(i, back?.includes(i) ? BACK[i] : [c[1], c[2]])); $('.verdict', root).textContent = text; $('.cross', root).classList.toggle('numbers', k === 'circular');
    if (back) { const order = back.length ? [2, 1, 0, 3] : [0, 1, 2, 3]; order.forEach((i, n) => t.push(setTimeout(() => at(i, OUT[i]), 1100 + n * 550))); }
  };
  onChoice($('.choices', root), show); show('none'); return () => t.forEach(clearTimeout);
}

/* -------------------------------------------------------- resource graphs */
export function ragSVG(g, { claim = [], sel = null, stuck = [] } = {}) {
  const W = 620, px = (i) => (W / (g.procs + 1)) * (i + 1), rx = (i) => (W / (g.res.length + 1)) * (i + 1);
  const arrow = (x1, y1, x2, y2, cls, end) => { const d = Math.hypot(x2 - x1, y2 - y1), k = (d - end) / d; return `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x1 + (x2 - x1) * k}" y2="${y1 + (y2 - y1) * k}"/>`; };
  const dot = (r, k) => { const n = g.res[r]; return [rx(r) + (k - (n - 1) / 2) * 20, 226]; }; const used = g.res.map(() => 0);
  return `<svg class="picture rag" viewBox="0 0 ${W} 280" role="img" aria-label="Resource graph"><defs>${['want', 'hold', 'claim'].map((k) => `<marker id="m-${k}" class="${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z"/></marker>`).join('')}</defs>
    ${g.res.map((n, r) => `<g class="node ${sel === 'R' + r ? 'sel' : ''}" data-n="R${r}"><rect x="${rx(r) - 40}" y="200" width="80" height="52" rx="6"/>${[...Array(n).keys()].map((k) => `<circle class="inst" cx="${dot(r, k)[0]}" cy="226" r="6"/>`).join('')}<text x="${rx(r)}" y="272" text-anchor="middle">R${r + 1}</text></g>`).join('')}
    ${g.procs ? [...Array(g.procs).keys()].map((p) => `<g class="node ${sel === 'P' + p ? 'sel' : ''} ${stuck.includes(p) ? 'stuck' : ''}" data-n="P${p}"><circle cx="${px(p)}" cy="46" r="30" fill="${colorOf(p)}"/><text class="on" x="${px(p)}" y="51" text-anchor="middle">P${p + 1}</text></g>`).join('') : ''}
    ${claim.map(([p, r]) => arrow(px(p) - 7, 76, rx(r) - 14, 200, 'claim', 2)).join('')}${g.want.map(([p, r]) => arrow(px(p) - 7, 76, rx(r) - 14, 200, 'want', 2)).join('')}
    ${g.hold.map(([p, r]) => { const [x, y] = dot(r, used[r]++); return arrow(x, y, px(p) + 7, 46, 'hold', 32); }).join('')}</svg>`;
}
const G = {
  none: { procs: 3, res: [1, 2, 1], hold: [[0, 1], [1, 0], [1, 1], [2, 2]], want: [[0, 0], [1, 2]] },
  dead: { procs: 3, res: [1, 2, 1], hold: [[0, 1], [1, 0], [1, 1], [2, 2]], want: [[0, 0], [1, 2], [2, 1]] },
  cycle: { procs: 4, res: [2, 2], hold: [[1, 0], [2, 0], [0, 1], [3, 1]], want: [[0, 0], [2, 1]] },
};

/* --------------------------------------------------------- matrices, coins */
const L = 'ABCD', vec = (v) => `(${v.join(', ')})`;
const coins = (v) => `<div class="vault">${v.map((n, j) => `<div><b>${L[j]}</b><span class="coins" aria-label="${n} free">${n ? '<i></i>'.repeat(Math.min(n, 14)) : '<span class="mut">none</span>'}</span></div>`).join('')}</div>`;
const table = (alloc, cols, { done = [], now = null } = {}) => `<div class="scroll"><table class="res mat"><thead><tr><th>Process</th>${cols.map(([t]) => `<th>${t}<br><small>${L.slice(0, alloc[0].length).split('').join(' ')}</small></th>`).join('')}</tr></thead><tbody>${alloc.map((_, i) => `<tr class="${i === now ? 'now' : done.includes(i) ? 'done' : ''}"><th>P${i}${done.includes(i) ? ' <small>finished</small>' : ''}</th>${cols.map(([, m]) => `<td>${m[i].join(' ')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const A1 = [[0, 1, 0], [2, 0, 0], [3, 0, 2], [2, 1, 1], [0, 0, 2]], M1 = [[7, 5, 3], [3, 2, 2], [9, 0, 2], [2, 2, 2], [4, 3, 3]], V1 = [3, 3, 2];
const A2 = [[3, 0, 1, 4], [2, 2, 1, 0], [3, 1, 2, 1], [0, 5, 1, 0], [4, 2, 1, 2]], M2 = [[5, 1, 1, 6], [3, 2, 1, 1], [3, 3, 2, 1], [4, 6, 1, 2], [6, 3, 2, 5]], V2 = [0, 3, 0, 1];
const D1 = [[0, 1, 0], [2, 0, 0], [3, 0, 3], [2, 1, 1], [0, 0, 2]], R1 = [[0, 0, 0], [2, 0, 2], [0, 0, 0], [1, 0, 0], [0, 0, 2]], R2 = R1.map((r, i) => (i === 2 ? [0, 0, 1] : r));
// Walk through a safety check or a detection run, one process at a time.
function mountWalk(root, res, alloc, want, wantName, words) {
  const total = res.steps.length + 1;
  return mountSteps(root, total, (el, i) => {
    const gone = res.steps.slice(0, i).filter((s) => s.pick !== null).map((s) => s.pick), s = res.steps[i - 1], work = i ? s.after ?? s.work : res.steps[0].work;
    let text = `These are the free resources (<b>Work</b>). Look for a process whose ${wantName} fits.`;
    if (s) text = s.pick === null ? `${s.tried.map((p) => `P${p} ${vec(want[p])}`).join(', ')}: none of these fit in ${vec(s.work)}. ${words.bad(s.tried)}` : `${s.tried.length ? `${s.tried.map((p) => `P${p}`).join(' and ')} cannot run yet. ` : ''}<b>P${s.pick}</b> ${wantName === 'Need' ? 'needs' : 'asks for'} ${vec(want[s.pick])}, which fits in ${vec(s.work)}. It finishes and gives back ${vec(alloc[s.pick])}. Now ${vec(s.after)} are free.${i === total - 1 && res.ok ? ` ${words.good(res.order)}` : ''}`;
    el.innerHTML = `<div class="stage"><h3>Free now</h3>${coins(work)}<p class="why">${text}</p></div>${table(alloc, [['Allocation', alloc], [wantName, want]], { done: gone, now: s?.pick })}`;
  });
}
const SAFE = { good: (o) => `Everyone finished, so the state is <b>safe</b>. One safe sequence: ${o.map((p) => `P${p}`).join(', ')}.`, bad: () => 'Nobody can be sure to finish, so the state is <b>unsafe</b>.' };
const FOUND = { good: () => 'Everyone can finish, so there is <b>no deadlock</b>.', bad: (t) => `These processes are <b>deadlocked</b>: ${t.map((p) => `P${p}`).join(', ')}.` };

/* ------------------------------------------------------------ philosophers */
function table5(root) {
  const N = 5; let rule = 'left', fork, st, msg;
  const pos = (i, r, off = 0) => { const a = ((i + off) / N) * 2 * Math.PI - Math.PI / 2; return [180 + r * Math.cos(a), 180 + r * Math.sin(a)]; };
  const first = (p) => (rule === 'odd' && p === 0 ? (p + 1) % N : p), second = (p) => (first(p) === p ? (p + 1) % N : p);
  const reset = (m) => { fork = Array(N).fill(null); st = Array(N).fill('thinks'); msg = m; draw(); };
  const seated = () => st.filter((s) => s !== 'thinks').length;
  function act(p) {
    const name = `Philosopher ${p + 1}`;
    if (st[p] === 'eats') { fork = fork.map((f) => (f === p ? null : f)); st[p] = 'thinks'; msg = `${name} puts both forks down.`; }
    else if (st[p] === 'thinks') { if (rule === 'four' && seated() >= 4) msg = `${name} must wait: only four may sit down at once.`; else if (fork[first(p)] === null) { fork[first(p)] = p; st[p] = 'one'; msg = `${name} takes one fork and wants the second.`; } else msg = `${name} wants a fork, but a neighbour has it.`; }
    else if (fork[second(p)] === null) { fork[second(p)] = p; st[p] = 'eats'; msg = `${name} has two forks and eats.`; } else msg = `${name} holds one fork and waits for the other.`;
    draw();
  }
  function draw() {
    const dead = st.every((s) => s === 'one');
    $('.tbl', root).innerHTML = `<svg class="picture table5" viewBox="0 0 360 360" role="group" aria-label="Round table"><circle class="wood" cx="180" cy="180" r="108"/>${[...Array(N).keys()].map((i) => { const who = fork[i], [a, b] = who === null ? pos(i, 74, -0.5) : pos(who, 92, who === i ? -0.24 : 0.24); return `<g transform="translate(${a} ${b}) rotate(${((i - 0.5) / N) * 360})"><path class="fork" d="M0 -20v40M-6 -20v10q0 6 6 6t6-6v-10"/></g>`; }).join('')}
      ${st.map((s, p) => { const [x, y] = pos(p, 138); return `<g class="phil" data-p="${p}" tabindex="0" role="button" aria-label="Philosopher ${p + 1}, ${s === 'one' ? 'holds one fork' : s}"><circle class="${s}" cx="${x}" cy="${y}" r="32" fill="${colorOf(p)}"/><text class="on" x="${x}" y="${y - 2}" text-anchor="middle">${p + 1}</text><text class="on small" x="${x}" y="${y + 15}" text-anchor="middle">${s === 'one' ? '1 fork' : s}</text></g>`; }).join('')}</svg>`;
    $('.verdict', root).className = `verdict ${dead ? 'bad' : ''}`; $('.verdict', root).textContent = dead ? 'Everyone holds one fork and waits for a neighbour. This is a deadlock.' : msg;
    $$('.phil', root).forEach((g) => { g.onclick = () => act(+g.dataset.p); g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const p = g.dataset.p; act(+p); $(`[data-p="${p}"]`, root).focus(); } }; });
  }
  root.innerHTML = `${choices([['left', 'Everyone: left fork first'], ['four', 'Only four may sit'], ['odd', 'One starts with the right']], rule, 'Rule')}<div class="tbl"></div><p class="verdict" role="status"></p><div class="row controls"><button class="btn" type="button" data-all>Everyone reaches at once</button><button class="btn" type="button" data-re>Start again</button></div>`;
  onChoice($('.choices', root), (v) => { rule = v; reset('Click a philosopher to let them act.'); });
  $('[data-all]', root).onclick = () => { reset(''); for (let p = 0; p < N; p++) act(p); if (rule !== 'left') msg = rule === 'four' ? 'The fifth one could not sit down, so somebody can get two forks. Keep clicking.' : 'One reached the other way round, so the circle never closes. Keep clicking.'; draw(); };
  $('[data-re]', root).onclick = () => reset('Click a philosopher to let them act.'); reset('Click a philosopher to let them act.');
}

/* ------------------------------------------------------------------ learn */
const LESSONS = [
  ['Four cars, one crossing', (el) => {
    el.innerHTML = `<p>Four cars arrive together. Each one drives onto its first square and needs the next one, where another car already stands.</p><div class="x"></div><p>That is <b>deadlock</b>: a group of processes is blocked forever, because each one waits for something only another member of the group can give.</p>
      <div class="note"><h3>It needs all four of these</h3><dl class="deflist"><dt>Mutual exclusion</dt><dd>Only one can use a resource at a time.</dd><dt>Hold and wait</dt><dd>You keep what you have while you wait for more.</dd><dt>No preemption</dt><dd>Nobody can take it away from you.</dd><dt>Circular wait</dt><dd>You wait for me, and I wait for you, in a closed circle.</dd></dl></div><p>Break any one of them and the deadlock is gone. Use the buttons above to try each.</p>`;
    return crossing($('.x', el));
  }],
  ['What they fight over', (el) => {
    el.innerHTML = `<div class="cols"><div class="note"><h3>Reusable</h3><p>Used, then given back. CPU, memory, files, printers, locks.</p></div><div class="note"><h3>Consumable</h3><p>Made, used once, then gone. Interrupts, signals, messages.</p></div></div>
      <h3>Deadlock over memory</h3><p>200 KB is free. P1 asks for 80, then 60. P2 asks for 70, then 80.</p><div class="mem2"></div><h3>Deadlock over messages</h3><p>P1 waits for a message from P2 before it sends its own. P2 waits for one from P1 before it sends. If receiving blocks, both wait forever, and nothing was even taken.</p><p>A process uses a resource in three moves: <b>request</b>, <b>use</b>, <b>release</b>.</p>`;
    const S = [['P1 asks for 80', 80, 0, '120 KB left. Fine.'], ['P2 asks for 70', 80, 70, '50 KB left. Fine.'], ['P1 asks for 60 more', 80, 70, 'Only 50 KB is free. P1 waits and keeps its 80.'], ['P2 asks for 80 more', 80, 70, 'Only 50 KB is free. P2 waits and keeps its 70. Nobody will ever give anything back.']];
    return mountSteps($('.mem2', el), 4, (v, i) => { const [t, a, b, d] = S[i]; v.innerHTML = `<div class="barline"><span style="width:${a / 2}%;background:${colorOf(0)}">P1: ${a}</span>${b ? `<span style="width:${b / 2}%;background:${colorOf(1)}">P2: ${b}</span>` : ''}<span class="free" style="width:${(200 - a - b) / 2}%">${200 - a - b} free</span></div><p><b>${t}.</b> ${d}</p>`; });
  }],
  ['Draw it: resource graphs', (el) => {
    el.innerHTML = `<p>Circles are processes. Boxes are resource types, and each dot is one copy of it.</p><ul><li>Arrow from a process to a box: it <b>wants</b> one.</li><li>Arrow from a dot to a process: it <b>has</b> that one.</li></ul>${choices([['none', 'Graph 1'], ['dead', 'Graph 2'], ['cycle', 'Graph 3']], 'none', 'Graph')}<div class="g"></div><p><b>Is this a deadlock?</b></p><div class="row"><button class="btn" data-y="1" type="button">Yes</button><button class="btn" data-y="0" type="button">No</button></div><p class="fb" role="status"></p>
      <div class="note"><h3>The rule</h3><ul><li>No circle: no deadlock.</li><li>A circle, and every box has one dot: deadlock.</li><li>A circle, and some boxes have several dots: maybe. Check whether someone outside the circle can finish.</li></ul></div>`;
    let cur = 'none'; const why = { none: 'There is no circle. P3 can finish, then P2, then P1.', dead: 'P1 waits for P2, P2 waits for P3, and P3 waits for P1 or P2. Everyone in the circle is waiting.', cycle: 'There is a circle, but P2 and P4 are not waiting. When one of them finishes, it frees a copy and the circle opens.' };
    const show = (v) => { cur = v; $('.g', el).innerHTML = ragSVG(G[v]); $('.fb', el).textContent = ''; }; onChoice($('.choices', el), show); show(cur);
    $$('[data-y]', el).forEach((b) => { b.onclick = () => { const ok = (b.dataset.y === '1') === (cur === 'dead'); $('.fb', el).className = `fb ${ok ? 'good' : 'bad'}`; $('.fb', el).textContent = `${ok ? 'Correct.' : 'Look again.'} ${why[cur]}`; }; });
  }],
  ['Prevention', (el) => {
    el.innerHTML = `<p><b>Prevention</b> means writing rules in advance, so that one of the four conditions can never happen.</p><div class="scroll"><table class="cmpt"><thead><tr><th>Condition</th><th>Rule</th><th>Price</th></tr></thead><tbody>
      <tr><th>Mutual exclusion</th><td>Make the resource shareable, for example read-only files</td><td>Usually impossible</td></tr><tr><th>Hold and wait</th><td>Ask for everything at once, or give back what you hold before you ask again</td><td>Resources sit unused, starvation is possible, and you must know all your needs</td></tr>
      <tr><th>No preemption</th><td>If a request is refused, release what you hold and ask again later. Or take it from another process</td><td>Only works if the state is easy to save and restore</td></tr><tr><th>Circular wait</th><td>Number all resource types and ask only in rising order</td><td>Slows processes down and refuses requests that were harmless</td></tr></tbody></table></div>
      <p>Breaking circular wait is the <b>direct</b> method. Breaking one of the other three is <b>indirect</b>.</p><h3>Why does numbering work?</h3><p>If everyone only climbs upwards, nobody can wait for a lower number. A circle would need at least one step down, so it cannot close.</p>`;
  }],
  ['Avoidance: safe or unsafe', (el) => {
    el.innerHTML = `<p><b>Avoidance</b> has no fixed rules. The system looks at every request and asks: “If I say yes, can everyone still finish?”</p><p>For this, every process must say in advance the most it will ever need. This is its <b>maximum claim</b>.</p>
      <svg class="picture zones" viewBox="0 0 620 170" role="img" aria-label="Deadlock lies inside the unsafe states, safe states are separate"><rect class="z-safe" x="4" y="4" width="290" height="162" rx="10"/><rect class="z-un" x="306" y="4" width="310" height="162" rx="10"/><rect class="z-dead" x="450" y="56" width="150" height="90" rx="8"/><text x="24" y="36">Safe</text><text class="dim" x="24" y="60">Some order lets</text><text class="dim" x="24" y="80">everyone finish</text><text x="326" y="36">Unsafe</text><text class="dim" x="326" y="60">No promise</text><text x="468" y="106">Deadlock</text></svg>
      <ul><li>A <b>safe</b> state can never be a deadlock.</li><li>An <b>unsafe</b> state may lead to one, but it does not have to.</li></ul><h3>One copy of each resource: use the graph</h3><p>Draw a dashed <b>claim edge</b> for everything a process may ask for later. Say yes only if no circle appears, with the dashed edges counted.</p>${choices([['before', 'P2 asks for R2'], ['after', 'If we said yes']], 'before', 'Step')}<div class="g"></div><p class="t"></p>`;
    const show = (v) => { const yes = v === 'after'; $('.g', el).innerHTML = ragSVG({ procs: 2, res: [1, 1], hold: yes ? [[0, 0], [1, 1]] : [[0, 0]], want: yes ? [[1, 0]] : [[1, 0], [1, 1]] }, { claim: [[0, 1]] }); $('.t', el).innerHTML = yes ? 'P1 has R1 and may want R2. P2 has R2 and wants R1. That closes a circle, so the state is unsafe. The answer is <b>no: P2 waits</b>.' : 'P1 has R1 and may ask for R2 later (dashed). R2 is free right now. Should P2 get it?'; };
    onChoice($('.choices', el), show); show('before');
  }],
  ['The careful banker', (el) => {
    el.innerHTML = `<p>With several copies of each resource, think of a small bank. Every customer has a credit limit. The banker lends only if enough coins remain for <b>someone</b> to reach their limit, finish, and pay everything back. Then the next one can.</p>
      <dl class="deflist note"><dt>Available</dt><dd>coins still in the bank</dd><dt>Max</dt><dd>the credit limit of each customer</dd><dt>Allocation</dt><dd>what each has borrowed</dd><dt>Need</dt><dd>what each may still ask for: <b>Max − Allocation</b></dd></dl><h3>Is this state safe?</h3><div class="w"></div>
      <h3>When a request comes in</h3><ol><li>More than its Need? <b>Error</b>: it broke its own limit.</li><li>More than Available? <b>Wait</b>.</li><li>Otherwise, pretend to lend it and run the check. Safe: <b>grant</b>. Unsafe: undo it and <b>wait</b>.</li></ol>`;
    return mountWalk($('.w', el), safety(V1, A1, M1), A1, need(M1, A1), 'Need', SAFE);
  }],
  ['Detection and recovery', (el) => {
    el.innerHTML = `<p><b>Detection</b> lets everyone take what they want, and checks for trouble now and then. The check looks like the banker’s, with one difference: it uses what each process is <b>asking for now</b>, not the most it may ever need.</p>${choices([['ok', 'Example 1'], ['bad', 'P2 asks for one more C']], 'ok', 'Example')}<div class="w"></div>
      <p>With one copy of each resource there is a shortcut: the <b>wait-for graph</b>. Leave out the boxes and draw only who waits for whom. A circle means deadlock.</p><p><b>How often to check?</b> At every request finds it early but costs CPU time. Rarely is cheap, but more processes get stuck.</p>
      <h3>Getting out again</h3><ul><li><b>Stop processes:</b> all of them, or one at a time until it is solved.</li><li><b>Roll back:</b> return to an earlier saved state (a checkpoint) and restart.</li><li><b>Take resources away:</b> choose a victim, roll it back, and make sure it is not always the same one, or it will starve.</li></ul><p>Good victims have used little CPU time, produced little output, have a lot left to do, hold few resources, or have low priority.</p><p>Many systems simply <b>ignore</b> deadlock, because it is rare and checking has a price.</p>`;
    let stop; const show = (v) => { stop?.(); const r = v === 'ok' ? R1 : R2; stop = mountWalk($('.w', el), detect([0, 0, 0], D1, r), D1, r, 'Request', FOUND); }; onChoice($('.choices', el), show); show('ok'); return () => stop?.();
  }],
  ['Five hungry philosophers', (el) => {
    el.innerHTML = `<p>Five philosophers sit at a round table with five forks. Each needs the two forks next to them to eat. Click one to let them act.</p><div class="ph"></div><p>If everybody takes the left fork first, all four conditions hold. Let only four sit down, or let one of them start on the other side, and the circle cannot close.</p>`; table5($('.ph', el));
  }],
];

/* ------------------------------------------------------- watch and sandbox */
function watch(root, sub) {
  const CASES = {
    safe: ['Is it safe?', 'Can everyone still finish?', () => [safety(V1, A1, M1), A1, need(M1, A1), 'Need', SAFE]],
    grant: ['P2 asks for (3, 0, 0)', 'Within its Need (6, 0, 0) and within Available (3, 3, 2). So pretend to lend it, then check.', () => { const r = request(V1, A1, M1, 2, [3, 0, 0]); return [r.check, r.alloc, need(M1, r.alloc), 'Need', { ...SAFE, good: (o) => `${SAFE.good(o)} So the request is <b>granted</b>.` }]; }],
    deny: ['P0 asks for (3, 2, 2)', 'Within its Need (7, 4, 3) and within Available (3, 3, 2). So pretend to lend it, then check.', () => { const r = request(V1, A1, M1, 0, [3, 2, 2]); return [r.check, r.alloc, need(M1, r.alloc), 'Need', { ...SAFE, bad: () => `${SAFE.bad()} Undo it: <b>P0 must wait</b>.` }]; }],
    four: ['Four resources', 'The same check with four resource types.', () => [safety(V2, A2, M2), A2, need(M2, A2), 'Need', SAFE]],
    detect: ['Detection', 'Now the question is what each process is asking for at this moment.', () => [detect([0, 0, 0], D1, R2), D1, R2, 'Request', FOUND]],
  };
  let stop; const cur = CASES[sub] ? sub : 'safe';
  root.innerHTML = `<h2>Watch the banker think</h2>${choices(Object.entries(CASES).map(([k, c]) => [k, c[0]]), cur, 'Case')}<p class="t"></p><div class="w"></div>`;
  const show = (k) => { stop?.(); $('.t', root).textContent = CASES[k][1]; stop = mountWalk($('.w', root), ...CASES[k][2]()); }; onChoice($('.choices', root), show); show(cur); return () => stop?.();
}
function sandbox(root) {
  let g, sel, msg;
  root.innerHTML = `<h2>Build your own deadlock</h2><p>Click a process, then a resource: the process <b>asks</b> for it. Click a resource, then a process: the process <b>gets</b> one. Repeat a pair to remove the arrow.</p>
    <div class="row"><button class="btn" type="button" data-a="p">Add a process</button><button class="btn" type="button" data-a="r1">Add a resource with 1 copy</button><button class="btn" type="button" data-a="r2">Add a resource with 2 copies</button><button class="btn" type="button" data-a="clear">Clear</button></div><div class="g"></div><p class="verdict" role="status"></p><p class="t mut"></p>`;
  const same = (e, p, r) => e[0] === p && e[1] === r, toggle = (list, p, r) => { const i = list.findIndex((e) => same(e, p, r)); if (i >= 0) { list.splice(i, 1); return false; } list.push([p, r]); return true; };
  function click(n) {
    msg = '';
    if (!sel || sel[0] === n[0]) { sel = sel === n ? null : n; return draw(); }
    const p = +(sel[0] === 'P' ? sel : n).slice(1), r = +(sel[0] === 'R' ? sel : n).slice(1);
    if (sel[0] === 'P') toggle(g.want, p, r); else { const had = g.hold.some((e) => same(e, p, r)); if (!had && g.hold.filter((e) => e[1] === r).length >= g.res[r]) msg = `Every copy of R${r + 1} is taken. Let P${p + 1} ask for it instead.`; else if (toggle(g.hold, p, r)) { const w = g.want.findIndex((e) => same(e, p, r)); if (w >= 0) g.want.splice(w, 1); } }
    sel = null; draw();
  }
  function draw() {
    const x = graph(g), dead = x.stuck.length > 0; $('.g', root).innerHTML = ragSVG(g, { sel, stuck: x.stuck });
    $('.verdict', root).className = `verdict ${dead ? 'bad' : 'good'}`; $('.verdict', root).textContent = dead ? `Deadlock or stuck behind one: ${x.stuck.map((p) => `P${p + 1}`).join(', ')} can never finish.` : 'No deadlock: everyone can finish.';
    $('.t', root).textContent = msg || (sel ? `${sel[0]}${+sel.slice(1) + 1} is selected. Now click a ${sel[0] === 'P' ? 'resource' : 'process'}.` : x.cycle ? `There is a circle: ${[...x.cycle, x.cycle[0]].map((n) => n[0] + (+n.slice(1) + 1)).join(' → ')}.` : 'There is no circle.');
    $$('.node', root).forEach((b) => { b.setAttribute('tabindex', 0); b.setAttribute('role', 'button'); const id = b.dataset.n; b.setAttribute('aria-label', (id[0] === 'P' ? 'Process ' : 'Resource ') + (+id.slice(1) + 1)); b.onclick = () => click(id); b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); click(id); $(`[data-n="${id}"]`, root)?.focus(); } }; });
    $('[data-a=p]', root).disabled = g.procs >= 5; $$('[data-a=r1],[data-a=r2]', root).forEach((b) => { b.disabled = g.res.length >= 5; });
  }
  $$('[data-a]', root).forEach((b) => { b.onclick = () => { const k = b.dataset.a; if (k === 'p') g.procs++; else if (k === 'clear') { g = { procs: 2, res: [1, 1], hold: [], want: [] }; sel = null; } else g.res.push(+k[1]); msg = ''; draw(); }; });
  g = { procs: 2, res: [1, 1], hold: [[0, 0], [1, 1]], want: [[0, 1]] }; sel = null; msg = 'One more arrow and this is a deadlock. Which one?'; draw();
}

/* --------------------------------------------------------------- problems */
const table2 = (alloc, max, avail) => `${table(alloc, [['Allocation', alloc], ['Max', max]])}<p>Available: <b>${vec(avail)}</b></p>`;
function bank() { const n = 4, m = 3, alloc = [...Array(n)].map(() => [...Array(m)].map(() => rnd(0, 3))), nd = alloc.map(() => [...Array(m)].map(() => rnd(0, 5))); return { alloc, max: alloc.map((r, i) => r.map((x, j) => x + nd[i][j])), avail: [...Array(m)].map(() => rnd(1, 4)) }; }
const story = (r, want) => `<ol>${r.steps.map((s) => (s.pick === null ? `<li>Work ${vec(s.work)}: ${s.tried.map((p) => `P${p} ${vec(want[p])}`).join(', ')} do not fit. Stop.</li>` : `<li>Work ${vec(s.work)}: P${s.pick} ${vec(want[s.pick])} fits. Work becomes ${vec(s.after)}.</li>`)).join('')}</ol>`;
const wanted = (make, ok) => { let x; const goal = pick(ok); do x = make(); while (x.kind !== goal); return x; };
const problems = problemSet('Write the Need table first, then look for someone who can finish.', [
  { id: 'safe', name: 'Is it safe?', make() {
    const b = wanted(() => { const x = bank(); x.r = safety(x.avail, x.alloc, x.max); x.kind = x.r.ok ? 'Safe' : 'Unsafe'; return x; }, ['Safe', 'Unsafe']), nd = need(b.max, b.alloc), p = rnd(0, 3);
    return { ask: `${table2(b.alloc, b.max, b.avail)}`, fields: [...'ABC'].map((l, j) => ({ label: `Need of P${p}, resource ${l}`, value: nd[p][j] })).concat({ label: 'This state is', options: ['Safe', 'Unsafe'], value: b.kind }), solution: `<p>Need = Max − Allocation: ${nd.map((r, i) => `P${i} ${vec(r)}`).join(', ')}.</p>${story(b.r, nd)}<p>${b.r.ok ? `Safe sequence: ${b.r.order.map((i) => `P${i}`).join(', ')}. Other orders may be right too.` : 'Not everyone can finish, so it is unsafe.'}</p>` };
  } },
  { id: 'req', name: 'Answer a request', make() {
    const O = ['Grant it', 'Wait: not enough is free', 'Wait: it would be unsafe', 'Error: more than its claim'], K = { grant: O[0], wait: O[1], unsafe: O[2], error: O[3] };
    const b = wanted(() => { const x = bank(); x.p = rnd(0, 3); x.req = [rnd(0, 3), rnd(0, 3), rnd(0, 3)]; if (!safety(x.avail, x.alloc, x.max).ok || x.req.every((v) => !v)) return { kind: null }; x.r = request(x.avail, x.alloc, x.max, x.p, x.req); x.kind = x.r.result; return x; }, ['grant', 'wait', 'unsafe', 'error']), nd = need(b.max, b.alloc);
    return { ask: `${table2(b.alloc, b.max, b.avail)}<p>The state is safe now. <b>P${b.p} asks for ${vec(b.req)}.</b> What does the banker say?</p>`, fields: [{ label: 'Answer', options: O, value: K[b.kind] }], solution: `<ol><li>Need of P${b.p} is ${vec(nd[b.p])}. The request ${b.kind === 'error' ? 'is larger: error.' : 'fits.'}</li>${b.kind === 'error' ? '' : `<li>Available is ${vec(b.avail)}. The request ${b.kind === 'wait' ? 'does not fit: wait.' : 'fits.'}</li>`}${b.r.check ? `<li>Pretend to lend it. Available is now ${vec(b.r.avail)}. Run the safety check:</li>` : ''}</ol>${b.r.check ? story(b.r.check, need(b.max, b.r.alloc)) : ''}` };
  } },
  { id: 'det', name: 'Find the deadlock', make() {
    const b = wanted(() => { const x = { alloc: [...Array(4)].map(() => [rnd(0, 2), rnd(0, 2), rnd(0, 2)]), avail: [rnd(0, 1), rnd(0, 1), rnd(0, 1)] }; x.reqs = x.alloc.map(() => [rnd(0, 2), rnd(0, 2), rnd(0, 2)]); x.r = detect(x.avail, x.alloc, x.reqs); x.kind = x.r.ok ? 'No' : 'Yes'; return x; }, ['Yes', 'No']);
    return { ask: `${table(b.alloc, [['Allocation', b.alloc], ['Request', b.reqs]])}<p>Available: <b>${vec(b.avail)}</b></p>`, fields: [{ label: 'Is there a deadlock?', options: ['Yes', 'No'], value: b.kind }, { label: 'How many processes are deadlocked?', value: b.r.stuck.length }], solution: `<p>A process that holds nothing cannot be part of a deadlock, so mark it as finished first.</p>${story(b.r, b.reqs)}<p>${b.r.ok ? 'Everyone finishes.' : `Left over: ${b.r.stuck.map((i) => `P${i}`).join(', ')}.`}</p>` };
  } },
]);
export const render = chapter({ id: 'deadlock', lessons: LESSONS, watch, sandbox, problems, data: { WRITTEN, TERMS, COMPARE, TRAPS, QUIZ } });
