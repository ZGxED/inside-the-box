import test from 'node:test';
import assert from 'node:assert/strict';
import { CASES } from '../js/fix-data.js';
import { SHORT } from '../js/short.js';
import { CHAPTERS, PARTS, byId } from '../js/chapters.js';
test('broken PCs are complete, and every chapter has one', () => {
  assert.equal(new Set(CASES.map((c) => c.id)).size, CASES.length);
  for (const c of CASES) { assert.ok(PARTS[c.part] && c.look[c.part] && c.hint && c.exam, c.id); [...Object.keys(c.look), ...c.dead].forEach((p) => assert.ok(PARTS[p], `${c.id} ${p}`)); assert.equal(new Set(c.ways.map((w) => w[0])).size, 4); assert.ok(byId(c.go[0].split('/')[0]), c.id); [...c.now, ...c.fixed].forEach((n) => assert.ok(n >= 0 && n <= 100)); assert.ok(Object.keys(c.look).length >= 4, c.id); }
  for (const ch of CHAPTERS) if (ch.id !== 'machine') { assert.ok(CASES.some((c) => c.go[0].startsWith(`${ch.id}/`)), ch.id); assert.ok(SHORT[ch.id]?.must.length >= 4, ch.id); }
});
