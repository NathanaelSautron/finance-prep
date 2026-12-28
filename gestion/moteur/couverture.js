/* finance-prep · gestion/moteur/couverture.js
   Trois couvertures : contrat à terme vendu sur l'indice Actions monde, change à terme, put de protection.

   Conventions :
   - indice Actions monde en euros, base 100 au 2 janvier 2017 ; un contrat, à terme ou put, porte sur 25 € × l'indice ;
   - contrat à terme et change à terme : gain réglé chaque jour, coût de portage au taux court, maintenus jusqu'à leur clôture ;
     sans courbe de taux simulée pour la livre et le yen, leur taux court est pris égal à celui de l'euro ;
   - put européen valorisé par Black-Scholes ; volatilité implicite = volatilité des 60 dernières séances × 1,1, au moins 10 % ;
   - frais : 2 € par contrat à terme, 0,05 % du montant pour le change, 2 € par put plus 2 % de la prime.
   Une couverture : { id, kind, d, n, ccy?, strike?, expiry?, end?, group, endGroup? }. `strike` est un niveau d'indice, `expiry` une séance. */

import { TRADING_DAYS, stdev } from "./stats.js";
import { zeroRate } from "./obligations.js";

export const MULTIPLIER = 25;
export const KINDS = { terme: "Contrat à terme vendu", change: "Change à terme", put: "Put de protection" };

const levels = new WeakMap();
/** Niveau de l'indice Actions monde, base 100. */
export function indexLevel(m, t) {
  let a = levels.get(m.index.monde);
  if (!a) { a = new Float64Array(m.index.monde.length); a[0] = 100; for (let k = 1; k < a.length; k++) a[k] = a[k - 1] * (1 + m.index.monde[k]); levels.set(m.index.monde, a); }
  return a[t];
}
export const contractValue = (m, t) => MULTIPLIER * indexLevel(m, t);
export const impliedVol = (m, t) => Math.max(0.1, 1.1 * stdev(m.index.monde.subarray(t - 59, t + 1)) * Math.sqrt(TRADING_DAYS));
export const foreignRate = (m, ccy, t) => (ccy === "USD" ? Math.max(0, zeroRate(m.rates.USD.level[t], m.rates.USD.slope[t], 0)) : m.riskFree[t]);

/** Fonction de répartition normale (Abramowitz et Stegun 7.1.26 affinée par série, erreur < 1e-12 dans la zone utile). */
export function normCdf(x) {
  if (x < -8) return 0;
  if (x > 8) return 1;
  if (Math.abs(x) > 5) { // fraction continue dans la queue
    let f = 0; const z = Math.abs(x);
    for (let k = 60; k >= 1; k--) f = k / (z + f);
    const tail = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) / (z + f);
    return x > 0 ? 1 - tail : tail;
  }
  let sum = x, term = x;
  for (let k = 1; k < 90; k++) { term *= (x * x) / (2 * k + 1); sum += term; }
  return 0.5 + sum * Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
}
/** Put européen sans dividende (l'indice les réinvestit). `tau` en années. */
export function putPrice(S, K, tau, r, sigma) {
  if (tau <= 0) return { price: Math.max(0, K - S), delta: S < K ? -1 : 0 };
  const s = sigma * Math.sqrt(tau), d1 = (Math.log(S / K) + (r + sigma ** 2 / 2) * tau) / s;
  return { price: K * Math.exp(-r * tau) * normCdf(s - d1) - S * normCdf(-d1), delta: normCdf(d1) - 1 };
}
const markPut = (m, h, t, S = indexLevel(m, t), sigma = impliedVol(m, t), left = h.expiry - t) => putPrice(S, h.strike, left / TRADING_DAYS, m.riskFree[t], sigma);

/** Valeur portée au bilan : seul le put en a une, les contrats à terme sont réglés chaque jour. */
export const hedgeValue = (m, h, t) => (h.kind === "put" ? h.n * MULTIPLIER * markPut(m, h, t).price : 0);

/** Gain en euros entre les clôtures de t − 1 et de t. */
export function hedgePnl(m, h, t) {
  if (h.kind === "terme") { const a = indexLevel(m, t - 1), b = indexLevel(m, t); return -h.n * MULTIPLIER * (b - a * (1 + m.riskFree[t - 1] / TRADING_DAYS)); }
  if (h.kind === "change") { const x = m.fx[h.ccy], carry = (m.riskFree[t - 1] - foreignRate(m, h.ccy, t - 1)) / TRADING_DAYS; return -h.n * (x[t] - x[t - 1] * (1 + carry)); }
  return hedgeValue(m, h, t) - hedgeValue(m, h, t - 1);
}

/** Frais d'ouverture ou de clôture. */
export function hedgeCost(m, h, t) {
  if (h.kind === "terme") return 2 * h.n;
  if (h.kind === "change") return 0.0005 * h.n * m.fx[h.ccy][t];
  return 2 * h.n + 0.02 * hedgeValue(m, h, t);
}
/** Argent à sortir pour ouvrir : frais, et prime du put. */
export const openingCash = (m, h, t) => hedgeCost(m, h, t) + hedgeValue(m, h, t);

/**
 * Rendements quotidiens que la couverture aurait ajoutés au portefeuille de valeur `value`, sur les séances from..t,
 * à taille d'aujourd'hui. Le put est revalorisé pour chaque choc : sa protection grandit quand l'indice baisse.
 */
export function hedgeSeries(m, h, t, from, value) {
  const out = new Float64Array(t - from + 1), S = indexLevel(m, t), sigma = impliedVol(m, t), now = h.kind === "put" ? markPut(m, h, t, S, sigma).price : 0;
  for (let k = 0; k < out.length; k++) {
    const d = from + k;
    if (h.kind === "terme") out[k] = (-h.n * MULTIPLIER * S * (m.index.monde[d] - m.riskFree[d - 1] / TRADING_DAYS)) / value;
    else if (h.kind === "change") { const x = m.fx[h.ccy], carry = (m.riskFree[d - 1] - foreignRate(m, h.ccy, d - 1)) / TRADING_DAYS; out[k] = (-h.n * x[t] * (x[d] / x[d - 1] - 1 - carry)) / value; }
    else out[k] = (h.n * MULTIPLIER * (markPut(m, h, t, S * (1 + m.index.monde[d]), sigma, Math.max(0, h.expiry - t - 1)).price - now)) / value;
  }
  return out;
}

/** Effet immédiat d'un scénario : `equity` sur l'indice en euros, `fx` sur les devises. */
export function hedgeShock(m, h, t, { equity, fx }) {
  if (h.kind === "terme") return -h.n * contractValue(m, t) * equity;
  if (h.kind === "change") return -h.n * m.fx[h.ccy][t] * fx;
  const S = indexLevel(m, t);
  return h.n * MULTIPLIER * (markPut(m, h, t, S * (1 + equity)).price - markPut(m, h, t).price);
}

/** Contrats à vendre pour ramener le bêta du portefeuille à `target`. `beta` : contre l'indice Actions monde. */
export const futuresFor = (m, t, value, beta, target) => Math.max(0, Math.round(((beta - target) * value) / contractValue(m, t)));
export const isOpen = (h, t) => h.d <= t && (h.end === undefined || t < h.end) && (h.kind !== "put" || t < h.expiry);
