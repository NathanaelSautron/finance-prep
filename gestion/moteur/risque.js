/* finance-prep · gestion/moteur/risque.js
   Photo du portefeuille à une date : poids et risque.

   Conventions : risque estimé avec les poids ACTUELS appliqués aux 504 dernières séances (deux ans),
   rendements simples quotidiens en euros, annualisation par √252, perte en montant positif.
   VaR historique : quantile empirique (interpolation linéaire) des rendements sur un jour. */

import { SCENARIOS, applyScenario } from "./scenarios.js";
import { mulberry32, normalSampler } from "../../shared/js/lab-engine.js";
import { BY_ID } from "./univers.js";
import { priceEur, benchmarkReturns } from "./marche.js";
import { hedgeValue, hedgeSeries } from "./couverture.js";
import { TRADING_DAYS, mean, stdev, variance, covariance, quantile, correlation } from "./stats.js";

export const WINDOW = 504;

/** `lines` : [{ id, qty }]. `equityShare` : part actions de l'indice de référence. */
export function snapshot(m, t, lines, cash, equityShare, hedges = []) {
  const items = lines.map(l => ({ ...l, value: l.qty * priceEur(m, l.id, t) }));
  const puts = hedges.reduce((s, h) => s + hedgeValue(m, h, t), 0);
  const value = cash + puts + items.reduce((s, l) => s + l.value, 0);
  items.forEach(l => { l.weight = value ? l.value / value : 0; });
  const cashWeight = value ? cash / value : 1;

  const by = key => items.reduce((o, l) => { const k = BY_ID[l.id][key]; o[k] = (o[k] || 0) + l.weight; return o; }, {});
  const classes = { actions: 0, obligations: 0, or: 0, ...by("cls"), liquidites: cashWeight };
  if (puts > 0) classes.couverture = puts / value;
  const currencies = by("ccy");
  const foreign = Object.keys(currencies).reduce((s, k) => s + (k === "EUR" ? 0 : currencies[k]), 0);

  const from = t - WINDOW + 1;
  if (from < 1) return { t, value, cash, puts, hedges, cashWeight, items, classes, sectors: by("sector"), foreign, risk: null, ...bondStats(m, t, items) };
  const series = new Float64Array(WINDOW);
  for (let k = 0; k < WINDOW; k++) series[k] = (cashWeight * m.riskFree[from + k - 1]) / TRADING_DAYS;
  for (const l of items) { const r = m.ret[l.id]; for (let k = 0; k < WINDOW; k++) series[k] += l.weight * r[from + k]; }

  const cover = hedges.map(h => hedgeSeries(m, h, t, from, value));
  for (const c of cover) for (let k = 0; k < WINDOW; k++) series[k] += c[k];

  const vol = stdev(series);
  const bench = benchmarkReturns(m, equityShare, from, t);
  const active = series.map((r, k) => r - bench[k]);
  for (const l of items) l.riskShare = vol > 0 ? (l.weight * covariance(m.ret[l.id].subarray(from, t + 1), series)) / vol ** 2 : 0;
  const varRate = Math.max(0, -quantile(series, 0.05));
  const tail = series.filter(r => r <= quantile(series, 0.05));
  const ann = Math.sqrt(TRADING_DAYS);
  const photo = {
    t, value, cash, puts, hedges, hedgeShare: vol > 0 ? cover.reduce((s, c) => s + covariance(c, series), 0) / vol ** 2 : 0, cashWeight, items, classes, sectors: by("sector"), foreign,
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
  // Règle « perte dans un krach » du mandat : effet du scénario, couvertures comprises, en fraction de la valeur.
  photo.crash = applyScenario(m, t, photo, SCENARIOS.krach, equityShare).rate;
  return photo;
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

/** Diversification : moyenne pondérée des volatilités, comparée à la volatilité des titres et liquidités, sans les couvertures. */
export function diversification(m, t, snap) {
  const alone = snap.items.reduce((s, l) => s + l.weight * stdev(m.ret[l.id].subarray(t - WINDOW + 1, t + 1)), 0) * Math.sqrt(TRADING_DAYS);
  let vol = snap.risk.vol;
  if (snap.hedges.length) {
    const from = t - WINDOW + 1, cover = snap.hedges.map(h => hedgeSeries(m, h, t, from, snap.value));
    vol = stdev(snap.series.map((r, k) => r - cover.reduce((s, c) => s + c[k], 0))) * Math.sqrt(TRADING_DAYS);
  }
  return { alone, vol, ratio: vol > 0 ? alone / vol : 1 };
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

/* ---------- Monte-Carlo, test de la VaR, concentration, facteurs ---------- */
/**
 * Pertes simulées sur `horizon` séances : à chaque séance, un choc de Student (6 degrés de liberté, queues épaisses)
 * de même moyenne et de même volatilité que le portefeuille. Tous les titres subissant le même choc d'échelle,
 * simuler le portefeuille entier revient au même que simuler chaque titre avec ses corrélations.
 */
export function monteCarlo(series, horizon, seed = 1, paths = 40000) {
  const g = normalSampler(mulberry32(seed)), mu = mean(series), s = stdev(series) * Math.sqrt(4 / 6);
  const out = new Float64Array(paths);
  for (let i = 0; i < paths; i++) {
    let v = 1;
    for (let d = 0; d < horizon; d++) { let c = 0; for (let k = 0; k < 6; k++) c += g() ** 2; v *= 1 + mu + (s * g()) / Math.sqrt(c / 6); }
    out[i] = v - 1;
  }
  return out.sort();
}
/** VaR et ES lues sur des résultats simulés déjà triés. */
export function simulatedLoss(sorted, level) {
  const q = quantile(sorted, 1 - level), n = sorted.findIndex(r => r > q);
  return { var: Math.max(0, -q), es: Math.max(0, -mean(sorted.subarray(0, Math.max(1, n)))) };
}

/**
 * Test de la VaR historique (Kupiec, 1995) sur les `n` dernières séances, avec les poids d'aujourd'hui :
 * chaque jour, la VaR est estimée sur les 504 séances précédentes, puis comparée au rendement du jour.
 * `lr` suit une loi du khi-deux à 1 degré de liberté : au-delà de 3,84, le modèle est rejeté au seuil de 5 %.
 */
export function kupiec(m, t, snap, level, n = 252) {
  const first = t - n - WINDOW + 1;
  if (first < 1) return null;
  const all = new Float64Array(WINDOW + n);
  for (let k = 0; k < all.length; k++) all[k] = (snap.cashWeight * m.riskFree[first + k - 1]) / TRADING_DAYS;
  for (const l of snap.items) { const r = m.ret[l.id]; for (let k = 0; k < all.length; k++) all[k] += l.weight * r[first + k]; }
  const p = 1 - level, breaches = [];
  for (let k = 0; k < n; k++) { const v = -quantile(all.subarray(k, k + WINDOW), p); if (all[k + WINDOW] < -v) breaches.push(first + WINDOW + k); }
  const x = breaches.length, log = (a, b) => (a ? a * Math.log(b) : 0);
  const lr = -2 * (log(n - x, 1 - p) + log(x, p) - log(n - x, 1 - x / n) - log(x, x / n));
  return { n, x, expected: n * p, lr, ok: lr <= 3.841, breaches };
}

/** Concentration : nombre de lignes équivalent (1 / somme des poids au carré), sur la partie investie. */
export function concentration(snap) {
  const s = snap.items.reduce((a, l) => a + l.weight, 0), w = snap.items.map(l => l.weight / s).sort((a, b) => b - a);
  return { effective: s ? 1 / w.reduce((a, x) => a + x * x, 0) : 0, top5: w.slice(0, 5).reduce((a, x) => a + x, 0) * s };
}

/** Résout A x = b par élimination de Gauss avec pivot. */
export function solve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
  return x;
}

/** Facteurs communs du marché simulé : ce qui bouge en même temps pour beaucoup de titres. */
export const FACTORS = {
  actions: { label: "les actions du monde montent de 1 %", unit: 0.01, of: (m, d) => m.index.monde[d] },
  taux: { label: "les taux en euros montent de 0,10 point", unit: 0.001, of: (m, d) => m.rates.EUR.level[d] - m.rates.EUR.level[d - 1] },
  dollar: { label: "le dollar monte de 1 %", unit: 0.01, of: (m, d) => m.fx.USD[d] / m.fx.USD[d - 1] - 1 },
  or: { label: "l'or monte de 1 % en euros", unit: 0.01, of: (m, d) => m.ret.OR[d] }
};
/** Régression multiple du portefeuille sur les facteurs. `beta` : effet d'un facteur, les autres restant fixes. */
export function factorExposures(m, t, series) {
  const keys = Object.keys(FACTORS), X = keys.map(k => Float64Array.from({ length: WINDOW }, (_, i) => FACTORS[k].of(m, t - WINDOW + 1 + i)));
  const beta = solve(X.map(a => X.map(b => covariance(a, b))), X.map(a => covariance(a, series)));
  const fitted = series.map((_, i) => keys.reduce((s, _k, j) => s + beta[j] * X[j][i], 0));
  return { beta: Object.fromEntries(keys.map((k, j) => [k, beta[j]])), r2: variance(series) > 0 ? variance(fitted) / variance(series) : 0 };
}
