import { $, $$ } from './lib/util.js';
import { CHAPTERS } from './chapters.js';
import { SHORT, shortView } from './short.js';
// All short versions on one page. Nothing is marked, saved or counted: open what you need.
export async function render(main) {
  const list = CHAPTERS.filter((c) => SHORT[c.id]), data = await Promise.all(list.map((c) => import(`./chapters/${c.id}-data.js`)));
  main.innerHTML = `<div class="wrap tonight"><a class="back" href="#/">Back to the PC</a><h1>Exam tomorrow?</h1><p class="lead">The least you should know, chapter by chapter. Open only what you need.</p>
    <div class="row"><button class="btn" type="button" data-all>Open all</button><button class="btn" type="button" data-print>Print or save as PDF</button></div>
    ${list.map((c, i) => `<details><summary>${c.title}</summary><div>${shortView(c.id, data[i].TRAPS)}</div></details>`).join('')}</div>`;
  const ds = $$('details', main), all = $('[data-all]', main), label = () => { all.textContent = ds.every((d) => d.open) ? 'Close all' : 'Open all'; };
  all.onclick = () => { const o = !ds.every((d) => d.open); ds.forEach((d) => { d.open = o; }); label(); }; ds.forEach((d) => { d.ontoggle = label; });
  $('[data-print]', main).onclick = () => { if (!ds.some((d) => d.open)) ds.forEach((d) => { d.open = true; }); print(); };
}
