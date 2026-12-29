/* finance-prep · gestion/moteur/construction.js
   Construire un portefeuille : rendements attendus, vues (Black-Litterman), frontière efficiente et cinq recettes.

   Conventions : covariances quotidiennes sur 504 séances, annualisées par 252 ; poids positifs, sans levier ;
   la somme des poids vaut la part investie (les liquidités ne bougent pas) ; optimisation par gradient projeté. */

import { BY_ID } from "./univers.js";
import { benchmarkReturns } from "./marche.js";
import { TRADING_DAYS, covariance, variance } from "./stats.js";
import { WINDOW, solve } from "./risque.js";

export function covarianceMatrix(m, t, ids) {
  const r = ids.map(id => m.ret[id].subarray(t - WINDOW + 1, t + 1));
  const S = ids.map(() => new Array(ids.length));
  for (let i = 0; i < ids.length; i++) for (let j = 0; j <= i; j++) S[i][j] = S[j][i] = covariance(r[i], r[j]) * TRADING_DAYS;
  return S;
}

/** Rendements d'équilibre, au-dessus du taux sans risque : bêta contre l'indice de référence × prime de cet indice. */
export function equilibrium(m, t, ids, equityShare, premium) {
  const b = benchmarkReturns(m, equityShare, t - WINDOW + 1, t), v = variance(b);
  return ids.map(id => (premium * covariance(m.ret[id].subarray(t - WINDOW + 1, t + 1), b)) / v);
}

/**
 * Black-Litterman avec des vues absolues : { index, excess, confidence } (confidence entre 0 et 1).
 * Variance d'une vue : τ·σ²·(1 − c) / c, soit la moitié du chemin pour une confiance de 50 % quand la vue est seule.
 */
export function blackLitterman(pi, S, views, tau = 0.05) {
  if (!views.length) return [...pi];
  const A = views.map((a, i) => views.map((b, j) => tau * S[a.index][b.index] + (i === j ? (tau * S[a.index][a.index] * (1 - a.confidence)) / a.confidence : 0)));
  const x = solve(A, views.map(v => v.excess - pi[v.index]));
  return pi.map((p, i) => p + views.reduce((s, v, k) => s + tau * S[i][v.index] * x[k], 0));
}

/** Projection de y sur { 0 ≤ w ≤ cap, somme = total }. */
function project(y, cap, total) {
  let lo = -10, hi = 10;
  for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; let s = 0; for (let i = 0; i < y.length; i++) s += Math.min(cap[i], Math.max(0, y[i] - mid)); if (s > total) lo = mid; else hi = mid; }
  return y.map((v, i) => Math.min(cap[i], Math.max(0, v - (lo + hi) / 2)));
}
/** Même projection avec, en plus, la somme des poids en actions comprise entre `min` et `max`. */
function projectAll(y, c) {
  const w = project(y, c.cap, c.total), eq = w.reduce((s, v, i) => s + (c.equity[i] ? v : 0), 0);
  const goal = Math.min(c.max, Math.max(c.min, eq));
  if (Math.abs(goal - eq) < 1e-9) return w;
  const zero = keep => c.cap.map((x, i) => (c.equity[i] === keep ? x : 0));
  const a = project(y, zero(true), goal), b = project(y, zero(false), c.total - goal);
  return a.map((v, i) => (c.equity[i] ? v : b[i]));
}

/** Contraintes : plafond par titre (les fonds, l'or et les États en sont exclus), part d'actions. Rend null si elles sont impossibles ensemble. */
export function constraints(ids, total, { cap = 1, min = 0, max = 1 } = {}) {
  const single = id => BY_ID[id].kind === "stock" || ["entreprises", "haut-rendement"].includes(BY_ID[id].sector);
  const c = { total, cap: ids.map(id => Math.min(total, single(id) ? cap : 1)), equity: ids.map(id => BY_ID[id].cls === "actions"), min: Math.min(min, total), max: Math.min(max, total) };
  const room = keep => c.cap.reduce((s, x, i) => s + (c.equity[i] === keep ? x : 0), 0), eq = Math.min(room(true), c.max), rest = room(false);
  return eq + rest < total - 1e-9 || eq < c.min - 1e-9 ? null : c;
}

const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
export const portfolioVol = (w, S) => Math.sqrt(Math.max(0, dot(w, S.map(r => dot(r, w)))));

/** Minimise ½ w'Σw − λ μ'w sous contraintes, par gradient projeté accéléré. */
export function optimize(S, mu, lambda, c, start) {
  const L = Math.max(...S.map(r => r.reduce((s, x) => s + Math.abs(x), 0)));
  let w = projectAll(start || c.cap.map(() => c.total / c.cap.length), c), y = w, k = 1;
  for (let it = 0; it < 1500; it++) {
    const g = S.map((r, i) => dot(r, y) - lambda * mu[i]);
    const next = projectAll(y.map((v, i) => v - g[i] / L), c), k2 = (1 + Math.sqrt(1 + 4 * k * k)) / 2;
    let move = 0;
    for (let i = 0; i < w.length; i++) move = Math.max(move, Math.abs(next[i] - w[i]));
    if (dot(y.map((v, i) => v - next[i]), next.map((v, i) => v - w[i])) > 0) { k = 1; y = next; } else { y = next.map((v, i) => v + ((k - 1) / k2) * (v - w[i])); k = k2; }
    w = next;
    if (move < 1e-7 && it > 5) break;
  }
  return w;
}

/** Frontière : du risque minimal au rendement maximal, en `n` points. */
export function frontier(S, mu, c, n = 24) {
  const out = [];
  let w;
  for (let i = 0; i < n; i++) {
    const lambda = i === 0 ? 0 : 0.01 * 1.32 ** (i - 1);
    w = optimize(S, mu, lambda, c, w);
    out.push({ w, vol: portfolioVol(w, S), excess: dot(w, mu) });
  }
  return out;
}

/** Sharpe maximal : meilleur point de la frontière, affiné entre ses voisins. */
export function maxSharpe(S, mu, c, path = frontier(S, mu, c)) {
  const ratio = p => p.excess / p.vol, at = path.reduce((b, p, i) => (ratio(p) > ratio(path[b]) ? i : b), 0);
  const lam = i => (i <= 0 ? 0 : 0.01 * 1.32 ** (i - 1));
  let lo = lam(at - 1), hi = lam(Math.min(at + 1, path.length - 1)), best = path[at];
  for (let k = 0; k < 14; k++) {
    const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3;
    const [pa, pb] = [a, b].map(l => { const w = optimize(S, mu, l, c, best.w); return { w, vol: portfolioVol(w, S), excess: dot(w, mu) }; });
    if (ratio(pa) > ratio(pb)) hi = b; else lo = a;
    for (const p of [pa, pb]) if (ratio(p) > ratio(best)) best = p;
  }
  return best;
}

/** Parité de risque : chaque ligne apporte la même part du risque. Sans plafond : la méthode fixe tous les poids. */
export function riskParity(S, total) {
  const n = S.length;
  let w = S.map((r, i) => 1 / Math.sqrt(r[i]));
  for (let it = 0; it < 500; it++) for (let i = 0; i < n; i++) { const b = dot(S[i], w) - S[i][i] * w[i]; w[i] = (-b + Math.sqrt(b * b + 4 * S[i][i])) / (2 * S[i][i]); }
  const s = w.reduce((a, x) => a + x, 0);
  return w.map(x => (x * total) / s);
}

/** Sensibilité : poids du Sharpe maximal quand chaque rendement attendu bouge d'environ `noise` (écart-type). */
export function sensitivity(S, mu, c, shocks) {
  const all = shocks.map(z => maxSharpe(S, mu.map((x, i) => x + z[i]), c, frontier(S, mu.map((x, i) => x + z[i]), c, 14)).w);
  return mu.map((_, i) => { const v = all.map(w => w[i]); return { low: Math.min(...v), high: Math.max(...v) }; });
}
