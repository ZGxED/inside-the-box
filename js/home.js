import { $, $$, esc, load, save } from './lib/util.js';
import { CHAPTERS, PARTS, byId, numOf } from './chapters.js';
import { startGuide } from './guide.js';
import { monitor, pc } from './lib/pc.js';

const STORY = [
  ['ports', 'You double-click Notes', 'The mouse tells the CPU that something happened. That message is called an interrupt.', 'io'],
  ['board', 'The CPU stops for a moment', 'It saves its place, deals with the click, then carries on exactly where it was.', 'basics'],
  ['disk', 'The program is found on the drive', 'The file system turns the name “Notes” into a place on the disk, and the drive reads it.', 'files'],
  ['processes', 'The program becomes a process', 'The operating system gives it a number, some memory and a record card called the process control block.', 'processes'],
  ['ram', 'Its first pages go into RAM', 'Only the pieces it needs right now. The rest can wait on the disk.', 'vm'],
  ['cpu', 'It waits for its turn', 'Music is running too. The scheduler decides who gets the CPU next.', 'cpu'],
  ['threads', 'It does two things at once', 'One thread listens to your typing while another checks the spelling.', 'threads'],
  ['sync', 'Two threads want the same text', 'If both change it together, letters get lost. A lock makes them take turns.', 'sync'],
  ['deadlock', 'Sometimes everyone gets stuck', 'One holds the file and wants the printer. The other holds the printer and wants the file.', 'deadlock'],
  ['power', 'You close Notes', 'The operating system takes back the memory, the files and the CPU time, ready for the next program.', 'machine'],
];

export function renderHome(main, part) {
  const done = load('done', []);
  const last = load('last', '');
  const lastCh = byId((last || '').split('/')[1]);
  main.innerHTML = `
  <div class="home">
    <section class="intro">
      <h1>Open the PC. Click a part. See what the operating system does with it.</h1>
      <div class="row">
        <button class="btn main" id="run" type="button">Run one program</button>
        <a class="btn" href="#/fix">Fix a broken PC</a>
        <a class="btn" href="#/tonight">Exam tomorrow?</a>
        <button class="link" id="how" type="button">How this works</button>
        ${lastCh ? `<a class="btn" href="${esc(last)}">Continue: ${esc(lastCh.title)}</a>` : ''}
      </div>
    </section>
    <section class="desk" aria-label="Your PC"><div class="scene">${monitor}${pc}<span class="token" aria-hidden="true"></span></div>
      <div class="info" aria-live="polite"></div></section>
    <nav class="path" aria-label="Learning path"><h2>New to this? Go in order</h2><ol>
      ${CHAPTERS.map((c) => `<li class="${done.includes(c.id) ? 'done' : ''}" data-ch="${c.id}">${c.module ? `<a href="#/${c.id}">${c.title}</a>` : `<span>${c.title}</span>`}${done.includes(c.id) ? '<small>done</small>' : ''}</li>`).join('')}
    </ol>${CHAPTERS.some((c) => !c.module) ? '<p class="count">Grey ones are still being built.</p>' : ''}</nav>
  </div>`;
  const info = $('.info', main), scene = $('.scene', main), tok = $('.token', main);
  const mark = (part) => $$('[data-part]', main).forEach((g) => g.classList.toggle('on', g.dataset.part === part));
  const chLink = (id) => { const c = byId(id); return c.module ? `<li><a class="btn" href="#/${id}">${numOf(id)}. ${c.title}</a><p>${c.blurb}</p></li>` : `<li><b>${numOf(id)}. ${c.title}</b> <small>coming soon</small><p>${c.blurb}</p></li>`; };

  function showPart(p) {
    step = -1; tok.classList.remove('show'); mark(p);
    info.innerHTML = `<h2>${PARTS[p].name}</h2><p>${PARTS[p].text}</p><ul class="chs">${PARTS[p].ch.map(chLink).join('')}</ul>`;
  }
  let step = -1;
  function place(part) {
    const g = $(`[data-part="${part}"]`, main).getBoundingClientRect(), s = scene.getBoundingClientRect();
    tok.style.transform = `translate(${g.left - s.left + g.width / 2 - 14}px, ${g.top - s.top + g.height / 2 - 14}px)`;
    tok.classList.add('show');
  }
  function showStep(i) {
    step = i;
    const [part, t, d, ch] = STORY[i], c = byId(ch);
    mark(part); place(part);
    info.innerHTML = `<h2>${t}</h2><p>${d}</p>
      <p class="more">${c.module ? `<a href="#/${ch}">${ch === 'machine' ? 'Now see it all happen in detail' : 'Learn this'}: ${c.title}</a>` : `This is chapter ${numOf(ch)}, ${c.title} (coming soon).`}</p>
      <div class="row"><button class="btn" data-go="-1" ${i ? '' : 'disabled'}>Back</button>
      <button class="btn main" data-go="1">${i < STORY.length - 1 ? 'Next' : 'Finish'}</button><span class="count">Step ${i + 1} of ${STORY.length}</span></div>`;
  }
  const idle = () => { step = -1; mark(null); tok.classList.remove('show'); info.innerHTML = '<h2>Pick any part of the PC</h2><p>Or press “Run one program” to follow a single double-click through the whole machine.</p>'; };
  idle();
  $('#run', main).onclick = () => { stopGuide?.(); showStep(0); scene.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  info.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    const n = step + Number(b.dataset.go);
    if (n >= STORY.length) return idle();
    showStep(n); $(`[data-go="${b.dataset.go}"]:not(:disabled)`, info)?.focus();
  });
  $$('[data-part]', main).forEach((g) => {
    g.addEventListener('click', () => showPart(g.dataset.part));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showPart(g.dataset.part); } });
  });
  const onResize = () => { if (step >= 0) place(STORY[step][0]); };
  addEventListener('resize', onResize);
  let stopGuide = null;
  const guide = () => { stopGuide?.(); idle(); stopGuide = startGuide(main, () => { stopGuide = null; save('toured', true); }); };
  $('#how', main).onclick = guide;
  if (PARTS[part]) showPart(part); else if (!load('toured', false)) guide();
  return () => { stopGuide?.(); removeEventListener('resize', onResize); };
}
