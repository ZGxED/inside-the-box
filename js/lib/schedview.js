// Step-by-step view of one schedule: ready queue → CPU, Gantt chart, results.
import { $, $$, esc, fmt, colorOf } from './util.js';
import { simulate, merge, ALGOS } from '../engine/scheduling.js';

export function gantt(run, upto, ids) {
  const total = run.total, now = upto ? run.steps[upto - 1].end : 0;
  const u = Math.max(total <= 40 ? 24 : 0, 820 / total), left = 46, lane = 34, top = 8;
  const h = top + ids.length * lane, W = left + total * u + 24, barY = h + 30, H = barY + 64;
  const X = (t) => left + t * u;
  const seen = run.slices.slice(0, upto);
  const tick = total <= 40 ? 1 : total <= 80 ? 5 : 10;
  let s = `<svg class="gantt" viewBox="0 0 ${W} ${H}" style="min-width:${Math.min(W, 640)}px" role="img" aria-label="Gantt chart up to time ${now}">`;
  for (let t = 0; t <= total; t += tick) s += `<path class="grid" d="M${X(t)} ${top}V${h}"/><text class="tick" x="${X(t)}" y="${h + 16}" text-anchor="middle">${t}</text>`;
  run.results.forEach((r, i) => {
    const y = top + i * lane;
    s += `<text class="who" x="${left - 14}" y="${y + 22}" text-anchor="end">${esc(r.id)}</text>`;
    if (r.arrival <= now && upto) {
      const end = Math.min(now, r.finish);
      if (end > r.arrival) s += `<rect class="wait" x="${X(r.arrival)}" y="${y + 13}" width="${(end - r.arrival) * u}" height="8"/>`;
    }
    s += `<path class="arr" d="M${X(r.arrival)} ${y + 5}v24"/>`;
  });
  seen.forEach((c, k) => {
    if (!c.id) return;
    const i = ids.indexOf(c.id);
    s += `<rect class="run ${k === upto - 1 ? 'new' : ''}" x="${X(c.from)}" y="${top + i * lane + 4}" width="${(c.to - c.from) * u}" height="26" rx="3" style="fill:${colorOf(i)}"/>`;
  });
  const m = merge(seen);
  m.forEach((c) => {
    const i = ids.indexOf(c.id), w = (c.to - c.from) * u;
    s += `<rect class="cell" x="${X(c.from)}" y="${barY}" width="${w}" height="32" style="fill:${c.id ? colorOf(i) : 'transparent'}"/>
      ${w > 15 ? `<text class="in" x="${X(c.from) + w / 2}" y="${barY + 21}" text-anchor="middle">${c.id ? esc(c.id) : w > 40 ? 'idle' : ''}</text>` : ''}
      <text class="tick" x="${X(c.to)}" y="${barY + 50}" text-anchor="middle">${c.to}</text>`;
  });
  if (m.length) s += `<text class="tick" x="${X(0)}" y="${barY + 50}" text-anchor="middle">0</text>`;
  return s + '</svg>';
}

export function resultsTable(run, algo, now = Infinity) {
  const pr = ALGOS[algo].priority, gr = ALGOS[algo].group;
  const all = now >= run.total;
  const v = (r, k) => (r.finish <= now ? r[k] : '');
  return `<div class="scroll"><table class="res"><thead><tr><th>Process</th><th>Arrival</th><th>Service</th>${pr ? '<th>Priority</th>' : ''}${gr ? '<th>Queue</th>' : ''}<th>Finish</th><th>Turnaround</th><th>Waiting</th><th>Response</th></tr></thead><tbody>
  ${run.results.map((r, i) => `<tr><th><span class="tag" style="background:${colorOf(i)}">${esc(r.id)}</span></th><td>${r.arrival}</td><td>${r.service}</td>${pr ? `<td>${r.priority}</td>` : ''}${gr ? `<td>${r.group === 'B' ? 'background' : 'foreground'}</td>` : ''}<td>${v(r, 'finish')}</td><td>${v(r, 'tat')}</td><td>${v(r, 'wait')}</td><td>${r.start < now ? r.resp : ''}</td></tr>`).join('')}
  </tbody>${all ? `<tfoot><tr><th colspan="${4 + (pr ? 1 : 0) + (gr ? 1 : 0)}">Average</th><td>${fmt(run.avg.tat)}</td><td>${fmt(run.avg.wait)}</td><td>${fmt(run.avg.resp)}</td></tr></tfoot>` : ''}</table></div>
  ${all ? `<ul class="facts">
    <li><b>CPU utilization</b> ${fmt(run.utilization * 100)}% <small>busy ${run.busy} ÷ total ${run.total}</small></li>
    <li><b>Service ÷ turnaround</b> ${fmt(run.ratioTat * 100)}% <small>${run.busy} ÷ ${run.results.reduce((s, r) => s + r.tat, 0)}, called “utilization” in some courses</small></li>
    <li><b>Throughput</b> ${fmt(run.throughput)} <small>${run.results.length} processes ÷ ${run.total}</small></li>
    <li><b>Process switches</b> ${run.switches}</li></ul>` : ''}`;
}

export function mountSched(root, cfg) {
  let run, ids, k = 0, timer = null, guess = false, tries = { right: 0, asked: 0 }, verdict = '';
  root.innerHTML = `<div class="player">
    <div class="stage"></div>
    <div class="row ctl"><button class="btn" data-a="back">Back</button><button class="btn main" data-a="next">Next</button><button class="btn" data-a="play">Play</button><button class="btn" data-a="end">Show all</button>
      <label class="check"><input type="checkbox" data-a="guess"> Let me guess who runs next</label></div>
    <div class="scroll chart" tabindex="0" aria-label="Gantt chart, scrolls sideways"></div>
    <p class="key"><span class="k-run"></span> running <span class="k-wait"></span> waiting <span class="k-arr"></span> arrives. The bottom bar is how you draw it in the exam.</p>
    <div class="table"></div></div>`;
  const P = $('.player', root), stage = $('.stage', root);
  const chip = (id, note, tag = 'span') => `<${tag} class="pchip" ${tag === 'button' ? `type="button" data-guess="${esc(id)}"` : ''} style="--c:${colorOf(ids.indexOf(id))}"><b>${esc(id)}</b>${note ? `<small>${esc(note)}</small>` : ''}</${tag}>`;
  const stop = () => { clearInterval(timer); timer = null; $('[data-a=play]', P).textContent = 'Play'; };

  function draw() {
    const n = run.steps.length, s = k ? run.steps[k - 1] : null, nx = run.steps[k];
    const asking = guess && k < n && !nx.idle && nx.ready.length > 1;
    if (asking) {
      const opts = [...nx.ready].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
      const note = (x) => { const r = run.results.find((y) => y.id === x.id); return cfg.algo === 'spn' || cfg.algo === 'fcfs' ? `arrived ${r.arrival}, needs ${r.service}` : cfg.algo === 'hrrn' ? `waited ${nx.t - r.arrival}, needs ${r.service}` : cfg.algo.startsWith('prio') ? `priority ${r.priority}` : cfg.algo === 'fb' ? `queue ${x.level}, ${x.left} left` : cfg.algo === 'mlq' ? x.key : `${x.left} left`; };
      stage.innerHTML = `<p class="when">Time ${nx.t}</p><div class="ask"><h3>Who runs next?</h3><div class="q">${opts.map((x) => chip(x.id, note(x), 'button')).join('')}</div></div><p class="why">${verdict || (s ? esc(s.after) : 'Look at who is ready, then choose.')}</p>`;
    } else if (!s) {
      const first = run.steps[0];
      stage.innerHTML = `<p class="when">Time 0</p><div class="lanes"><div class="queue"><h3>Ready queue</h3><div class="q">${first.ready.map((x) => chip(x.id, x.key)).join('') || '<em>empty</em>'}</div></div><div class="cpu-box"><h3>CPU</h3><em>free</em></div></div><p class="why">Press Next to let the scheduler choose.</p>`;
    } else {
      const wait = s.ready.filter((x) => x.id !== s.pick);
      stage.innerHTML = `<p class="when">Time ${s.t} to ${s.end}</p><div class="lanes"><div class="queue"><h3>Still in the ready queue</h3><div class="q">${wait.map((x) => chip(x.id, x.key)).join('') || '<em>empty</em>'}</div></div>
        <div class="cpu-box ${s.pick ? 'busy' : ''}"><h3>CPU</h3>${s.pick ? chip(s.pick, s.ready[0].key) : '<em>idle</em>'}</div></div>
        <p class="why">${verdict}<b>${esc(s.why)}</b> ${esc(s.after)}</p>`;
    }
    $('.chart', P).innerHTML = gantt(run, k, ids);
    $('.table', P).innerHTML = resultsTable(run, cfg.algo, k ? run.steps[k - 1].end : 0);
    $('[data-a=back]', P).disabled = k === 0;
    $('[data-a=next]', P).disabled = k >= n || asking;
    $('[data-a=play]', P).disabled = k >= n || guess;
    $('[data-a=end]', P).disabled = k >= n;
  }
  function go(d) { verdict = ''; k = Math.max(0, Math.min(run.steps.length, k + d)); draw(); if (k >= run.steps.length) stop(); }
  function set(next = {}) {
    Object.assign(cfg, next); stop();
    run = simulate(cfg.procs, cfg.algo, cfg.opts); ids = cfg.procs.map((p) => p.id);
    k = cfg.showAll ? run.steps.length : 0; verdict = ''; tries = { right: 0, asked: 0 }; draw();
  }
  P.addEventListener('click', (e) => {
    const g = e.target.closest('[data-guess]');
    if (g) {
      const st = run.steps[k], ok = g.dataset.guess === st.pick; tries.asked++; if (ok) tries.right++;
      verdict = `<span class="${ok ? 'good' : 'bad'}">${ok ? 'Right.' : `Not ${esc(g.dataset.guess)}: it is ${esc(st.pick)}.`}</span> ${esc(st.why)} ${esc(st.after)} <small>${tries.right} of ${tries.asked} right</small>`;
      k++; draw();
      if (run.steps[k]) $('[data-guess]', P)?.focus();
      else $('.why', P).innerHTML = verdict;
      return;
    }
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'next') { stop(); go(1); } else if (a === 'back') { stop(); go(-1); } else if (a === 'end') { stop(); go(1e9); }
    else if (a === 'play') { if (timer) stop(); else { $('[data-a=play]', P).textContent = 'Pause'; go(1); if (k < run.steps.length) timer = setInterval(() => go(1), 1700); else stop(); } }
  });
  $('[data-a=guess]', P).onchange = (e) => { guess = e.target.checked; stop(); verdict = ''; if (guess && k >= run.steps.length) k = 0; draw(); };
  const keys = (e) => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || !P.isConnected || !P.offsetParent) return; if (e.key === 'ArrowRight' && !$('[data-a=next]', P).disabled) { stop(); go(1); } if (e.key === 'ArrowLeft' && k) { stop(); go(-1); } };
  document.addEventListener('keydown', keys);
  set();
  return { set, destroy() { stop(); document.removeEventListener('keydown', keys); } };
}
