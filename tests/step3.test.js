import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/engine/basics.js'; import { runJobs } from '../js/engine/osrun.js'; import * as P from '../js/engine/process.js'; import { runThreads, speedup } from '../js/engine/threads.js'; import * as D from '../js/engine/disk.js'; import * as F from '../js/engine/files.js';
const eq = assert.deepEqual, near = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
test('small computer: same result however often and whenever the bell rings', () => {
  for (const bells of [[], [0], [1], [2], [3, 9], [4, 5, 6, 20], [...Array(60).keys()]]) { let s = B.boot(), n = 0; while (!s.done && n < 400) { if (bells.includes(n)) s = B.ring(s); s = B.tick(s); n++; } assert.ok(s.done); eq([s.mem[22], s.mem[23], s.stack.length], [5, 7, 0]); }
});
test('three interrupts: printer 10, line 15, disk 20', () => {
  const I = [{ id: 'Printer', at: 10, time: 10, pri: 2 }, { id: 'Network', at: 15, time: 10, pri: 5 }, { id: 'Disk', at: 20, time: 10, pri: 4 }], f = (m) => B.nest(I, m, 45).map((x) => `${x.id} ${x.from}-${x.to}`);
  eq(f('pri'), ['Program 0-10', 'Printer 10-15', 'Network 15-25', 'Disk 25-35', 'Printer 35-40', 'Program 40-45']); eq(f('seq'), ['Program 0-10', 'Printer 10-20', 'Network 20-30', 'Disk 30-40', 'Program 40-45']);
});
test('two levels of memory: 95% hits, 0.1 and 1', () => near(B.average(.95, .1, 1), .15, 1e-9));
test('one job at a time: 1 of 31 units on the CPU is 3.2%', () => { near(runJobs([{ id: 'A', bursts: [1, 30] }], 'one').use, 3.226); });
test('more jobs keep the CPU busier and lose no work', () => {
  const J = [{ id: 'A', bursts: [2, 4, 2] }, { id: 'B', bursts: [2, 4, 2] }, { id: 'C', bursts: [2, 4, 2] }], one = runJobs(J, 'one'), many = runJobs(J, 'many'), sl = runJobs(J, 'slice', 1);
  eq([one.total, one.busy, many.busy, sl.busy], [24, 12, 12, 12]); assert.ok(many.total < one.total); eq(many.total, 12);
});
test('process states: 5 and 7 state models', () => {
  eq(P.moves('blocked', 5).map((e) => e.to), ['ready']); eq(P.moves('blocked', 7).map((e) => e.to), ['ready', 'bsus']); eq(P.edge('blocked', 'running'), null); eq(P.edge('ready', 'blocked'), null);
  const a = [{ id: 1, state: 'running' }, { id: 2, state: 'ready' }]; eq(P.tryMove(a, 2, 'running').ok, false); eq(P.tryMove(a, 1, 'blocked').ok, true); eq(P.tryMove([...a, { id: 3, state: 'rsus' }], 3, 'ready', { room: 2 }).ok, false);
});
test('combined trace: A 12, B 4, C 12 instructions, slice 6, dispatcher 6', () => {
  const t = P.trace([{ id: 'A', len: 12 }, { id: 'B', len: 4 }, { id: 'C', len: 12 }], 6, 6), at = (c) => { const x = t[c - 1]; return `${x.id}${x.n}`; };
  eq([t.length, at(6), at(7), at(13), at(16), at(17), at(23), at(28), at(29), at(35), at(40), at(41), at(47), at(52)], [52, 'A5', 'Dispatcher0', 'B0', 'B3', 'Dispatcher0', 'C0', 'C5', 'Dispatcher0', 'A6', 'A11', 'Dispatcher0', 'C6', 'C11']);
});
test('threads: one blocked thread stops all in many-to-one only', () => {
  const T = [{ id: 'A', bursts: [2, 3, 1] }, { id: 'B', bursts: [3] }, { id: 'C', bursts: [2] }];
  eq(runThreads(T, { cores: 1, k: 1 }).total, 11); eq(runThreads(T, { cores: 4, k: 1 }).total, 11); eq(runThreads(T, { cores: 1 }).total, 8); eq(runThreads(T, { cores: 4 }).total, 6); assert.ok(runThreads(T, { cores: 4, k: 2 }).total <= 8);
  near(speedup(.9, 8), 4.71);
});
test('disk scheduling: start 100, nine requests', () => {
  const R = [55, 58, 39, 18, 90, 160, 150, 38, 184], f = (h) => { const r = D.seek(R, 100, h); return [r.steps.map((s) => s.to), Math.round(r.avg * 10) / 10]; };
  eq(f('fifo'), [R, 55.3]); eq(f('sstf'), [[90, 58, 55, 39, 38, 18, 150, 160, 184], 27.6]); eq(f('scan'), [[150, 160, 184, 90, 58, 55, 39, 38, 18], 27.8]); eq(f('cscan'), [[150, 160, 184, 18, 38, 39, 55, 58, 90], 35.8]);
  eq(D.seek(R, 100, 'sstf').total, 248); eq(D.seek(R, 100, 'scan', { dir: -1 }).steps.map((s) => s.to), [90, 58, 55, 39, 38, 18, 150, 160, 184]);
  eq(D.seek([98, 183, 37, 122, 14, 124, 65, 67], 53, 'fifo').total, 640); eq(D.seek([98, 183, 37, 122, 14, 124, 65, 67], 53, 'sstf').total, 236); eq(D.seek([98, 183, 37, 122, 14, 124, 65, 67], 53, 'scan', { dir: -1, edge: true }).total, 236);
});
test('disk times: 4 ms, 7500 rpm, 500 sectors per track', () => { near(D.access(4, 7500, 500, 500), 16); near(D.access(4, 7500, 500, 500) + 4 * D.access(0, 7500, 500, 500), 64); near(2500 * D.access(4, 7500, 1, 500), 20040, .1); });
test('parity brings a lost disk back', () => { const d = [5, 9, 14], p = D.xor(d); eq(D.xor([5, 14, p]), 9); eq([0, 1, 5, 6].map((l) => D.raid(l, 4, 2)), [[8, 0], [4, 1], [6, 1], [4, 2]]); });
test('I/O techniques', () => { eq([D.transfer('poll').work, D.transfer('int').stare, D.transfer('int').interrupts, D.transfer('dma').interrupts], [0, 0, 4, 1]); assert.ok(D.transfer('dma').io < D.transfer('int').io); });
test('files: three ways to store', () => {
  let w = F.wall(12); for (const [f, n] of [['A', 3], ['B', 2], ['C', 4]]) w = F.store(w, f, n, 'row').wall; w = F.erase(w, 'B'); const r = F.store(w, 'D', 4, 'row'); eq([r.ok, r.frag], [false, true]);
  const c = F.store(w, 'D', 4, 'chain'); eq(c.entry.blocks, [3, 4, 9, 10]); eq(F.reads(c.entry, 3).length, 4); const i = F.store(w, 'D', 4, 'index'); eq(F.reads(i.entry, 3), [3, 11]); eq(F.bitmap(w), '111001111000');
});
test('files: sizes, rights and paths', () => {
  eq(F.bitmapBytes(16 * 2 ** 30, 512), 4 * 2 ** 20); const n = F.inode(4096, 8); eq([n.per, n.direct, n.single, n.double, n.triple], [512, 48 * 1024, 2 ** 21, 2 ** 30, 2 ** 39]); eq([11, 12, 523, 524].map((k) => F.level(k, 512)), [0, 1, 1, 2]);
  eq(F.modeText(761), 'rwxrw---x'); const f = { owner: 'Sara', group: 'team', mode: 461 }; eq([F.can({ name: 'Sara', groups: ['team'] }, f, 'write'), F.can({ name: 'Ali', groups: ['team'] }, f, 'write'), F.can({ name: 'Mona', groups: [] }, f, 'run')], [{ cls: 'owner', ok: false }, { cls: 'group', ok: true }, { cls: 'others', ok: true }]);
  eq([F.resolve('/home/sara', 'os/notes.txt'), F.resolve('/home/sara', '../ali'), F.resolve('/home/sara', '/bin'), F.resolve('/', '..')], ['/home/sara/os/notes.txt', '/home/ali', '/bin', '/']);
});
