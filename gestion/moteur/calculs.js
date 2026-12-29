/* finance-prep · gestion/moteur/calculs.js
   Les calculs essentiels de la gestion d'actifs, en fonctions pures, et les données du portefeuille qui les alimentent.

   Conventions : rendements et taux en fractions (0,05 = 5 %) ; écarts-types d'échantillon (n − 1) ;
   semi-écart divisé par n − 1 (convention du CFA) ; perte et drawdown maximal en valeurs positives. */

import { TRADING_DAYS, sum, mean, stdev, variance, covariance } from "./stats.js";
import { benchmarkReturns } from "./marche.js";

/* ---------- Rendement ---------- */
export const holdingPeriodReturn = ({ start, end, income }) => (end + income) / start - 1;
export const annualize = ({ total, days }) => (1 + total) ** (365 / days) - 1;
export const geometricMean = ({ returns }) => returns.reduce((v, r) => v * (1 + r), 1) ** (1 / returns.length) - 1;
/** Un apport `flow` au milieu de l'année, juste après la mesure de `mid`. */
export const timeWeighted = ({ start, mid, flow, end }) => (mid / start) * (end / (mid + flow)) - 1;
/** Taux annuel r tel que start·(1 + r) + flow·(1 + r)^½ = end. Équation du second degré en (1 + r)^½. */
export function moneyWeighted({ start, flow, end }) {
  const x = (-flow + Math.sqrt(flow ** 2 + 4 * start * end)) / (2 * start);
  return x ** 2 - 1;
}
export const realReturn = ({ nominal, inflation }) => (1 + nominal) / (1 + inflation) - 1;
/** Valeur perdue après `years` années quand des frais annuels réduisent le rendement brut. */
export const feeDrag = ({ start, gross, fee, years }) => start * ((1 + gross) ** years - ((1 + gross) * (1 - fee)) ** years);

/* ---------- Risque ---------- */
export const annualVolatility = ({ sigma, periods }) => sigma * Math.sqrt(periods);
export const targetSemideviation = ({ returns, target }) => Math.sqrt(sum(returns.map(r => Math.min(0, r - target) ** 2)) / (returns.length - 1));
export function maxDrawdown({ values }) {
  let peak = values[0], worst = 0;
  for (const v of values) { peak = Math.max(peak, v); worst = Math.max(worst, 1 - v / peak); }
  return worst;
}
export const parametricVar = ({ value, mu, sigma, z }) => value * (z * sigma - mu);
export const betaFrom = ({ rho, sigmaP, sigmaB }) => (rho * sigmaP) / sigmaB;

/* ---------- Rendement corrigé du risque ---------- */
export const sharpe = ({ rp, rf, sigma }) => (rp - rf) / sigma;
export const sortino = ({ rp, target, semi }) => (rp - target) / semi;
export const treynor = ({ rp, rf, beta }) => (rp - rf) / beta;
export const capm = ({ rf, beta, rb }) => rf + beta * (rb - rf);
export const jensenAlpha = ({ rp, rf, beta, rb }) => rp - capm({ rf, beta, rb });
export const mSquared = ({ rp, rf, sigma, sigmaB }) => rf + sharpe({ rp, rf, sigma }) * sigmaB;
export const informationRatio = ({ rp, rb, te }) => (rp - rb) / te;

/* ---------- Construction ---------- */
export const twoAssetVolatility = ({ w, s1, s2, rho }) => Math.sqrt(Math.max(0, (w * s1) ** 2 + ((1 - w) * s2) ** 2 + 2 * w * (1 - w) * rho * s1 * s2));
export const minVarianceWeight = ({ s1, s2, rho }) => (s2 ** 2 - rho * s1 * s2) / (s1 ** 2 + s2 ** 2 - 2 * rho * s1 * s2);
export const bondPriceChange = ({ value, duration, convexity, dy }) => value * (-duration * dy + 0.5 * convexity * dy ** 2);

/* ---------- Le portefeuille tel qu'il a été vécu ---------- */
export const MIN_DAYS = 60;

/** Chiffres des 252 dernières séances (ou depuis le départ). Rend null tant qu'il y a moins de 60 séances. */
export function lived(m, t, pf, values, equityShare) {
  const n = Math.min(TRADING_DAYS, t - pf.start);
  if (n < MIN_DAYS) return null;
  const from = t - n, at = d => (d === pf.start ? pf.capital : values[d - pf.start]);
  const r = Array.from({ length: n }, (_, k) => at(from + k + 1) / at(from + k) - 1);
  const b = [...benchmarkReturns(m, equityShare, from + 1, t)];
  const f = Array.from({ length: n }, (_, k) => m.riskFree[from + k] / TRADING_DAYS);
  const annual = a => a.reduce((v, x) => v * (1 + x), 1) ** (TRADING_DAYS / n) - 1;
  const root = Math.sqrt(TRADING_DAYS), sd = stdev(r), sb = stdev(b);
  const cov = covariance(r, b);
  return {
    n, from, start: at(from), end: at(t), half: at(from + Math.round(n / 2)),
    days: Math.round((m.days[t] - m.days[from]) / 86400000), total: at(t) / at(from) - 1,
    rp: annual(r), rb: annual(b), rf: annual(f),
    mu: mean(r), daily: sd, sigma: sd * root, sigmaB: sb * root,
    rho: sd && sb ? cov / (sd * sb) : 0, beta: sb ? cov / variance(b) : 0,
    te: stdev(r.map((x, k) => x - b[k])) * root,
    semi: targetSemideviation({ returns: r.map((x, k) => x - f[k]), target: 0 }) * root,
    monthly: monthEnds(m.days, pf.start, t).map(at)
  };
}

/** Séances espacées d'un mois en remontant depuis `t`, jamais avant `from`. Douze mois au plus. */
export function monthEnds(days, from, t) {
  const out = [t], d = new Date(days[t]);
  for (let k = 1; k <= 12; k++) {
    // Un 31 devient le dernier jour des mois plus courts.
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - k + 1, 0)).getUTCDate();
    const goal = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - k, Math.min(d.getUTCDate(), last));
    let i = out[0];
    while (i > from && days[i] > goal) i--;
    if (days[i] > goal || i === out[0]) break;
    out.unshift(i);
  }
  return out;
}
