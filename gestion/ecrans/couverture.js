/* finance-prep · gestion/ecrans/couverture.js : se protéger sans vendre ses titres */

import { $, $$, esc } from "../../shared/js/utils.js";
import { benchmarkReturns } from "../moteur/marche.js";
import { covariance, variance } from "../moteur/stats.js";
import { WINDOW } from "../moteur/risque.js";
import { BY_ID } from "../moteur/univers.js";
import { KINDS, MULTIPLIER, indexLevel, contractValue, futuresFor, hedgeValue, hedgeSeries, openingCash } from "../moteur/couverture.js";
import { eur, pct, num, signedEur, gain, shortDate, date } from "./format.js";

const TERMS = [[63, "3 mois"], [126, "6 mois"], [252, "1 an"]], STRIKES = [1, 0.95, 0.9];
const pick = { strike: 0.95, term: 126, ccy: "USD" };

/** Bêta du portefeuille contre l'indice Actions monde seul. `bare` : sans les couvertures. */
export function worldBeta(ctx, bare = false) {
  const { m, t, snap } = ctx, from = t - WINDOW + 1, b = benchmarkReturns(m, 1, from, t);
  const cover = bare ? snap.hedges.map(h => hedgeSeries(m, h, t, from, snap.value)) : [];
  return covariance(snap.series.map((r, k) => r - cover.reduce((s, c) => s + c[k], 0)), b) / variance(b);
}
export function hedgeName(m, h) {
  if (h.kind === "terme") return `${num(h.n, 0)} contrat${h.n > 1 ? "s" : ""} à terme vendu${h.n > 1 ? "s" : ""} sur les actions du monde`;
  if (h.kind === "change") return `${num(h.n, 0)}\u00a0${{ USD: "$", GBP: "£", JPY: "¥" }[h.ccy]} vendus à terme`;
  return `${num(h.n, 0)} put${h.n > 1 ? "s" : ""}, plancher à ${num(h.strike, 0)} points d'indice, échéance ${shortDate(m.days[h.expiry])}`;
}
export const exposures = snap => snap.items.reduce((o, l) => { const c = BY_ID[l.id].ccy; if (c !== "EUR") o[c] = (o[c] || 0) + l.value; return o; }, {});

export function renderHedges(el, ctx) {
  const { m, t, snap, now } = ctx, beta = worldBeta(ctx), S = indexLevel(m, t), size = contractValue(m, t);
  const out = exposures(snap), ccys = Object.keys(out).sort((a, b) => out[b] - out[a]);
  if (!out[pick.ccy]) pick.ccy = ccys[0] || "USD";
  const past = (ctx.pf.hedges || []).filter(h => h.d <= t && !now.hedges.some(x => x.id === h.id));
  const terms = TERMS.filter(([d]) => t + d < m.N);
  if (!terms.some(([d]) => d === pick.term) && terms.length) pick.term = terms.at(-1)[0];
  const putNow = () => { const h = { kind: "put", n: 1, d: t, strike: S * pick.strike, expiry: t + pick.term }; return { ...h, n: Math.max(1, missing) }; };
  // Contrats déjà en place (à terme et puts) : on ne propose que ce qui manque pour couvrir les titres.
  const placed = snap.hedges.filter(h => h.kind !== "change").reduce((s, h) => s + h.n, 0), missing = Math.round((worldBeta(ctx, true) * snap.value) / size) - placed;
  el.innerHTML = `
    ${snap.hedges.length ? `<section class="fp-card"><h2 class="fp-h3">Tes couvertures en place</h2>${snap.hedges.map(h => `<div class="ge-todo"><div><b>${esc(hedgeName(m, h))}</b><div class="fp-muted">Depuis le ${date(m.days[h.d])}. Résultat, frais compris : ${gain(now.hedgeTotal[h.id], signedEur(now.hedgeTotal[h.id]))}${h.kind === "put" ? `. Valeur actuelle : ${eur(hedgeValue(m, h, t))}` : ""}</div></div><button type="button" class="fp-btn fp-btn-sm" data-end="${h.id}">Clôturer</button></div>`).join("")}</section>` : ""}
    <p>Une couverture (hedge) gagne de l'argent quand le risque visé se réalise : baisse des actions, ou baisse d'une devise. Tu gardes tes titres, mais tu paies cette protection : une prime, ou une partie des hausses à venir.</p>
    <div class="ge-three">
      <section class="fp-card ge-hedge"><h2 class="fp-h3">Contre une baisse des actions</h2><p class="fp-sm fp-muted">Contrat à terme sur indice (index future)</p>
        <p>Tu vends des contrats sur l'indice Actions monde. Ils gagnent quand il baisse et perdent quand il monte.</p>
        <p class="fp-sm">Un contrat vaut ${eur(size)}. Quand les actions du monde bougent de 1 %, tu bouges de ${num(beta)} %. C'est ton bêta face aux actions seules ; celui du tableau de bord se mesure face à ton indice.</p>
        <button type="button" class="fp-btn fp-btn-primary" data-new="terme">Essayer</button></section>
      <section class="fp-card ge-hedge"><h2 class="fp-h3">Contre un krach seulement</h2><p class="fp-sm fp-muted">Put de protection (protective put)</p>
        <p>Tu paies une prime aujourd'hui. À l'échéance, si l'indice finit sous le plancher, le put te rembourse la baisse en dessous, pour le montant couvert. Sinon, tu ne perds que la prime.</p>
        ${terms.length ? `<label class="ge-field"><span>Plancher</span><select class="fp-select" data-strike>${STRIKES.map(k => `<option value="${k}" ${k === pick.strike ? "selected" : ""}>${k === 1 ? "cours actuel" : `${pct(k - 1, 0)} sous le cours`.replace("−", "")}</option>`).join("")}</select></label>
        <label class="ge-field"><span>Durée</span><select class="fp-select" data-term>${terms.map(([d, l]) => `<option value="${d}" ${d === pick.term ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        <p class="fp-sm" data-price></p><button type="button" class="fp-btn fp-btn-primary" data-new="put">Essayer</button>` : "<p>La fin du marché simulé est trop proche pour une option.</p>"}</section>
      <section class="fp-card ge-hedge"><h2 class="fp-h3">Contre une chute des devises</h2><p class="fp-sm fp-muted">Change à terme (currency forward)</p>
        ${ccys.length ? `<p>Tu fixes dès aujourd'hui le cours auquel tu vendras la devise. Le gain ou la perte de change sur tes titres est compensé.</p>
        <label class="ge-field"><span>Devise</span><select class="fp-select" data-ccy>${ccys.map(c => `<option value="${c}" ${c === pick.ccy ? "selected" : ""}>${{ USD: "dollar", GBP: "livre", JPY: "yen" }[c]} : ${eur(out[c])}</option>`).join("")}</select></label>
        <button type="button" class="fp-btn fp-btn-primary" data-new="change">Essayer</button>` : "<p>Aucun de tes titres n'est coté hors euro : tu n'as rien à couvrir directement.</p>"}</section>
    </div>
    ${past.length ? `<section class="fp-card"><h2 class="fp-h3">Couvertures terminées</h2>${past.map(h => `<p class="fp-sm" style="margin-top:6px">${esc(KINDS[h.kind])}, du ${shortDate(m.days[h.d])} au ${shortDate(m.days[Math.min(h.end ?? Infinity, h.expiry ?? Infinity)])} : ${gain(now.hedgeTotal[h.id], signedEur(now.hedgeTotal[h.id]))}</p>`).join("")}</section>` : ""}
    <p class="fp-sm fp-muted">Un contrat, à terme ou put, porte sur ${MULTIPLIER} € × l'indice Actions monde, base 100 en janvier 2017, aujourd'hui ${num(S, 0)}. Tes titres ne suivent pas exactement cet indice : il reste toujours un risque de base (basis risk). Dans ton mandat, les couvertures comptent pour la volatilité et la perte dans un krach. Les autres limites ne les voient pas, mais la prime d'un put réduit tes liquidités.</p>`;
  const price = () => { const box = $("[data-price]", el); if (box) { const h = putNow(); box.innerHTML = missing < 1 && placed ? "<b>Tes contrats en place couvrent déjà toute ta sensibilité aux actions, sous leur plancher pour les puts.</b> Au-dessus du plancher, tu restes exposé aux petites baisses. En ajouter beaucoup finirait par te faire gagner dans un krach : ce serait un pari, plus une protection." : `Pour couvrir ${placed ? "ce qui reste de" : "toute"} ta sensibilité aux actions : ${num(h.n, 0)} put${h.n > 1 ? "s" : ""}${placed ? " de plus" : ""}, soit <b>${eur(openingCash(m, h, t))}</b> à payer.`; } };
  price();
  $("[data-strike]", el)?.addEventListener("change", e => { pick.strike = Number(e.target.value); price(); });
  $("[data-term]", el)?.addEventListener("change", e => { pick.term = Number(e.target.value); price(); });
  $("[data-ccy]", el)?.addEventListener("change", e => { pick.ccy = e.target.value; });
  $$("[data-end]", el).forEach(b => b.addEventListener("click", () => ctx.closeHedge(b.dataset.end)));
  $$("[data-new]", el).forEach(b => b.addEventListener("click", () => {
    const full = Math.max(1, Math.round((Math.max(0, beta) * snap.value) / size));
    const h = b.dataset.new === "terme" ? { kind: "terme", n: Math.max(1, futuresFor(m, t, snap.value, beta, beta / 2)), max: Math.max(2, Math.round(1.5 * full)) }
      : b.dataset.new === "put" ? { ...putNow(), max: Math.max(2, 2 * full) }
        : (() => { const all = Math.round(out[pick.ccy] / m.fx[pick.ccy][t]), step = 10 ** Math.max(0, Math.floor(Math.log10(all)) - 1); return { kind: "change", ccy: pick.ccy, n: Math.max(1, Math.floor(all / step)) * step, step, max: Math.ceil((1.5 * all) / step) * step }; })();
    ctx.openWhatIf({}, "liquidites", [{ ...h, d: t }]);
  }));
}
