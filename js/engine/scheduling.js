// CPU scheduling simulator. Pure functions, no DOM, so tests can run it in Node.
//
// simulate(procs, algo, opts) → { slices, steps, results, avg, total, busy }
//   procs: [{ id, arrival, service, priority?, group? }]
//   steps: one entry per decision, with the ready queue the scheduler saw and why it chose.

export const ALGOS = {
  fcfs: { name: 'First come, first served', short: 'FCFS', preemptive: false },
  rr:   { name: 'Round robin', short: 'RR', preemptive: true, quantum: true },
  spn:  { name: 'Shortest process next (SJF)', short: 'SPN / SJF', preemptive: false },
  srt:  { name: 'Shortest remaining time', short: 'SRT', preemptive: true },
  hrrn: { name: 'Highest response ratio next', short: 'HRRN', preemptive: false },
  prio: { name: 'Priority, non-preemptive', short: 'Priority', preemptive: false, priority: true },
  priop:{ name: 'Priority, preemptive', short: 'Priority (preemptive)', preemptive: true, priority: true },
  fb:   { name: 'Multilevel feedback queue', short: 'Feedback', preemptive: true, levels: true },
  mlq:  { name: 'Multilevel queue', short: 'Multilevel queue', preemptive: true, quantum: true, group: true },
};

export const round2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const units = (n) => `${n} unit${n === 1 ? '' : 's'}`;

export function simulate(procs, algo, opts = {}) {
  const quantum = opts.quantum ?? 1;
  const lowFirst = opts.lowFirst ?? true;            // 1 is more important than 5
  const quanta = opts.quanta ?? [1, 2, 4];           // feedback: one per queue, Infinity = FCFS
  const stayAlone = opts.stayAlone ?? false;         // feedback: only move down if someone else is ready
  const P = procs.map((p, order) => ({
    ...p, order, left: p.service, level: 0, joined: 0, start: null, finish: null, used: 0,
  }));
  const pending = [...P].sort((a, b) => a.arrival - b.arrival || a.order - b.order);
  let ready = [];
  const slices = [];
  const steps = [];
  let t = 0, seq = 0, running = null, done = 0;

  const join = (p) => { p.joined = seq++; ready.push(p); };
  const admit = (now) => { while (pending.length && pending[0].arrival <= now) join(pending.shift()); };
  const byJoin = (a, b) => a.joined - b.joined;
  const prioCmp = (a, b) => (lowFirst ? a.priority - b.priority : b.priority - a.priority);
  const ratio = (p) => (t - p.arrival + p.service) / p.service;
  const isFront = (p) => (p.group ?? 'F') === 'F';

  // Order the ready list the way the policy sees it. The first one runs next.
  function rank() {
    const r = [...ready];
    switch (algo) {
      case 'spn': return r.sort((a, b) => a.service - b.service || byJoin(a, b));
      case 'srt': return r.sort((a, b) => a.left - b.left || byJoin(a, b));
      case 'hrrn': return r.sort((a, b) => (Math.abs(ratio(b) - ratio(a)) > 1e-9 ? ratio(b) - ratio(a) : byJoin(a, b)));
      case 'prio': case 'priop': return r.sort((a, b) => prioCmp(a, b) || byJoin(a, b));
      case 'fb': return r.sort((a, b) => a.level - b.level || byJoin(a, b));
      case 'mlq': return r.sort((a, b) => isFront(b) - isFront(a) || byJoin(a, b));
      default: return r.sort(byJoin);
    }
  }
  function key(p) {
    switch (algo) {
      case 'spn': return `needs ${p.service}`;
      case 'srt': return `${p.left} left`;
      case 'hrrn': return `R = ${round2(ratio(p))}`;
      case 'prio': case 'priop': return `priority ${p.priority}`;
      case 'fb': return `queue ${p.level}`;
      case 'mlq': return isFront(p) ? 'foreground' : 'background';
      default: return `${p.left} left`;
    }
  }
  function why(p, others) {
    if (!others.length) return `${p.id} is the only process that is ready, so it runs.`;
    switch (algo) {
      case 'fcfs': return `${p.id} has been waiting in the queue the longest, so it goes first.`;
      case 'rr': return `${p.id} is at the front of the queue.`;
      case 'spn': return `${p.id} needs the least CPU time (${p.service}).`;
      case 'srt': return `${p.id} has the least time left (${p.left}).`;
      case 'hrrn': return `${p.id} has the highest ratio: (${t - p.arrival} waited + ${p.service}) ÷ ${p.service} = ${round2(ratio(p))}.`;
      case 'prio': case 'priop': return `${p.id} has the most important priority (${p.priority}).`;
      case 'fb': return `${p.id} is first in queue ${p.level}, the highest queue that is not empty.`;
      case 'mlq': return isFront(p) ? `${p.id} is first in the foreground queue, which is always served first.` : `The foreground queue is empty, so the background queue gets the CPU.`;
      default: return '';
    }
  }
  const quantumOf = (p) => {
    if (algo === 'rr') return quantum;
    if (algo === 'fb') return quanta[Math.min(p.level, quanta.length - 1)];
    if (algo === 'mlq') return isFront(p) ? quantum : Infinity;
    return Infinity;
  };
  const beats = (a, b) => {                            // should ready `a` take the CPU from running `b`?
    if (algo === 'srt') return a.left < b.left;
    if (algo === 'priop') return prioCmp(a, b) < 0;
    if (algo === 'mlq') return isFront(a) && !isFront(b);
    return false;
  };

  admit(0);
  let guard = 0;
  while (done < P.length && guard++ < 20000) {
    if (!ready.length) {                               // nobody is ready: the CPU sits idle
      const next = pending[0].arrival;
      steps.push({ t, end: next, idle: true, ready: [], pick: null, why: `Nobody is ready. The CPU is idle until ${next}.`, after: '' });
      slices.push({ id: null, from: t, to: next });
      t = next; admit(t); continue;
    }
    const order = rank();
    const p = order[0];
    const snapshot = order.map((x) => ({ id: x.id, key: key(x), level: x.level, group: x.group, left: x.left }));
    const reason = why(p, order.slice(1));
    ready = ready.filter((x) => x !== p);
    running = p;
    if (p.start === null) p.start = t;
    const from = t;
    const level = p.level;
    const q = quantumOf(p);
    let after = '';
    for (;;) {
      t += 1; p.left -= 1; p.used += 1;
      admit(t);
      if (p.left === 0) { p.finish = t; p.used = 0; done++; after = `${p.id} finishes at ${t}.`; break; }
      if (p.used >= q) {
        p.used = 0;
        if (algo === 'fb') {
          const alone = !ready.length;
          if (alone && stayAlone) after = `The quantum ends, but nobody else is ready, so ${p.id} stays in queue ${p.level}.`;
          else if (p.level < quanta.length - 1) { p.level += 1; after = `${p.id} used its whole quantum (${units(q)}), so it moves down to queue ${p.level}.`; }
          else after = `${p.id} used its quantum and goes to the back of queue ${p.level}, the lowest one.`;
        } else after = `The quantum ends. ${p.id} goes to the back of the queue with ${p.left} left.`;
        join(p); break;
      }
      const rival = ready.find((x) => beats(x, p));
      if (rival) {
        const top = rank()[0];
        p.used = 0;
        after = algo === 'srt' ? `${top.id} is ready and needs only ${top.left}, less than the ${p.left} that ${p.id} has left. ${p.id} is preempted.`
          : `${top.id} is more important, so ${p.id} is preempted with ${p.left} left.`;
        join(p); break;
      }
    }
    slices.push({ id: p.id, from, to: t, level });
    steps.push({ t: from, end: t, ready: snapshot, pick: p.id, level, why: reason, after });
  }

  const results = P.map((p) => ({
    id: p.id, arrival: p.arrival, service: p.service, priority: p.priority, group: p.group,
    start: p.start, finish: p.finish,
    tat: p.finish - p.arrival, wait: p.finish - p.arrival - p.service, resp: p.start - p.arrival,
    norm: (p.finish - p.arrival) / p.service,
  }));
  const mean = (k) => results.reduce((s, r) => s + r[k], 0) / results.length;
  const busy = P.reduce((s, p) => s + p.service, 0);
  return {
    slices, steps, results, total: t, busy,
    avg: { tat: mean('tat'), wait: mean('wait'), resp: mean('resp'), norm: mean('norm') },
    utilization: busy / t, throughput: P.length / t,
    ratioTat: busy / results.reduce((s, r) => s + r.tat, 0),
    switches: switches(slices),
  };
}

// Times the CPU changes from one process to a different one.
export function switches(slices) {
  let n = 0, last = null;
  for (const s of slices) { if (s.id && last && s.id !== last) n++; if (s.id) last = s.id; }
  return n;
}

// Neighbouring slices of the same process drawn as one bar.
export function merge(slices) {
  const out = [];
  for (const s of slices) {
    const l = out[out.length - 1];
    if (l && l.id === s.id && l.to === s.from) l.to = s.to; else out.push({ ...s });
  }
  return out;
}

// Exponential averaging: S(n+1) = α·T(n) + (1 − α)·S(n)
export function predict(bursts, first, alpha) {
  const s = [first];
  for (const b of bursts) s.push(alpha * b + (1 - alpha) * s[s.length - 1]);
  return s;
}
