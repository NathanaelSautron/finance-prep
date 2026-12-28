/* finance-prep · gestion/moteur/risque.js
   Photo du portefeuille à une date : poids et risque.

   Conventions : risque estimé avec les poids ACTUELS appliqués aux 504 dernières séances (deux ans),
   rendements simples quotidiens en euros, annualisation par √252, perte en montant positif.
   VaR historique : quantile empirique (interpolation linéaire) des rendements sur un jour. */

import { BY_ID } from "./univers.js";
import { priceEur, benchmarkReturns } from "./marche.js";
import { TRADING_DAYS, mean, stdev, variance, covariance, quantile, correlation } from "./stats.js";

export const WINDOW = 504;

/** `lines` : [{ id, qty }]. `equityShare` : part actions de l'indice de référence. */
export function snapshot(m, t, lines, cash, equityShare) {
  const items = lines.map(l => ({ ...l, value: l.qty * priceEur(m, l.id, t) }));
  const value = cash + items.reduce((s, l) => s + l.value, 0);
  items.forEach(l => { l.weight = value ? l.value / value : 0; });
  const cashWeight = value ? cash / value : 1;

  const by = key => items.reduce((o, l) => { const k = BY_ID[l.id][key]; o[k] = (o[k] || 0) + l.weight; return o; }, {});
  const classes = { actions: 0, obligations: 0, or: 0, ...by("cls"), liquidites: cashWeight };
  const currencies = by("ccy");
  const foreign = 1 - cashWeight - (currencies.EUR || 0);

  const from = t - WINDOW + 1;
  if (from < 1) return { t, value, cash, cashWeight, items, classes, sectors: by("sector"), foreign, risk: null, ...bondStats(m, t, items) };
  const series = new Float64Array(WINDOW);
  for (let k = 0; k < WINDOW; k++) series[k] = (cashWeight * m.riskFree[from + k - 1]) / TRADING_DAYS;
  for (const l of items) { const r = m.ret[l.id]; for (let k = 0; k < WINDOW; k++) series[k] += l.weight * r[from + k]; }

  const vol = stdev(series);
  const bench = benchmarkReturns(m, equityShare, from, t);
  const active = series.map((r, k) => r - bench[k]);
  for (const l of items) l.riskShare = vol > 0 ? (l.weight * covariance(m.ret[l.id].subarray(from, t + 1), series)) / vol ** 2 : 0;
  const varRate = Math.max(0, -quantile(series, 0.05));
  const tail = series.filter(r => r <= quantile(series, 0.05));
  const ann = Math.sqrt(TRADING_DAYS);
  return {
    t, value, cash, cashWeight, items, classes, sectors: by("sector"), foreign,
    risk: {
      vol: vol * ann,
      benchVol: stdev(bench) * ann,
      varRate, varEur: varRate * value,
      es: Math.max(0, -mean(tail)),
      beta: covariance(series, bench) / variance(bench),
      te: stdev(active) * ann
    },
    series,
    ...bondStats(m, t, items)
  };
}

/** Sensibilité aux taux : duration, convexité de la poche obligataire et DV01 (perte en euros pour +0,01 point de taux). */
function bondStats(m, t, items) {
  const bonds = items.filter(l => m.duration[l.id]);
  const total = bonds.reduce((s, l) => s + l.value, 0);
  const dollar = bonds.reduce((s, l) => s + l.value * m.duration[l.id][t], 0);
  const dollarConvexity = bonds.reduce((s, l) => s + l.value * m.convexity[l.id][t], 0);
  return { bondValue: total, duration: total ? dollar / total : null, dv01: dollar * 1e-4, dollarDuration: dollar, dollarConvexity };
}

/** Effet approché, en euros, d'un déplacement parallèle des taux de `shift` (0,01 = 1 point) : duration et convexité. */
export const rateImpact = (snap, shift) => -snap.dollarDuration * shift + 0.5 * snap.dollarConvexity * shift ** 2;

/** Indicateurs d'un titre seul, pour sa fiche. `series` : rendements du portefeuille, facultatif. */
export function instrumentStats(m, t, id, series, equityShare) {
  const r = m.ret[id].subarray(t - WINDOW + 1, t + 1);
  const bench = benchmarkReturns(m, equityShare, t - WINDOW + 1, t);
  return {
    vol: stdev(r) * Math.sqrt(TRADING_DAYS),
    beta: covariance(r, bench) / variance(bench),
    correlation: series && stdev(series) > 1e-5 ? correlation(r, series) : null
  };
}

/* ---------- VaR sous trois méthodes, et corrélations ---------- */
export const LEVELS = [0.9, 0.95, 0.99];
const Z = { 0.9: 1.2815515655446004, 0.95: 1.6448536269514722, 0.99: 2.3263478740408408 };

/**
 * Pertes possibles en fraction de la valeur, au niveau `level`, sur `horizon` séances.
 * historique : quantile empirique ; normale : z·σ − μ ; récente (EWMA) : normale de moyenne nulle, variance pondérée à 0,94.
 * Au-delà d'un jour, passage par la racine du temps : la perte (hors moyenne) est multipliée par √horizon.
 */
export function lossEstimates(series, level, horizon) {
  const root = Math.sqrt(horizon), z = Z[level], mu = mean(series), q = quantile(series, 1 - level);
  const density = Math.exp(-(z ** 2) / 2) / Math.sqrt(2 * Math.PI) / (1 - level);
  let ewma = variance(series);
  for (const r of series) ewma = 0.94 * ewma + 0.06 * r ** 2;
  const s = stdev(series), e = Math.sqrt(ewma), pos = x => Math.max(0, x);
  return {
    historique: { var: pos(-q) * root, es: pos(-mean([...series].filter(r => r <= q))) * root },
    normale: { var: pos(z * s * root - mu * horizon), es: pos(density * s * root - mu * horizon) },
    recente: { var: z * e * root, es: density * e * root, vol: e * Math.sqrt(TRADING_DAYS) }
  };
}

/** Matrice de corrélation des titres `ids` sur la fenêtre. */
export function correlationMatrix(m, t, ids) {
  const r = ids.map(id => m.ret[id].subarray(t - WINDOW + 1, t + 1));
  return r.map((a, i) => r.map((b, j) => (i === j ? 1 : correlation(a, b))));
}

/** Ratio de diversification : moyenne pondérée des volatilités divisée par la volatilité du portefeuille. */
export function diversification(m, t, snap) {
  const alone = snap.items.reduce((s, l) => s + l.weight * stdev(m.ret[l.id].subarray(t - WINDOW + 1, t + 1)), 0) * Math.sqrt(TRADING_DAYS);
  return { alone, ratio: snap.risk.vol > 0 ? alone / snap.risk.vol : 1 };
}

/**
 * Poids à viser pour ramener la VaR à `goal` (en euros), en allégeant d'un même facteur les lignes
 * qui portent plus de risque que leur poids. Si cela ne suffit pas, toutes les lignes sont allégées.
 */
export function reduceRisk(snap, evaluate, goal) {
  for (const lines of [snap.items.filter(l => l.riskShare > l.weight), snap.items]) {
    const scaled = f => Object.fromEntries(lines.map(l => [l.id, l.weight * f]));
    const reached = f => evaluate(scaled(f), "liquidites").risk.varEur <= goal;
    if (!lines.length || !reached(0)) continue;
    let lo = 0, hi = 1;
    for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (reached(mid)) lo = mid; else hi = mid; }
    return scaled(lo);
  }
  return Object.fromEntries(snap.items.map(l => [l.id, 0]));
}
