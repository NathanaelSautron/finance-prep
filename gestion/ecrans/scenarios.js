/* finance-prep · gestion/ecrans/scenarios.js : scénarios de crise, tout faits ou réglés à la main */

import { $, $$, esc } from "../../shared/js/utils.js";
import { BY_ID } from "../moteur/univers.js";
import { SCENARIOS, applyScenario, stressedVar } from "../moteur/scenarios.js";
import { signedBars } from "./graphiques.js";
import { kpi, wireExplain } from "./tableau.js";
import { eur, pct, signedEur, signedPct, points, gain } from "./format.js";

/** Curseurs : clé, libellé, bornes, pas, format. */
const DIALS = [
  ["equity", "Actions du monde", -0.6, 0.3, 0.01, v => signedPct(v, 0)],
  ["rates", "Taux d'intérêt", -0.02, 0.03, 0.001, v => points(v, 1)],
  ["spread", "Écart de taux des entreprises (spread)", -0.01, 0.04, 0.001, v => points(v, 1)],
  ["fx", "Devises étrangères face à l'euro", -0.3, 0.3, 0.01, v => signedPct(v, 0)],
  ["gold", "Or, en euros", -0.3, 0.4, 0.01, v => signedPct(v, 0)],
  ["corr", "Titres qui bougent ensemble (corrélations)", 0, 1, 0.05, v => `${pct(v, 0)} du chemin vers 1`]
];
export const current = { key: "krach", ...SCENARIOS.krach };
let all = false;

export function renderScenarios(el, ctx, option) {
  if (Object.hasOwn(SCENARIOS, option) && option !== current.asked) Object.assign(current, SCENARIOS[option], { key: option });
  current.asked = option;
  const { m, t, snap } = ctx;
  el.innerHTML = `
    <section class="fp-card"><h2 class="fp-h3">Que se passe-t-il si…</h2>
      <div class="fp-row fp-wrap" style="gap:8px;margin-top:10px">${Object.entries(SCENARIOS).map(([k, s]) => `<button type="button" class="ge-chip" data-scenario="${k}">${s.name}</button>`).join("")}</div>
      <p class="fp-sm fp-muted" data-about style="margin-top:8px"></p>
      <p class="fp-sm" data-recipe style="margin-top:6px"></p><div data-out aria-live="polite" style="margin-top:8px"></div>
      <div class="fp-row fp-wrap" style="gap:8px;margin-top:14px"><button type="button" class="fp-btn fp-btn-primary" data-cover>Me couvrir sans vendre</button><button type="button" class="fp-btn" data-cut>Vendre un quart de mes actions</button></div></section>
    <div class="ge-two is-even">
      <section class="fp-card"><h2 class="fp-h3">Écris ton propre scénario</h2><p class="fp-sm fp-muted" style="margin-top:4px">Déplace un curseur : ta perte ou ton gain se met à jour ici.</p>
        <div class="ge-live"><span>Effet total</span><b data-live></b><button type="button" class="ge-link fp-sm" data-zero>Tout à zéro</button></div>
        <div class="fp-stack-sm" style="margin-top:10px">${DIALS.map(([k, l, lo, hi, step]) => `<label class="ge-dial"><span>${l}</span><b data-shown="${k}"></b><input type="range" data-dial="${k}" min="${lo}" max="${hi}" step="${step}"></label>`).join("")}</div></section>
      <section class="fp-card"><h2 class="fp-h3">Ligne par ligne</h2><p class="fp-sm fp-muted" style="margin-top:4px">Effet le jour même, en euros. Clique pour voir le calcul.</p><div data-lines></div></section>
    </div>`;

  const draw = () => {
    const s = current, r = applyScenario(m, t, snap, s, ctx.profile.equityShare), normal = stressedVar(m, t, snap, 0), tense = stressedVar(m, t, snap, s.corr);
    $$("[data-scenario]", el).forEach(b => b.setAttribute("aria-pressed", b.dataset.scenario === s.key));
    $("[data-about]", el).textContent = s.key ? `${SCENARIOS[s.key].text} Scénario inventé pour l'exercice, pas une prévision.` : "Ton scénario.";
    const moved = [["equity", "actions"], ["rates", "taux"], ["spread", "spreads"], ["fx", "devises"], ["gold", "or"]].filter(([k]) => Math.abs(s[k]) > 1e-9);
    $("[data-recipe]", el).innerHTML = `<b>Ce qui bouge :</b> ${moved.map(([k, l]) => `${l} ${DIALS.find(d => d[0] === k)[5](s[k])}`).join(", ") || "rien"}.`;
    DIALS.forEach(([k, , , , , f]) => { $(`[data-dial="${k}"]`, el).value = s[k]; $(`[data-shown="${k}"]`, el).textContent = f(s[k]); });
    const loss = r.total < 0;
    $("[data-live]", el).innerHTML = `${gain(r.total, signedEur(r.total))} (${signedPct(r.rate)})`;
    $("[data-out]", el).innerHTML = `<p style="font-size:17px;line-height:1.5">Ton portefeuille ${loss ? "perdrait" : "gagnerait"} <b>${eur(Math.abs(r.total))}</b>, soit ${signedPct(r.rate)}. Ton indice ferait ${signedPct(r.bench)}.${loss ? ` Pour effacer cette perte, il faudrait ensuite gagner <b>${pct(1 / (1 + r.rate) - 1)}</b>.` : ""}</p>
      <div class="ge-kpis is-three" style="margin-top:12px">${kpi("scenario", "Effet total", signedEur(r.total), `il te resterait ${eur(snap.value + r.total)}`)}${kpi("scenario", "Effet de tes couvertures", snap.hedges.length ? signedEur(r.hedges) : "–", snap.hedges.length ? "déjà compris dans le total" : "tu n'en as aucune")}${kpi("varTendue", "VaR 95 %, 1 jour, avec ces corrélations", eur(tense * snap.value), s.corr ? `contre ${eur(normal * snap.value)} aujourd'hui, par la loi normale` : "inchangée : ce scénario ne touche pas aux corrélations")}</div>`;
    const rows = [...r.lines, ...(snap.hedges.length ? [{ id: "couvertures", pnl: r.hedges }] : [])].sort((a, b) => a.pnl - b.pnl), few = rows.length > 9 && !all ? [...rows.slice(0, 6), ...rows.slice(-3)] : rows;
    $("[data-lines]", el).innerHTML = signedBars(few.map(l => ({ key: l.id, label: BY_ID[l.id]?.name || "Tes couvertures", value: l.pnl })), v => signedEur(v)) + (rows.length > 9 ? `<button type="button" class="ge-link" data-all style="margin-top:10px">${all ? "Voir moins" : `Voir les ${rows.length} lignes`}</button>` : "");
    $("[data-all]", el)?.addEventListener("click", () => { all = !all; draw(); });
    $$("[data-signed]", el).forEach(b => b.addEventListener("click", () => ctx.explain("choc", b.dataset.signed)));
    wireExplain($("[data-out]", el), ctx);
  };
  let frame = 0;
  $$("[data-scenario]", el).forEach(b => b.addEventListener("click", () => { Object.assign(current, SCENARIOS[b.dataset.scenario], { key: b.dataset.scenario }); draw(); }));
  $$("[data-dial]", el).forEach(i => i.addEventListener("input", () => { current[i.dataset.dial] = Number(i.value); current.key = null; cancelAnimationFrame(frame); frame = requestAnimationFrame(() => {
    // Le texte au-dessus change de longueur : on garde le curseur sous le doigt.
    const y = i.getBoundingClientRect().top; draw(); window.scrollBy(0, i.getBoundingClientRect().top - y);
  }); }));
  $("[data-zero]", el).addEventListener("click", e => { const y = e.target.getBoundingClientRect().top; Object.assign(current, { equity: 0, rates: 0, spread: 0, fx: 0, gold: 0, corr: 0, key: null }); draw(); window.scrollBy(0, e.target.getBoundingClientRect().top - y); });
  $("[data-cover]", el).addEventListener("click", () => ctx.go("risque", "couverture"));
  const equities = snap.items.filter(l => BY_ID[l.id].cls === "actions");
  $("[data-cut]", el).hidden = !equities.length;
  $("[data-cut]", el).addEventListener("click", () => ctx.openWhatIf(Object.fromEntries(equities.map(l => [l.id, l.weight * 0.75])), "liquidites"));
  draw();
}
