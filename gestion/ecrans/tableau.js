/* finance-prep · gestion/ecrans/tableau.js : « Où en suis-je ? » */

import { $, $$, esc } from "../../shared/js/utils.js";
import { CLASSES } from "../moteur/univers.js";
import { num, eur, pct, signedPct, signedEur, points, shortDate, date, gain } from "./format.js";
import { lineChart, weightBars, rangeButtons, rangeStart } from "./graphiques.js";
import { attentionPoints, ruleText } from "./attention.js";
import { rateImpact } from "../moteur/risque.js";
import { SCENARIOS, applyScenario } from "../moteur/scenarios.js";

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
  const headline = g => (Math.abs(g) < 0.0005 ? "Tu fais jeu égal avec l'indice" : `${g > 0 ? "Tu devances l'indice" : "L'indice te devance"} de ${num(Math.abs(100 * g), 1)} point${Math.abs(g) >= 0.02 ? "s" : ""}`);
  const crash = snap.items.length ? applyScenario(m, t, snap, SCENARIOS.krach, ctx.profile.equityShare).total : 0;
  el.innerHTML = `
    <div class="fp-page-head"><div><div class="fp-kicker">${esc(pf.name)} · ${date(m.days[t])}</div><h1 class="fp-h1" style="margin-top:2px">Où en suis-je ?</h1></div></div>
    <div class="ge-kpis">
      ${kpi("valeur", "Valeur", eur(snap.value), started ? `${gain(ctx.day, `${signedEur(ctx.day)} (${signedPct(ctx.day / (snap.value - ctx.day), 2)})`)} aujourd'hui` : "premier jour")}
      ${kpi("performance", "Depuis le départ", signedPct(perf), started ? gain(gap, `${points(gap)} face à l'indice`) : "pas encore de recul")}
      ${kpi("var", "VaR 95 %, 1 jour", eur(snap.risk.varEur), `soit ${pct(snap.risk.varRate, 2)} · volatilité ${pct(snap.risk.vol)}`)}
      ${kpi("mandat", "Mandat", ctx.broken.length ? `${ctx.broken.length} écart${ctx.broken.length > 1 ? "s" : ""}` : "Conforme", ctx.broken.length ? `<span class="ge-down">✕ ${esc(ruleText(ctx.broken[0]))}</span>` : `<span class="ge-up">✓ ${ctx.rules.length} règles respectées</span>`)}
    </div>
    <div class="ge-two">
      <section class="fp-card"><div class="ge-card-head"><div><h2 class="fp-h3" data-headline>Ta courbe commencera à la prochaine séance</h2><p class="fp-sm fp-muted" data-period></p></div>${started ? rangeButtons(range) : ""}</div>
        <div data-chart style="margin-top:8px"></div>
        ${ctx.others.length ? `<label class="fp-sm" style="display:flex;gap:8px;align-items:center;margin-top:8px">Comparer à <select class="fp-select" data-compare><option value="">l'indice seul</option>${ctx.others.map(o => `<option value="${o.id}" ${o.id === ctx.compare?.pf.id ? "selected" : ""}>${esc(o.name)}</option>`).join("")}</select></label><div data-table></div>` : ""}
      </section>
      <section class="fp-card"><h2 class="fp-h3">Allocation</h2>${weightBars(Object.keys(CLASSES).map(k => ({ key: k, label: CLASSES[k], value: snap.classes[k] || 0 })).concat(snap.classes.couverture ? [{ label: "Puts", value: snap.classes.couverture }] : []), v => pct(v), true)}
        <h3 class="fp-h3" style="margin-top:14px;font-size:14.5px">Si demain…</h3><table class="ge-table" style="margin-top:2px"><tbody>
          <tr><td><button type="button" class="ge-why" data-explain="duration">les taux montaient de 1 point</button></td><td>${snap.dv01 ? gain(rateImpact(snap, 0.01), signedEur(rateImpact(snap, 0.01))) : "aucun effet direct"}</td></tr>
          <tr><td><button type="button" class="ge-why" data-explain="beta">ton indice perdait 5 %</button></td><td>${gain(-0.05 * snap.risk.beta, signedEur(-0.05 * snap.risk.beta * snap.value))}</td></tr>
          <tr><td><button type="button" class="ge-why" data-crash>un krach survenait</button></td><td>${gain(crash, signedEur(crash))}</td></tr></tbody></table>${snap.hedges.some(h => h.kind === "put") ? `<p class="fp-sm fp-muted" style="margin-top:6px">Un put protège surtout des grandes baisses : un krach peut te coûter moins qu'une baisse de 5 %.</p>` : ""}</section>
    </div>
    <section class="fp-card"><h2 class="fp-h3" style="margin-bottom:4px">À regarder maintenant</h2>
      ${points3.map((p, i) => `<div class="ge-todo"><div><b>${esc(p.title)}</b><div class="fp-muted">${esc(p.text)}</div></div><button type="button" class="fp-btn fp-btn-sm fp-btn-subtle" data-todo="${i}">${esc(p.action)}</button></div>`).join("")}</section>`;
  wireExplain(el, ctx);
  $("[data-crash]", el).addEventListener("click", () => ctx.go("risque", "scenarios/krach"));
  $$("[data-key]", el).forEach(b => b.addEventListener("click", () => ctx.go("portefeuille", b.dataset.key)));
  $$("[data-todo]", el).forEach(b => b.addEventListener("click", () => points3[b.dataset.todo].act()));
  $("[data-compare]", el)?.addEventListener("change", e => ctx.setCompare(e.target.value));
  $$("[data-range]", el).forEach(b => b.addEventListener("click", () => { range = b.dataset.range; $$("[data-range]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); chart(); }));

  /** Performances de la période affichée ; le risque est toujours celui d'aujourd'hui. */
  function compareTable(mine, theirs, from) {
    const a = ctx, b = ctx.compare;
    const rows = [[`Performance depuis le ${shortDate(m.days[from])}`, signedPct(mine), signedPct(theirs)], ["Volatilité", pct(a.snap.risk.vol), pct(b.snap.risk.vol)], ["VaR 95 %, 1 jour", eur(a.snap.risk.varEur), eur(b.snap.risk.varEur)], ["Actions", pct(a.snap.classes.actions), pct(b.snap.classes.actions)]];
    return `<table class="ge-table" style="margin-top:10px"><thead><tr><th></th><th>${esc(a.pf.name)}</th><th>${esc(b.pf.name)}</th></tr></thead><tbody>${rows.map(([l, x, y]) => `<tr><td>${l}</td><td>${x}</td><td>${y}</td></tr>`).join("")}</tbody></table>`;
  }

  function chart() {
    if (!started) { $("[data-chart]", el).innerHTML = `<p class="fp-muted" style="padding:34px 0">Avance d'un jour ou d'une semaine pour voir ta performance se dessiner face à l'indice.</p>`; return; }
    const from = Math.max(pf.start, rangeStart(m.days, t, range)), n = t - from;
    // Avant sa création, un portefeuille n'a pas de courbe. Sa base est le capital versé.
    const rebased = (values, start, capital) => {
      const at = d => (d < start ? NaN : values[d - start]);
      const base = from <= start ? capital : at(from);
      return [...Array(n + 1)].map((_, k) => at(from + k) / base - 1);
    };
    const bench = [0];
    for (let d = from + 1; d <= t; d++) bench.push((1 + bench.at(-1)) * (1 + ctx.benchReturn(d)) - 1);
    const series = [{ name: "Toi", color: "--chart-1", values: rebased(ctx.now.values, pf.start, pf.capital) }, { name: "Indice", color: "--chart-2", values: bench }];
    if (ctx.compare) series.push({ name: ctx.compare.pf.name, color: "--chart-3", dash: true, values: rebased(ctx.compare.now.values, ctx.compare.pf.start, ctx.compare.pf.capital) });
    const g = series[0].values.at(-1) - bench.at(-1);
    $("[data-headline]", el).textContent = headline(g);
    $("[data-period]", el).textContent = `Du ${date(m.days[from])} au ${date(m.days[t])} : ${signedPct(series[0].values.at(-1))} contre ${signedPct(bench.at(-1))}`;
    if (ctx.compare) $("[data-table]", el).innerHTML = compareTable(series[0].values.at(-1), series[2].values.at(-1), from);
    lineChart($("[data-chart]", el), { days: m.days.slice(from, t + 1), series, format: (v, axis) => (axis ? pct(v, Math.abs(v) < 0.02 && v ? 1 : 0) : signedPct(v)), label: "Performance cumulée" });
  }
  chart();
}
