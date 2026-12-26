// Jobs that switch between CPU work and waiting for a device. bursts: [cpu, io, cpu, io, ...]
import { merge } from './basics.js';
export function runJobs(jobs, mode, q = 1) {
  const J = jobs.map((j) => ({ id: j.id, b: [...j.bursts], i: 0, rows: [], end: null })); let ready = [...J], cur = null, used = 0, t = 0; const cpu = [];
  const over = (j) => j.i >= j.b.length;
  for (; t < 500 && !J.every(over); t++) {
    if (!cur && ready.length) { if (mode === 'one') { const act = J.find((j) => !over(j)); if (ready.includes(act)) { cur = act; ready = ready.filter((x) => x !== act); } } else cur = ready.shift(); used = 0; }
    cpu.push(cur ? cur.id : ''); const back = [];
    for (const j of J) {
      if (over(j)) { j.rows.push(''); continue; }
      if (j === cur) { j.rows.push('run'); if (--j.b[j.i] === 0) { j.i++; cur = null; if (over(j)) j.end = t + 1; } else if (mode === 'slice' && ++used === q) { back.push(j); cur = null; } }
      else if (j.i % 2) { j.rows.push('io'); if (--j.b[j.i] === 0) { j.i++; if (over(j)) j.end = t + 1; else ready.push(j); } }
      else j.rows.push('wait');
    }
    ready.push(...back);
  }
  const busy = cpu.filter(Boolean).length;
  return { total: t, busy, use: (busy / t) * 100, cpu: merge(cpu), rows: J.map((j) => ({ id: j.id, end: j.end, segs: merge(j.rows) })) };
}
// What a program may do by itself, and what only the operating system may do.
export const ACTIONS = [
  { id: 'add', name: 'Add two numbers', safe: true }, { id: 'own', name: 'Read my own memory', safe: true }, { id: 'jump', name: 'Call my own function', safe: true },
  { id: 'disk', name: 'Read from the disk', safe: false }, { id: 'timer', name: 'Change the timer', safe: false }, { id: 'other', name: 'Read another program’s memory', safe: false, never: true }, { id: 'halt', name: 'Switch interrupts off', safe: false, never: true },
];
