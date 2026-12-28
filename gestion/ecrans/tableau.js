/* finance-prep · gestion/ecrans/tableau.js : « Où en suis-je ? » */

import { $, $$, esc } from "../../shared/js/utils.js";
import { CLASSES } from "../moteur/univers.js";
import { eur, pct, signedPct, signedEur, points, date, gain } from "./format.js";
import { lineChart, weightBars, rangeButtons, RANGES } from "./graphiques.js";
import { attentionPoints, ruleText } from "./attention.js";

let range = "max";

export function kpi(key, label, value, sub = "", arg = "") {
  return `<button type="button" class="ge-kpi" data-explain="${key}" data-arg="${arg}"><span class="ge-kpi-label">${label}</span><span class="ge-kpi-value">${value}</span>${sub ? `<span class="ge-kpi-sub">${sub}</span>` : ""}</button>`;
}
export const wireExplain = (el, ctx) => $$("[data-explain]", el).forEach(b => b.addEventListener("click", e => { e.stopPropagation(); ctx.explain(b.dataset.explain, b.dataset.arg || undefined); }));

export function renderDashboard(el, ctx) {
  const { snap, m, t, pf, perf, benchPerf } = ctx;
  const started = t > pf.start;
  const points3 = attentionPoints(ctx);
  const gap = perf - benchPerf;
  const title = !started ? "Ta courbe commencera à la prochaine séance"
    : Math.abs(gap) < 0.0005 ? "Tu fais jeu égal avec l'indice" : `Tu ${gap > 0 ? "devances" : "suis"} l'indice de ${points(Math.abs(gap)).replace("+", "").replace(/pts?/, Math.abs(gap) >= 0.02 ? "points" : "point")}`;
  el.innerHTML = `
    <div class="fp-page-head"><div><div class="fp-kicker">${esc(pf.name)} · ${date(m.days[t])}</div><h1 class="fp-h1" style="margin-top:2px">Où en suis-je ?</h1></div></div>
    <div class="ge-kpis">
      ${kpi("valeur", "Valeur", eur(snap.value), started ? `${gain(ctx.day, `${signedEur(ctx.day)} (${signedPct(ctx.day / (snap.value - ctx.day), 2)})`)} aujourd'hui` : "premier jour")}
      ${kpi("performance", "Depuis le départ", signedPct(perf), started ? gain(gap, `${points(gap)} face à l'indice`) : "pas encore de recul")}
      ${kpi("var", "VaR 95 %, 1 jour", eur(snap.risk.varEur), `soit ${pct(snap.risk.varRate, 2)} · volatilité ${pct(snap.risk.vol)}`)}
      ${kpi("mandat", "Mandat", ctx.broken.length ? `${ctx.broken.length} écart${ctx.broken.length > 1 ? "s" : ""}` : "Conforme", ctx.broken.length ? `<span class="ge-down">✕ ${esc(ruleText(ctx.broken[0]))}</span>` : `<span class="ge-up">✓ ${ctx.rules.length} règles respectées</span>`)}
    </div>
    <div class="ge-two">
      <section class="fp-card"><div class="ge-card-head"><div><h2 class="fp-h3">${title}</h2><p class="fp-sm fp-muted">Performance cumulée depuis le ${date(m.days[pf.start])}</p></div>${started ? rangeButtons(range) : ""}</div>
        <div data-chart style="margin-top:8px"></div>
        ${ctx.others.length ? `<label class="fp-sm" style="display:flex;gap:8px;align-items:center;margin-top:8px">Comparer à <select class="fp-select" data-compare><option value="">l'indice seul</option>${ctx.others.map(o => `<option value="${o.id}" ${o.id === ctx.compare?.pf.id ? "selected" : ""}>${esc(o.name)}</option>`).join("")}</select></label>` : ""}
      </section>
      <section class="fp-card"><h2 class="fp-h3">Allocation</h2>${weightBars(Object.keys(CLASSES).map(k => ({ key: k, label: CLASSES[k], value: snap.classes[k] || 0 })), v => pct(v))}<p class="fp-sm fp-muted" style="margin-top:8px">Choisis une classe pour voir ce qu'elle contient.</p></section>
    </div>
    <section class="fp-card"><h2 class="fp-h3" style="margin-bottom:4px">À regarder maintenant</h2>
      ${points3.map((p, i) => `<div class="ge-todo"><div><b>${esc(p.title)}</b><div class="fp-muted">${esc(p.text)}</div></div><button type="button" class="fp-btn fp-btn-sm fp-btn-subtle" data-todo="${i}">${esc(p.action)}</button></div>`).join("")}</section>`;
  wireExplain(el, ctx);
  $$("[data-key]", el).forEach(b => b.addEventListener("click", () => ctx.go("portefeuille", b.dataset.key)));
  $$("[data-todo]", el).forEach(b => b.addEventListener("click", () => points3[b.dataset.todo].act()));
  $("[data-compare]", el)?.addEventListener("change", e => ctx.setCompare(e.target.value));
  $$("[data-range]", el).forEach(b => b.addEventListener("click", () => { range = b.dataset.range; $$("[data-range]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); chart(); }));

  function chart() {
    if (!started) { $("[data-chart]", el).innerHTML = `<p class="fp-muted" style="padding:34px 0">Avance d'un jour ou d'une semaine pour voir ta performance se dessiner face à l'indice.</p>`; return; }
    const n = Math.min(t - pf.start, RANGES.find(r => r[0] === range)[2]);
    const from = t - n;
    // Le premier point est le capital versé : les frais d'achat du premier jour sont donc visibles.
    const rebased = (values, start, capital) => {
      const at = d => (d < start ? capital : values[d - start]);
      const base = from <= start ? capital : at(from);
      return [...Array(n + 1)].map((_, k) => (from + k === start ? values[0] : at(from + k)) / base - 1);
    };
    const bench = [0];
    for (let d = from + 1; d <= t; d++) bench.push((1 + bench.at(-1)) * (1 + ctx.benchReturn(d)) - 1);
    const series = [{ name: "Toi", color: "--chart-1", values: rebased(ctx.now.values, pf.start, pf.capital) }, { name: "Indice", color: "--chart-2", values: bench }];
    if (ctx.compare) series.push({ name: ctx.compare.pf.name, color: "--chart-3", dash: true, values: rebased(ctx.compare.now.values, ctx.compare.pf.start, ctx.compare.pf.capital) });
    lineChart($("[data-chart]", el), { days: m.days.slice(from, t + 1), series, format: (v, axis) => (axis ? pct(v, Math.abs(v) < 0.02 && v ? 1 : 0) : signedPct(v)), label: "Performance cumulée" });
  }
  chart();
}
