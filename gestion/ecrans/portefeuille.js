/* finance-prep · gestion/ecrans/portefeuille.js : « Que détiens-je ? », du global au titre, ordres et poids cibles */

import { $, $$, esc } from "../../shared/js/utils.js";
import { BY_ID, CLASSES, SECTORS, INSTRUMENTS } from "../moteur/univers.js";
import { isAlive } from "../moteur/marche.js";
import { eur, pct, num, local, signedEur, signedPct, points, gain, shortDate, parsePct } from "./format.js";
import { weightBars } from "./graphiques.js";
import { kpi, wireExplain } from "./tableau.js";
import { renderInstrument } from "./marche.js";
import { hedgeName } from "./couverture.js";
import { rateImpact } from "../moteur/risque.js";

let tab = "lignes";
export const showOrders = () => { tab = "ordres"; };
const SORTS = { value: "poids", gain: "plus-value", riskShare: "part du risque" };
let sort = "value";
let cameFrom; // niveau affiché avant d'ouvrir un titre

export function renderPortfolio(el, ctx, sub = "") {
  const { snap, now } = ctx;
  const [cls, sector, id] = sub.split("/");
  if (id && BY_ID[id]) return renderInstrument(el, ctx, id, cameFrom ?? `${cls}/${sector}`);
  cameFrom = sub;
  if (cls) tab = "lignes";
  const items = snap.items.filter(l => (!cls || BY_ID[l.id].cls === cls) && (!sector || BY_ID[l.id].sector === sector)).map(l => ({ ...l, gain: l.value - l.cost })).sort((a, b) => b[sort] - a[sort]);
  const invested = snap.items.reduce((s, l) => s + l.cost, 0), latent = snap.value - snap.cash - snap.puts - invested;
  const weight = cls === "liquidites" ? snap.cashWeight : items.reduce((s, l) => s + l.weight, 0);

  let bars = "";
  if (!cls) bars = weightBars(Object.keys(CLASSES).map(k => ({ key: k, label: CLASSES[k], value: snap.classes[k] || 0 })), v => pct(v), true);
  else if (!sector && cls !== "liquidites") {
    const by = {};
    items.forEach(l => { const k = BY_ID[l.id].sector; by[k] = (by[k] || 0) + l.weight; });
    bars = weightBars(Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ key: `${cls}/${k}`, label: SECTORS[k], value: v })), v => pct(v));
  } else if (sector) bars = weightBars(items.map(l => ({ key: `titre:${l.id}`, label: BY_ID[l.id].name, value: l.weight })), v => pct(v));

  const title = sector ? SECTORS[sector] : cls ? CLASSES[cls] : "Que détiens-je ?";
  const up = sector ? cls : "";
  el.innerHTML = `
    <div class="fp-page-head"><div>
      ${cls ? `<nav class="ge-crumbs" aria-label="Niveau"><button type="button" class="ge-link" data-go="">Portefeuille</button> ›${sector ? ` <button type="button" class="ge-link" data-go="${cls}">${CLASSES[cls]}</button> ›` : ""} <span>${esc(title)}</span></nav>` : `<div class="fp-kicker">${esc(ctx.pf.name)}</div>`}
      <h1 class="fp-h1" style="margin-top:2px">${esc(title)}${cls ? ` : ${pct(weight)}` : ""}</h1></div>
      ${cls ? `<button type="button" class="fp-btn fp-btn-sm" data-go="${up}">← Remonter</button>` : ""}</div>
    ${cls ? "" : `<div class="ge-kpis is-five">
      ${kpi("valeur", "Valeur", eur(snap.value))}${kpi("latent", "Plus-value latente", signedEur(latent))}${kpi("realise", "Plus-value réalisée", signedEur(now.realized))}${kpi("revenus", "Coupons et intérêts", signedEur(now.coupons + now.interest))}${kpi("frais", "Frais payés", eur(now.fees), "déjà déduits")}</div>
    <div class="ge-seg" role="group" aria-label="Affichage" style="align-self:flex-start">${[["lignes", "Lignes"], ["cibles", "Rééquilibrer"], ["ordres", "Ordres"]].map(([k, l]) => `<button type="button" data-tab="${k}" aria-pressed="${k === tab}">${l}</button>`).join("")}</div>`}
    <div data-body class="fp-stack" style="gap:16px"></div>`;

  const body = $("[data-body]", el);
  if (tab === "lignes") lines(); else if (tab === "cibles") goals(); else orders();
  wireExplain(el, ctx);
  $$("[data-go]", el).forEach(b => b.addEventListener("click", () => ctx.go("portefeuille", b.dataset.go)));
  $$("[data-tab]", el).forEach(b => b.addEventListener("click", () => { tab = b.dataset.tab; renderPortfolio(el, ctx); }));

  function open(id) { ctx.go("portefeuille", `${BY_ID[id].cls}/${BY_ID[id].sector}/${id}`); }

  function lines() {
    const cashRow = !cls || cls === "liquidites" ? `<tr><td class="is-name"><b>Liquidités</b><span class="ge-small">rapportent ${pct(ctx.m.riskFree[ctx.t], 2)} par an</span></td><td data-l="Poids">${pct(snap.cashWeight)}</td><td data-l="Valeur">${eur(snap.cash)}</td><td class="ge-hide-s"></td><td class="ge-hide-s"></td><td class="ge-hide-s"></td><td class="is-act"><button type="button" class="fp-btn fp-btn-sm fp-btn-subtle" data-invest>Investir</button></td></tr>` : "";
    body.innerHTML = `
      ${bars ? `<section class="fp-card"><h2 class="fp-h3">${sector ? "Par titre" : cls ? "Par secteur" : "Par classe d'actifs"}</h2>${bars}</section>` : ""}
      ${cls === "obligations" && !sector && snap.dv01 ? `<section class="fp-card fp-row-between fp-wrap"><div><b>Si les taux montaient de 1 point : ${gain(rateImpact(snap, 0.01), signedEur(rateImpact(snap, 0.01)))}</b><div class="fp-muted">Effet approché sur toutes tes obligations, de duration moyenne ${num(snap.duration, 1)}.</div></div><button type="button" class="fp-btn fp-btn-sm" data-explain="duration">Comprendre pourquoi</button></section>` : ""}
      <section class="fp-card"><div class="ge-card-head" style="margin-bottom:6px"><h2 class="fp-h3">${items.length ? `${items.length} ligne${items.length > 1 ? "s" : ""}` : cls === "liquidites" ? "Ton argent disponible" : "Aucun titre pour l'instant"}</h2>${items.length > 1 ? `<label class="fp-sm">Trier par <select class="fp-select" data-order>${Object.entries(SORTS).map(([k, l]) => `<option value="${k}" ${k === sort ? "selected" : ""}>${l}</option>`).join("")}</select></label>` : ""}</div>
        ${!items.length && cls && cls !== "liquidites" ? `<p>Tu ne détiens rien dans cette classe. <button type="button" class="ge-link" data-shop="${cls}">Voir ce qui existe</button></p>` : `
        <table class="ge-table ge-cards"><thead><tr><th>Titre</th><th>Poids</th><th>Valeur</th><th>Prix de revient</th><th>Plus-value latente</th><th>Part du risque</th><th><span class="sr-only">Action</span></th></tr></thead><tbody>
        ${items.map(l => { const i = BY_ID[l.id], g = l.value - l.cost; return `<tr class="is-link" data-id="${l.id}">
          <td class="is-name"><button type="button" class="ge-name">${esc(i.name)}</button><span class="ge-small">${num(l.qty, 0)} à ${local(ctx.m.price[l.id][ctx.t], i.ccy)}</span></td>
          <td data-l="Poids"><b>${pct(l.weight)}</b></td><td data-l="Valeur" class="ge-hide-s">${eur(l.value)}</td><td data-l="Prix de revient" class="ge-hide-s">${eur(l.cost / l.qty, 2)}</td>
          <td data-l="Plus-value latente"><button type="button" class="ge-why" data-explain="latent" data-arg="${l.id}">${gain(g, signedEur(g))}</button><span class="ge-small">${signedPct(g / l.cost)}</span></td>
          <td data-l="Part du risque"><button type="button" class="ge-why" data-explain="partRisque" data-arg="${l.id}">${pct(l.riskShare, 0)}</button></td>
          <td class="is-act"><button type="button" class="fp-btn fp-btn-sm fp-btn-subtle" data-adjust aria-label="Ajuster ${esc(i.name)}">Ajuster</button></td></tr>`; }).join("")}${cashRow}</tbody></table>`}</section>
      ${!cls && snap.hedges.length ? `<section class="fp-card"><h2 class="fp-h3">Tes couvertures</h2>${snap.hedges.map(h => `<div class="ge-todo"><div><b>${esc(hedgeName(ctx.m, h))}</b><div class="fp-muted">Résultat, frais compris : ${gain(now.hedgeTotal[h.id], signedEur(now.hedgeTotal[h.id]))}</div></div><button type="button" class="fp-btn fp-btn-sm" data-hedges>Gérer</button></div>`).join("")}</section>` : ""}`;
    $$("[data-hedges]", body).forEach(b => b.addEventListener("click", () => ctx.go("risque", "couverture")));
    $$("[data-key]", body).forEach(b => b.addEventListener("click", () => (b.dataset.key.startsWith("titre:") ? open(b.dataset.key.slice(6)) : ctx.go("portefeuille", b.dataset.key))));
    $$("tr[data-id]", body).forEach(r => r.addEventListener("click", e => { const l = items.find(x => x.id === r.dataset.id); if (e.target.closest("[data-adjust]")) ctx.openWhatIf({ [l.id]: l.weight }, "liquidites"); else open(l.id); }));
    $("[data-order]", body)?.addEventListener("change", e => { sort = e.target.value; renderPortfolio(el, ctx, sub); });
    $("[data-invest]", body)?.addEventListener("click", () => ctx.go("marche"));
    $("[data-shop]", body)?.addEventListener("click", e => ctx.go("marche", e.target.dataset.shop));
  }

  function goals() {
    const goal = ctx.pf.targets;
    const ids = [...new Set([...snap.items.map(l => l.id), ...Object.keys(goal)])].filter(id => isAlive(ctx.m, id, ctx.t));
    const w = id => snap.items.find(l => l.id === id)?.weight || 0;
    ids.sort((a, b) => (goal[b] || 0) - (goal[a] || 0) || w(b) - w(a));
    const free = INSTRUMENTS.filter(i => !ids.includes(i.id) && isAlive(ctx.m, i.id, ctx.t));
    body.innerHTML = `<section class="fp-card fp-stack">
      <p>Les cours déforment tes poids. Voici ceux que tu veux tenir : au départ ceux de ton profil, puis ceux que tu choisis dans « Et si ? ». Tu peux aussi les changer ici.</p>
      <table class="ge-table ge-cards"><thead><tr><th>Titre</th><th>Aujourd'hui</th><th>Cible</th><th>Écart</th></tr></thead><tbody>
      ${ids.map(id => `<tr data-id="${id}"><td class="is-wide"><b>${esc(BY_ID[id].name)}</b></td><td data-l="Aujourd'hui">${pct(w(id))}</td><td data-l="Cible"><input class="fp-input ge-weight-input" inputmode="decimal" aria-label="Poids cible de ${esc(BY_ID[id].name)}, en pour cent" value="${num(100 * (goal[id] || 0), 1)}"> %</td><td data-l="Écart" data-gap></td></tr>`).join("")}
      <tr><td class="is-wide"><b>Liquidités</b></td><td data-l="Aujourd'hui">${pct(snap.cashWeight)}</td><td data-l="Cible" data-cash></td><td></td></tr></tbody></table>
      <div class="fp-row fp-wrap"><button type="button" class="fp-btn fp-btn-primary" data-rebalance>Ramener à mes cibles…</button><button type="button" class="fp-btn" data-copy>Prendre mes poids actuels comme cibles</button>
        <select class="fp-select" data-add aria-label="Ajouter un titre aux cibles"><option value="">+ Ajouter un titre…</option>${free.map(i => `<option value="${i.id}">${esc(i.name)}</option>`).join("")}</select></div>
      <p class="fp-sm fp-muted">Tu verras l'effet dans « Et si ? » avant de passer le moindre ordre.</p></section>`;
    const refresh = () => {
      const total = ids.reduce((s, id) => s + (goal[id] || 0), 0);
      $$("tr[data-id]", body).forEach(r => { const d = w(r.dataset.id) - (goal[r.dataset.id] || 0); $("[data-gap]", r).textContent = Math.abs(d) < 5e-4 ? "=" : points(d); });
      $("[data-cash]", body).innerHTML = total > 1 ? `<span class="ge-down">✕ total ${pct(total)}</span>` : pct(1 - total);
      $("[data-rebalance]", body).disabled = total > 1;
    };
    $$("tr[data-id]", body).forEach(r => $("input", r).addEventListener("input", e => { const v = parsePct(e.target.value); if (v >= 0 && v <= 1) { goal[r.dataset.id] = v; ctx.save(); refresh(); } }));
    $("[data-rebalance]", body).addEventListener("click", () => ctx.openWhatIf(Object.fromEntries(ids.map(id => [id, goal[id] || 0])), "liquidites"));
    $("[data-copy]", body).addEventListener("click", () => { ctx.pf.targets = Object.fromEntries(snap.items.map(l => [l.id, Math.round(l.weight * 1000) / 1000])); ctx.save(); goals(); });
    $("[data-add]", body).addEventListener("change", e => { goal[e.target.value] = 0.02; ctx.save(); goals(); });
    refresh();
  }

  function orders() {
    const LABEL = { achat: "Achat", vente: "Vente", coupon: "Coupon", remboursement: "Remboursement" };
    const fills = [...now.fills].reverse();
    body.innerHTML = `
      ${ctx.canUndo() ? `<section class="fp-card fp-row-between fp-wrap"><span>Tu peux encore annuler ce que tu viens de passer : ${esc(ctx.undoText())}.</span><button type="button" class="fp-btn fp-btn-sm" data-undo-last>Annuler</button></section>` : ""}
      ${now.pending.length ? `<section class="fp-card"><h2 class="fp-h3">En attente</h2>${now.pending.map(o => `<div class="ge-todo"><div><b>${o.side === "achat" ? "Acheter" : "Vendre"} ${num(o.qty, 0)} ${esc(BY_ID[o.id].name)}</b><div class="fp-muted">à ${local(o.limit, BY_ID[o.id].ccy)} ${o.side === "achat" ? "ou moins" : "ou plus"}, cours actuel ${local(ctx.m.price[o.id][ctx.t], BY_ID[o.id].ccy)}</div></div><button type="button" class="fp-btn fp-btn-sm" data-cancel="${o.index}">Annuler</button></div>`).join("")}</section>` : ""}
      ${now.refused.length ? `<section class="fp-card"><h2 class="fp-h3">Refusés</h2>${now.refused.map(o => `<p class="fp-sm" style="margin-top:6px">${shortDate(ctx.m.days[o.t])} : ${esc(BY_ID[o.id].name)}, ${esc(o.why)}.</p>`).join("")}</section>` : ""}
      <section class="fp-card"><h2 class="fp-h3" style="margin-bottom:6px">Historique</h2>${fills.length ? `<table class="ge-table ge-cards"><thead><tr><th>Opération</th><th>Date</th><th>Quantité</th><th>Prix</th><th>Liquidités</th><th>Frais</th><th>Plus-value réalisée</th></tr></thead><tbody>
        ${fills.slice(0, 60).map(f => `<tr><td class="is-wide"><b>${LABEL[f.side]}</b> ${esc(BY_ID[f.id].name)}${f.limit ? `<span class="ge-small">à cours limité</span>` : ""}</td><td data-l="Date">${shortDate(ctx.m.days[f.t])}</td><td data-l="Quantité">${num(f.qty, 0)}</td><td data-l="Prix">${f.local ? local(f.local, BY_ID[f.id].ccy) : "–"}</td><td data-l="Liquidités">${signedEur(f.cash)}</td><td data-l="Frais">${f.cost ? eur(f.cost, 2) : "–"}</td><td data-l="Plus-value réalisée">${f.side === "vente" || f.side === "remboursement" ? gain(f.realized, signedEur(f.realized)) : "–"}</td></tr>`).join("")}</tbody></table>${fills.length > 60 ? `<p class="fp-sm fp-muted">Les 60 dernières opérations sur ${fills.length}.</p>` : ""}` : "<p>Aucune opération pour l'instant.</p>"}</section>`;
    $("[data-undo-last]", body)?.addEventListener("click", ctx.undo);
    $$("[data-cancel]", body).forEach(b => b.addEventListener("click", () => ctx.cancelOrder(Number(b.dataset.cancel))));
  }
}
