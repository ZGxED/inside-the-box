export const POL = { opt: 'OPT', lru: 'LRU', fifo: 'FIFO', clock: 'Clock' };
// One entry per reference: what happened and what the frames look like afterwards.
export function replace(refs, frames, how) {
  const f = Array(frames).fill(null); let hand = 0, filled = 0; const steps = [];
  refs.forEach((page, t) => {
    const i = f.findIndex((x) => x && x.page === page); let out = null, slot = i, passed = [], fill = false; const before = f.map((x) => x && { ...x });
    if (i >= 0) { f[i].last = t; f[i].use = 1; } else {
      if (filled < frames) { slot = f.indexOf(null); filled++; fill = true; if (how === 'clock') hand = (slot + 1) % frames; }
      else {
        if (how === 'opt') { const nx = (x) => { const k = refs.indexOf(x.page, t + 1); return k < 0 ? Infinity : k; }; slot = 0; f.forEach((x, k) => { if (nx(x) > nx(f[slot])) slot = k; }); }
        if (how === 'lru') slot = f.reduce((a, x, k) => (x.last < f[a].last ? k : a), 0);
        if (how === 'fifo') slot = f.reduce((a, x, k) => (x.in < f[a].in ? k : a), 0);
        if (how === 'clock') { while (f[hand].use) { f[hand].use = 0; passed.push(f[hand].page); hand = (hand + 1) % frames; } slot = hand; hand = (hand + 1) % frames; }
        out = f[slot].page;
      }
      f[slot] = { page, in: t, last: t, use: 1 };
    }
    steps.push({ page, hit: i >= 0, fill, out, slot, passed, hand, before, frames: f.map((x) => x && { ...x }) });
  });
  const total = steps.filter((s) => !s.hit).length;
  return { steps, total, after: steps.filter((s) => !s.hit && !s.fill).length, hits: refs.length - total };
}
export const eatTlb = (h, tlb, mem) => h * (tlb + mem) + (1 - h) * (tlb + 2 * mem);
export const eatFault = (p, mem, service) => (1 - p) * mem + p * service;
export const workingSet = (refs, t, delta) => [...new Set(refs.slice(Math.max(0, t - delta + 1), t + 1))].sort((a, b) => a - b);
export const bits = (n) => Math.ceil(Math.log2(n));
