export const HOW = { row: 'Contiguous', chain: 'Chained', index: 'Indexed' };
// wall: array of null | {file, n} ; n = block number in the file, or 'i' for an index block
export const wall = (n = 35) => Array(n).fill(null);
export function store(w, file, len, how, order) {
  w = [...w]; const free = w.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0), need = len + (how === 'index' ? 1 : 0);
  if (free.length < need) return { ok: false, why: `Only ${free.length} lockers are free, but ${need} are needed.` };
  let at;
  if (how === 'row') { at = null; for (let i = 0; i + len <= w.length; i++) if (w.slice(i, i + len).every((x) => !x)) { at = [...Array(len).keys()].map((k) => i + k); break; } if (!at) return { ok: false, frag: true, why: `${free.length} lockers are free, but no ${len} of them are side by side. This is external fragmentation.` }; }
  else { const f = order ? order.filter((i) => !w[i]) : free; at = f.slice(0, need); }
  const idx = how === 'index' ? at.shift() : null; at.forEach((b, n) => { w[b] = { file, n }; }); if (idx !== null) w[idx] = { file, n: 'i' };
  return { ok: true, wall: w, entry: { file, how, len, blocks: at, index: idx } };
}
export const erase = (w, file) => w.map((x) => (x?.file === file ? null : x));
// disk reads needed to get block k (0-based); the directory entry is already in memory
export const reads = (e, k) => (e.how === 'row' ? [e.blocks[k]] : e.how === 'chain' ? e.blocks.slice(0, k + 1) : [e.index, e.blocks[k]]);
export const bitmap = (w) => w.map((x) => (x ? 1 : 0)).join('');
export const bitmapBytes = (disk, block) => disk / (8 * block);
export const rwx = (n) => `${n & 4 ? 'r' : '-'}${n & 2 ? 'w' : '-'}${n & 1 ? 'x' : '-'}`;
export const modeText = (oct) => [...String(oct)].map((d) => rwx(+d)).join('');
// The first class that matches decides. The others are not looked at.
export function can(who, f, op) { const c = who.name === f.owner ? 0 : who.groups.includes(f.group) ? 1 : 2, bit = { read: 4, write: 2, run: 1 }[op]; return { cls: ['owner', 'group', 'others'][c], ok: !!(+String(f.mode)[c] & bit) }; }
export function resolve(cwd, path) { const out = path.startsWith('/') ? [] : cwd.split('/').filter(Boolean); for (const p of path.split('/')) { if (!p || p === '.') continue; if (p === '..') out.pop(); else out.push(p); } return '/' + out.join('/'); }
// biggest file: d direct pointers and one single, one double, one triple pointer block
export function inode(block, ptr, direct = 12) { const p = block / ptr; return { per: p, direct: direct * block, single: p * block, double: p * p * block, triple: p ** 3 * block }; }
export const level = (k, p, direct = 12) => (k < direct ? 0 : k < direct + p ? 1 : k < direct + p + p * p ? 2 : 3);
export const blocking = (block, rec) => ({ per: Math.floor(block / rec), waste: block % rec });
