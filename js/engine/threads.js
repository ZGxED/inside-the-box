// Threads of one process on `cores` CPUs, using at most `k` kernel threads.
// A blocked thread keeps its kernel thread. k = 1 is many-to-one, k = Infinity is one-to-one.
import { merge } from './basics.js';
export function runThreads(threads, { cores = 1, k = Infinity } = {}) {
  const T = threads.map((x) => ({ id: x.id, b: [...x.bursts], i: 0, row: [], held: false, on: false })); const over = (x) => x.i >= x.b.length; let q = [...T], t = 0;
  for (; t < 300 && !T.every(over); t++) {
    for (const x of [...q]) if (T.filter((y) => y.on).length < cores && (x.held || T.filter((y) => y.held).length < k)) { x.on = x.held = true; q = q.filter((y) => y !== x); }
    const back = [];
    for (const x of T) {
      if (over(x)) { x.row.push(''); continue; }
      if (x.on) { x.row.push('run'); if (--x.b[x.i] === 0) { x.i++; x.on = false; if (over(x)) x.held = false; } }
      else if (x.i % 2) { x.row.push('io'); if (--x.b[x.i] === 0) { x.i++; if (over(x)) x.held = false; else back.push(x); } }
      else x.row.push('wait');
    }
    q.push(...back);
  }
  return { total: t, rows: T.map((x) => ({ id: x.id, segs: merge(x.row) })) };
}
export const speedup = (f, n) => 1 / (1 - f + f / n);
