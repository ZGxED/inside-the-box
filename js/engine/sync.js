// Two processes, one step at a time. The student is the scheduler.
// Each line: [text shown, zone, action(v, me, other) -> stay on this line? , how to describe it]
const line = (t, zone, act = () => false) => ({ t, zone, act });
const CS = line('// inside the room', 'cs');
const REM = line('// doing other things', 'rem');
const wait = (s) => line(`wait(${s});`, 'entry', (v, me) => { v[s]--; if (v[s] < 0) { v.q[s].push(me); v.asleep[me] = s; } return false; });
const signal = (s) => line(`signal(${s});`, 'exit', (v) => { v[s]++; if (v[s] <= 0) v.asleep[v.q[s].shift()] = null; return false; });

export const ALGS = {
  turn: { name: 'Attempt 1: take turns', vars: { turn: 0 }, code: (i, j) => [
    line(`while (turn != ${i}) wait;`, 'entry', (v) => v.turn !== i), CS, line(`turn = ${j};`, 'exit', (v) => { v.turn = j; }), REM] },
  look: { name: 'Attempt 2: look, then raise your flag', vars: { flag: [0, 0] }, code: (i, j) => [
    line(`while (flag[${j}]) wait;`, 'entry', (v) => !!v.flag[j]), line(`flag[${i}] = true;`, 'entry', (v) => { v.flag[i] = 1; }), CS, line(`flag[${i}] = false;`, 'exit', (v) => { v.flag[i] = 0; }), REM] },
  raise: { name: 'Attempt 3: raise your flag, then look', vars: { flag: [0, 0] }, code: (i, j) => [
    line(`flag[${i}] = true;`, 'entry', (v) => { v.flag[i] = 1; }), line(`while (flag[${j}]) wait;`, 'entry', (v) => !!v.flag[j]), CS, line(`flag[${i}] = false;`, 'exit', (v) => { v.flag[i] = 0; }), REM] },
  polite: { name: 'Attempt 4: raise it, but give way', vars: { flag: [0, 0] }, code: (i, j) => [
    line(`flag[${i}] = true;`, 'entry', (v) => { v.flag[i] = 1; }), line(`if (!flag[${j}]) go in;`, 'entry', (v, me) => { if (!v.flag[j]) v.jump = 4; }), line(`flag[${i}] = false;`, 'entry', (v) => { v.flag[i] = 0; }), line('go back to the first line;', 'entry', (v) => { v.jump = 0; }), CS, line(`flag[${i}] = false;`, 'exit', (v) => { v.flag[i] = 0; }), REM] },
  peterson: { name: 'Peterson’s solution', vars: { flag: [0, 0], turn: 0 }, code: (i, j) => [
    line(`flag[${i}] = true;`, 'entry', (v) => { v.flag[i] = 1; }), line(`turn = ${j};`, 'entry', (v) => { v.turn = j; }), line(`while (flag[${j}] && turn == ${j}) wait;`, 'entry', (v) => !!v.flag[j] && v.turn === j), CS, line(`flag[${i}] = false;`, 'exit', (v) => { v.flag[i] = 0; }), REM] },
  lock: { name: 'A simple lock variable', vars: { lock: 0 }, code: () => [
    line('while (lock == 1) wait;', 'entry', (v) => v.lock === 1), line('lock = 1;', 'entry', (v) => { v.lock = 1; }), CS, line('lock = 0;', 'exit', (v) => { v.lock = 0; }), REM] },
  swap: { name: 'Compare and swap', vars: { bolt: 0 }, code: () => [
    line('while (compare_and_swap(bolt, 0, 1) == 1) wait;', 'entry', (v) => { if (v.bolt) return true; v.bolt = 1; return false; }), CS, line('bolt = 0;', 'exit', (v) => { v.bolt = 0; }), REM] },
  sem: { name: 'A semaphore, s = 1', vars: { s: 1 }, code: () => [wait('s'), CS, signal('s'), REM] },
};

const SIZE = 3;
const put = line('put one item on the shelf;', 'cs', (v) => { v.items++; });
const take = line('take one item from the shelf;', 'cs', (v) => { v.items--; });
export const SHELF = {
  good: { name: 'Correct order', vars: { items: 0, s: 1, n: 0, e: SIZE }, size: SIZE, code: (i) => i === 0 ? [wait('e'), wait('s'), put, signal('s'), signal('n')] : [wait('n'), wait('s'), take, signal('s'), signal('e')] },
  bad: { name: 'The two waits swapped', vars: { items: 0, s: 1, n: 0, e: SIZE }, size: SIZE, code: (i) => i === 0 ? [wait('s'), wait('e'), put, signal('s'), signal('n')] : [wait('s'), wait('n'), take, signal('s'), signal('e')] },
};
export const COUNTER = { name: 'counter++ against counter--', vars: { counter: 5, reg: [null, null] }, once: true, code: (i) => {
  const s = i ? '-' : '+', r = i ? 'r2' : 'r1';
  return [line(`${r} = counter;`, 'cs', (v) => { v.reg[i] = v.counter; }), line(`${r} = ${r} ${s} 1;`, 'cs', (v) => { v.reg[i] += i ? -1 : 1; }), line(`counter = ${r};`, 'cs', (v) => { v.counter = v.reg[i]; })];
} };

export const codeOf = (alg) => [alg.code(0, 1), alg.code(1, 0)];
export function start(alg) {
  const v = structuredClone(alg.vars); v.q = {}; v.asleep = [null, null];
  for (const k of ['s', 'n', 'e']) if (k in v) v.q[k] = [];
  return { v, pc: [0, 0] };
}
export const finished = (alg, st, i) => !!alg.once && st.pc[i] >= codeOf(alg)[i].length;
export function step(alg, st, i) {
  const code = codeOf(alg)[i];
  if (st.v.asleep[i] || finished(alg, st, i)) return st;
  const n = structuredClone(st), stay = code[n.pc[i]].act(n.v, i);
  if ('jump' in n.v) { n.pc[i] = n.v.jump; delete n.v.jump; } else if (!stay) n.pc[i] = alg.once ? n.pc[i] + 1 : (n.pc[i] + 1) % code.length;
  return n;
}
export const zone = (alg, st, i) => codeOf(alg)[i][st.pc[i]]?.zone ?? 'done';
export const bothIn = (alg, st) => zone(alg, st, 0) === 'cs' && zone(alg, st, 1) === 'cs' && !st.v.asleep[0] && !st.v.asleep[1];

// Try every possible order and report what can happen.
export function explore(alg) {
  const key = (s) => JSON.stringify(s), s0 = start(alg), seen = new Map([[key(s0), { st: s0, path: [], next: [] }]]), todo = [key(s0)];
  let clash = null;
  while (todo.length) {
    const cur = seen.get(todo.shift());
    if (!clash && bothIn(alg, cur.st)) clash = cur.path;
    for (const i of [0, 1]) {
      const n = step(alg, cur.st, i), k = key(n); cur.next.push(k);
      if (!seen.has(k)) { seen.set(k, { st: n, path: [...cur.path, i], next: [] }); todo.push(k); }
    }
  }
  // States from which somebody can still get into the critical section.
  const alive = (only) => {
    const good = new Set([...seen].filter(([, x]) => (only === undefined ? [0, 1] : [only]).some((i) => zone(alg, x.st, i) === 'cs' && !x.st.v.asleep[i])).map(([k]) => k));
    for (let grew = true; grew;) { grew = false; for (const [k, x] of seen) if (!good.has(k) && (only === undefined ? x.next : [x.next[only]]).some((n) => good.has(n))) { good.add(k); grew = true; } }
    return good;
  };
  const any = alive(), stuck = [...seen].find(([k]) => !any.has(k));
  // The other one is resting outside, yet I still cannot get in.
  let blockedByRest = null;
  for (const i of [0, 1]) { const mine = alive(i); for (const [k, x] of seen) if (zone(alg, x.st, 1 - i) === 'rem' && !mine.has(k) && (!blockedByRest || x.path.length < blockedByRest.path.length)) blockedByRest = { path: x.path, who: i }; }
  return { states: seen.size, clash, stuck: stuck ? stuck[1].path : null, blockedByRest };
}
export function raceResults(alg = COUNTER) {
  const out = new Set();
  (function go(s) { const a = [0, 1].filter((i) => !finished(alg, s, i)); if (!a.length) out.add(s.v.counter); a.forEach((i) => go(step(alg, s, i))); })(start(alg));
  return [...out].sort((a, b) => a - b);
}

// A semaphore any number of processes can use.
export function semaphore(value, strong = true) {
  const s = { value, q: [], log: [] };
  return {
    s,
    wait(p) { if (s.q.includes(p)) return 'asleep'; s.value--; if (s.value < 0) { s.q.push(p); return 'blocks'; } return 'goes on'; },
    signal(pick = 0) { s.value++; if (s.value <= 0) return s.q.splice(strong ? 0 : pick % s.q.length, 1)[0]; return null; },
  };
}
