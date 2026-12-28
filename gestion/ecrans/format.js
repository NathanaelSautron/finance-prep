/* finance-prep · gestion/ecrans/format.js : nombres et dates au format français */

import { esc } from "../../shared/js/utils.js";

const nf = (d, o = {}) => new Intl.NumberFormat("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d, ...o });
const cache = new Map();
const fmt = (x, d) => {
  if (!cache.has(d)) cache.set(d, nf(d));
  const s = cache.get(d).format(Math.abs(x));
  return (x < 0 && /[1-9]/.test(s) ? "−" : "") + s;
};
const plus = s => (s.startsWith("−") || !/[1-9]/.test(s) ? s : `+${s}`);

export const num = (x, d = 2) => fmt(x, d);
export const eur = (x, d = 0) => `${fmt(x, d)}\u00a0€`;
export const pct = (x, d = 1) => `${fmt(100 * x, d)}\u00a0%`;
export const signedEur = (x, d = 0) => plus(eur(x, d));
export const signedPct = (x, d = 1) => plus(pct(x, d));
export const points = (x, d = 1) => `${plus(fmt(100 * x, d))}\u00a0pt`;
export const signedNum = (x, d = 2) => plus(fmt(x, d));
const SYMBOL = { EUR: "€", USD: "$", GBP: "£", JPY: "¥" };
export const local = (x, ccy) => `${fmt(x, ccy === "JPY" ? 0 : 2)}\u00a0${SYMBOL[ccy]}`;

const df = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const ds = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });
export const date = ms => df.format(ms).replace(/^1 /, "1er ");
export const shortDate = ms => ds.format(ms);

/** Écart entre deux valeurs, calculé sur les nombres affichés pour que la soustraction tombe juste. */
export const shownGap = (a, b, scale, d) => (Math.round(b * scale * 10 ** d) - Math.round(a * scale * 10 ** d)) / 10 ** d / scale;

/** Gain ou perte : couleur, signe et flèche. */
export function gain(x, text) {
  const flat = !/[1-9]/.test(text);
  return `<span class="${flat ? "" : x > 0 ? "ge-up" : "ge-down"}">${flat ? "" : x > 0 ? "▲\u00a0" : "▼\u00a0"}${esc(text)}</span>`;
}
/** « 5,2 » → 0,052. Rend NaN si la saisie n'est pas un nombre. */
export const parsePct = s => (String(s).trim() === "" ? NaN : Number(String(s).replace(/[\s%\u00a0\u202f]/g, "").replace(",", ".")) / 100);
