export const STATES = { new: 'New', ready: 'Ready', running: 'Running', blocked: 'Blocked', rsus: 'Ready/Suspend', bsus: 'Blocked/Suspend', exit: 'Exit' };
export const EDGES = [
  ['new', 'ready', 'Admit', 'The system accepts the process and gives it memory.'], ['new', 'rsus', 'Admit', 'It is accepted, but there is no room in RAM yet.'],
  ['ready', 'running', 'Dispatch', 'The CPU is free, and the scheduler picks this process.'], ['running', 'ready', 'Timeout', 'Its time slice is over, or a more important process arrived.'],
  ['running', 'blocked', 'Event wait', 'It asked for something, such as a disk read, and cannot go on without it.'], ['blocked', 'ready', 'Event occurs', 'What it waited for is there. It still has to wait for the CPU.'],
  ['running', 'exit', 'Release', 'It has finished, or it was stopped because of an error.'],
  ['ready', 'rsus', 'Suspend', 'RAM is needed. The process is moved to the disk.'], ['rsus', 'ready', 'Activate', 'There is room again, so it comes back to RAM.'],
  ['blocked', 'bsus', 'Suspend', 'It waits anyway, so it can wait on the disk.'], ['bsus', 'blocked', 'Activate', 'It comes back to RAM, although it is still waiting.'],
  ['bsus', 'rsus', 'Event occurs', 'What it waited for is there, but the process is still on the disk.'],
].map(([from, to, name, why]) => ({ from, to, name, why }));
export const inModel = (e, m) => m === 7 || !/sus/.test(e.from + e.to);
export const moves = (state, m = 7) => EDGES.filter((e) => e.from === state && inModel(e, m));
export const edge = (a, b, m = 7) => EDGES.find((e) => e.from === a && e.to === b && inModel(e, m)) ?? null;
const RAM = ['ready', 'running', 'blocked'];
// Rules of the whole hospital: one doctor, and only `room` patients fit inside.
export function tryMove(all, id, to, { model = 7, room = 4 } = {}) {
  const p = all.find((x) => x.id === id), e = edge(p.state, to, model);
  if (!e) return { ok: false, why: `${STATES[p.state]} to ${STATES[to]} is not possible.` };
  if (to === 'running' && all.some((x) => x.state === 'running')) return { ok: false, why: 'Another process is running. There is only one CPU.' };
  if (RAM.includes(to) && !RAM.includes(p.state) && all.filter((x) => RAM.includes(x.state)).length >= room) return { ok: false, why: `RAM is full. Only ${room} processes fit.${model === 7 ? ' Suspend one first.' : ''}` };
  return { ok: true, why: e.why, name: e.name, all: all.map((x) => (x.id === id ? { ...x, state: to } : x)) };
}
// The combined trace: which instruction runs in each cycle, with a dispatcher between processes
export function trace(procs, slice, disp) {
  const P = procs.map((p) => ({ ...p, done: 0 })), out = [], q = [...P]; let last = null;
  while (q.length && out.length < 400) {
    const p = q.shift(); if (last) for (let i = 0; i < disp; i++) out.push({ id: 'Dispatcher', n: i });
    let n = 0; while (n < slice && p.done < p.len) { out.push({ id: p.id, n: p.done++ }); n++; }
    last = p; if (p.done < p.len) q.push(p);
  }
  return out.map((x, i) => ({ ...x, cycle: i + 1 }));
}
export const forks = (n) => 2 ** n;
