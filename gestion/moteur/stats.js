/* finance-prep · gestion/moteur/stats.js
   Statistiques de base. Fonctions pures, sans DOM. */

export const TRADING_DAYS = 252;

export const sum = a => { let s = 0; for (const x of a) s += x; return s; };
export const mean = a => sum(a) / a.length;

/** Covariance d'échantillon (diviseur n − 1). */
export function covariance(a, b) {
  const ma = mean(a), mb = mean(b);
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - ma) * (b[i] - mb);
  return s / (a.length - 1);
}
export const variance = a => covariance(a, a);
export const stdev = a => Math.sqrt(variance(a));

export function correlation(a, b) {
  const d = stdev(a) * stdev(b);
  return d > 0 ? covariance(a, b) / d : 0;
}

/** Quantile empirique avec interpolation linéaire (méthode par défaut de NumPy). */
export function quantile(a, p) {
  const s = Float64Array.from(a).sort();
  const k = (s.length - 1) * p;
  const i = Math.floor(k);
  return i + 1 < s.length ? s[i] + (k - i) * (s[i + 1] - s[i]) : s[i];
}
