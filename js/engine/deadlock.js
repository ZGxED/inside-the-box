const le = (a, b) => a.every((x, i) => x <= b[i]);
const add = (a, b) => a.map((x, i) => x + b[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
export const need = (max, alloc) => max.map((r, i) => sub(r, alloc[i]));

// Safety check and detection are the same walk. Only the "want" table differs:
// what a process may still need, or what it is asking for right now.
// After every choice the search starts again from the first process.
export function walk(avail, alloc, want, { skipEmpty = false } = {}) {
  const n = alloc.length, done = alloc.map((r) => skipEmpty && r.every((x) => x === 0)), steps = []; let work = [...avail];
  for (;;) {
    let pick = -1; const tried = [];
    for (let i = 0; i < n; i++) { if (done[i]) continue; if (le(want[i], work)) { pick = i; break; } tried.push(i); }
    if (pick < 0) { steps.push({ pick: null, tried, work }); break; }
    const after = add(work, alloc[pick]); steps.push({ pick, tried, work, after }); done[pick] = true; work = after;
    if (done.every(Boolean)) break;
  }
  return { ok: done.every(Boolean), order: steps.filter((s) => s.pick !== null).map((s) => s.pick), stuck: done.map((d, i) => (d ? -1 : i)).filter((i) => i >= 0), steps };
}
export const safety = (avail, alloc, max) => walk(avail, alloc, need(max, alloc));
export const detect = (avail, alloc, request) => walk(avail, alloc, request, { skipEmpty: true });
export function request(avail, alloc, max, p, req) {
  const nd = need(max, alloc);
  if (!le(req, nd[p])) return { result: 'error' };
  if (!le(req, avail)) return { result: 'wait' };
  const a2 = sub(avail, req), al2 = alloc.map((r, i) => (i === p ? add(r, req) : r)), check = safety(a2, al2, max);
  return { result: check.ok ? 'grant' : 'unsafe', avail: a2, alloc: al2, check };
}

// Resource graph: g = { procs: n, res: [instances...], hold: [[p, r]...], want: [[p, r]...] }
export function graph(g) {
  const adj = {}, link = (a, b) => (adj[a] ??= []).push(b);
  g.want.forEach(([p, r]) => link('P' + p, 'R' + r)); g.hold.forEach(([p, r]) => link('R' + r, 'P' + p));
  let cycle = null; const color = {}, path = [];
  const dfs = (u) => { color[u] = 1; path.push(u); for (const w of adj[u] ?? []) { if (cycle) return; if (color[w] === 1) { cycle = path.slice(path.indexOf(w)); return; } if (!color[w]) dfs(w); } path.pop(); color[u] = 2; };
  Object.keys(adj).forEach((u) => { if (!color[u] && !cycle) { path.length = 0; dfs(u); } });
  const count = (list, p) => g.res.map((_, r) => list.filter((e) => e[0] === p && e[1] === r).length);
  const ps = [...Array(g.procs).keys()], alloc = ps.map((p) => count(g.hold, p)), want = ps.map((p) => count(g.want, p));
  const free = g.res.map((n, r) => n - g.hold.filter((e) => e[1] === r).length);
  return { cycle, free, stuck: walk(free, alloc, want).stuck };
}
