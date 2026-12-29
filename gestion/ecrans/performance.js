/* finance-prep · gestion/ecrans/performance.js : « Pourquoi cet écart avec l'indice ? » */

import { $, $$, esc } from "../../shared/js/utils.js";
import { BY_ID } from "../moteur/univers.js";
import { ratios, rollingSharpe } from "../moteur/calculs.js";
import { TRADING_DAYS } from "../moteur/stats.js";
import { replay, periodPnl } from "../moteur/portefeuille.js";
import { attribution, monthlyReturns, drawdowns } from "../moteur/attribution.js";
import { lineChart, rangeButtons, rangeStart, signedBars } from "./graphiques.js";
import { kpi, wireExplain } from "./tableau.js";
import { signedEur, signedPct, pct, num, points, date, gain } from "./format.js";

let everyLine = false, lineMode = "indice";
const ROLL = 126;
let range = "1a", curve = "ecart", table = "ecart";
const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

/** Causes de l'écart, triées par taille. `share` : poids moyen moins poids dans l'indice. */
export function causes(a, equityShare) {
  const base = { actions: equityShare, obligations: 1 - equityShare, or: 0, liquidites: 0 };
  const name = { actions: "d'actions", obligations: "d'obligations", or: "d'or", liquidites: "de liquidités" };
  return [
    { key: "choix-actions", label: "Choix des actions", value: a.selection.actions },
    { key: "choix-obligations", label: "Choix des obligations", value: a.selection.obligations },
    ...Object.keys(base).filter(k => Math.abs(a.weights[k] - base[k]) > 5e-4).map(k => ({ key: `poids-${k}`, cls: k, share: a.weights[k] - base[k], label: `${a.weights[k] > base[k] ? (base[k] ? "Plus" : "Avoir") : "Moins"} ${base[k] ? name[k] : { or: "de l'or", liquidites: "des liquidités" }[k]}`, value: a.allocation[k] })),
    { key: "couvertures", label: "Couvertures", value: a.hedge },
    { key: "frais", label: "Frais d'ordres", value: a.fees }
  ].filter(c => Math.abs(c.value) >= 0.5).sort((x, y) => Math.abs(y.value) - Math.abs(x.value));
}

/** « grâce au choix des actions », « à cause du choix des actions ». */
const because = (c, good) => {
  const [to, of] = c.key.startsWith("choix") ? ["au ", "du "] : ["aux ", "des "];
  if (c.cls) return `${good ? "grâce à" : "à cause de"} ${{ liquidites: "tes liquidités", or: "ton or", actions: `ta part d'actions plus ${c.share > 0 ? "forte" : "faible"} que la sienne`, obligations: `ta part d'obligations plus ${c.share > 0 ? "forte" : "faible"} que la sienne` }[c.cls]}`;
  return `${good ? `grâce ${to}` : `à cause ${of}`}${c.label.replace(/^./, x => x.toLowerCase())}`;
};

/** Période affichée et sa décomposition : partagée avec les explications. */
export function period(ctx, key = range) {
  const from = Math.max(ctx.pf.start, rangeStart(ctx.m.days, ctx.t, key));
  return { from, ...attribution(ctx.m, ctx.pf, ctx.now, from, ctx.t, ctx.profile.equityShare) };
}

/** Gain en euros d'une ligne sur la période affichée. */
export function lineGain(ctx, id) {
  const { from } = period(ctx);
  return periodPnl(ctx.m, replay(ctx.m, ctx.pf, from), ctx.now, from, ctx.t).find(x => x.id === id)?.pnl || 0;
}

/** Ratios de la dernière année : une ligne = une question, toi puis l'indice. */
function ratioTable(ctx) {
  const x = ratios(ctx.m, ctx.t, ctx.pf, ctx.now.values, ctx.profile.equityShare);
  if (!x) return `<p style="margin-top:6px"><b>Historique insuffisant.</b> Il faut au moins 60 séances depuis ton départ, soit environ trois mois. Avance le temps pour voir ces ratios.</p>`;
  const { mine: a, bench: b } = x, none = "–", r2 = v => (v === null || !Number.isFinite(v) ? none : num(v));
  const rows = [
    ["calculs/sharpe", "Sharpe", "rendement au-dessus du taux sans risque, par point de volatilité", r2(a.sharpe), r2(b.sharpe)],
    ["calculs/sortino", "Sortino", "même idée, en ne comptant que les mauvais jours", r2(a.sortino), r2(b.sortino)],
    ["calculs/treynor", "Treynor", "rendement au-dessus du taux sans risque, par unité de bêta", Math.abs(a.beta) < 0.05 ? none : pct(a.treynor), pct(b.treynor)],
    ["calculs/alpha", "Alpha de Jensen", "rendement que ton bêta n'explique pas", signedPct(x.alpha), none],
    ["calculs/beta", "Bêta", "ta sensibilité à l'indice", num(a.beta), "1,00"],
    ["calculs/information", "Ratio d'information", `ton avance par point d'écart de suivi (${pct(x.te)})`, r2(x.information), none],
    ["calmar", "Calmar", "rendement annuel divisé par la pire baisse", r2(a.calmar), r2(b.calmar)],
    ["calculs/volatilite", "Volatilité", "telle que tu l'as vécue", pct(a.sigma), pct(b.sigma)],
    ["calculs/drawdown", "Pire baisse", "du sommet au creux, jour par jour", pct(-a.mdd), pct(-b.mdd)],
    ["calculs/twr", "TWR et MWR", "égaux ici : tu n'as rien versé ni retiré", signedPct(a.total), signedPct(b.total)]
  ];
  const better = a.sharpe > b.sharpe, near = Math.abs(a.sharpe - b.sharpe) < 0.15;
  return `<p style="margin-top:6px"><b>${near ? "À peu près autant que l'indice : l'écart est trop petit pour conclure." : better ? "Oui, tu as été mieux payé que l'indice pour chaque point de risque." : "Non, l'indice a mieux payé chaque point de risque."}</b> Ton Sharpe est de ${num(a.sharpe)}, le sien de ${num(b.sharpe)}.</p>
    <table class="ge-table ge-ratios" style="margin-top:8px"><thead><tr><th>${x.n === TRADING_DAYS ? "Sur un an (252 séances)" : `Sur ${x.n} séances, annualisé`}</th><th>Toi</th><th>Indice</th></tr></thead><tbody>${rows.map(([k, l, w, p, q]) => `<tr><td><button type="button" class="ge-why" data-ratio="${k}">${l}</button><span class="ge-small">${w}</span></td><td><b>${p}</b></td><td>${q}</td></tr>`).join("")}</tbody></table>
    ${x.n < TRADING_DAYS ? `<p class="fp-sm fp-muted" style="margin-top:8px">Moins d'un an d'historique : ces chiffres annualisés peuvent encore beaucoup bouger.</p>` : ""}`;
}

export function renderPerformance(el, ctx) {
  const { m, t, pf } = ctx;
  const head = `<div class="fp-page-head"><div><div class="fp-kicker">${esc(pf.name)} · ${date(m.days[t])}</div><h1 class="fp-h1" style="margin-top:2px">Pourquoi cet écart avec l'indice\u00a0?</h1></div>`;
  if (t === pf.start) {
    el.innerHTML = `${head}</div><section class="fp-card"><p>Ton portefeuille démarre aujourd'hui. Avance d'un mois : cet écran montrera ce qui t'a fait gagner ou perdre face à l'indice.</p><button type="button" class="fp-btn fp-btn-primary" data-ahead style="margin-top:12px">Avancer d'un mois</button></section>`;
    $("[data-ahead]", el).addEventListener("click", ctx.nextMonth);
    return;
  }
  const a = period(ctx), pts = x => x / a.start;
  const mine = a.end / a.start - 1, bench = a.bench / a.start - 1, gap = mine - bench;
  const list = causes(a, ctx.profile.equityShare);
  const up = list.filter(c => c.value > 0)[0], down = list.filter(c => c.value < 0)[0];
  const versus = lineMode === "indice";
  const lines = (versus ? Object.entries(a.lines) : periodPnl(m, replay(m, pf, a.from), ctx.now, a.from, t).map(x => [x.id, x.pnl])).map(([id, value]) => ({ key: id, label: BY_ID[id].name, value })).sort((x, y) => y.value - x.value);
  const best = lines.filter(l => l.value > 0).slice(0, 4), worst = lines.filter(l => l.value < 0).slice(-4);
  const valueAt = d => (d === pf.start ? pf.capital : ctx.now.values[d - pf.start]);
  const mineSeries = [], benchSeries = [1];
  for (let d = a.from; d <= t; d++) { mineSeries.push(valueAt(d) / a.start); if (d > a.from) benchSeries.push(benchSeries.at(-1) * (1 + ctx.benchReturn(d))); }
  const fall = drawdowns(mineSeries), worstFall = Math.min(...fall), benchFall = drawdowns(benchSeries);
  const text = v => `${signedEur(v)}<span class="ge-small">${points(pts(v), 2)}</span>`;

  el.innerHTML = `
    ${head}${rangeButtons(range)}</div>
    <div class="ge-kpis">
      ${kpi("periode", "Toi", signedPct(mine), `depuis le ${date(m.days[a.from])}${range === "1a" && t - a.from === TRADING_DAYS ? ", soit 252 séances" : ""}`)}
      ${kpi("periode", "Ton indice", signedPct(bench), `${pct(ctx.profile.equityShare, 0)} actions, ${pct(1 - ctx.profile.equityShare, 0)} obligations`)}
      ${kpi("periode", "Écart", points(gap), gain(a.gap, signedEur(a.gap)))}
      ${kpi("baisse", "Pire baisse", pct(worstFall), `l'indice : ${pct(Math.min(...benchFall))}`)}
    </div>
    <div class="ge-two is-even">
      <section class="fp-card"><h2 class="fp-h3">D'où vient l'écart</h2>
        <p style="margin-top:6px"><b>${Math.abs(gap) < 5e-4 ? "Tu fais jeu égal avec l'indice." : gap > 0 ? `Tu devances l'indice${up ? `, surtout ${because(up, true)}` : ""}.` : `L'indice te devance${down ? `, surtout ${because(down)}` : ""}.`}</b>${gap > 0 && down ? ` Ton avance a été réduite ${because(down)}.` : gap < 0 && up ? ` Ton retard a été réduit ${because(up, true)}.` : ""}</p>
        ${signedBars(list, text)}
        <div class="ge-total"><span>Écart total</span><b>${text(a.gap)}</b></div>
        <p class="fp-sm fp-muted" style="margin-top:8px">Dont effet du change : <button type="button" class="ge-why" data-explain="devises">${signedEur(a.currency)}</button>, déjà réparti dans les lignes ci-dessus.</p></section>
      <section class="fp-card"><div class="ge-card-head"><h2 class="fp-h3">Les titres qui ont compté</h2><div class="ge-seg" role="group" aria-label="Mesure"><button type="button" data-lines="indice" aria-pressed="${versus}">Face à l'indice</button><button type="button" data-lines="gain" aria-pressed="${!versus}">En gain</button></div></div><p class="fp-sm fp-muted" style="margin-top:6px">${versus ? "Avance ou retard de chaque ligne sur l'indice de sa classe. Ce n'est pas son gain." : "Ce que chaque ligne t'a rapporté ou coûté en euros, coupons et frais compris."}</p>
        ${lines.length ? signedBars(everyLine ? lines : [...best, ...worst], text) + (lines.length > best.length + worst.length ? `<button type="button" class="ge-link" data-all style="margin-top:10px">${everyLine ? "Voir moins" : `Voir les ${lines.length} lignes`}</button>` : "") : `<p style="margin-top:10px">Tu n'as détenu ni action ni obligation sur cette période.</p>`}</section>
    </div>
    <section class="fp-card"><div class="ge-card-head"><h2 class="fp-h3" data-title></h2><div class="ge-seg" role="group" aria-label="Courbe"><button type="button" data-curve="ecart">Écart</button><button type="button" data-curve="baisse">Baisses</button><button type="button" data-curve="sharpe">Sharpe glissant</button></div></div><div data-chart style="margin-top:8px"></div></section>
    <section class="fp-card"><div class="ge-card-head"><div><h2 class="fp-h3">Mois par mois, depuis le départ</h2><p class="fp-sm fp-muted" data-count></p></div><div class="ge-seg" role="group" aria-label="Tableau des mois"><button type="button" data-months="ecart">Écart</button><button type="button" data-months="toi">Toi</button></div></div><div data-grid></div></section>
    <section class="fp-card" data-ratios><h2 class="fp-h3">Et compte tenu du risque\u00a0?</h2>${ratioTable(ctx)}</section>`;
  wireExplain(el, ctx);
  $$("[data-range]", el).forEach(b => b.addEventListener("click", () => { range = b.dataset.range; const y = window.scrollY; renderPerformance(el, ctx); window.scrollTo(0, y); $(`[data-range="${range}"]`, el).focus({ preventScroll: true }); }));
  $("[data-all]", el)?.addEventListener("click", () => { everyLine = !everyLine; const y = window.scrollY; renderPerformance(el, ctx); window.scrollTo(0, y); $("[data-all]", el).focus({ preventScroll: true }); });
  $$("[data-ratio]", el).forEach(b => b.addEventListener("click", () => { const [view, id] = b.dataset.ratio.split("/"); if (id) ctx.go(view, id); else ctx.explain(view); }));
  $$("[data-lines]", el).forEach(b => b.addEventListener("click", () => { lineMode = b.dataset.lines; const y = window.scrollY; renderPerformance(el, ctx); window.scrollTo(0, y); $(`[data-lines="${lineMode}"]`, el).focus({ preventScroll: true }); }));
  $$("[data-signed]", el).forEach(b => b.addEventListener("click", () => (BY_ID[b.dataset.signed] ? ctx.explain("effetLigne", b.dataset.signed) : ctx.explain("cause", b.dataset.signed))));

  const drawCurve = () => {
    $("[data-chart-note]", el)?.remove();
    $$("[data-curve]", el).forEach(b => b.setAttribute("aria-pressed", b.dataset.curve === curve));
    $("[data-title]", el).textContent = { ecart: "Quand l'écart s'est creusé", baisse: "Baisse depuis le dernier sommet", sharpe: "Ton rendement paie-t-il ton risque\u00a0?" }[curve];
    const days = m.days.slice(a.from, t + 1), box = $("[data-chart]", el);
    if (curve === "sharpe") {
      // Six mois glissants, sur tout l'historique : une période plus courte n'aurait qu'un point.
      const n = t - pf.start;
      if (n < ROLL + 5) { box.className = ""; box.innerHTML = `<p class="fp-muted" style="padding:30px 0">Historique insuffisant : il faut ${ROLL} séances, soit six mois. Tu en as ${n}.</p>`; return; }
      const f = Array.from({ length: n }, (_, k) => m.riskFree[pf.start + k] / TRADING_DAYS);
      const mineR = Array.from({ length: n }, (_, k) => valueAt(pf.start + k + 1) / valueAt(pf.start + k) - 1), benchR = Array.from({ length: n }, (_, k) => ctx.benchReturn(pf.start + k + 1));
      lineChart(box, { days: m.days.slice(pf.start + ROLL, t + 1), series: [{ name: "Toi", color: "--chart-1", values: rollingSharpe(mineR, f, ROLL) }, { name: "Indice", color: "--chart-2", values: rollingSharpe(benchR, f, ROLL) }], format: (v, axis) => num(v, axis ? 1 : 2), label: "Ratio de Sharpe sur les six derniers mois, depuis le départ" });
      box.insertAdjacentHTML("afterend", `<p class="fp-sm fp-muted" data-chart-note>Ratio de Sharpe des ${ROLL} dernières séances, à chaque date depuis ton départ.</p>`);
      return;
    }
    lineChart(box, curve === "ecart"
      ? { days, series: [{ name: "Écart", color: "--chart-1", values: mineSeries.map((v, i) => v - benchSeries[i]) }], format: (v, axis) => (axis ? num(100 * v, 1) : points(v)), label: "Écart cumulé avec l'indice, en points" }
      : { days, series: [{ name: "Toi", color: "--chart-1", values: fall }, { name: "Indice", color: "--chart-2", values: benchFall }], format: (v, axis) => pct(v, axis ? 0 : 1), label: "Baisse depuis le dernier sommet" });
  };
  $$("[data-curve]", el).forEach(b => b.addEventListener("click", () => { curve = b.dataset.curve; drawCurve(); }));
  drawCurve();

  const months = monthlyReturns(m, pf, ctx.now.values, t, ctx.benchReturn);
  const drawMonths = () => {
    $$("[data-months]", el).forEach(b => b.setAttribute("aria-pressed", b.dataset.months === table));
    const of = x => (table === "ecart" ? x.mine - x.bench : x.mine);
    const won = months.filter(x => x.mine > x.bench).length, top = Math.max(...months.map(x => Math.abs(of(x))), 1e-6);
    $("[data-count]", el).textContent = table === "ecart" ? `Tu as battu l'indice ${won} mois sur ${months.length}.` : `${months.filter(x => x.mine > 0).length} mois gagnants sur ${months.length}.`;
    $("[data-count]", el).textContent += " Les rendements se composent : l'année n'est pas la somme des mois.";
    $("[data-grid]", el).innerHTML = [...new Set(months.map(x => x.year))].reverse().map(y => {
      const mine = months.filter(x => x.year === y), all = k => mine.reduce((v, x) => v * (1 + x[k]), 1) - 1;
      const total = table === "ecart" ? all("mine") - all("bench") : all("mine");
      return `<div class="ge-year"><div><b>${y}</b> <span class="${total > 0 ? "ge-up" : total < 0 ? "ge-down" : ""}">${table === "ecart" ? points(total) : signedPct(total)}</span></div><div class="ge-months">${MONTHS.map((label, k) => {
        const x = mine.find(z => z.month === k);
        if (!x) return `<span class="is-empty">${label}</span>`;
        const v = of(x), tone = Math.round((Math.abs(v) / top) * 42);
        return `<span style="background:color-mix(in srgb, var(${v >= 0 ? "--success" : "--error"}) ${tone}%, var(--card))" title="Toi ${signedPct(x.mine)}, indice ${signedPct(x.bench)}">${label}<b>${signedPct(v).replace(/\s?%$/, "")}</b></span>`;
      }).join("")}</div></div>`;
    }).join("");
  };
  $$("[data-months]", el).forEach(b => b.addEventListener("click", () => { table = b.dataset.months; drawMonths(); }));
  drawMonths();
}
