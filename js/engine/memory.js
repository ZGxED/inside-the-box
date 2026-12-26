// Memory as a list of blocks in address order: { at, size, id } where id is null for a hole.
export const fresh = (total, os = 0) => (os ? [{ at: 0, size: os, id: 'OS' }] : []).concat({ at: os, size: total - os, id: null });
export const FITS = { first: 'First-fit', next: 'Next-fit', best: 'Best-fit', worst: 'Worst-fit' };
// `last` is the address where the previous allocation ended (only next-fit uses it).
export function choose(blocks, size, how, last = 0) {
  const ok = blocks.filter((b) => b.id === null && b.size >= size); if (!ok.length) return null;
  if (how === 'best') return ok.reduce((a, b) => (b.size < a.size ? b : a));
  if (how === 'worst') return ok.reduce((a, b) => (b.size > a.size ? b : a));
  if (how === 'next') return ok.find((b) => b.at >= last) ?? ok[0];
  return ok[0];
}
export function place(blocks, id, size, how = 'first', last = 0) {
  const h = choose(blocks, size, how, last); if (!h) return null;
  const out = blocks.flatMap((b) => (b !== h ? [b] : [{ at: h.at, size, id }, ...(h.size > size ? [{ at: h.at + size, size: h.size - size, id: null }] : [])]));
  return { blocks: out, at: h.at, end: h.at + size };
}
export function release(blocks, id) {
  const out = [];
  for (const b of blocks) { const x = b.id === id ? { ...b, id: null } : { ...b }, l = out.at(-1); if (l && l.id === null && x.id === null) l.size += x.size; else out.push(x); }
  return out;
}
export function compact(blocks) {
  let at = 0, moved = 0; const out = [];
  for (const b of blocks) if (b.id !== null) { if (b.at !== at) moved += b.size; out.push({ ...b, at }); at += b.size; }
  const total = blocks.at(-1).at + blocks.at(-1).size; if (at < total) out.push({ at, size: total - at, id: null });
  return { blocks: out, moved };
}
export const holes = (blocks) => blocks.filter((b) => b.id === null);
export const freeTotal = (blocks) => holes(blocks).reduce((a, b) => a + b.size, 0);
export const biggest = (blocks) => Math.max(0, ...holes(blocks).map((b) => b.size));

// Fixed partitions. queues: 'each' = one queue per partition, 'one' = a single queue.
export function fixed(parts, jobs, queues) {
  const used = parts.map(() => null);
  const rows = jobs.map((j) => {
    const fit = parts.map((s, i) => i).filter((i) => parts[i] >= j.size).sort((a, b) => parts[a] - parts[b] || a - b);
    if (!fit.length) return { ...j, part: null, why: 'too big' };
    const want = queues === 'each' ? fit.filter((i) => parts[i] === parts[fit[0]]) : fit, i = want.find((k) => used[k] === null);
    if (i === undefined) return { ...j, part: null, why: 'waits' };
    used[i] = j.id; return { ...j, part: i, waste: Math.round((parts[i] - j.size) * 100) / 100 };
  });
  return { used, rows, waste: Math.round(rows.reduce((a, r) => a + (r.waste ?? 0), 0) * 100) / 100 };
}

export const roundUp = (n, min = 1) => { let k = min; while (k < n) k *= 2; return k; };
export function buddyPlace(blocks, id, size, min) {
  const want = roundUp(size, min), h = blocks.filter((b) => b.id === null && b.size >= want).reduce((a, b) => (!a || b.size < a.size ? b : a), null);
  if (!h) return null;
  let s = h.size; const rest = [], splits = [];
  while (s > want) { splits.push([h.at, s]); s /= 2; rest.unshift({ at: h.at + s, size: s, id: null }); }
  return { blocks: blocks.flatMap((b) => (b === h ? [{ at: h.at, size: want, id, asked: size }, ...rest] : [b])), at: h.at, size: want, waste: want - size, splits };
}
export function buddyFree(blocks, id) {
  let list = blocks.map((b) => (b.id === id ? { at: b.at, size: b.size, id: null } : b)), cur = list[blocks.findIndex((b) => b.id === id)]; const merges = [];
  for (;;) {
    const mate = list.find((b) => b.at === (cur.at ^ cur.size) && b.size === cur.size && b.id === null); if (!mate) break;
    const m = { at: Math.min(cur.at, mate.at), size: cur.size * 2, id: null }; merges.push([cur.size, m.at]);
    list = list.filter((b) => b !== mate).map((b) => (b === cur ? m : b)); cur = m;
  }
  return { blocks: list.sort((a, b) => a.at - b.at), merges };
}
export const pageOf = (addr, size) => ({ page: Math.floor(addr / size), offset: addr % size });
export function translatePage(addr, size, table) { const { page, offset } = pageOf(addr, size), frame = table[page]; return frame === undefined ? { page, offset, trap: 'invalid' } : frame === null ? { page, offset, trap: 'fault' } : { page, offset, frame, phys: frame * size + offset }; }
export function translateSeg(seg, off, table) { const r = table[seg]; if (!r) return { trap: 'invalid' }; return off < r[1] ? { base: r[0], limit: r[1], phys: r[0] + off } : { base: r[0], limit: r[1], trap: 'limit' }; }
