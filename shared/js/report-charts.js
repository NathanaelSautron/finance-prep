/* ============================================================
   finance-prep · shared/js/report-charts.js
   Graphiques SVG natifs du rapport d'un projet : courbes, barres,
   nuage de points. Dessinés à la largeur réelle de la page, donc
   lisibles sur téléphone. Le survol ou les flèches du clavier
   affichent les valeurs ; un tableau dépliable donne les chiffres.
   ============================================================ */

import { esc } from "./utils.js";

const H = 280;
const M = { l: 48, r: 14, t: 22, b: 40 };

function niceTicks(lo, hi, n = 5) {
  const raw = (hi - lo) / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(s => s >= raw);
  const out = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}

function extent(values, pad = 0.05) {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const d = (hi - lo || 1) * pad;
  return [lo - d, hi + d];
}

/** Repère commun. `x` et `y` : { min, max, ticks?, format, label?, log? }. */
function frame(W, x, y) {
  const tx = v => (x.log ? Math.log(v) : v);
  const sx = v => M.l + ((tx(v) - tx(x.min)) / (tx(x.max) - tx(x.min))) * (W - M.l - M.r);
  const sy = v => H - M.b - ((v - y.min) / (y.max - y.min)) * (H - M.t - M.b);
  const xt = x.ticks || niceTicks(x.min, x.max, Math.max(3, Math.floor(W / 110)));
  const yt = y.ticks || niceTicks(y.min, y.max);
  const svg = `
    ${yt.map(t => `<line x1="${M.l}" x2="${W - M.r}" y1="${sy(t)}" y2="${sy(t)}" class="${t === 0 ? "pj-zero" : "qt-grid"}"/><text x="${M.l - 6}" y="${sy(t) + 4}" text-anchor="end" class="qt-tick">${y.format(t)}</text>`).join("")}
    ${xt.map(t => `<text x="${sx(t)}" y="${H - M.b + 16}" text-anchor="middle" class="qt-tick">${x.format(t)}</text>`).join("")}
    <text x="${(M.l + W - M.r) / 2}" y="${H - 5}" text-anchor="middle" class="qt-tick">${esc(x.label)}</text>${y.label ? `<text x="0" y="11" class="qt-tick">${esc(y.label)}</text>` : ""}`;
  return { sx, sy, svg };
}

const line = (pts, sx, sy) => pts.map(([a, b], i) => `${i ? "L" : "M"}${sx(a).toFixed(1)} ${sy(b).toFixed(1)}`).join("");

/* Chaque dessin renvoie { svg, hits }, où hits = [{ x, y, html }] : les points atteignables au survol. */
const DRAW = {
  lines(W, c) {
    const xs = c.series.flatMap(s => s.points.map(p => p[0]));
    const [y0, y1] = extent([...c.series.flatMap(s => s.points.map(p => p[1])), ...(c.includeZero ? [0] : [])]);
    const [x0, x1] = c.x.log ? [Math.min(...xs) / 1.2, Math.max(...xs) * 1.2] : [Math.min(...xs), Math.max(...xs)];
    const f = frame(W, { ...c.x, min: x0, max: x1 }, { ...c.y, min: y0, max: y1 });
    const svg = f.svg + c.series.map(s => `<path d="${line(s.points, f.sx, f.sy)}" fill="none" stroke="var(${s.color})" stroke-width="2" stroke-linejoin="round"/>${c.dots ? s.points.map(p => `<circle cx="${f.sx(p[0])}" cy="${f.sy(p[1])}" r="4.5" fill="var(${s.color})" class="pj-ring"/>`).join("") : ""}`).join("");
    const hits = c.series[0].points.map((p, i) => ({
      x: f.sx(p[0]), y: f.sy(p[1]), column: true,
      html: `<strong>${esc(c.x.long ? c.x.long(p[0]) : c.x.format(p[0]))}</strong><br>${c.series.map(s => `${esc(s.name)} : ${c.y.format(s.points[i][1])}`).join("<br>")}`
    }));
    return { svg, hits };
  },

  bars(W, c) {
    const values = c.bars.map(b => b.value);
    const max = Math.max(...values) * 1.05;
    const step = (W - M.l - M.r) / c.bars.length;
    const w = Math.min(64, step - 2);
    const y = { ...c.y, min: 0, max };
    const f = frame(W, { min: 0, max: c.bars.length, ticks: [], format: String, label: c.x.label }, y);
    const every = c.labelEvery || 1;
    const cx = i => M.l + step * (i + 0.5);
    const svg = f.svg + c.bars.map((b, i) => {
      const top = f.sy(b.value);
      const base = f.sy(0);
      const r = Math.min(4, w / 2, base - top);
      const shape = `M${cx(i) - w / 2} ${base}V${top + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${base}Z`;
      return `<path d="${shape}" fill="var(${b.color || "--chart-1"})"/>${c.showValues ? `<text x="${cx(i)}" y="${top - 5}" text-anchor="middle" class="qt-axis">${c.y.format(b.value)}</text>` : ""}${i % every ? "" : `<text x="${cx(i)}" y="${H - M.b + 16}" text-anchor="middle" class="qt-tick">${esc(b.label)}</text>`}`;
    }).join("");
    return { svg, hits: c.bars.map((b, i) => ({ x: cx(i), y: f.sy(b.value), column: true, html: `<strong>${esc(b.name || b.label)}</strong><br>${c.y.format(b.value)}` })) };
  },

  scatter(W, c) {
    const [x0, x1] = extent([...c.points.map(p => p.x), 0]);
    const [y0, y1] = extent([...c.points.map(p => p.y), 0]);
    const f = frame(W, { ...c.x, min: x0, max: x1 }, { ...c.y, min: y0, max: y1 });
    const lo = Math.max(x0, y0);
    const hi = Math.min(x1, y1);
    const svg = `${f.svg}<line x1="${f.sx(lo)}" y1="${f.sy(lo)}" x2="${f.sx(hi)}" y2="${f.sy(hi)}" class="pj-diag"/>`
      + [...c.points].sort((a, b) => !!a.main - !!b.main).map(p => `<circle cx="${f.sx(p.x)}" cy="${f.sy(p.y)}" r="${p.main ? 7 : 4.5}" fill="var(${p.main ? "--chart-2" : "--chart-1"})" class="pj-ring"/>`).join("");
    return { svg, hits: c.points.map(p => ({ x: f.sx(p.x), y: f.sy(p.y), html: `<strong>${esc(p.name)}</strong><br>${esc(c.x.short)} : ${c.x.format(p.x)}<br>${esc(c.y.short)} : ${c.y.format(p.y)}` })) };
  }
};

/** Remplit `el` avec un graphique. `c` : { type, title, note, legend?, table: { head, rows }, ... }. */
export function mountChart(el, c) {
  el.innerHTML = `
    <figure class="pj-fig fp-card fp-stack-sm">
      <figcaption><h3 class="fp-h3">${esc(c.title)}</h3><p class="fp-sm fp-muted">${esc(c.note)}</p></figcaption>
      ${c.legend ? `<div class="fp-row fp-wrap fp-xs" style="gap:14px">${c.legend.map(l => `<span><span class="qt-key" style="background:var(${l.color})"></span> ${esc(l.name)}</span>`).join("")}</div>` : ""}
      <div class="pj-plot" tabindex="0" role="img" aria-label="${esc(`${c.title}. ${c.note}`)}"><div class="pj-svg"></div><div class="pj-tip" hidden></div></div>
      <details class="qt-proof"><summary>Voir les chiffres</summary><div class="qt-table-wrap" tabindex="0" role="region" aria-label="${esc(c.title)}"><table class="qt-table">
        <thead><tr>${c.table.head.map(h => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
        <tbody>${c.table.rows.map(r => `<tr>${r.map((v, i) => `<td${i ? ' class="is-num"' : ""}>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>
    </figure>`;
  const plot = el.querySelector(".pj-plot");
  const box = el.querySelector(".pj-svg");
  const tip = el.querySelector(".pj-tip");
  let hits = [];
  let current = -1;
  let width = 0;

  function show(i) {
    current = i;
    const h = hits[i];
    const mark = box.querySelector(".pj-cursor");
    tip.hidden = !h;
    mark.innerHTML = !h ? "" : h.column ? `<line x1="${h.x}" x2="${h.x}" y1="${M.t}" y2="${H - M.b}" class="pj-cross"/>` : `<circle cx="${h.x}" cy="${h.y}" r="9" class="pj-pick"/>`;
    if (!h) return;
    tip.innerHTML = h.html;
    const w = tip.offsetWidth;
    tip.style.left = `${Math.max(0, Math.min(width - w, h.x + (h.x > width / 2 ? -w - 10 : 10)))}px`;
    tip.style.top = `${Math.max(0, Math.min(h.y - 20, H - M.b - tip.offsetHeight))}px`;
  }

  function draw() {
    const W = Math.round(plot.clientWidth);
    if (!W || W === width) return;
    width = W;
    const d = DRAW[c.type](W, c);
    hits = d.hits;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${d.svg}<g class="pj-cursor"></g></svg>`;
    show(-1);
  }

  plot.addEventListener("pointermove", e => {
    const r = plot.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    let best = -1;
    let dist = Infinity;
    hits.forEach((h, i) => { const d = h.column ? Math.abs(h.x - px) : Math.hypot(h.x - px, h.y - py); if (d < dist) { dist = d; best = i; } });
    show(best);
  });
  plot.addEventListener("pointerleave", () => show(-1));
  plot.addEventListener("blur", () => show(-1));
  plot.addEventListener("keydown", e => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!move || !hits.length) return;
    e.preventDefault();
    show((current + move + hits.length) % hits.length);
  });
  draw();
  new ResizeObserver(draw).observe(plot);
}
