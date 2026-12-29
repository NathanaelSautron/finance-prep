/* finance-prep · gestion/ecrans/construction.js : « Comment faire mieux ? » */

import { $, $$, esc } from "../../shared/js/utils.js";
import { BY_ID, INSTRUMENTS } from "../moteur/univers.js";
import { isAlive, benchmarkReturns } from "../moteur/marche.js";
import { TRADING_DAYS, mean, stdev } from "../moteur/stats.js";
import { WINDOW } from "../moteur/risque.js";
import { limitsOf, cashFloor } from "../moteur/mandat.js";
import { covarianceMatrix, equilibrium, blackLitterman, constraints, portfolioVol, riskParity } from "../moteur/construction.js";
import { riskReturn } from "./graphiques.js";
import { wireExplain } from "./tableau.js";
import { run } from "./long.js";
import { pct, num, parsePct } from "./format.js";

export const RECIPES = {
  sharpe: { name: "Sharpe maximal", text: "Le plus de rendement attendu par point de risque." },
  variance: { name: "Variance minimale", text: "Le moins de risque possible, sans regarder le rendement." },
  parite: { name: "Parité de risque", text: "Chaque ligne apporte la même part du risque." },
  egal: { name: "Équipondéré", text: "Le même poids partout. Simple, et souvent difficile à battre." },
  bl: { name: "Black-Litterman", text: "Le marché comme point de départ, corrigé par tes propres vues." }
};
const NOISE = 0.01, FUNDS = ["FMON", "FEUR", "FETA", "FENT", "OR"];
export const plan = { recipe: "sharpe", cap: null, premium: 0.03, source: "marche", funds: false, mandate: true, views: [] };
/** Dernier résultat affiché, relu par les explications. */
export const result = {};

const single = id => BY_ID[id].kind === "stock" || ["entreprises", "haut-rendement"].includes(BY_ID[id].sector);
const reason = () => `Construction : ${RECIPES[plan.recipe].name}`;

export function renderConstruction(el, ctx) {
  const { m, t, snap, pf } = ctx, L = limitsOf(pf), eq = ctx.profile.equityShare;
  const alive = id => isAlive(m, id, t), held = snap.items.map(l => l.id);
  const empty = held.length < 2, ids = [...new Set([...held, ...(empty || plan.funds ? FUNDS : [])])].filter(alive);
  const now = ids.map(id => snap.items.find(l => l.id === id)?.weight || 0), invested = now.reduce((a, b) => a + b, 0);
  const total = invested > 0.5 ? invested : 1 - Math.max(0.03, cashFloor(pf));
  plan.views = plan.views.filter(v => ids.includes(v.id));
  // Avec « Respecter mon mandat », le plafond ne dépasse jamais celui de la règle.
  const top = plan.mandate ? Math.min(0.4, L.line) : 0.4, cap = Math.min(plan.cap ?? L.line, top);
  const c = constraints(ids, total, { cap, ...(plan.mandate ? { min: (L.equityMin || 0) * 1.02, max: (L.equityMax || 1) * 0.98 } : {}) });
  const S = covarianceMatrix(m, t, ids), rf = m.riskFree[t], free = INSTRUMENTS.filter(i => ids.includes(i.id));
  const pi = equilibrium(m, t, ids, eq, plan.premium);
  const views = plan.views.map(v => ({ index: ids.indexOf(v.id), excess: v.value - rf, confidence: v.confidence }));
  const mu = plan.recipe === "bl" ? blackLitterman(pi, S, views) : plan.source === "marche" ? pi : ids.map(id => TRADING_DAYS * (mean(m.ret[id].subarray(t - WINDOW + 1, t + 1)) - mean(m.riskFree.subarray(t - WINDOW, t)) / TRADING_DAYS));
  const point = w => ({ x: portfolioVol(w, S), y: rf + w.reduce((s, x, i) => s + x * mu[i], 0) });

  el.innerHTML = `
    <div class="fp-page-head"><div><div class="fp-kicker">${esc(pf.name)}</div><h1 class="fp-h1" style="margin-top:2px">Comment faire mieux\u00a0?</h1></div></div>
    <div class="ge-chips" role="group" aria-label="Méthode">${Object.entries(RECIPES).map(([k, r]) => `<button type="button" class="ge-chip" data-recipe="${k}" aria-pressed="${k === plan.recipe}">${r.name}</button>`).join("")}</div>
    ${plan.recipe === "bl" ? viewsHtml() : ""}
    <div class="ge-two is-even ge-build">
      <div class="fp-stack" style="gap:16px"><section class="fp-card"><h2 class="fp-h3">Risque et rendement attendu</h2><p class="fp-sm fp-muted" style="margin-top:4px">La courbe est la <button type="button" class="ge-why" data-explain="frontiere">frontière efficiente</button> : le meilleur rendement attendu pour chaque niveau de risque, avec tes lignes et tes contraintes.</p><div data-chart style="margin-top:8px;min-height:290px"></div></section>
    <section class="fp-card is-last"><h2 class="fp-h3">Tes réglages</h2><div class="ge-settings">
      <label class="ge-dial"><span>Poids maximal d'un titre${plan.mandate ? `<span class="ge-small">ton mandat s'arrête à ${pct(L.line, 0)}</span>` : ""}</span><b>${pct(cap, Math.abs(100 * cap - Math.round(100 * cap)) > 1e-6 ? 1 : 0)}</b><input type="range" data-cap min="${Math.min(0.03, top)}" max="${top}" step="0.01" value="${cap}"></label>
      <label class="ge-dial"><span>Ce que ton indice rapporterait en plus du taux sans risque</span><b>${pct(plan.premium)}</b><input type="range" data-premium min="0.005" max="0.07" step="0.005" value="${plan.premium}"></label>
      <div><div class="fp-sm">Rendements attendus</div><div class="ge-seg" role="group" aria-label="Rendements attendus" style="margin-top:4px"><button type="button" data-source="marche" aria-pressed="${plan.source === "marche"}" ${plan.recipe === "bl" ? "disabled" : ""}>Ceux du marché</button><button type="button" data-source="passe" aria-pressed="${plan.source === "passe" && plan.recipe !== "bl"}" ${plan.recipe === "bl" ? "disabled" : ""}>Les deux ans passés</button></div><button type="button" class="ge-link fp-sm" data-explain="attendus" style="display:block;margin-top:12px">Quelle différence entre les deux ?</button></div>
      <div class="fp-stack-sm"><label class="ge-check"><input type="checkbox" data-mandate ${plan.mandate ? "checked" : ""}> Respecter mon mandat : poids maximal d'un titre et part d'actions</label>${empty ? "" : `<label class="ge-check"><input type="checkbox" data-funds ${plan.funds ? "checked" : ""}> Ajouter les fonds et l'or au choix</label>`}</div></div>
      <p class="fp-sm fp-muted" style="margin-top:10px">${plan.mandate ? "Le curseur ne peut pas dépasser la limite de ton mandat. " : ""}Le plafond vise les actions et les obligations d'entreprise. ${invested > 0.5 ? "Tes liquidités ne changent pas." : `Tu détiens peu de titres : on suppose que tu investis ${pct(total, 0)} de ton portefeuille.`}${snap.hedges.length ? " Tes couvertures ne sont pas comptées ici." : ""} Pas de vente à découvert.</p></section></div>
      <section class="fp-card"><h2 class="fp-h3">${RECIPES[plan.recipe].name}</h2><p class="fp-sm fp-muted" style="margin-top:4px">${RECIPES[plan.recipe].text} <button type="button" class="ge-link" data-explain="recette">Comment c'est calculé</button></p><div data-out aria-live="polite" style="margin-top:10px">Calcul en cours…</div></section>
    </div>
    <section class="fp-card" data-sens ${["parite", "egal", "variance"].includes(plan.recipe) ? "hidden" : ""}><h2 class="fp-h3">Peux-tu te fier à ces poids\u00a0?</h2><div data-range>Calcul en cours…</div></section>`;
  wireExplain(el, ctx);

  const again = focus => { const y = window.scrollY; renderConstruction(el, ctx); window.scrollTo(0, y); $(focus, el)?.focus({ preventScroll: true }); };
  $$("[data-recipe]", el).forEach(b => b.addEventListener("click", () => { plan.recipe = b.dataset.recipe; again(`[data-recipe="${plan.recipe}"]`); }));
  $$("[data-source]", el).forEach(b => b.addEventListener("click", () => { plan.source = b.dataset.source; again(`[data-source="${plan.source}"]`); }));
  for (const [key, field] of [["cap", "[data-cap]"], ["premium", "[data-premium]"]]) {
    $(field, el).addEventListener("input", e => { plan[key] = Number(e.target.value); e.target.parentElement.querySelector("b").textContent = pct(plan[key], key === "cap" ? 0 : 1); });
    $(field, el).addEventListener("change", () => again(field));
  }
  $("[data-mandate]", el).addEventListener("change", e => { plan.mandate = e.target.checked; again("[data-mandate]"); });
  $("[data-funds]", el)?.addEventListener("change", e => { plan.funds = e.target.checked; again("[data-funds]"); });
  wireViews();

  if (!c) {
    $("[data-chart]", el).innerHTML = "";
    $("[data-out]", el).innerHTML = `<p><b>Tes réglages sont impossibles à respecter ensemble</b> avec ces ${ids.length} titres. Relève le poids maximal, ajoute les fonds, ou décoche le respect du mandat.</p>`;
    $("[data-sens]", el).hidden = true;
    return;
  }
  const mark = (el.dataset.run = String(Math.random()));
  run("frontiere", { S, mu, c }).then(({ path, best }) => {
    if (el.dataset.run !== mark) return;
    const w = { sharpe: () => best.w, bl: () => best.w, variance: () => path[0].w, parite: () => riskParity(S, total), egal: () => ids.map(() => total / ids.length) }[plan.recipe]();
    const mine = point(now), goal = point(w), bench = { x: stdev(benchmarkReturns(m, eq, t - WINDOW + 1, t)) * Math.sqrt(TRADING_DAYS), y: rf + (plan.source === "passe" && plan.recipe !== "bl" ? TRADING_DAYS * (mean(benchmarkReturns(m, eq, t - WINDOW + 1, t)) - mean(m.riskFree.subarray(t - WINDOW, t)) / TRADING_DAYS) : plan.premium) };
    Object.assign(result, { t, ids, S, mu, pi, rf, w, now, mine, goal, total, recipe: plan.recipe, source: plan.source, premium: plan.premium, views: plan.views.map(v => ({ ...v })) });
    riskReturn($("[data-chart]", el), { path: path.map(p => ({ x: p.vol, y: rf + p.excess })), points: [...(invested > 0.02 ? [{ name: "Toi", ...mine, color: "--chart-2", big: true }] : []), { name: RECIPES[plan.recipe].name, ...goal, color: "--chart-1", big: true }, { name: "Indice", ...bench, color: "--chart-3" }], label: "Frontière efficiente" });
    const ratio = p => (p.x > 1e-6 ? (p.y - rf) / p.x : 0), over = plan.recipe === "parite" || plan.recipe === "egal" ? ids.filter((id, i) => single(id) && w[i] > cap + 1e-6) : [];
    const rows = ids.map((id, i) => ({ id, a: now[i], b: w[i] })).sort((x, y) => y.b - x.b || y.a - x.a), max = Math.max(...rows.map(r => Math.max(r.a, r.b)));
    const turn = rows.reduce((s, r) => s + Math.abs(r.b - r.a), 0) / 2;
    $("[data-out]", el).innerHTML = `<table class="ge-table"><thead><tr><th></th><th>Toi</th><th>Proposé</th></tr></thead><tbody>
        <tr><td>Volatilité${snap.hedges.length ? `<span class="ge-small">sans tes couvertures</span>` : ""}</td><td>${pct(mine.x)}</td><td><b>${pct(goal.x)}</b></td></tr><tr><td>Rendement attendu</td><td>${pct(mine.y)}</td><td><b>${pct(goal.y)}</b></td></tr><tr><td>Sharpe attendu</td><td>${num(ratio(mine))}</td><td><b>${num(ratio(goal))}</b></td></tr></tbody></table>
      <button type="button" class="fp-btn fp-btn-primary" data-test style="margin-top:12px">Tester ces poids</button><p class="fp-sm" data-doubt style="margin-top:8px;min-height:${["parite", "egal", "variance"].includes(plan.recipe) ? 0 : "3em"}"></p>
      <p class="fp-sm fp-muted" style="margin-top:8px">${invested > 0.02 ? `Il faudrait déplacer ${pct(turn, 0)} de ton portefeuille. ` : ""}Un rendement attendu est une hypothèse, pas une promesse.${over.length ? ` Cette méthode fixe seule tous les poids : ${over.length} titre${over.length > 1 ? "s dépassent" : " dépasse"} ton plafond.` : ""}</p>
      <div class="ge-legend"><span><i style="background:var(--chart-1)"></i>Proposé</span><span><i style="background:var(--chart-2)"></i>Toi</span></div>
      <div class="ge-pairs is-flat">${rows.map(r => `<div><span>${esc(BY_ID[r.id].name)}</span><span class="ge-pair"><i style="width:${(100 * r.b) / max}%${r.b < 5e-4 ? ";min-width:0" : ""}"></i><i style="width:${(100 * r.a) / max}%${r.a < 5e-4 ? ";min-width:0" : ""}"></i></span><span class="ge-num"><b>${pct(r.b)}</b><br>${pct(r.a)}</span></div>`).join("")}</div>${total < 0.9995 ? `<p class="fp-sm fp-muted" style="margin-top:8px">Le reste, ${pct(1 - total)}, est en liquidités${snap.puts > 0 ? " et en puts" : ""}.</p>` : ""}`;
    $("[data-test]", el).addEventListener("click", () => ctx.openWhatIf(Object.fromEntries(ids.map((id, i) => [id, Math.floor(w[i] * 1000) / 1000]).filter(([, x], i) => x > 0 || now[i] > 0)), "liquidites", [], reason()));
    if (!["sharpe", "bl"].includes(plan.recipe)) return;
    run("sensibilite", { S, mu, c, noise: NOISE, seed: 7 }).then(all => {
      if (el.dataset.run !== mark) return;
      const wide = ids.map((id, i) => ({ id, w: w[i], ...all[i] })).sort((a, b) => b.high - b.low - (a.high - a.low)), top = wide[0], hi = Math.max(...wide.map(r => r.high));
      if (top.high - top.low > 0.1) $("[data-doubt]", el).innerHTML = `<b>Une direction, pas une cible :</b> avec une erreur d'un point sur les hypothèses, ${esc(BY_ID[top.id].name)} irait de ${pct(top.low, 0)} à ${pct(top.high, 0)}. Détail plus bas.`;
      $("[data-range]", el).innerHTML = `<p style="margin-top:6px">On ajoute vingt fois au hasard une erreur d'environ ${num(100 * NOISE, 0)} point à chaque rendement attendu, ce qui est courant, puis on refait le calcul. <b>Selon le tirage, ${esc(BY_ID[top.id].name)} varie entre ${pct(top.low, 0)} et ${pct(top.high, 0)}.</b> ${top.high - top.low > 0.1 ? "De si grands écarts pour une erreur si banale : prends ces poids comme une direction, pas comme une cible exacte." : "Tes contraintes stabilisent les poids."}</p>
        <div class="ge-ranges">${wide.filter(r => r.high > 0.001).slice(0, 10).map(r => `<div><span>${esc(BY_ID[r.id].name)}</span><span class="ge-span"><i style="left:${(100 * r.low) / hi}%;width:${(100 * (r.high - r.low)) / hi}%"></i><u style="left:${(100 * r.w) / hi}%"></u></span><span class="ge-num">${pct(r.low, 0)} à ${pct(r.high, 0)}</span></div>`).join("")}</div><p class="fp-sm fp-muted" style="margin-top:6px">Barre : poids possibles. Trait : poids proposé.</p>`;
    });
  }).catch(() => { $("[data-out]", el).textContent = "Le calcul a échoué. Change un réglage pour le relancer."; });

  function viewsHtml() {
    return `<section class="fp-card"><h2 class="fp-h3">Tes vues</h2><p class="fp-sm fp-muted" style="margin-top:4px">Dis ce que tu attends d'un titre et à quel point tu y crois. Sans vue, le modèle suit le marché.</p>
      ${plan.views.map((v, i) => `<div class="ge-view" data-view-row="${i}"><b>${esc(BY_ID[v.id].name)}</b>
        <label class="fp-sm">Rendement attendu <span class="ge-nowrap"><input class="fp-input" inputmode="decimal" data-value value="${num(100 * v.value, 1)}" aria-label="Rendement attendu de ${esc(BY_ID[v.id].name)}, en pour cent par an"> % par an</span><span class="ge-small">le marché : ${pct(rf + pi[ids.indexOf(v.id)])}</span></label>
        <div class="ge-seg" role="group" aria-label="Confiance">${[[0.25, "Peu sûr"], [0.5, "Assez sûr"], [0.8, "Très sûr"]].map(([x, l]) => `<button type="button" data-trust="${x}" aria-pressed="${v.confidence === x}">${l}</button>`).join("")}</div>
        <button type="button" class="ge-x" data-drop aria-label="Retirer la vue sur ${esc(BY_ID[v.id].name)}">×</button></div>`).join("")}
      <select class="fp-select" data-add-view style="margin-top:10px" aria-label="Ajouter une vue"><option value="">+ Ajouter une vue sur un titre…</option>${free.filter(i => !plan.views.some(v => v.id === i.id)).map(i => `<option value="${i.id}">${esc(i.name)}</option>`).join("")}</select></section>`;
  }
  function wireViews() {
    $("[data-add-view]", el)?.addEventListener("change", e => { const id = e.target.value; if (!id) return; plan.views.push({ id, value: Math.round(1000 * (rf + pi[ids.indexOf(id)] + 0.03)) / 1000, confidence: 0.5 }); again(`[data-view-row="${plan.views.length - 1}"] input`); });
    $$("[data-view-row]", el).forEach(r => {
      const i = Number(r.dataset.viewRow), v = plan.views[i];
      $("[data-value]", r).addEventListener("change", e => { const x = parsePct(e.target.value); if (x >= -0.5 && x <= 1) { v.value = x; again(`[data-view-row="${i}"] input`); } else e.target.setAttribute("aria-invalid", true); });
      $$("[data-trust]", r).forEach(b => b.addEventListener("click", () => { v.confidence = Number(b.dataset.trust); again(`[data-view-row="${i}"] [data-trust="${v.confidence}"]`); }));
      $("[data-drop]", r).addEventListener("click", () => { plan.views.splice(i, 1); again("[data-add-view]"); });
    });
  }
}
