// A tiny computer: numbered boxes, a pointer (PC), the card in hand (IR), a notepad (AC) and a bell.
export const HANDLER = 50;
export const PROGRAM = { 1: 'LOAD 20', 2: 'ADD 21', 3: 'STORE 22', 4: 'ADD 21', 5: 'STORE 23', 6: 'STOP', 20: 3, 21: 2, 22: 0, 23: 0, 50: 'TAKE LETTER', 51: 'RETURN' };
export const boot = (mem = PROGRAM) => ({ mem: { ...mem }, pc: 1, ir: null, ac: 0, phase: 'fetch', bell: false, stack: [], letters: 0, done: false, last: 'start', cycles: 0 });
export const ring = (s) => (s.done ? s : { ...s, bell: true });
export function tick(s0) {
  if (s0.done) return s0; const s = structuredClone(s0);
  if (s.phase === 'fetch') { s.ir = s.mem[s.pc]; s.from = s.pc; s.pc++; s.phase = 'execute'; s.last = 'fetch'; return s; }
  if (s.phase === 'execute') {
    const [op, a] = String(s.ir).split(' '); s.cycles++; s.last = 'execute'; s.phase = 'check'; s.touch = a && !isNaN(a) ? +a : null;
    if (op === 'LOAD') s.ac = s.mem[a]; if (op === 'ADD') s.ac += s.mem[a]; if (op === 'STORE') s.mem[a] = s.ac; if (op === 'GOTO') s.pc = +a;
    if (op === 'TAKE') s.letters++; if (op === 'RETURN') { const b = s.stack.pop(); s.pc = b.pc; s.ac = b.ac; } if (op === 'STOP') { s.done = true; s.bell = false; }
    return s;
  }
  // interrupt stage: only between two instructions, and not while a handler is running
  s.phase = 'fetch'; s.touch = null; if (s.bell && !s.stack.length) { s.stack.push({ pc: s.pc, ac: s.ac }); s.pc = HANDLER; s.bell = false; s.last = 'save'; } else s.last = 'check';
  return s;
}
// Several interrupts at once. mode: 'seq' (others wait) or 'pri' (a higher priority may interrupt a handler)
export function nest(ints, mode, len) {
  const left = Object.fromEntries(ints.map((x) => [x.id, x.time])), seq = []; const all = len ?? Math.max(...ints.map((x) => x.at)) + ints.reduce((a, x) => a + x.time, 0) + 5; let cur = null; const stack = [];
  for (let t = 0; t < all; t++) {
    const wait = ints.filter((x) => x.at <= t && left[x.id] > 0 && x !== cur && !stack.includes(x));
    if (!cur && stack.length === 0 && wait.length) cur = mode === 'pri' ? wait.reduce((a, b) => (b.pri > a.pri ? b : a)) : wait.reduce((a, b) => (b.at < a.at ? b : a));
    else if (mode === 'pri') { const top = wait.sort((a, b) => b.pri - a.pri)[0]; if (cur && top && top.pri > cur.pri) { stack.push(cur); cur = top; } else if (!cur && stack.length) { if (top && top.pri > stack.at(-1).pri) cur = top; else cur = stack.pop(); } }
    seq.push(cur ? cur.id : 'Program'); if (cur && --left[cur.id] === 0) cur = null;
  }
  return merge(seq);
}
export function merge(seq) { const out = []; seq.forEach((id, t) => { const l = out.at(-1); if (l && l.id === id) l.to = t + 1; else out.push({ id, from: t, to: t + 1 }); }); return out; }
// two levels of memory: a miss costs both
export const average = (h, t1, t2) => h * t1 + (1 - h) * (t1 + t2);
