/* finance-prep · gestion/moteur/obligations.js
   Obligations à taux fixe, coupon annuel, valorisées flux par flux
   sur une courbe de taux zéro-coupon à laquelle s'ajoute un spread.
   Taux annuels composés une fois par an ; durées en années (jours réels / 365,25). */

const DAY = 86400000;
export const YEAR_DAYS = 365.25;

/** Taux zéro-coupon de maturité tau : niveau de long terme + pente qui s'éteint avec la maturité. */
export const zeroRate = (level, slope, tau) => level + slope * Math.exp(-tau / 3);

/** Dates de coupon (en ms UTC) strictement après `now`, jusqu'à l'échéance comprise. */
export function couponDates(maturity, now) {
  const end = new Date(maturity);
  const out = [];
  for (let k = 0; ; k++) {
    const d = Date.UTC(end.getUTCFullYear() - k, end.getUTCMonth(), end.getUTCDate());
    if (d <= now) break;
    out.unshift(d);
  }
  return out;
}

/**
 * Prix coupon couru inclus pour `face` de nominal, et sensibilités à un déplacement parallèle des taux :
 * duration = −(dP/dy)/P, convexity = (d²P/dy²)/P, dv01 = perte pour +0,01 point.
 */
export function priceBond({ coupon, maturity, now, level, slope, spread = 0, shift = 0, face = 100 }) {
  let price = 0, d1 = 0, d2 = 0;
  for (const d of couponDates(maturity, now)) {
    const tau = (d - now) / DAY / YEAR_DAYS;
    const cf = coupon * face + (d === maturity ? face : 0);
    const y = 1 + zeroRate(level, slope, tau) + spread + shift;
    const pv = cf / y ** tau;
    price += pv;
    d1 += (tau * pv) / y;
    d2 += (tau * (tau + 1) * pv) / (y * y);
  }
  if (!price) return { price: 0, duration: 0, convexity: 0, dv01: 0 };
  return { price, duration: d1 / price, convexity: d2 / price, dv01: d1 * 1e-4 };
}

/** Rendement à l'échéance (yield to maturity) du prix coupon couru inclus. */
export function yieldToMaturity({ coupon, maturity, now, price, face = 100 }) {
  const flows = couponDates(maturity, now).map(d => [(d - now) / DAY / YEAR_DAYS, coupon * face + (d === maturity ? face : 0)]);
  let lo = -0.5, hi = 2;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (flows.reduce((s, [tau, cf]) => s + cf / (1 + mid) ** tau, 0) > price) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}
