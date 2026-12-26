import { $, $$, load, save } from './util.js';
import { mountQuiz } from './quiz.js';
import { miniPc } from './pc.js';
import { PARTS } from '../chapters.js';
import { shortView } from '../short.js';
const TABS = [['short', 'Short version'], ['learn', 'Learn'], ['watch', 'Watch'], ['sandbox', 'Sandbox'], ['exam', 'Exam corner'], ['quiz', 'Quiz']];
const EXAM = [['problems', 'Solve problems'], ['written', 'Written questions'], ['terms', 'Definitions'], ['compare', 'Comparisons'], ['traps', 'Common mistakes']];

// Every chapter has the same five parts. A chapter only brings its own content.
export const chapter = ({ id, lessons, watch, sandbox, problems, data }) => (main, ch, tab, sub) => {
  tab = TABS.some((t) => t[0] === tab) ? tab : 'learn';
  const next = TABS[TABS.findIndex((t) => t[0] === tab) + 1], url = `#/${id}`;
  main.innerHTML = `<div class="wrap chapter">
    <header class="chead"><a class="back" href="#/pc/${ch.part}">Back to the PC</a>${miniPc(ch.part)}<div><h1>${ch.title}</h1><p class="lead">${ch.blurb}</p></div></header>
    <nav class="tabs" aria-label="Parts of this chapter">${TABS.map(([v, t]) => `<a href="${url}/${v}" ${v === tab ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
    <div class="body"></div>
    ${next && tab !== 'learn' && tab !== 'short' ? `<p class="onward"><a class="btn" href="${url}/${next[0]}">Go on to: ${next[1]}</a></p>` : ''}</div>`;
  const body = $('.body', main), bar = $('.tabs', main), here = $('[aria-current]', bar); bar.scrollLeft = here.offsetLeft - bar.offsetLeft - (bar.clientWidth - here.offsetWidth) / 2;
  // With a mouse, each part of the small PC goes to its own chapter, or to the big PC if it has several.
  $('.mini', main).onclick = (e) => { const p = e.target.closest('[data-part]')?.dataset.part; if (!p || !matchMedia('(pointer:fine)').matches || e.ctrlKey || e.metaKey) return; e.preventDefault(); const c = PARTS[p].ch; location.hash = p !== ch.part && c.length === 1 ? `#/${c[0]}` : `#/pc/${p}`; };
  if (tab === 'short') { body.innerHTML = `<h2>Short version</h2>${shortView(id, data.TRAPS)}`; return null; }
  if (tab === 'watch') return watch(body, sub);
  if (tab === 'sandbox') return sandbox(body, sub);
  if (tab === 'learn') return learn(body);
  if (tab === 'exam') return exam(body);
  body.innerHTML = '<div class="qz"></div><p class="donebox"></p>';
  mountQuiz($('.qz', body), id, data.QUIZ, () => { save('done', [...new Set([...load('done', []), id])]); $('.donebox', body).textContent = 'Chapter marked as done on your PC.'; });

  function learn(root) {
    const i = Math.min(lessons.length - 1, Math.max(0, (parseInt(sub, 10) || 1) - 1)), [t, fn] = lessons[i], last = i === lessons.length - 1;
    root.innerHTML = `<div class="lesson-grid"><nav class="lessons" aria-label="Lessons"><ol>${lessons.map(([x], n) => `<li><a href="${url}/learn/${n + 1}" ${n === i ? 'aria-current="step"' : ''}>${x}</a></li>`).join('')}</ol></nav>
      <article class="lesson"><h2>${t}</h2><div class="content"></div><div class="row onward">${i ? `<a class="btn" href="${url}/learn/${i}">Previous lesson</a>` : ''}<a class="btn main" href="${last ? `${url}/watch` : `${url}/learn/${i + 2}`}">${last ? 'Go on to: Watch' : `Next lesson: ${lessons[i + 1][0]}`}</a></div></article></div>`;
    return fn($('.content', root)) || null;
  }
  function exam(root) {
    const { WRITTEN, TERMS, COMPARE, TRAPS } = data, cur = EXAM.some((s) => s[0] === sub) ? sub : 'problems';
    root.innerHTML = `<nav class="sub" aria-label="Exam corner">${EXAM.map(([v, t]) => `<a href="${url}/exam/${v}" ${v === cur ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav><div class="pane"></div>`;
    const el = $('.pane', root);
    if (cur === 'problems') return problems(el);
    if (cur === 'written') el.innerHTML = `<h2>Written questions</h2><p>These cover the ideas examiners ask about most. Answer on paper first, then compare.</p>${WRITTEN.map(([q, a, pts]) => `<details><summary>${q}</summary><div><p>${a}</p><h4>Make sure you mention</h4><ul>${pts.map((p) => `<li>${p}</li>`).join('')}</ul></div></details>`).join('')}`;
    if (cur === 'terms') {
      el.innerHTML = `<h2>Definitions</h2><label class="find">Find a word <input type="search"></label><dl class="terms">${TERMS.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl><p class="none" hidden>No definition matches. Try a shorter word.</p>`;
      $('input', el).oninput = (e) => { const q = e.target.value.trim().toLowerCase(); let n = 0; $$('.terms > div', el).forEach((d) => { d.hidden = q && !d.textContent.toLowerCase().includes(q); if (!d.hidden) n++; }); $('.none', el).hidden = n > 0; };
    }
    if (cur === 'compare') el.innerHTML = `<h2>Comparisons</h2>${COMPARE.map(([t, head, rows]) => `<h3>${t}</h3><div class="scroll"><table class="cmpt"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`).join('')}`;
    if (cur === 'traps') el.innerHTML = `<h2>Common mistakes</h2><ul class="traps">${TRAPS.map(([a, b]) => `<li><p class="bad">${a}</p><p>${b}</p></li>`).join('')}</ul>`;
    return null;
  }
  return null;
};
