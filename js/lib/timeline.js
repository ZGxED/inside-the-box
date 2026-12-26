import { esc } from './util.js';
// rows: [{ name, segs: [{ from, to, id }] }]. look(id) gives { c: colour, k: css class, t: label } or null for an empty piece.
export function timeline(rows, total, look, { now = null, unit = '' } = {}) {
  const w = (n) => `${(n / total) * 100}%`, step = [1, 2, 5, 10, 20, 50].find((s) => total / s <= 12) ?? 100, ticks = []; for (let t = 0; t <= total; t += step) ticks.push(t);
  return `<div class="tl">${rows.map((r) => `<div class="tl-n">${esc(r.name)}</div><div class="tl-b">${r.segs.map((s) => { const l = look(s.id, r); return l ? `<span class="${l.k ?? ''}" style="left:${w(s.from)};width:${w(s.to - s.from)};${l.c ? `--c:${l.c}` : ''}" title="${esc(l.t ?? '')}, ${s.from} to ${s.to}${unit}"><i>${esc(l.t ?? '')}</i></span>` : ''; }).join('')}${now === null ? '' : `<b class="tl-now" style="left:${w(now)}"></b>`}</div>`).join('')}<div></div><div class="tl-x" aria-hidden="true">${ticks.map((t) => `<span style="left:${w(t)}">${t}</span>`).join('')}</div></div>`;
}
