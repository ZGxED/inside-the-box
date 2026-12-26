import { $, $$, choices, onChoice, colorOf, load, save } from './lib/util.js';
import { CHAPTERS, byId } from './chapters.js';
import { mountSteps } from './lib/steps.js';
import { RUNS, play } from './engine/machine.js';
const COL = { Notes: colorOf(0), Music: colorOf(1), OS: '#EAF4F3' }, dot = (a, t = a) => `<span class="pchip" style="--c:${COL[a]}">${t}</span>`;
const names = (o) => Object.keys(o);

const NOW = {
  screen: (s) => (names(s.apps).length ? names(s.apps).map((a) => `${a} is ${s.apps[a].state.toLowerCase()}${s.apps[a].why ? ` and ${s.apps[a].why}` : ''}.`).join(' ') : 'No app is open.'),
  cpu: (s) => (s.cpu.who === null ? 'The CPU is idle. Nobody is ready to run.' : s.cpu.who === 'OS' ? 'The CPU runs the operating system in kernel mode, where everything is allowed.' : `The CPU runs ${s.cpu.who} in user mode. ${s.ready.length ? `${s.ready.join(', ')} waits in the ready queue.` : 'Nobody else is waiting for it.'}`),
  ram: (s) => { const free = s.ram.filter((f) => !f).length; return `Each box is one frame. ${names(s.apps).map((a) => `${a} has ${s.ram.filter((f) => f?.app === a).length} pages here.`).join(' ')} ${free} of 8 frames ${free === 1 ? 'is' : 'are'} free.`; },
  disk: (s) => (s.disk ? `The drive is busy: ${s.disk.toLowerCase()}.` : 'The drive is quiet. Every program and file still lives here.'),
  ports: (s) => (s.bell ? `${s.bell} is ringing for the CPU.` : 'Nothing is calling right now.'),
  board: (s) => `The operating system keeps a record card for each process. There ${names(s.apps).length === 1 ? 'is 1' : `are ${names(s.apps).length}`} now.`,
};
function pc(x) {
  const s = x.state, apps = names(s.apps), dead = apps.length > 1 && apps.every((a) => s.apps[a].state === 'Blocked') && !s.disk;
  const box = (k, t, html) => `<button type="button" class="mpart m-${k} ${x.part === k ? 'hot' : ''}" data-m="${k}"><span class="mname">${t}</span>${html}</button>`;
  return `<div class="machine">
    ${box('screen', 'Monitor', `<span class="mscreen">${apps.map((a) => `<span class="mwin ${s.apps[a].state === 'New' ? 'faint' : ''}" style="--c:${COL[a]}"><b>${a}</b><span>${dead ? 'Not responding' : s.apps[a].threads > 1 ? `${s.apps[a].threads} threads` : '1 thread'}</span></span>`).join('') || '<span class="mempty">Desktop</span>'}</span>`)}
    ${box('cpu', 'CPU', `<span class="mchip" style="--c:${s.cpu.who ? COL[s.cpu.who] : '#8FA6A9'}"><b>${s.cpu.who === 'OS' ? 'Operating system' : s.cpu.who ?? 'Idle'}</b><span>${s.cpu.mode === 'idle' ? 'nothing to run' : `${s.cpu.mode} mode`}</span></span>`)}
    ${box('ram', 'RAM', `<span class="mram">${s.ram.map((f) => `<span class="${f ? '' : 'free'}" style="${f ? `--c:${COL[f.app]}` : ''}">${f ? `${f.app === 'OS' ? 'OS' : f.app[0]}${f.app === 'OS' ? '' : f.page}` : ''}</span>`).join('')}</span>`)}
    ${box('disk', 'Drive', `<span class="mdisk ${s.disk ? 'spin' : ''}"><svg viewBox="0 0 60 60" aria-hidden="true"><circle class="platter" cx="30" cy="30" r="26"/><circle class="track" cx="30" cy="30" r="17"/><path d="M30 6v10" stroke="#5F777A" stroke-width="3"/><circle class="hub" cx="30" cy="30" r="6"/></svg><span>${s.disk ?? 'Quiet'}</span></span>`)}
    ${box('ports', 'Ports', `<span>${s.bell ? `${s.bell}: ding!` : 'Quiet'}</span>`)}
    ${box('board', 'Record cards', `<span class="mcards">${apps.map((a) => `<span style="--c:${COL[a]}"><b>${a}</b> ${s.apps[a].state}</span>`).join('') || 'None'}</span>`)}</div>
    <div class="mqueues"><div><h4>Ready queue</h4><div class="q">${s.ready.map((a) => dot(a)).join('') || '<span class="mut">Empty</span>'}</div></div><div><h4>Blocked</h4><div class="q">${apps.filter((a) => s.apps[a].state === 'Blocked').map((a) => dot(a, `${a}<small>${s.apps[a].why}</small>`)).join('') || '<span class="mut">Nobody</span>'}</div></div><div><h4>Locks</h4><div class="q">${names(s.locks).map((k) => `<span>${k}: ${s.locks[k] ? dot(s.locks[k]) : '<span class="mut">free</span>'}</span>`).join('')}</div></div></div>`;
}
export function render(main, ch, tab) {
  const cur = RUNS[tab] ? tab : 'one'; let stop;
  main.innerHTML = `<div class="wrap chapter"><a class="back" href="#/">Back to the PC</a><h1>${ch.title}</h1><p class="lead">${ch.blurb}</p><div class="body solo">${choices(Object.entries(RUNS).map(([k, r]) => [k, r.name]), cur, 'Run')}<div class="run"></div><h3>Where you have been</h3><p class="mut">Each step belongs to a chapter. After both runs, all of them are lit.</p><ul class="trail"></ul></div></div>`;
  const seen = new Set(load('machine', []));
  const trail = (now) => { $('.trail', main).innerHTML = CHAPTERS.filter((c) => c.id !== 'machine').map((c) => `<li class="${seen.has(c.id) ? 'lit' : ''} ${now === c.id ? 'now' : ''}">${c.module ? `<a href="#/${c.id}">${c.title}</a>` : c.title}</li>`).join(''); };
  function show(id) {
    stop?.(); const st = play(id), other = Object.keys(RUNS).find((k) => k !== id);
    stop = mountSteps($('.run', main), st.length, (el, i) => {
      const x = st[i], c = x.ch && byId(x.ch); if (x.ch) seen.add(x.ch); save('machine', [...seen]); trail(x.ch);
      const focus = document.activeElement?.dataset?.m;
      el.innerHTML = `<div class="mstep"><h2>${x.title}</h2><p>${x.text}</p><p class="mut">${c ? `Chapter: ${c.module ? `<a href="#/${c.id}">${c.title}</a>` : c.title}` : 'Press Next to begin.'}</p></div>${pc(x)}<p class="peek mut">Click any part to see what it is doing right now.</p>${i === st.length - 1 ? `<p class="callout">${id === 'one' ? 'That is everything it takes to open one app. Now see what changes when there are two.' : 'You have followed two apps from the first click to the last. Every chapter had a part in it.'} <button class="btn" type="button" data-other>${RUNS[other].name}</button></p>` : ''}`;
      $$('[data-m]', el).forEach((b) => { b.onclick = () => { $('.peek', el).innerHTML = `<b>${$('.mname', b).textContent}:</b> ${NOW[b.dataset.m](x.state)}`; $('.peek', el).classList.remove('mut'); }; }); if (focus) $(`[data-m="${focus}"]`, el)?.focus();
      const o = $('[data-other]', el); if (o) o.onclick = () => { $(`.choices [data-v="${other}"]`, main).click(); main.scrollIntoView(); };
      if (i === st.length - 1 && CHAPTERS.every((k) => k.id === 'machine' || seen.has(k.id))) save('done', [...new Set([...load('done', []), 'machine'])]);
    });
  }
  onChoice($('.choices', main), show); show(cur); return () => stop?.();
}
