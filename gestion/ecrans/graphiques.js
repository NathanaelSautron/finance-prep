/* finance-prep · gestion/ecrans/graphiques.js
   Courbes SVG dessinées à la largeur réelle ; survol, doigt et flèches du clavier donnent les valeurs. */

import { esc } from "../../shared/js/utils.js";
import { date } from "./format.js";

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

export const RANGES = [["1m", "1 mois", 1], ["6m", "6 mois", 6], ["1a", "1 an", 12], ["max", "Tout", 0]];
/** Première séance de la période affichée : même jour du mois, n mois plus tôt, ou la dernière séance qui le précède. */
export function rangeStart(days, t, key) {
  const months = RANGES.find(r => r[0] === key)[2];
  if (!months) return 0;
  const d = new Date(days[t]), goal = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - months, d.getUTCDate());
  let i = t;
  while (i > 0 && days[i] > goal) i--;
  return i;
}
export const rangeButtons = current => `<div class="ge-seg" role="group" aria-label="Période">${RANGES.map(([k, l]) => `<button type="button" data-range="${k}" aria-pressed="${k === current}">${l}</button>`).join("")}</div>`;
