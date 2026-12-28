/* finance-prep · gestion/ecrans/graphiques.js
   Courbes SVG dessinées à la largeur réelle ; survol, doigt et flèches du clavier donnent les valeurs. */

import { esc } from "../../shared/js/utils.js";
import { date, pct, eur, signedPct } from "./format.js";

const H = 205, M = { l: 44, r: 92, t: 12, b: 26 };
const observers = new WeakMap();

function ticks(lo, hi) {
  const raw = (hi - lo) / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(s => s >= raw);
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}

/** `series` : [{ name, color, values, dash? }], même longueur que `days`. `format` : valeur → texte. */
export function lineChart(el, { days, series, format, label }) {
  const n = days.length;
  el.className = "ge-plot";
  el.tabIndex = 0;
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", `${label}. ${series.map(s => `${s.name} : ${format(s.values[n - 1])}`).join(", ")}. Flèches gauche et droite pour lire les valeurs.`);

  const draw = () => {
    const W = el.clientWidth;
    if (!W) return;
    const all = series.flatMap(s => [...s.values]).filter(Number.isFinite);
    let lo = Math.min(...all), hi = Math.max(...all);
    const pad = (hi - lo || Math.abs(hi) || 1) * 0.07;
    lo -= pad; hi += pad;
    const x = i => M.l + (i / Math.max(1, n - 1)) * (W - M.l - M.r);
    const y = v => H - M.b - ((v - lo) / (hi - lo)) * (H - M.t - M.b);
    // Étiquettes de fin de courbe, écartées d'au moins 15 px.
    const ends = series.map(s => ({ s, y: y(s.values[n - 1]) })).sort((a, b) => a.y - b.y);
    ends.forEach((e, i) => { if (i) e.y = Math.max(e.y, ends[i - 1].y + 30); });
    const over = ends.length ? ends[ends.length - 1].y + 16 - (H - 4) : 0;
    if (over > 0) ends.forEach(e => { e.y -= over; });
    const step = Math.max(1, Math.floor(n / (W < 480 ? 2 : 4)));
    const xt = n > 3 ? [...Array(Math.floor((n - 1) / step) + 1).keys()].map(k => k * step).filter(i => i <= n - 1 - step / 2) : [0];
    el.innerHTML = `<svg height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      ${ticks(lo, hi).map(v => `<line x1="${M.l}" x2="${W - M.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--border)"/><text x="${M.l - 7}" y="${y(v) + 4}" text-anchor="end">${esc(format(v, true))}</text>`).join("")}
      ${xt.map(i => `<text x="${x(i)}" y="${H - 6}" text-anchor="${i ? "middle" : "start"}">${esc(new Intl.DateTimeFormat("fr-FR", { ...(n < 70 ? { day: "numeric" } : { year: "2-digit" }), month: "short", timeZone: "UTC" }).format(days[i]))}</text>`).join("")}
      ${[...series].reverse().map(s => `<path d="${[...s.values].map((v, i) => (Number.isFinite(v) ? `${i && Number.isFinite(s.values[i - 1]) ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}` : "")).join("")}" fill="none" stroke="var(${s.color})" stroke-width="2" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="6 4"' : ""}/>`).join("")}
      ${ends.map(e => `<line x1="${W - M.r + 5}" x2="${W - M.r + 13}" y1="${e.y - 4}" y2="${e.y - 4}" stroke="var(${e.s.color})" stroke-width="3" ${e.s.dash ? 'stroke-dasharray="3 2"' : ""}/><text x="${W - M.r + 17}" y="${e.y}">${esc(e.s.name.length > 12 ? `${e.s.name.slice(0, 11)}…` : e.s.name)}</text><text class="is-strong" x="${W - M.r + 17}" y="${e.y + 14}">${esc(format(e.s.values[n - 1]))}</text>`).join("")}
      <line class="ge-cross" y1="${M.t}" y2="${H - M.b}" stroke="var(--muted)" visibility="hidden"/></svg><div class="ge-tip" hidden></div>`;
    const cross = el.querySelector(".ge-cross"), tip = el.querySelector(".ge-tip");
    let cur = n - 1;
    const show = i => {
      cur = Math.max(0, Math.min(n - 1, i));
      cross.setAttribute("x1", x(cur)); cross.setAttribute("x2", x(cur)); cross.setAttribute("visibility", "visible");
      tip.hidden = false;
      tip.innerHTML = `<strong>${esc(date(days[cur]))}</strong><br>${series.filter(s => Number.isFinite(s.values[cur])).map(s => `${esc(s.name)} : ${esc(format(s.values[cur]))}`).join("<br>")}`;
      tip.style.left = `${Math.max(0, Math.min(W - tip.offsetWidth, x(cur) < W / 2 ? x(cur) + 10 : x(cur) - tip.offsetWidth - 10))}px`;
    };
    const hide = () => { tip.hidden = true; cross.setAttribute("visibility", "hidden"); };
    el.onpointermove = el.onpointerdown = e => show(Math.round(((e.clientX - el.getBoundingClientRect().left - M.l) / (W - M.l - M.r)) * (n - 1)));
    el.onpointerleave = el.onblur = hide;
    el.onkeydown = e => {
      const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (d) { e.preventDefault(); show(cur + d * Math.max(1, Math.round(n / 60))); }
    };
  };
  draw();
  observers.get(el)?.disconnect();
  let width = el.clientWidth;
  const ro = new ResizeObserver(() => { if (el.clientWidth !== width) { width = el.clientWidth; draw(); } });
  ro.observe(el);
  observers.set(el, ro);
}

/** Barres horizontales de poids. `rows` : [{ key, label, value }]. Cliquables si `key` est donné. `full` : barre pleine = 100 %. */
export function weightBars(rows, format, full = false) {
  const max = full ? 1 : Math.max(...rows.map(r => r.value), 1e-9);
  return `<div class="ge-bars">${rows.map(r => {
    const inner = `<span>${esc(r.label)}</span><span>${r.value > 5e-4 ? `<i style="width:${(100 * r.value) / max}%"></i>` : ""}</span><b>${esc(format(r.value))}</b>`;
    return r.key ? `<button type="button" class="ge-bar" data-key="${esc(r.key)}">${inner}</button>` : `<div class="ge-bar">${inner}</div>`;
  }).join("")}</div>`;
}

/** Barres divergentes autour de zéro. `rows` : [{ key, label, value }] ; `text` : valeur → HTML signé. */
export function signedBars(rows, text) {
  const max = Math.max(...rows.map(r => Math.abs(r.value)), 1e-9);
  return `<div class="ge-signed">${rows.map(r => `<button type="button" data-signed="${esc(r.key)}"><span>${esc(r.label)}</span><span class="ge-axis"><i class="${r.value < 0 ? "is-neg" : ""}" style="width:${(50 * Math.abs(r.value)) / max}%"></i></span><b>${text(r.value)}</b></button>`).join("")}</div>`;
}

/** Répartition de rendements quotidiens ; les jours au-delà de `cut` sont colorés. Survol, doigt et flèches. */
export function histogram(el, { values, cut, cutLabel, euros }) {
  const step = [0.001, 0.002, 0.0025, 0.005, 0.01, 0.02].find(s => (Math.max(...values) - Math.min(...values)) / s <= 36) || 0.05;
  const lo = Math.floor(Math.min(...values) / step), hi = Math.floor(Math.max(...values) / step);
  const bins = Array.from({ length: hi - lo + 1 }, () => ({ bad: 0, good: 0 }));
  values.forEach(v => { bins[Math.floor(v / step) - lo][v <= cut ? "bad" : "good"]++; });
  const bad = bins.reduce((s, b) => s + b.bad, 0), top = Math.max(...bins.map(b => b.bad + b.good));
  el.className = "ge-plot";
  el.tabIndex = 0;
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", `Répartition des ${values.length} derniers jours. ${bad} jours ont perdu ${pct(-cut, 2)} ou plus. Flèches gauche et droite pour lire les valeurs.`);
  const draw = () => {
    const W = el.clientWidth, h = 170, m = { l: 4, r: 4, t: 22, b: 24 };
    if (!W) return;
    const bw = (W - m.l - m.r) / bins.length, x = v => m.l + (v / step - lo) * bw, y = n => (n / top) * (h - m.t - m.b);
    const every = Math.max(1, Math.ceil((W < 480 ? 80 : 90) / bw)), marks = [];
    for (let k = Math.ceil(lo / every) * every; k <= hi; k += every) marks.push(k * step);
    el.innerHTML = `<svg height="${h}" viewBox="0 0 ${W} ${h}" aria-hidden="true">
      ${bins.map((b, i) => { const X = m.l + i * bw + 1, w = Math.max(1, bw - 2), g = y(b.good), r = y(b.bad); return `${b.bad ? `<rect x="${X}" y="${h - m.b - r}" width="${w}" height="${r}" fill="var(--error)"/>` : ""}${b.good ? `<rect x="${X}" y="${h - m.b - r - g}" width="${w}" height="${g}" fill="var(--chart-1)"/>` : ""}`; }).join("")}
      <line x1="${m.l}" x2="${W - m.r}" y1="${h - m.b}" y2="${h - m.b}" stroke="var(--border)"/>
      <line x1="${x(cut)}" x2="${x(cut)}" y1="${m.t - 6}" y2="${h - m.b}" stroke="var(--fg)" stroke-dasharray="4 3"/>
      <text class="is-strong" x="${Math.max(x(cut) + 6, 4)}" y="${m.t - 9}">${esc(W < 480 ? `${bad} jours sur ${values.length} au-delà` : `${cutLabel} : ${bad} jours sur ${values.length} au-delà`)}</text>
      ${marks.map(v => `<text x="${x(v)}" y="${h - 7}" text-anchor="${x(v) < 24 ? "start" : x(v) > W - 24 ? "end" : "middle"}">${esc(signedPct(v))}</text>`).join("")}</svg><div class="ge-tip" hidden></div>`;
    const tip = el.querySelector(".ge-tip");
    let cur = Math.floor(cut / step) - lo;
    const show = i => {
      cur = Math.max(0, Math.min(bins.length - 1, i));
      const n = bins[cur].bad + bins[cur].good, a = (lo + cur) * step;
      tip.hidden = false;
      tip.innerHTML = `<strong>${n} jour${n > 1 ? "s" : ""}</strong> entre ${esc(signedPct(a, 2))} et ${esc(signedPct(a + step, 2))}<br>soit ${esc(eur(a * euros))} à ${esc(eur((a + step) * euros))}`;
      tip.style.left = `${Math.max(0, Math.min(W - tip.offsetWidth, m.l + cur * bw - tip.offsetWidth / 2))}px`;
      tip.style.top = "24px";
    };
    el.onpointermove = el.onpointerdown = e => show(Math.floor((e.clientX - el.getBoundingClientRect().left - m.l) / bw));
    el.onpointerleave = el.onblur = () => { tip.hidden = true; };
    el.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); show(cur + d); } };
  };
  draw();
  observers.get(el)?.disconnect();
  let width = el.clientWidth;
  const ro = new ResizeObserver(() => { if (el.clientWidth !== width) { width = el.clientWidth; draw(); } });
  ro.observe(el);
  observers.set(el, ro);
}

export const RANGES = [["1m", "1 mois", 1], ["6m", "6 mois", 6], ["1a", "1 an", 12], ["max", "Tout", 0]];
/** Première séance de la période affichée : même jour du mois, n mois plus tôt, ou la dernière séance qui le précède. */
export function rangeStart(days, t, key) {
  const months = RANGES.find(r => r[0] === key)[2];
  if (!months) return 0;
  if (key === "1a") return Math.max(0, t - 252); // un an = 252 séances, comme dans les calculs
  const d = new Date(days[t]), goal = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - months, d.getUTCDate());
  let i = t;
  while (i > 0 && days[i] > goal) i--;
  return i;
}
export const rangeButtons = current => `<div class="ge-seg" role="group" aria-label="Période">${RANGES.map(([k, l]) => `<button type="button" data-range="${k}" aria-pressed="${k === current}">${l}</button>`).join("")}</div>`;
