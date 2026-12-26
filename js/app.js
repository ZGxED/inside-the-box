import { $, load, save } from './lib/util.js';
import { byId } from './chapters.js';
import { renderHome } from './home.js';

const main = $('#main');
const PAGES = { fix: ['Fix a broken PC', './fix.js'], tonight: ['Exam tomorrow?', './tonight.js'] };
let cleanup = null, token = 0;

async function route() {
  const mine = ++token;
  if (cleanup) { cleanup(); cleanup = null; }
  const [, id, tab, sub] = location.hash.split('/');
  const ch = id && (byId(id) || (PAGES[id] && { title: PAGES[id][0], module: PAGES[id][1] }));
  if (!ch || !ch.module) {
    document.title = 'Inside the Box: operating systems you can click';
    cleanup = renderHome(main, id === 'pc' ? tab : null); window.scrollTo(0, 0); return;
  }
  document.title = `${ch.title} | Inside the Box`;
  try {
    const mod = await import(ch.module);
    if (mine !== token) return;
    const end = await mod.render(main, ch, tab, sub); if (mine !== token) { end?.(); return; } cleanup = end || null;
    if (!PAGES[id]) save('last', location.hash);
    window.scrollTo(0, 0);
  } catch (err) {
    console.error(err);
    main.innerHTML = '<div class="wrap"><h1>This chapter did not load</h1><p>Check your connection, then reload the page.</p><p><a href="#/">Back to the PC</a></p></div>';
  }
}
addEventListener('hashchange', route);

const themeBtn = $('#theme');
const setTheme = (t) => { document.documentElement.dataset.theme = t; themeBtn.textContent = t === 'dark' ? 'Light mode' : 'Dark mode'; try { localStorage.setItem('itb:theme', t); } catch { /* private mode */ } };
setTheme(document.documentElement.dataset.theme || 'light');
themeBtn.onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
route();
