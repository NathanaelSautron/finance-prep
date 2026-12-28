/* finance-prep · gestion/moteur/attribution.js
   D'où vient l'écart avec l'indice ? Décomposition exacte, en euros, entre deux dates.

   Chaque jour, l'écart de rendement se partage en trois causes (méthode de Brinson et Fachler, 1985) :
   - répartition : (poids de la classe − poids dans l'indice) × (rendement de référence de la classe − rendement de l'indice) ;
   - choix : poids de la ligne × (rendement de la ligne − rendement de référence de sa classe), interaction comprise ;
   - frais : ce qui reste, soit le coût des ordres.
   Les effets des jours passés grandissent ensuite avec l'indice : leur somme égale donc, au centime près,
   valeur du portefeuille − valeur de la même somme placée dans l'indice.
   - couvertures : gain des contrats à terme, du change à terme et des puts, moins ce que la prime aurait rapporté dans l'indice.
   L'or et les liquidités, absents de l'indice, ont leur propre rendement pour référence : ils n'ont qu'un effet de répartition. */

import { BY_ID } from "./univers.js";
import { priceEur } from "./marche.js";
import { TRADING_DAYS } from "./stats.js";

const CLASS_KEYS = ["actions", "obligations", "or", "liquidites"];

/** `fills` : opérations du portefeuille ; `values` : valeurs depuis `pf.start` ; `from` ≥ pf.start. */
export function attribution(m, pf, { fills, values, hedgeGain, putValue }, from, to, equityShare) {
  const at = d => (d === pf.start ? pf.capital : values[d - pf.start]);
  const qty = new Map();
  const apply = f => {
    if (f.side === "coupon") return;
    const q = (qty.get(f.id) || 0) + (f.side === "achat" ? f.qty : -f.qty);
    if (q > 0) qty.set(f.id, q); else qty.delete(f.id);
  };
  const byDay = Map.groupBy ? Map.groupBy(fills, f => f.t) : fills.reduce((o, f) => o.set(f.t, [...(o.get(f.t) || []), f]), new Map());
  for (const f of fills) if (f.t <= from) apply(f);

  const start = at(from);
  const out = { start, fees: from === pf.start ? values[0] - pf.capital : 0, currency: 0, hedge: 0, allocation: Object.fromEntries(CLASS_KEYS.map(k => [k, 0])), lines: {} };
  const weightDays = {}; // poids moyen de chaque classe
  let bench = start, previous = from === pf.start ? values[0] : start;
  // Les frais du premier jour précèdent la première séance : l'indice, lui, part du capital entier.
  for (let d = from + 1; d <= to; d++) {
    const ref = { actions: m.index.monde[d], obligations: m.index.obligations[d], liquidites: m.riskFree[d - 1] / TRADING_DAYS };
    const rb = equityShare * ref.actions + (1 - equityShare) * ref.obligations;
    const grow = 1 + rb;
    out.fees *= grow;
    out.hedge *= grow;
    for (const k of CLASS_KEYS) out.allocation[k] *= grow;
    for (const id in out.lines) out.lines[id] *= grow;

    const held = { actions: 0, obligations: 0, or: 0 };
    let known = 0;
    for (const [id, q] of qty) {
      const v = q * priceEur(m, id, d - 1), r = m.ret[id][d], { cls, ccy } = BY_ID[id];
      held[cls] += v;
      known += v * r;
      if (cls === "or") ref.or = r;
      else out.lines[id] = (out.lines[id] || 0) + v * (r - ref[cls]);
      const fx = m.fx[ccy][d] / m.fx[ccy][d - 1] - 1;
      out.currency += v * (1 + r) * (fx / (1 + fx));
    }
    const put = putValue[d - 1 - pf.start], cover = hedgeGain[d - pf.start];
    out.hedge += cover - put * rb;
    known += cover;
    held.liquidites = previous - put - held.actions - held.obligations - held.or;
    known += held.liquidites * ref.liquidites;
    const base = { actions: equityShare, obligations: 1 - equityShare, or: 0, liquidites: 0 };
    for (const k of CLASS_KEYS) {
      out.allocation[k] += (held[k] - base[k] * previous) * ((ref[k] ?? rb) - rb);
      weightDays[k] = (weightDays[k] || 0) + held[k] / previous / (to - from);
    }
    out.fees += at(d) - previous - known;
    for (const f of byDay.get(d) || []) apply(f);
    previous = at(d);
    bench *= grow;
  }
  const selection = { actions: 0, obligations: 0 };
  for (const id in out.lines) selection[BY_ID[id].cls] += out.lines[id];
  const end = to === pf.start ? values[0] : at(to);
  return { ...out, end, bench, gap: end - bench, selection, weights: weightDays };
}

/** Rendements mois civil par mois civil : [{ year, month, mine, bench }], premier et dernier mois éventuellement incomplets. */
export function monthlyReturns(m, pf, values, to, benchReturn) {
  const out = [];
  let mine = pf.capital, cur = null;
  for (let d = pf.start + 1; d <= to; d++) {
    const day = new Date(m.days[d]), year = day.getUTCFullYear(), month = day.getUTCMonth();
    if (!cur || cur.month !== month) { if (cur) mine = values[d - 1 - pf.start]; cur = { year, month, mine: 0, bench: 0 }; out.push(cur); }
    cur.mine = values[d - pf.start] / mine - 1;
    cur.bench = (1 + cur.bench) * (1 + benchReturn(d)) - 1;
  }
  return out;
}

/** Baisse depuis le dernier sommet, en fraction négative ou nulle, pour chaque valeur. */
export function drawdowns(values) {
  let peak = -Infinity;
  return values.map(v => { peak = Math.max(peak, v); return v / peak - 1; });
}
