/* finance-prep · gestion/moteur/scenarios.js
   Effet immédiat d'un choc sur le portefeuille, ligne par ligne. Scénarios inventés, inspirés de types de crise, non de dates.

   Conventions :
   - actions : (1 + bêta × choc actions) × (1 + choc de change si le titre est coté hors euro) − 1, perte limitée à 95 % ;
     bêta en devise locale contre l'indice Actions monde, sur 504 séances ;
   - fonds Actions monde : choc actions, puis change sur sa part cotée hors euro ;
   - obligations : duration et convexité pour les taux, duration × choc de spread, proportionnel au spread de l'émetteur ;
   - or : choc direct, en euros ; liquidités : inchangées ;
   - couvertures : revalorisées avec le même choc. */

import { BY_ID, INSTRUMENTS, BOND_INDEX } from "./univers.js";
import { WINDOW } from "./risque.js";
import { covariance, mean, variance, stdev, correlation } from "./stats.js";
import { hedgeShock, hedgeSeries } from "./couverture.js";

export const SCENARIOS = {
  krach: { name: "Krach boursier", text: "Les actions s'effondrent, les investisseurs se réfugient dans les obligations d'État.", equity: -0.35, rates: -0.01, spread: 0.02, fx: 0.05, gold: 0.08, corr: 0.6 },
  taux: { name: "Choc de taux", text: "Les banques centrales relèvent leurs taux d'un coup, et les actions baissent avec les obligations.", equity: -0.15, rates: 0.02, spread: 0.006, fx: 0.03, gold: -0.05, corr: 0.3 },
  taux1: { name: "Taux +1 point, seuls", text: "Rien d'autre ne bouge : tu vois l'effet des taux sur tes obligations.", equity: 0, rates: 0.01, spread: 0, fx: 0, gold: 0, corr: 0 },
  recession: { name: "Récession", text: "Les bénéfices baissent, les émetteurs fragiles inquiètent.", equity: -0.22, rates: -0.008, spread: 0.025, fx: 0, gold: 0.05, corr: 0.4 },
  dollar: { name: "Chute du dollar", text: "Les devises étrangères perdent du terrain face à l'euro.", equity: -0.04, rates: 0, spread: 0.002, fx: -0.15, gold: 0, corr: 0.1 },
  inflation: { name: "Retour de l'inflation", text: "Les prix repartent, les taux montent, l'or sert de refuge.", equity: -0.1, rates: 0.015, spread: 0.004, fx: 0.02, gold: 0.15, corr: 0.2 }
};

const stocks = INSTRUMENTS.filter(i => i.kind === "stock");
/** Part de l'indice Actions monde cotée hors euro, aux cours de la date t. */
export function foreignShare(m, t) {
  let all = 0, out = 0;
  for (const i of stocks) { const v = ((i.cap / (i.price * m.fx[i.ccy][0])) * m.price[i.id][t]) * m.fx[i.ccy][t]; all += v; if (i.ccy !== "EUR") out += v; }
  return out / all;
}
const IG = 0.012; // spread de référence d'une bonne entreprise
/** Réaction d'un émetteur au choc de spread : 1 pour une bonne entreprise, 0 pour un État sans spread. */
export const spreadBeta = id => { const i = BY_ID[id]; if (i.kind === "bond") return i.spread / IG; const mix = BOND_INDEX[i.index]; return mix ? Object.entries(mix).reduce((s, [k, w]) => s + (w * BY_ID[k].spread) / IG, 0) : 0; };

export function localBeta(m, t, id) {
  const x = m.fx[BY_ID[id].ccy], from = t - WINDOW + 1;
  const r = Float64Array.from({ length: WINDOW }, (_, k) => ((1 + m.ret[id][from + k]) * x[from + k - 1]) / x[from + k] - 1), b = m.index.monde.subarray(from, t + 1);
  return covariance(r, b) / variance(b);
}

/** Rendement d'une ligne dans le scénario. */
export function lineShock(m, t, id, s, share = foreignShare(m, t)) {
  const i = BY_ID[id], fx = i.ccy === "EUR" ? 0 : s.fx;
  if (i.cls === "or") return s.gold;
  if (i.cls === "obligations") { const D = m.duration[id][t], C = m.convexity[id][t]; return (1 + Math.max(-0.95, -D * s.rates + 0.5 * C * s.rates ** 2 - D * s.spread * spreadBeta(id))) * (1 + fx) - 1; }
  if (id === "FMON") return (1 + s.equity) * (1 + share * s.fx) - 1;
  return (1 + Math.max(-0.95, localBeta(m, t, id) * s.equity)) * (1 + fx) - 1;
}

/** { total, rate, lines: [{ id, pnl, rate }], hedges, bench } en euros et en fraction de la valeur. */
export function applyScenario(m, t, snap, s, equityShare) {
  const share = foreignShare(m, t), equityEur = (1 + s.equity) * (1 + share * s.fx) - 1;
  const lines = snap.items.map(l => { const rate = lineShock(m, t, l.id, s, share); return { id: l.id, rate, pnl: l.value * rate }; }).sort((a, b) => a.pnl - b.pnl);
  const hedges = snap.hedges.reduce((sum, h) => sum + hedgeShock(m, h, t, { equity: equityEur, fx: s.fx }), 0);
  const total = lines.reduce((a, l) => a + l.pnl, 0) + hedges;
  const bond = 0.65 * lineShock(m, t, "FETA", s, share) + 0.35 * lineShock(m, t, "FENT", s, share);
  return { total, rate: total / snap.value, lines, hedges, bench: equityShare * equityEur + (1 - equityShare) * bond };
}

/** VaR normale 95 % à un jour, rendement moyen déduit, en fraction, si toutes les corrélations se rapprochent de 1 : ρ' = ρ + c (1 − ρ). */
export function stressedVar(m, t, snap, c) {
  const from = t - WINDOW + 1, r = snap.items.map(l => m.ret[l.id].subarray(from, t + 1)), x = snap.items.map((l, i) => l.weight * stdev(r[i]));
  for (const h of snap.hedges) { const k = hedgeSeries(m, h, t, from, snap.value), base = h.kind === "change" ? m.fx[h.ccy].subarray(from, t + 1).map((v, i) => v / m.fx[h.ccy][from + i - 1] - 1) : m.index.monde.subarray(from, t + 1); r.push(base); x.push(-stdev(k)); }
  let v = 0;
  for (let i = 0; i < x.length; i++) for (let j = 0; j < x.length; j++) { const rho = i === j ? 1 : correlation(r[i], r[j]); v += x[i] * x[j] * (rho + c * (1 - rho)); }
  return Math.max(0, 1.6448536269514722 * Math.sqrt(Math.max(0, v)) - mean(snap.series));
}
