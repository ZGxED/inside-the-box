import test from 'node:test';
import assert from 'node:assert/strict';
import { ALGS, SHELF, explore, raceResults, semaphore } from '../js/engine/sync.js';
import { safety, request, detect, graph, need } from '../js/engine/deadlock.js';
import * as M from '../js/engine/memory.js';
import { replace, eatTlb, eatFault, workingSet } from '../js/engine/vm.js';
const eq = assert.deepEqual, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

test('locks: what every possible order can lead to', () => {
  const r = Object.fromEntries(Object.entries(ALGS).map(([k, a]) => { const x = explore(a); return [k, [!!x.clash, !!x.stuck, !!x.blockedByRest]]; }));
  eq(r, { turn: [false, false, true], look: [true, false, false], raise: [false, true, false], polite: [false, false, false], peterson: [false, false, false], lock: [true, false, false], swap: [false, false, false], sem: [false, false, false] });
});
test('shelf: swapping the waits can lock everyone out', () => { eq(!!explore(SHELF.good).stuck, false); eq(!!explore(SHELF.good).clash, false); eq(!!explore(SHELF.bad).stuck, true); });
test('counter++ and counter-- from 5 can give 4, 5 or 6', () => eq(raceResults(), [4, 5, 6]));
test('a negative semaphore counts the sleepers', () => { const s = semaphore(1); s.wait('A'); eq(s.wait('B'), 'blocks'); s.wait('C'); eq(s.s.value, -2); eq(s.signal(), 'B'); eq(s.s.value, -1); });

const A = [[0, 1, 0], [2, 0, 0], [3, 0, 2], [2, 1, 1], [0, 0, 2]], X = [[7, 5, 3], [3, 2, 2], [9, 0, 2], [2, 2, 2], [4, 3, 3]];
test('banker, first example', () => {
  eq(need(X, A), [[7, 4, 3], [1, 2, 2], [6, 0, 0], [0, 1, 1], [4, 3, 1]]);
  const s = safety([3, 3, 2], A, X); eq(s.order, [1, 3, 0, 2, 4]); eq(s.steps.at(-1).after, [10, 5, 7]);
  const g = request([3, 3, 2], A, X, 2, [3, 0, 0]); eq(g.result, 'grant'); eq(g.check.order, [3, 1, 2, 0, 4]); eq(g.avail, [0, 3, 2]);
  eq(request([3, 3, 2], A, X, 0, [3, 2, 2]).result, 'unsafe');
});
test('banker, second example', () => {
  const a = [[3, 0, 1, 4], [2, 2, 1, 0], [3, 1, 2, 1], [0, 5, 1, 0], [4, 2, 1, 2]], x = [[5, 1, 1, 6], [3, 2, 1, 1], [3, 3, 2, 1], [4, 6, 1, 2], [6, 3, 2, 5]], v = [0, 3, 0, 1];
  eq(safety(v, a, x).order, [2, 0, 1, 3, 4]); eq(safety(v, a, x).steps.at(-1).after, [12, 13, 6, 8]);
  eq(request(v, a, x, 2, [0, 3, 0, 0]).result, 'error'); eq(request(v, a, x, 3, [1, 1, 0, 0]).result, 'wait');
});
test('detection', () => {
  const a = [[0, 1, 0], [2, 0, 0], [3, 0, 3], [2, 1, 1], [0, 0, 2]], r = [[0, 0, 0], [2, 0, 2], [0, 0, 0], [1, 0, 0], [0, 0, 2]];
  eq(detect([0, 0, 0], a, r).ok, true); r[2] = [0, 0, 1]; eq(detect([0, 0, 0], a, r).stuck, [1, 2, 3, 4]);
});
test('resource graphs', () => {
  const none = graph({ procs: 3, res: [1, 2, 1], hold: [[0, 1], [1, 0], [1, 1], [2, 2]], want: [[0, 0], [1, 2]] }); eq([none.cycle, none.stuck], [null, []]);
  const dead = graph({ procs: 3, res: [1, 2, 1], hold: [[0, 1], [1, 0], [1, 1], [2, 2]], want: [[0, 0], [1, 2], [2, 1]] }); eq([!!dead.cycle, dead.stuck], [true, [0, 1, 2]]);
  const safe = graph({ procs: 4, res: [2, 2], hold: [[1, 0], [2, 0], [0, 1], [3, 1]], want: [[0, 0], [2, 1]] }); eq([!!safe.cycle, safe.stuck], [true, []]);
});

const P = [2, 4, 6, 8, 8, 12, 16], J = [['A', 1.5], ['B', 3.5], ['C', 3], ['D', 5.2], ['E', 14]].map(([id, size]) => ({ id, size }));
test('fixed partitions', () => { const e = M.fixed(P, J, 'each'), o = M.fixed(P, J, 'one'); eq([e.waste, e.rows[2].why], [3.8, 'waits']); eq(o.waste, 8.8); });
test('dynamic partitions, with and without compaction', () => {
  let b = M.fresh(64, 8); for (const [p, s] of [['P1', 12], ['P2', 8], ['P3', 16], ['P4', 10]]) b = M.place(b, p, s).blocks;
  b = M.release(b, 'P2'); eq(M.place(b, 'P5', 14), null); eq(M.freeTotal(b), 18);
  const c = M.compact(b); eq(c.moved, 26); eq(M.place(c.blocks, 'P5', 14).at, 46);
  b = M.place(b, 'P6', 6).blocks; b = M.release(M.release(b, 'P1'), 'P6'); eq(M.holes(b).map((h) => [h.at, h.size]), [[8, 20], [54, 10]]); eq(M.place(b, 'P5', 14).at, 8);
});
test('placement', () => {
  const h = [6, 5, 16, 30, 8, 11, 20, 9]; let at = 0; const bl = h.flatMap((s, i) => { const r = [{ at, size: s, id: null }, { at: at + s, size: 1, id: 'x' + i }]; at += s + 1; return r; });
  const last = bl[10].at + 11; eq(['first', 'next', 'best', 'worst'].map((k) => M.choose(bl, 10, k, last).size), [16, 20, 11, 30]);
});
test('buddy system', () => {
  let b = M.fresh(1024), w = 0; for (const [p, s] of [['A', 70], ['B', 35], ['C', 80], ['D', 140]]) { const r = M.buddyPlace(b, p, s, 64); b = r.blocks; w += r.waste; }
  eq(w, 251); eq(b.map((x) => [x.at, x.size]), [[0, 128], [128, 64], [192, 64], [256, 128], [384, 128], [512, 256], [768, 256]]);
  for (const p of ['B', 'A', 'C', 'D']) b = M.buddyFree(b, p).blocks; eq(b, [{ at: 0, size: 1024, id: null }]);
});
test('address translation', () => {
  eq([100, 1500, 2300, 3500].map((a) => M.translatePage(a, 1024, [5, 2, 9, 4]).phys), [5220, 2524, 9468, 4524]); eq(M.translatePage(4100, 1024, [5, 2, 9, 4]).trap, 'invalid');
  const s = [[4000, 1200], [9000, 700], [2500, 400], [6000, 1500]]; eq([M.translateSeg(0, 1199, s).phys, M.translateSeg(1, 650, s).phys, M.translateSeg(2, 450, s).trap, M.translateSeg(1, 700, s).trap], [5199, 9650, 'limit', 'limit']);
});

const t = (s, n) => ['opt', 'lru', 'fifo', 'clock'].map((k) => { const r = replace(s, n, k); return [r.total, r.after]; });
test('page replacement', () => {
  eq(t([2, 3, 2, 1, 5, 2, 4, 5, 3, 2, 5, 2], 3), [[6, 3], [7, 4], [9, 6], [8, 5]]);
  eq(t([7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1], 3), [[9, 6], [12, 9], [15, 12], [14, 11]]);
  eq(t([1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], 3).map((x) => x[0]), [7, 10, 9, 9]); eq(t([1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], 4).map((x) => x[0]), [6, 8, 10, 10]);
  eq(t([1, 2, 3, 4, 2, 1, 5, 6, 2, 1, 2, 3, 7, 6, 3, 2], 4), [[7, 3], [9, 5], [12, 8], [12, 8]]);
});
test('effective access time and working set', () => { near(eatTlb(.8, 20, 100), 140); near(eatTlb(.98, 20, 100), 122); near(eatTlb(.75, 10, 80), 110); near(eatFault(1 / 2000, 200, 5e6), 2699.9); eq(workingSet([1, 2, 1, 3, 4, 4], 5, 3), [3, 4]); });
import { RUNS, play, check } from '../js/engine/machine.js';
import { CHAPTERS } from '../js/chapters.js';
test('whole machine: two runs never break a rule and cover every chapter', () => {
  const seen = new Set(); for (const id of Object.keys(RUNS)) for (const x of play(id)) { eq(check(x.state), [], x.title); if (x.ch) seen.add(x.ch); }
  eq(Object.keys(RUNS).length, 2); eq(CHAPTERS.map((c) => c.id).filter((c) => c !== 'machine' && !seen.has(c)), []);
  const end = play('two').at(-1).state; eq([end.apps, end.ram.filter(Boolean).length, end.locks], [{}, 2, { File: null, Speaker: null }]);
});
