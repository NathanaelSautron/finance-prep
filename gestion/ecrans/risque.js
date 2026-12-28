/* finance-prep · gestion/ecrans/risque.js : « Que puis-je perdre ? » */

import { $, $$, esc } from "../../shared/js/utils.js";
import { BY_ID } from "../moteur/univers.js";
import { benchmarkReturns } from "../moteur/marche.js";
import { stdev, TRADING_DAYS } from "../moteur/stats.js";
import { WINDOW, LEVELS, lossEstimates, reduceRisk, correlationMatrix, diversification } from "../moteur/risque.js";
import { lineChart, histogram } from "./graphiques.js";
import { kpi, wireExplain } from "./tableau.js";
import { eur, pct, num, signedEur, signedPct, date, shortDate } from "./format.js";

export const settings = { level: 0.95, horizon: 1 };
const HORIZONS = [[1, "1 jour"], [10, "10 jours"]];
export const METHODS = { historique: "Historique", normale: "Loi normale", recente: "Jours récents" };
const ONE_IN = { 0.9: "dix", 0.95: "vingt", 0.99: "cent" };
let pair = null;

export function renderRisk(el, ctx) {
  const { m, t, pf, snap } = ctx, { risk, items } = snap;
  const head = `<div class="fp-page-head"><div><div class="fp-kicker">${esc(pf.name)} · ${date(m.days[t])}</div><h1 class="fp-h1" style="margin-top:2px">Que puis-je perdre\u00a0?</h1></div>`;
  if (!items.length) {
    el.innerHTML = `${head}</div><section class="fp-card"><p>Tu ne détiens que des liquidités : tu n'as presque rien à perdre d'un jour à l'autre. Essaie un premier achat pour voir le risque apparaître.</p><button type="button" class="fp-btn fp-btn-primary" data-try style="margin-top:12px">Essayer un fonds d'actions</button></section>`;
    $("[data-try]", el).addEventListener("click", () => ctx.openWhatIf({ FMON: 0.3 }, "liquidites"));
    return;
  }
  const byRisk = [...items].sort((a, b) => b.riskShare - a.riskShare);
  const top = byRisk[0], max = Math.max(...items.map(l => Math.max(l.weight, l.riskShare)));
  const spread = diversification(m, t, snap);
  const days = m.days.slice(t - WINDOW + 1, t + 1);
  const worst = [...snap.series].map((r, k) => ({ r, d: t - WINDOW + 1 + k })).sort((a, b) => a.r - b.r).slice(0, 5);
  const big = [...items].sort((a, b) => b.weight - a.weight).slice(0, 8), ids = big.map(l => l.id), corr = correlationMatrix(m, t, ids);

  el.innerHTML = `
    ${head}</div>
    <section class="fp-card"><div class="ge-card-head"><h2 class="fp-h3">Ta perte possible</h2><div class="fp-row fp-wrap" style="gap:8px">
        <div class="ge-seg" role="group" aria-label="Seuil">${LEVELS.map(l => `<button type="button" data-level="${l}">${pct(l, 0)}</button>`).join("")}</div>
        <div class="ge-seg" role="group" aria-label="Horizon">${HORIZONS.map(([h, l]) => `<button type="button" data-horizon="${h}">${l}</button>`).join("")}</div></div></div>
      <div data-loss style="margin-top:10px"></div><div data-hist style="margin-top:14px"></div>
      <details style="margin-top:10px"><summary style="cursor:pointer;font-weight:600">Tes cinq pires journées, avec tes poids d'aujourd'hui</summary><table class="ge-table" style="margin-top:8px"><thead><tr><th>Date</th><th>Perte</th><th>Surtout à cause de</th></tr></thead><tbody>${worst.map(w => { const l = [...items].sort((a, b) => a.weight * m.ret[a.id][w.d] - b.weight * m.ret[b.id][w.d])[0]; return `<tr><td>${shortDate(m.days[w.d])}</td><td>${signedEur(w.r * snap.value)}<span class="ge-small">${signedPct(w.r, 2)}</span></td><td>${esc(BY_ID[l.id].name)}<span class="ge-small">${signedPct(m.ret[l.id][w.d])}</span></td></tr>`; }).join("")}</tbody></table></details></section>
    <div class="ge-kpis">
      ${kpi("volatilite", "Volatilité", pct(risk.vol), `l'indice : ${pct(risk.benchVol)}`)}
      ${kpi("beta", "Bêta", num(risk.beta), "face à ton indice")}
      ${kpi("te", "Écart de suivi", pct(risk.te), "tracking error")}
      ${kpi("diversification", "Diversification", `${num(Math.max(0, 100 * (spread.alone - risk.vol)), 1)} pt`, "de volatilité en moins, grâce au mélange")}
    </div>
    <div class="ge-two is-even">
      <section class="fp-card"><h2 class="fp-h3">Qui porte le risque</h2><p style="margin-top:6px"><b>${esc(BY_ID[top.id].name)} porte ${pct(top.riskShare, 0)} du risque</b>, pour ${pct(top.weight, 0)} du portefeuille.</p>
        <div class="fp-row fp-wrap" style="gap:8px;margin-top:12px"><button type="button" class="fp-btn fp-btn-primary" data-less>Réduire mon risque de 20 %</button><button type="button" class="fp-btn" data-trim>Alléger ${esc(BY_ID[top.id].name)}</button></div>
        <div class="ge-legend"><span><i style="background:var(--chart-1)"></i>Part du risque</span><span><i style="background:var(--chart-2)"></i>Poids</span></div>
        <div class="ge-pairs">${byRisk.map(l => `<button type="button" data-risk="${l.id}"><span>${esc(BY_ID[l.id].name)}</span><span class="ge-pair"><i style="width:${(100 * Math.max(0, l.riskShare)) / max}%${l.riskShare <= 0 ? ";min-width:0" : ""}"></i><i style="width:${(100 * l.weight) / max}%"></i></span><span class="ge-num"><b>${pct(l.riskShare)}</b><br>${pct(l.weight)}</span></button>`).join("")}</div>
</section>
      <div class="fp-stack" style="gap:16px"><section class="fp-card"><h2 class="fp-h3">Qui bouge avec qui</h2><p class="fp-sm fp-muted" style="margin-top:6px">Corrélation de tes ${ids.length} plus grosses lignes. 1 : elles bougent ensemble ; 0 : sans lien ; négatif : en sens opposé.</p>
        <div class="ge-corr" style="--n:${ids.length}" role="group" aria-label="Corrélations"><span></span>${ids.map((_, j) => `<span class="is-head">${j + 1}</span>`).join("")}${ids.map((id, i) => `<span class="is-name">${i + 1}. ${esc(BY_ID[id].name)}</span>${ids.map((other, j) => (i === j ? `<span class="is-self">1</span>` : `<button type="button" data-pair="${i},${j}" style="background:color-mix(in srgb, var(${corr[i][j] >= 0 ? "--chart-1" : "--chart-2"}) ${Math.round(Math.abs(corr[i][j]) * 62)}%, var(--card))" aria-label="${esc(BY_ID[id].name)} et ${esc(BY_ID[other].name)} : ${num(corr[i][j])}">${num(corr[i][j], 1)}</button>`)).join("")}`).join("")}</div>
        <p data-said aria-live="polite" style="margin-top:12px"></p></section>
    <section class="fp-card"><h2 class="fp-h3">Le risque change avec le marché</h2><p class="fp-sm fp-muted" style="margin-top:4px">Volatilité sur 60 séances glissantes, avec tes poids d'aujourd'hui. La carte Volatilité porte sur deux ans entiers.</p><div data-roll style="margin-top:8px"></div></section></div>
    </div>`;
  wireExplain(el, ctx);
  $$("[data-risk]", el).forEach(b => b.addEventListener("click", () => ctx.explain("partRisque", b.dataset.risk)));
  $("[data-less]", el).addEventListener("click", () => ctx.openWhatIf(reduceRisk(snap, ctx.evaluate, risk.varEur * 0.8), "liquidites"));
  $("[data-trim]", el).addEventListener("click", () => ctx.openWhatIf({ [top.id]: top.weight / 2 }, "liquidites"));

  const say = () => {
    const [i, j] = pair && pair[0] < ids.length && pair[1] < ids.length ? pair : closest();
    const r = corr[i][j], a = esc(BY_ID[ids[i]].name), b = esc(BY_ID[ids[j]].name);
    $$("[data-pair]", el).forEach(x => x.setAttribute("aria-pressed", x.dataset.pair === `${i},${j}`));
    $("[data-said]", el).innerHTML = ids.length < 2 ? "Il faut au moins deux lignes pour calculer une corrélation." : `<b>${a} et ${b} : ${num(r)}.</b> ${r > 0.7 ? "Elles bougent presque ensemble : l'une protège peu de l'autre." : r > 0.3 ? "Elles bougent en partie ensemble : la diversification est réelle, mais limitée." : r > -0.1 ? "Elles suivent chacune leur chemin : elles se diversifient bien." : "Elles bougent plutôt en sens opposé : l'une amortit les chocs de l'autre."}`;
  };
  const closest = () => { let best = [0, 0], v = -2; corr.forEach((row, i) => row.forEach((r, j) => { if (j > i && r > v) { v = r; best = [i, j]; } })); return best; };
  $$("[data-pair]", el).forEach(b => b.addEventListener("click", () => { pair = b.dataset.pair.split(",").map(Number); say(); }));
  say();

  const loss = () => {
    const { level, horizon } = settings, est = lossEstimates(snap.series, level, horizon), v = snap.value, h = est.historique;
    $$("[data-level]", el).forEach(b => b.setAttribute("aria-pressed", Number(b.dataset.level) === level));
    $$("[data-horizon]", el).forEach(b => b.setAttribute("aria-pressed", Number(b.dataset.horizon) === horizon));
    $("[data-loss]", el).innerHTML = `<p style="font-size:17px;line-height:1.5;min-height:3em">${horizon === 1 ? `Un jour sur ${ONE_IN[level]}` : `Une période de dix jours sur ${ONE_IN[level]}`}, tu peux t'attendre à perdre <b>au moins ${eur(h.var * v)}</b>. ${horizon === 1 ? "Ces jours-là" : "Dans ces cas-là"}, la perte moyenne serait de <b>${eur(h.es * v)}</b>.</p>
      <table class="ge-table ge-ba" style="margin-top:12px"><thead><tr><th>Méthode</th><th><span class="ge-wide">Perte au seuil (</span>VaR<span class="ge-wide">)</span></th><th><span class="ge-wide">Moyenne au-delà (</span>ES<span class="ge-wide">)</span></th></tr></thead><tbody>${Object.entries(METHODS).map(([k, l]) => `<tr><td><button type="button" class="ge-why" data-explain="methode" data-arg="${k}">${l}</button></td><td>${k === "historique" ? `<b>${eur(est[k].var * v)}</b>` : eur(est[k].var * v)}</td><td>${eur(est[k].es * v)}</td></tr>`).join("")}</tbody></table><p class="fp-sm fp-muted" style="margin-top:8px">Trois estimations de la même perte : d'après tes jours passés, d'après une courbe normale, ou en donnant plus de poids aux jours récents. Leur écart montre que ce chiffre reste incertain.${horizon > 1 ? " Le graphique montre des pertes sur un jour ; celles sur dix jours en sont déduites." : ""}</p>`;
    wireExplain($("[data-loss]", el), ctx);
    histogram($("[data-hist]", el), { values: snap.series, cut: -lossEstimates(snap.series, level, 1).historique.var, cutLabel: `VaR ${pct(level, 0)}`, euros: snap.value });
  };
  $$("[data-level]", el).forEach(b => b.addEventListener("click", () => { settings.level = Number(b.dataset.level); loss(); }));
  $$("[data-horizon]", el).forEach(b => b.addEventListener("click", () => { settings.horizon = Number(b.dataset.horizon); loss(); }));
  loss();

  const bench = benchmarkReturns(m, ctx.profile.equityShare, t - WINDOW + 1, t), N = 60;
  const roll = s => Array.from({ length: WINDOW - N + 1 }, (_, k) => stdev(s.subarray(k, k + N)) * Math.sqrt(TRADING_DAYS));
  lineChart($("[data-roll]", el), { days: days.slice(N - 1), series: [{ name: "Toi", color: "--chart-1", values: roll(snap.series) }, { name: "Indice", color: "--chart-2", values: roll(bench) }], format: (v, axis) => pct(v, axis ? 0 : 1), label: "Volatilité sur 60 séances" });
}
