/* finance-prep · gestion/ecrans/attention.js
   Ce qui s'est passé pendant une avance du temps, et les trois points qui méritent un regard. */

import { BY_ID } from "../moteur/univers.js";
import { eventsBetween } from "../moteur/marche.js";
import { replay, dayPnl } from "../moteur/portefeuille.js";
import { fixRule } from "../moteur/mandat.js";
import { pct, eur, signedPct, signedEur, num, date } from "./format.js";

/** Événements entre deux dates, avec leur effet en euros sur le portefeuille (quantités détenues la veille). */
export function eventImpacts(m, pf, from, to) {
  return eventsBetween(m, from, to).filter(ev => ev.t > pf.start).map(ev => {
    const held = replay(m, pf, ev.t - 1).positions;
    const pnl = dayPnl(m, held, ev.t);
    const scope = { resultats: x => x.id === ev.id, taux: x => BY_ID[x.id].cls === "obligations", choc: () => true }[ev.type];
    const hit = pnl.filter(scope);
    const text = ev.type === "resultats" ? `Résultats simulés de ${BY_ID[ev.id].name}, ${ev.good ? "meilleurs" : "moins bons"} que prévu : ${signedPct(ev.move)}`
      : ev.type === "taux" ? `La banque centrale surprend : les taux euro ${ev.move > 0 ? "montent" : "baissent"} de ${num(Math.abs(100 * ev.move))} point`
        : `Choc de volatilité : les actions mondiales ${ev.move > 0 ? "bondissent" : "chutent"} (${signedPct(ev.move)})`;
    return { ...ev, text: text.replace(/ :/g, "\u00a0:"), touched: hit.length > 0, impact: hit.reduce((s, x) => s + x.pnl, 0) };
  });
}

const FIX_LABEL = {
  line: r => [`${BY_ID[r.line].name} pèse ${pct(r.value)}`, `La limite de ton mandat est de ${pct(r.limit, 0)} par titre, hors fonds et États.`],
  equityMax: r => [`Tes actions pèsent ${pct(r.value)}`, `Ton mandat s'arrête à ${pct(r.limit, 0)}.`],
  equityMin: r => [`Tes actions ne pèsent que ${pct(r.value)}`, `Ton mandat en demande au moins ${pct(r.limit, 0)}.`],
  vol: r => [`Ta volatilité atteint ${pct(r.value)}`, `La limite de ton mandat est de ${pct(r.limit, 0)}.`],
  foreign: r => [`Tes titres cotés hors euro pèsent ${pct(r.value)}`, `La limite de ton mandat est de ${pct(r.limit, 0)}.`],
  crash: r => [`Un krach te ferait perdre ${pct(r.value)}`, `Tu as écrit que tu acceptais ${pct(r.limit, 0)} au plus.`],
  cash: r => [`Il te reste ${pct(r.value)} de liquidités`, `Ton mandat demande d'en garder au moins ${pct(r.limit, 0)}.`]
};

/** Une règle dépassée, en peu de mots. */
export const ruleText = r => `${r.line ? BY_ID[r.line].name : { equityMax: "actions", equityMin: "actions", vol: "volatilité", foreign: "titres cotés hors euro", cash: "liquidités", crash: "perte dans un krach" }[r.id]} à ${pct(r.value, pct(r.value) === pct(r.limit) ? 2 : 1)}, ${r.kind === "max" ? "maximum" : "minimum"} ${pct(r.limit, 0)}`;

/** Trois points, du plus urgent au moins urgent. `act` reçoit ctx au clic. */
export function attentionPoints(ctx) {
  const { m, t, snap, broken, pf } = ctx;
  const out = [];
  for (const r of broken) {
    const [title, text] = FIX_LABEL[r.id.split("-")[0]](r);
    out.push({ title, text, action: "Voir une correction", act: () => { const f = fixRule(r, snap, ctx.evaluate, pf); ctx.openWhatIf(f.targets, f.mode); } });
  }
  const held = [...snap.items].sort((a, b) => (b.riskShare || 0) - (a.riskShare || 0));
  if (snap.cashWeight > 0.3) out.push({ title: `${pct(snap.cashWeight, 0)} de ton argent dort en liquidités`, text: `Il rapporte ${pct(m.riskFree[t], 2)} par an, le taux court du moment.`, action: "Voir quoi acheter", act: () => ctx.go("marche", "fonds") });
  if (ctx.now.pending.length) out.push({ title: ctx.now.pending.length > 1 ? `${ctx.now.pending.length} ordres attendent leur cours` : `Un ordre attend son cours : ${BY_ID[ctx.now.pending[0].id].name}`, text: "Il passera dès qu'une clôture atteindra ta limite.", action: "Voir les ordres", act: () => ctx.openOrders() });
  if (t - 5 > pf.start && snap.dv01 > 0) {
    const d = m.rates.EUR.level[t] - m.rates.EUR.level[t - 5];
    if (Math.abs(d) > 0.0012) out.push({ title: `Les taux longs ont ${d > 0 ? "pris" : "perdu"} ${num(Math.abs(100 * d))} point en cinq séances`, text: `Effet approché sur tes obligations actuelles : ${signedEur(-snap.dv01 * d * 1e4)}.`, action: "Comprendre pourquoi", act: () => ctx.explain("duration") });
  }
  for (const l of held) {
    const mat = BY_ID[l.id].maturity;
    if (mat && mat - m.days[t] < 100 * 86400000) out.push({ title: `${BY_ID[l.id].name} sera remboursée le ${date(mat)}`, text: `Tu recevras ${eur(l.qty * 100 * m.fx[BY_ID[l.id].ccy][t])} environ, à replacer.`, action: "Voir le titre", act: () => ctx.openInstrument(l.id) });
  }
  const top = held[0];
  if (top && snap.risk?.vol > 0.005) {
    const ratio = top.riskShare / top.weight;
    const fund = BY_ID[top.id].kind === "fund";
    out.push({ title: `${BY_ID[top.id].name} porte ${pct(top.riskShare, 0)} de ton risque`, text: ratio > 1.15 ? `C'est ta première source de risque, pour ${pct(top.weight, 0)} du portefeuille.` : `C'est ta première source de risque${fund ? ", même si ce fonds est diversifié" : ""}.`, action: "Tester un allègement", act: () => ctx.openWhatIf({ [top.id]: top.weight / 2 }, "liquidites") });
  }
  const worst = snap.items.filter(l => l.cost).map(l => ({ ...l, r: l.value / l.cost - 1 })).sort((a, b) => a.r - b.r)[0];
  if (worst && worst.r < -0.12) out.push({ title: `${BY_ID[worst.id].name} perd ${pct(-worst.r, 0)} depuis ton achat`, text: `Soit ${signedEur(worst.value - worst.cost)} de moins-value latente.`, action: "Voir le titre", act: () => ctx.openInstrument(worst.id) });
  if (snap.risk && snap.items.length) out.push({ title: `Ton bêta est de ${num(snap.risk.beta)}`, text: `Quand ton indice perd 1 %, tu perds environ ${num(snap.risk.beta)} %.`, action: "Comprendre pourquoi", act: () => ctx.explain("beta") });
  if (out.length < 3) out.push({ title: "Un fonds couvre tout un marché en un ordre", text: "C'est la façon la plus simple de commencer diversifié.", action: "Voir les fonds", act: () => ctx.go("marche", "fonds") });
  if (out.length < 3) out.push({ title: "Rien ne s'exécute sans ton accord", text: "« Et si ? » montre l'effet d'une décision avant de la prendre.", action: "Essayer", act: () => ctx.openWhatIf({ FMON: Math.min(0.3, snap.cashWeight * 0.5) }, "liquidites") });
  return out.slice(0, 3);
}
