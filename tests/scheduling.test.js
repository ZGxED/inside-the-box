import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, predict, round2 } from '../js/engine/scheduling.js';

const mk = (rows) => rows.map(([id, arrival, service, priority, group]) => ({ id, arrival, service, priority, group }));
const fin = (r) => r.results.map((x) => x.finish);
const base = mk([['A', 0, 3], ['B', 2, 6], ['C', 4, 4], ['D', 6, 5], ['E', 8, 2]]);

const table = [
  ['fcfs', {}, [3, 9, 13, 18, 20], 8.6],
  ['rr', { quantum: 1 }, [4, 18, 17, 20, 15], 10.8],
  ['rr', { quantum: 4 }, [3, 17, 11, 20, 19], 10],
  ['spn', {}, [3, 9, 15, 20, 11], 7.6],
  ['srt', {}, [3, 15, 8, 20, 10], 7.2],
  ['hrrn', {}, [3, 9, 13, 20, 15], 8],
  ['fb', { quanta: Array(10).fill(1), stayAlone: true }, [4, 20, 16, 19, 11], 10],
  ['fb', { quanta: [1, 2, 4, 8, 16], stayAlone: true }, [4, 17, 18, 20, 14], 10.6],
];
for (const [a, o, f, tat] of table) test(`five-process set, ${a} ${JSON.stringify(o)}`, () => {
  const r = simulate(base, a, o);
  assert.deepEqual(fin(r), f); assert.equal(round2(r.avg.tat), tat);
});
test('utilization, both meanings', () => {
  const r = simulate(base, 'fcfs');
  assert.equal(r.utilization, 1); assert.equal(round2(r.ratioTat * 100), 46.51); assert.equal(r.avg.wait, 4.6);
});
test('FCFS order matters', () => {
  assert.equal(simulate(mk([['P1', 0, 24], ['P2', 0, 3], ['P3', 0, 3]]), 'fcfs').avg.wait, 17);
  assert.equal(simulate(mk([['P2', 0, 3], ['P3', 0, 3], ['P1', 0, 24]]), 'fcfs').avg.wait, 3);
});
test('SJF, all at time 0', () => {
  const r = simulate(mk([['P1', 0, 6], ['P2', 0, 8], ['P3', 0, 7], ['P4', 0, 3]]), 'spn');
  assert.equal(r.avg.wait, 7); assert.equal(r.avg.tat, 13);
});
test('SJF with arrivals', () => {
  const r = simulate(mk([['P1', 0, 1], ['P2', 1, 4], ['P3', 2, 7], ['P4', 3, 5]]), 'spn');
  assert.equal(r.avg.wait, 2.5); assert.equal(r.avg.tat, 6.75);
});
test('SRT', () => {
  const r = simulate(mk([['P1', 0, 8], ['P2', 1, 4], ['P3', 2, 9], ['P4', 3, 5]]), 'srt');
  assert.equal(r.avg.wait, 6.5); assert.equal(r.avg.tat, 13); assert.equal(r.avg.resp, 4.25);
});
test('priority', () => {
  const r = simulate(mk([['P1', 0, 10, 3], ['P2', 0, 1, 1], ['P3', 0, 2, 4], ['P4', 0, 1, 5], ['P5', 0, 5, 2]]), 'prio');
  assert.equal(round2(r.avg.wait), 8.2); assert.equal(r.avg.tat, 12);
});
test('RR q=4: averages and 7 slice boundaries', () => {
  const r = simulate(mk([['P1', 0, 24], ['P2', 0, 3], ['P3', 0, 3]]), 'rr', { quantum: 4 });
  assert.equal(round2(r.avg.wait), 5.67); assert.equal(round2(r.avg.tat), 15.67); assert.equal(round2(r.avg.resp), 3.67);
  assert.equal(r.slices.length - 1, 7);
});
test('three-queue feedback, one CPU', () => {
  const r = simulate(mk([['P1', 0, 7], ['P2', 1, 60], ['P3', 2, 20], ['P4', 3, 40]]), 'fb', { quanta: [8, 16, Infinity] });
  assert.deepEqual(fin(r), [7, 111, 59, 127]);
});
test('multilevel queue: foreground preempts background', () => {
  const r = simulate(mk([['A', 0, 5, 0, 'B'], ['B', 2, 3, 0, 'F'], ['C', 3, 2, 0, 'F']]), 'mlq', { quantum: 2 });
  assert.deepEqual(fin(r), [10, 7, 6]);
});
test('idle CPU lowers utilization', () => {
  const r = simulate(mk([['A', 0, 2], ['B', 5, 3]]), 'fcfs');
  assert.equal(r.total, 8); assert.equal(r.utilization, 5 / 8);
});
test('exponential averaging', () => assert.deepEqual(predict([6, 4, 6, 4], 10, 0.5), [10, 8, 6, 6, 5]));
test('every policy does all the work, with no overlaps', () => {
  for (let i = 0; i < 300; i++) {
    const n = 2 + (i % 5);
    const ps = Array.from({ length: n }, (_, k) => ({ id: 'P' + k, arrival: (i * 7 + k * 5) % 11, service: 1 + ((i * 3 + k * 7) % 9), priority: 1 + ((i + k * 2) % 5), group: (i + k) % 2 ? 'F' : 'B' }));
    for (const a of ['fcfs', 'rr', 'spn', 'srt', 'hrrn', 'prio', 'priop', 'fb', 'mlq']) {
      const r = simulate(ps, a, { quantum: 1 + (i % 4) });
      let t = 0; const got = {};
      for (const s of r.slices) { assert.equal(s.from, t); t = s.to; if (s.id) got[s.id] = (got[s.id] || 0) + s.to - s.from; }
      for (const p of ps) assert.equal(got[p.id], p.service);
      for (const x of r.results) assert.ok(x.wait >= 0 && x.resp >= 0 && x.start >= x.arrival);
    }
  }
});
