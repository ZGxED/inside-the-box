export const DISK = { fifo: 'FIFO', sstf: 'SSTF', scan: 'SCAN', cscan: 'C-SCAN' };
// edge = true: the arm goes on to the last track before it turns (some courses draw it this way)
export function seek(reqs, start, how, { dir = 1, max = 199, edge = false } = {}) {
  const up = reqs.filter((r) => r >= start).sort((a, b) => a - b), down = reqs.filter((r) => r < start).sort((a, b) => b - a); let path;
  if (how === 'fifo') path = [...reqs];
  else if (how === 'sstf') { const left = [...reqs]; let at = start; path = []; while (left.length) { let b = 0; left.forEach((r, i) => { if (Math.abs(r - at) < Math.abs(left[b] - at)) b = i; }); at = left[b]; path.push(at); left.splice(b, 1); } }
  else {
    const [a, b] = dir > 0 ? [up, down] : [[...down], [...up]]; if (dir < 0) { const eq = b.filter((r) => r === start); eq.forEach((r) => { a.unshift(r); b.splice(b.indexOf(r), 1); }); }
    const end = dir > 0 ? max : 0, other = dir > 0 ? 0 : max;
    if (how === 'scan') path = [...a, ...(edge && b.length && a.at(-1) !== end ? [{ turn: end }] : []), ...b];
    else path = [...a, ...(edge && b.length ? [{ turn: end }, { turn: other }] : []), ...[...b].reverse()];
  }
  let at = start; const steps = path.map((p) => { const to = p.turn ?? p, d = Math.abs(to - at); at = to; return { to, d, turn: p.turn !== undefined }; }), total = steps.reduce((x, s) => x + s.d, 0);
  return { steps, total, avg: total / reqs.length };
}
// milliseconds. rpm, sectors per track
export const rotation = (rpm) => 60000 / rpm;
export const access = (ts, rpm, sectors, per) => ts + rotation(rpm) / 2 + rotation(rpm) * (sectors / per);
export const buffer = (how, T, C, M) => (how === 'none' ? T + C : how === 'single' ? Math.max(T, C) + M : Math.max(C + M, T));
// disks n of size s; usable space and how many may fail for sure
export const raid = (level, n, s) => ({ 0: [n * s, 0], 1: [(n / 2) * s, 1], 3: [(n - 1) * s, 1], 4: [(n - 1) * s, 1], 5: [(n - 1) * s, 1], 6: [(n - 2) * s, 2] }[level]);
export const xor = (a) => a.reduce((x, y) => x ^ y, 0);
// Moving `n` words: what the CPU and the device do. Each word takes `d` on the device.
export function transfer(how, n = 4, d = 3) {
  const cpu = [], dev = []; const add = (a, k, len) => { const f = a.at(-1)?.to ?? 0; if (len) a.push({ id: k, from: f, to: f + len }); };
  if (how === 'dma') { add(cpu, 'io', 1); add(cpu, 'work', n * d); add(cpu, 'io', 1); add(dev, '', 1); add(dev, 'busy', n * d); add(dev, '', 1); }
  else for (let i = 0; i < n; i++) { add(cpu, 'io', 1); add(cpu, how === 'poll' ? 'stare' : 'work', d); add(cpu, 'io', 1); add(dev, '', 1); add(dev, 'busy', d); add(dev, '', 1); }
  const sum = (k) => cpu.filter((x) => x.id === k).reduce((a, x) => a + x.to - x.from, 0);
  return { cpu, dev, total: cpu.at(-1).to, work: sum('work'), stare: sum('stare'), io: sum('io'), interrupts: how === 'poll' ? 0 : how === 'dma' ? 1 : n };
}
