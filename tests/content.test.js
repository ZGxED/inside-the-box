import test from 'node:test';
import assert from 'node:assert/strict';
for (const id of ['basics', 'os', 'processes', 'threads', 'cpu', 'sync', 'deadlock', 'memory', 'vm', 'io', 'files']) test(`${id}: questions and tables are complete`, async () => {
  const d = await import(`../js/chapters/${id}-data.js`);
  for (const x of d.QUIZ) { assert.equal(x.o.length, 4, x.q); assert.equal(new Set(x.o.map((o) => o[0])).size, 4, x.q); x.o.forEach(([, why], i) => assert.equal(/^Yes\b/.test(why), i === x.a, `${x.q}: ${why}`)); }
  assert.equal(new Set(d.QUIZ.map((x) => x.q)).size, d.QUIZ.length);
  for (const [t, head, rows] of d.COMPARE) rows.forEach((r) => assert.equal(r.length, head.length, t));
  for (const [q, a, pts] of d.WRITTEN) assert.ok(q && a.length > 80 && pts.length > 1, q);
  assert.equal(new Set(d.TERMS.map((t) => t[0])).size, d.TERMS.length);
});
