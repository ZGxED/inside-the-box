import { $, $$, choices, onChoice, colorOf } from '../lib/util.js';
import { chapter } from '../lib/chapter.js';
import { problemSet, rnd, pick } from '../lib/problems.js';
import { ALGS, SHELF, COUNTER, codeOf, start, step, zone, bothIn, finished, explore, raceResults, semaphore } from '../engine/sync.js';
import { WRITTEN, TERMS, COMPARE, TRAPS, QUIZ, ABOUT } from './sync-data.js';

/* ------------------------------------------- the picture: one fitting room */
const person = (i, x, y, asleep, tag = 'AB'[i]) => `<g class="person" style="transform:translate(${x}px,${y}px)"><circle cx="0" cy="-34" r="15" fill="${colorOf(i)}" stroke="#12292B" stroke-width="2.5"/><path d="M-20 24c0-30 8-40 20-40s20 10 20 40z" fill="${colorOf(i)}" stroke="#12292B" stroke-width="2.5"/><text class="on" x="0" y="14" text-anchor="middle">${tag}</text>${asleep ? '<text x="22" y="-44">asleep</text>' : ''}</g>`;
const SPOT = { rem: [70, 690], entry: [205, 555], cs: [345, 415], exit: [240, 520] };
export function room(z, asleep = [null, null], label = 'Fitting room') {
  const both = z[0] === 'cs' && z[1] === 'cs' && !asleep[0] && !asleep[1], busy = z.includes('cs');
  return `<svg class="picture room5" viewBox="0 0 760 210" role="img" aria-label="${z.map((s, i) => `${'AB'[i]} is ${asleep[i] ? 'asleep outside' : { rem: 'away', entry: 'at the door', cs: 'inside the room', exit: 'leaving' }[s]}`).join(', ')}">
    <rect class="room ${both ? 'clash' : busy ? 'busy' : ''}" x="290" y="38" width="180" height="140" rx="6"/><path class="doorway" d="M290 96v72M470 96v72"/><text x="380" y="26" text-anchor="middle">${label}: ${both ? 'two inside!' : busy ? 'one inside' : 'empty'}</text><path class="floor" d="M10 180h740"/>
    ${[0, 1].map((i) => person(i, asleep[i] ? SPOT.entry[i] : SPOT[z[i]][i], 155, asleep[i])).join('')}</svg>`;
}
function shelf(st, size) {
  const { items } = st.v;
  return `<svg class="picture room5" viewBox="0 0 760 190" role="img" aria-label="Shelf with ${items} of ${size} places full">${person(0, 90, 140, st.v.asleep[0], 'P')}${person(1, 670, 140, st.v.asleep[1], 'C')}<text x="90" y="184" text-anchor="middle">Producer</text><text x="670" y="184" text-anchor="middle">Consumer</text>
    ${[...Array(size).keys()].map((k) => `<rect class="slot" x="${230 + k * 104}" y="46" width="92" height="84" rx="6"/>${k < items ? `<rect x="${246 + k * 104}" y="68" width="60" height="56" rx="4" fill="var(--p3)" stroke="#12292B" stroke-width="2.5"/><path d="M${246 + k * 104} 90h60" stroke="#12292B" stroke-width="2.5"/>` : ''}`).join('')}<path class="floor" d="M222 134h316"/></svg>`;
}
const VAR = { turn: 'turn', lock: 'lock', bolt: 'bolt', s: 's', n: 'n (items)', e: 'e (free places)', counter: 'counter' };
function vars(v) {
  const out = Object.keys(VAR).filter((k) => k in v && k !== 'items').map((k) => [VAR[k], v[k]]);
  if (v.flag) out.push(['flag[0]', !!v.flag[0]], ['flag[1]', !!v.flag[1]]);
  if (v.reg) out.push(['r1', v.reg[0] ?? 'empty'], ['r2', v.reg[1] ?? 'empty']);
  return `<dl class="vars">${out.map(([k, x]) => `<div><dt>${k}</dt><dd>${x}</dd></div>`).join('')}</dl>`;
}

/* ------------------------------------------- the stepper: you are the scheduler */
// opts.picture(state) draws the scene, opts.judge(state) returns [class, sentence] or null
function duel(root, alg, { picture, judge, names = ['A', 'B'], demo } = {}) {
  const code = codeOf(alg); let hist = [start(alg)], timer = null;
  const ways = names.map((n, i) => `<div><div class="codebox"></div><button class="btn main" type="button" data-p="${i}">Let ${n} take a step</button></div>`).join('');
  root.innerHTML = `<div class="scene2"></div><p class="verdict" role="status"></p><div class="cols">${ways}</div><div class="row controls after-duel"><button class="btn" type="button" data-undo>Undo</button><button class="btn" type="button" data-again>Start again</button>${demo ? `<button class="btn" type="button" data-demo>${demo.label}</button>` : ''}</div><div class="varbox"></div>`;
  const stop = () => { clearInterval(timer); timer = null; };
  function draw() {
    const st = hist.at(-1), v = judge?.(st, hist);
    const was = $$('.person', root).map((g) => g.style.transform);
    $('.scene2', root).innerHTML = picture ? picture(st) : '';
    $$('.person', root).forEach((g, i) => { const to = g.style.transform; if (was[i] && was[i] !== to) { g.style.transform = was[i]; g.getBoundingClientRect(); g.style.transform = to; } });
    $('.varbox', root).innerHTML = vars(st.v);
    $('.verdict', root).className = `verdict ${v?.[0] ?? ''}`; $('.verdict', root).textContent = v?.[1] ?? 'You are the scheduler. Choose who moves next.';
    $$('.codebox', root).forEach((b, i) => { b.innerHTML = `<h4>${names[i]}${st.v.asleep[i] ? ' <small>asleep, waiting for a signal</small>' : ''}</h4><ol class="code">${code[i].map((l, k) => `<li class="${l.zone === 'cs' ? 'cs' : ''}" ${k === st.pc[i] && !st.v.asleep[i] ? 'aria-current="step"' : ''}>${l.t}</li>`).join('')}</ol>`; });
    $$('[data-p]', root).forEach((b, i) => { b.disabled = !!st.v.asleep[i] || finished(alg, st, i); });
    $('[data-undo]', root).disabled = hist.length === 1;
  }
  const move = (i) => { const n = step(alg, hist.at(-1), i); hist.push(n); draw(); };
  $$('[data-p]', root).forEach((b, i) => { b.onclick = () => { stop(); move(i); }; });
  $('[data-undo]', root).onclick = () => { stop(); if (hist.length > 1) hist.pop(); draw(); };
  $('[data-again]', root).onclick = () => { stop(); hist = [start(alg)]; draw(); };
  if (demo) $('[data-demo]', root).onclick = () => { stop(); hist = [start(alg)]; draw(); let k = 0; timer = setInterval(() => { if (!root.isConnected || k >= demo.path.length) return stop(); move(demo.path[k++]); }, 900); };
  draw(); return stop;
}
const mainStates = new Map();
const facts = (alg) => { if (!mainStates.has(alg)) mainStates.set(alg, explore(alg)); return mainStates.get(alg); };
function lockDuel(root, id) {
  const alg = ALGS[id], f = facts(alg);
  const demo = f.clash ? { label: 'Show me how it breaks', path: f.clash } : f.stuck ? { label: 'Show me how it gets stuck', path: f.stuck } : f.blockedByRest ? { label: 'Show me the weak spot', path: f.blockedByRest.path } : null;
  const stuckNow = (st) => { let s = [st], seen = new Set([JSON.stringify(st)]); while (s.length) { const x = s.pop(); if ([0, 1].some((i) => zone(alg, x, i) === 'cs' && !x.v.asleep[i])) return false; for (const i of [0, 1]) { const n = step(alg, x, i), k = JSON.stringify(n); if (!seen.has(k)) { seen.add(k); s.push(n); } } } return true; };
  return duel(root, alg, {
    picture: (st) => room([0, 1].map((i) => zone(alg, st, i)), st.v.asleep), demo,
    judge: (st, h) => {
      if (bothIn(alg, st)) return ['bad', 'Both are inside. Mutual exclusion is broken.'];
      if (f.stuck && stuckNow(st)) return ['bad', 'Both wait for each other, and nothing can change that. This is a deadlock.'];
      if (id === 'turn') { const i = [0, 1].find((k) => zone(alg, st, k) === 'entry' && st.v.turn !== k && zone(alg, st, 1 - k) === 'rem'); if (i !== undefined) return ['bad', `The room is empty, but ${'AB'[i]} must wait until ${'BA'[i]} has used it. This breaks progress.`]; }
      const last = h.at(-2); if (last && JSON.stringify(last) === JSON.stringify(st)) return ['', 'Nothing changed: that process is waiting in a loop. This is busy waiting.'];
      if ([0, 1].some((i) => zone(alg, st, i) === 'cs' && !st.v.asleep[i])) return ['good', 'One inside. Now try to bring the other one in too.'];
      return null;
    } });
}
const raceDuel = (root) => duel(root, COUNTER, { names: ['Producer: counter++', 'Consumer: counter--'].map((x) => x.split(':')[0]), judge: (st) => {
  if (![0, 1].every((i) => finished(COUNTER, st, i))) return ['', 'One adds 1, the other takes 1 away. The counter should end at 5 again. Can you make it wrong?'];
  return st.v.counter === 5 ? ['good', 'It ended at 5. Correct this time. Start again and mix the steps.'] : ['bad', `It ended at ${st.v.counter} instead of 5. One update was lost. You caused a race condition.`];
} });
const shelfDuel = (root, id) => { const alg = SHELF[id], f = facts(alg); return duel(root, alg, { names: ['Producer', 'Consumer'], picture: (st) => shelf(st, alg.size), demo: f.stuck ? { label: 'Show me how it gets stuck', path: f.stuck } : null, judge: (st) => {
  if (st.v.asleep[0] && st.v.asleep[1]) return ['bad', 'Both are asleep and nobody is left to wake them. This is a deadlock.'];
  if (st.v.asleep[0]) return ['', st.v.asleep[0] === 'e' ? (st.v.items < alg.size ? 'There is a free place now, but the producer sleeps until signal(e).' : 'The shelf is full, so the producer sleeps on e.') : 'The producer sleeps until the shelf is free to touch.'];
  if (st.v.asleep[1]) return ['', st.v.asleep[1] === 'n' ? (st.v.items ? 'There is an item now, but the consumer sleeps until signal(n).' : 'The shelf is empty, so the consumer sleeps on n.') : 'The consumer sleeps until the shelf is free to touch.'];
  return ['', 'e counts free places, n counts items, and s lets only one touch the shelf.'];
} }); };

/* ------------------------------------------------------------------ learn */
const LESSONS = [
  ['One fitting room', (el) => {
    el.innerHTML = `<p>A shop has one fitting room and no lock on the door. Two shoppers, A and B, both want it. Without a rule, one walks in on the other.</p>${room(['entry', 'cs'])}
      <p>Programs have the same problem. The room is a piece of <b>shared data</b>, such as a file or a counter. The lines of code that touch it are the <b>critical section</b>.</p>
      <p>The code around it has names too: the <b>entry section</b> asks to go in, the <b>exit section</b> tells others you left, and the <b>remainder section</b> is everything else.</p>
      <div class="note"><h3>A good rule must give three things</h3><dl class="deflist"><dt>Mutual exclusion</dt><dd>Only one inside at a time.</dd><dt>Progress</dt><dd>If the room is empty, someone who wants in can go in. People who do not want it have no say.</dd><dt>Bounded waiting</dt><dd>Nobody waits forever while others go again and again.</dd></dl></div>`;
  }],
  ['Cause a race', (el) => {
    el.innerHTML = `<p>A producer adds an item and runs <code>counter++</code>. A consumer takes one and runs <code>counter--</code>. Each looks like one step, but the CPU does three: read, change, write back.</p><div class="duel"></div>
      <p>If the two get mixed, the result can be ${raceResults().join(', ')}. When the result depends on who runs when, it is a <b>race condition</b>. The one who writes last decides the final value.</p>`;
    raceDuel($('.duel', el));
  }],
  ['Four rules that fail', (el) => {
    const ids = ['turn', 'look', 'raise', 'polite', 'lock'];
    el.innerHTML = `<p>People tried simple rules first. Each one fixes a problem and brings a new one. Try to break them.</p>${choices([['turn', '1. Take turns'], ['look', '2. Look first'], ['raise', '3. Flag first'], ['polite', '4. Give way'], ['lock', 'One lock variable']], 'turn', 'Attempt')}<div class="about"></div><div class="duel"></div>`;
    let stop; const show = (id) => { stop?.(); $('.about', el).innerHTML = `<p>${ABOUT[id]}</p>`; stop = lockDuel($('.duel', el), id); };
    onChoice($('.choices', el), show); show(ids[0]); return () => stop?.();
  }],
  ['Peterson’s solution', (el) => {
    el.innerHTML = `<p>${ABOUT.peterson}</p><div class="duel"></div><p class="note">Every possible order was tried for this page: ${facts(ALGS.peterson).states} different situations, never two inside, and never stuck.</p>`;
    return lockDuel($('.duel', el), 'peterson');
  }],
  ['Help from the hardware', (el) => {
    el.innerHTML = `<p>The lock variable failed because looking and locking were two steps. Hardware can make them one step that nothing can interrupt. That is called <b>atomic</b>.</p>${choices([['swap', 'Compare and swap'], ['int', 'Turn interrupts off']], 'swap', 'Hardware help')}<div class="pane2"></div>`;
    let stop; const show = (v) => { stop?.(); stop = null; const p = $('.pane2', el);
      if (v === 'swap') { p.innerHTML = `<p>${ABOUT.swap}</p><div class="duel"></div><ul><li><b>Good:</b> simple, works with any number of processes and with several CPUs.</li><li><b>Weak spots:</b> it uses <b>busy waiting</b>, so a waiting process burns CPU time. Starvation and deadlock are still possible.</li></ul>`; stop = lockDuel($('.duel', p), 'swap'); } else p.innerHTML = '<p>With one CPU, a process only loses the CPU through an interrupt. Turn interrupts off, use the room, and turn them back on. Nobody can cut in.</p><ul><li><b>Weak spot 1:</b> the whole machine stops reacting while they are off.</li><li><b>Weak spot 2:</b> it does not work with several CPUs, because the other CPUs keep running.</li></ul>'; };
    onChoice($('.choices', el), show); show('swap'); return () => stop?.();
  }],
  ['Semaphores', (el) => {
    el.innerHTML = `<p>A <b>semaphore</b> is a counter with a waiting line. Think of keys hanging at the counter of the shop.</p><ul><li><b>wait(s)</b> takes a key: s goes down by 1. If s is now below 0, you fall asleep in the line.</li><li><b>signal(s)</b> gives one back: s goes up by 1. If someone was asleep, one of them wakes.</li></ul><div class="duel"></div>
      <div class="note"><h3>Read the number</h3><p><b>0 or more:</b> how many can still get in without waiting. <b>Below 0:</b> how many are asleep. For example, −2 means two are waiting.</p></div>
      <p>Some courses use the older version: <code>while (s &lt;= 0) wait;</code>, then <code>s--</code>. There s never goes below 0, and waiting burns CPU time. Use the one your question shows.</p>
      <ul><li><b>Counting semaphore:</b> any number, for several equal resources.</li><li><b>Binary semaphore:</b> only 0 or 1. A <b>mutex</b> is similar, but only the process that locked it may unlock it.</li><li><b>Strong:</b> wakes the one who waited longest. <b>Weak:</b> no fixed order, so starvation is possible.</li></ul>`;
    return lockDuel($('.duel', el), 'sem');
  }],
  ['Producer and consumer', (el) => {
    el.innerHTML = `<p>One fills a shelf, the other empties it. The shelf has three places. The producer must stop when it is full, and the consumer must stop when it is empty.</p>${choices([['good', 'Correct order'], ['bad', 'Swap the two waits']], 'good', 'Version')}<div class="duel"></div><p><b>Remember:</b> wait for a place or an item first, then for the shelf. The other way round, you can fall asleep while holding the shelf.</p>`;
    let stop; const show = (v) => { stop?.(); stop = shelfDuel($('.duel', el), v); }; onChoice($('.choices', el), show); show('good'); return () => stop?.();
  }],
  ['Monitors and messages', (el) => {
    el.innerHTML = `<h3>Monitor: a room with a guard</h3><p>With semaphores, one misplaced wait can freeze everything. A <b>monitor</b> puts the shared data and the code that uses it into one module. The guard lets in one process at a time, so programmers cannot forget the lock.</p>
      <ul><li><b>cwait(c)</b>: sleep until condition c happens, and let someone else in.</li><li><b>csignal(c)</b>: wake one process that sleeps on c. If nobody does, the signal is lost. A semaphore would remember it.</li></ul>
      <h3>Messages: do not share at all</h3><p>Processes can also send each other notes with <b>send(destination, message)</b> and <b>receive(source, message)</b>. This works even between different computers.</p>
      ${choices([['bb', 'Both wait'], ['nb', 'Only the receiver waits'], ['nn', 'Nobody waits']], 'bb', 'Who waits')}<div class="msg2 note"></div>
      <h3>Where do the notes go?</h3><ul><li><b>Direct:</b> straight to a named process.</li><li><b>Indirect:</b> into a shared <b>mailbox</b>, which other processes read from. Sender and receiver do not need to know each other.</li></ul>`;
    const T = { bb: 'Blocking send, blocking receive. Both stop until the message has been handed over. This meeting is called a <b>rendezvous</b>.', nb: 'Nonblocking send, blocking receive. The sender carries on, the receiver waits for the note. This is the most useful mix.', nn: 'Nonblocking send, nonblocking receive. Nobody waits, so the receiver may find nothing.' };
    const show = (v) => { $('.msg2', el).innerHTML = `<p>${T[v]}</p>`; }; onChoice($('.choices', el), show); show('bb');
  }],
  ['Readers and writers', (el) => {
    el.innerHTML = `<p>Think of a notice board. Many people can read it together. To change it, one person needs it alone.</p><div class="rw"></div><ul><li>Any number of readers together.</li><li>Only one writer at a time.</li><li>No reader while someone writes.</li></ul><p>If readers have <b>priority</b> and keep coming, a writer can wait forever. If writers have priority, new readers wait as soon as one writer wants in.</p>`;
    notice($('.rw', el));
  }],
];
function notice(root) {
  let inside = [], line = [], n = 0, pr = 'readers';
  root.innerHTML = `${choices([['readers', 'Readers first'], ['writers', 'Writers first']], pr, 'Priority')}<div class="boards"></div><div class="row controls"><button class="btn" data-add="R" type="button">A reader comes</button><button class="btn" data-add="W" type="button">A writer comes</button><button class="btn" data-out type="button">Someone leaves</button></div><p class="verdict" role="status"></p>`;
  const chip = (x) => `<span class="pchip" style="--c:${colorOf(x[0] === 'W' ? 0 : 1)}">${x[0] === 'W' ? 'Writer' : 'Reader'} ${x.slice(1)}</span>`;
  const can = (x) => (x[0] === 'W' ? inside.length === 0 : !inside.some((y) => y[0] === 'W') && !(pr === 'writers' && line.some((y) => y[0] === 'W')));
  const draw = (m) => { $('.boards', root).innerHTML = `<div class="lanes"><div><h4>At the board</h4><div class="q board">${inside.map(chip).join('') || '<span class="mut">Nobody</span>'}</div></div><div><h4>Waiting</h4><div class="q">${line.map(chip).join('') || '<span class="mut">Nobody</span>'}</div></div></div>`; $('.verdict', root).textContent = m; $('[data-out]', root).disabled = !inside.length; $$('[data-add]', root).forEach((b) => { b.disabled = inside.length + line.length >= 8; }); };
  const say = (x) => (x[0] === 'W' ? 'Writer ' : 'Reader ') + x.slice(1);
  $$('[data-add]', root).forEach((b) => { b.onclick = () => { const x = b.dataset.add + ++n; if (can(x)) { inside.push(x); draw(`${say(x)} goes straight in.`); } else { line.push(x); draw(`${say(x)} must wait.`); } }; });
  $('[data-out]', root).onclick = () => {
    const x = inside.shift(), let_in = [];
    if (!inside.length) { const w = line.findIndex((y) => y[0] === 'W'), r = line.filter((y) => y[0] === 'R'); if (w >= 0 && (pr === 'writers' || !r.length)) let_in.push(...line.splice(w, 1)); else { let_in.push(...r); line = line.filter((y) => y[0] === 'W'); } }
    inside.push(...let_in); draw(`${say(x)} leaves. ${let_in.length ? `${let_in.map(say).join(', ')} can go in.` : inside.length ? 'The others keep reading.' : 'The board is free.'}`);
  };
  onChoice($('.choices', root), (v) => { pr = v; inside = []; line = []; n = 0; draw('Bring some readers and writers.'); }); draw('Bring some readers and writers.');
}

/* ------------------------------------------------------- watch and sandbox */
function watch(root, sub) {
  const L = [['turn', '1. Take turns'], ['look', '2. Look first'], ['raise', '3. Flag first'], ['polite', '4. Give way'], ['peterson', 'Peterson'], ['swap', 'Compare and swap'], ['sem', 'Semaphore']], cur = L.some((l) => l[0] === sub) ? sub : 'look';
  root.innerHTML = `<h2>Can you get both inside?</h2><p>Pick a rule and decide who moves. If a rule is safe, no order will ever break it.</p>${choices(L, cur, 'Rule')}<div class="about"></div><div class="duel"></div><div class="result"></div>`;
  let stop; const show = (id) => { stop?.(); const f = facts(ALGS[id]); $('.about', root).innerHTML = `<p>${ABOUT[id]}</p>`; stop = lockDuel($('.duel', root), id);
    $('.result', root).innerHTML = `<details><summary>Show me the truth about this rule</summary><div><p>All ${f.states} possible situations were checked.</p><table class="res"><tbody><tr><th>Mutual exclusion</th><td class="${f.clash ? 'bad' : 'good'}">${f.clash ? 'No, both can get in' : 'Yes'}</td></tr><tr><th>Free of deadlock</th><td class="${f.stuck ? 'bad' : 'good'}">${f.stuck ? 'No, both can get stuck' : 'Yes'}</td></tr><tr><th>Progress when the other one rests</th><td class="${f.blockedByRest ? 'bad' : 'good'}">${f.blockedByRest ? 'No, an empty room can stay closed' : 'Yes'}</td></tr></tbody></table>${id === 'polite' ? '<p>It can still go wrong: if both raise and lower their flags in step, they give way to each other again and again. This is a <b>livelock</b>. Any small change in timing ends it.</p>' : ''}</div></details>`; };
  onChoice($('.choices', root), show); show(cur); return () => stop?.();
}
function sandbox(root) {
  root.innerHTML = `<h2>Semaphore playground</h2><p>Five processes share one semaphore. Set the first value, then press wait and signal. Guess the number before you press.</p>
    <div class="row"><label>First value <input type="number" min="0" max="5" value="1" data-v0></label><label class="check"><input type="checkbox" data-weak> Weak semaphore (wakes someone at random)</label></div><div class="sem"></div><h2>Shelf playground</h2><p>Fill it, empty it, or try to freeze it.</p>${choices([['good', 'Correct order'], ['bad', 'The two waits swapped']], 'good', 'Version')}<div class="duel"></div>`;
  const N = ['P1', 'P2', 'P3', 'P4', 'P5']; let sm, has, msg;
  const reset = () => { const v = Math.max(0, Math.min(5, Math.round(Number($('[data-v0]', root).value)) || 0)); $('[data-v0]', root).value = v; sm = semaphore(v, !$('[data-weak]', root).checked); has = {}; N.forEach((p) => { has[p] = 0; }); msg = `s starts at ${v}, so ${v ? `${v} can get in without waiting` : 'the first one to call wait falls asleep'}.`; draw(); };
  const draw = () => { const { value, q } = sm.s; $('.sem', root).innerHTML = `<div class="stage"><div class="lanes"><div><h3>Processes</h3><div class="plist">${N.map((p, i) => { const z = q.includes(p); return `<div><span class="pchip" style="--c:${colorOf(i)}">${p}<small>${z ? 'asleep' : has[p] ? 'inside' : 'outside'}</small></span><button class="btn" data-w="${p}" type="button" ${z ? 'disabled' : ''}>wait(s)</button><button class="btn" data-g="${p}" type="button" ${z ? 'disabled' : ''}>signal(s)</button></div>`; }).join('')}</div></div><div><h3>s</h3><p class="big-num">${String(value).replace('-', '−')}</p><h3>Sleeping line</h3><p>${q.join(', ') || 'empty'}</p></div></div><p class="why" role="status">${msg}</p></div>`;
    $$('[data-w]', root).forEach((b) => { b.onclick = () => { const p = b.dataset.w, r = sm.wait(p); if (r === 'goes on') has[p]++; msg = r === 'blocks' ? `s drops to −${-sm.s.value}. It is below 0, so ${p} falls asleep.` : `s drops to ${sm.s.value}. It is not below 0, so ${p} goes on.`; draw(); }; });
    $$('[data-g]', root).forEach((b) => { b.onclick = () => { const p = b.dataset.g; if (has[p]) has[p]--; const w = sm.signal(rnd(0, 9)); if (w) has[w]++; msg = `s rises to ${String(sm.s.value).replace('-', '−')}. ${w ? `Someone was asleep, so ${w} wakes up.` : 'Nobody was asleep.'}`; draw(); }; }); };
  $('[data-v0]', root).onchange = reset; $('[data-weak]', root).onchange = reset; reset();
  let stop; const show = (v) => { stop?.(); stop = shelfDuel($('.duel', root), v); }; onChoice($('.choices', root), show); show('good'); return () => stop?.();
}

/* --------------------------------------------------------------- problems */
const problems = problemSet('Trace it on paper line by line, then check.', [
  { id: 'sem', name: 'Trace a semaphore', make() {
    const v0 = rnd(0, 3), sm = semaphore(v0), names = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'], ops = []; let k = 0;
    for (let i = 0; i < rnd(6, 8); i++) { if (k < 6 && (Math.random() < 0.65 || k === 0)) { const p = names[k++], r = sm.wait(p); ops.push([`${p} calls wait(s)`, sm.s.value, r === 'blocks' ? `${p} sleeps` : `${p} goes on`]); } else { const w = sm.signal(); ops.push(['signal(s) is called', sm.s.value, w ? `${w} wakes` : 'nobody was asleep']); } }
    return { ask: `<p>A strong semaphore s starts at <b>${v0}</b>. These calls happen in order:</p><ol>${ops.map((o) => `<li>${o[0]}</li>`).join('')}</ol><p>Use the version in which s can go below 0.</p>`, fields: [{ label: 'Final value of s', value: sm.s.value }, { label: 'Processes asleep at the end', value: sm.s.q.length }], solution: `<div class="scroll"><table class="res"><thead><tr><th>Call</th><th>s after it</th><th>What happens</th></tr></thead><tbody>${ops.map((o) => `<tr><td>${o[0]}</td><td>${o[1]}</td><td>${o[2]}</td></tr>`).join('')}</tbody></table></div><p>When s is below 0, its size is the number of sleepers.</p>` };
  } },
  { id: 'race', name: 'Results of a race', make() {
    const x = rnd(4, 12), a = rnd(1, 4), b = rnd(1, 4), all = [x - b, x + a - b, x + a].sort((p, q) => p - q);
    return { ask: `<p>x is <b>${x}</b>. Two processes run at the same time with no lock:</p><ul><li>P1: <code>x = x + ${a};</code></li><li>P2: <code>x = x - ${b};</code></li></ul><p>Each one reads x, changes its own copy, then writes it back.</p>`, fields: [{ label: 'Smallest possible result', value: all[0] }, { label: 'Largest possible result', value: all[2] }, { label: 'Correct result with a lock', value: x + a - b }], solution: `<ul><li>Both read ${x} and P2 writes last: ${x} − ${b} = ${x - b}. The work of P1 is lost.</li><li>Both read ${x} and P1 writes last: ${x} + ${a} = ${x + a}. The work of P2 is lost.</li><li>One after the other: ${x} + ${a} − ${b} = ${x + a - b}.</li></ul>` };
  } },
  { id: 'rule', name: 'Judge a rule', make() {
    const id = pick(['turn', 'look', 'raise', 'peterson', 'lock', 'swap']), f = facts(ALGS[id]), code = codeOf(ALGS[id]), yn = ['Yes', 'No'];
    const v = ALGS[id].vars, init = Object.entries(v).map(([k, x]) => (k === 'flag' ? 'flag[0] = flag[1] = false' : `${k} = ${x}`)).join(', ');
    return { ask: `<p>Two processes repeat this code. At the start: ${init}.</p><div class="cols">${code.map((c, i) => `<div><h4>P${i}</h4><ol class="code">${c.map((l) => `<li>${l.zone === 'cs' ? '// critical section' : l.zone === 'rem' ? '// remainder section' : l.t}</li>`).join('')}</ol></div>`).join('')}</div>`, fields: [{ label: 'Mutual exclusion is guaranteed', options: yn, value: f.clash ? 'No' : 'Yes' }, { label: 'They can deadlock', options: yn, value: f.stuck ? 'Yes' : 'No' }, { label: 'They are forced to take turns', options: yn, value: f.blockedByRest ? 'Yes' : 'No' }], solution: `<p><b>${ALGS[id].name}.</b> ${ABOUT[id]}</p>` };
  } },
]);

export const render = chapter({ id: 'sync', lessons: LESSONS, watch, sandbox, problems, data: { WRITTEN, TERMS, COMPARE, TRAPS, QUIZ } });
