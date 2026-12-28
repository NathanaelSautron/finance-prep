/* finance-prep · gestion/moteur/portefeuille.js
   Comptabilité du portefeuille : l'état est rejoué à partir du capital de départ et des ordres.

   Conventions :
   - un ordre au marché s'exécute au cours de clôture du jour, plus ou moins le demi-écart achat-vente ;
   - un ordre à cours limité s'exécute à la première clôture dont le prix d'exécution respecte la limite ;
   - commission 0,10 % du montant, plus 0,10 % de frais de change hors euro ;
   - parts entières, sans découvert ni vente à découvert ;
   - prix de revient moyen pondéré (PRU), en euros, frais d'achat compris ;
   - les liquidités rapportent le taux court de la veille / 252 par séance ;
   - coupons et remboursements sont versés en liquidités, convertis au cours du jour. */

import { BY_ID } from "./univers.js";
import { priceEur, isAlive } from "./marche.js";
import { TRADING_DAYS } from "./stats.js";
import { hedgePnl, hedgeValue, hedgeCost, isOpen } from "./couverture.js";

export const COMMISSION = 0.001;
export const FX_FEE = 0.001;

/** Coût d'un ordre au marché à la date t. `cost` = commission + change + demi-écart ; `cash` = effet sur les liquidités. */
export function quoteOrder(m, t, id, side, qty) {
  const ins = BY_ID[id];
  const sign = side === "achat" ? 1 : -1;
  const mid = m.price[id][t];
  const local = mid * (1 + sign * ins.half);
  const gross = qty * local * m.fx[ins.ccy][t];
  const fees = gross * (COMMISSION + (ins.ccy === "EUR" ? 0 : FX_FEE));
  return { local, gross, fees, cost: fees + qty * mid * ins.half * m.fx[ins.ccy][t], cash: -sign * gross - fees };
}

/** Un ordre : { d, id, side: "achat" | "vente", qty, limit?, group }. `d` est l'indice de la séance de saisie. */
export function replay(m, pf, tEnd) {
  const pos = new Map();   // id → { qty, cost (prix de revient total, en euros) }
  const totals = { realized: 0, coupons: 0, interest: 0, fees: 0 };
  const fills = [], refused = [];
  let pending = [];
  const hedges = (pf.hedges || []).filter(h => h.d <= tEnd), hedgeGain = new Float64Array(tEnd - pf.start + 1), putValue = new Float64Array(tEnd - pf.start + 1);
  const hedgeTotal = Object.fromEntries(hedges.map(h => [h.id, 0]));
  let cash = pf.capital;
  const values = new Float64Array(tEnd - pf.start + 1);
  const byDay = new Map();
  pf.orders.forEach((o, i) => { if (!byDay.has(o.d)) byDay.set(o.d, []); byDay.get(o.d).push({ ...o, index: i }); });

  const execute = (o, t) => {
    const p = pos.get(o.id);
    if (!isAlive(m, o.id, t)) { refused.push({ ...o, t, why: "titre remboursé" }); return; }
    if (o.side === "vente" && (!p || p.qty < o.qty)) { refused.push({ ...o, t, why: "quantité détenue insuffisante" }); return; }
    const q = quoteOrder(m, t, o.id, o.side, o.qty);
    if (cash + q.cash < -1e-6) { refused.push({ ...o, t, why: "liquidités insuffisantes" }); return; }
    cash += q.cash;
    totals.fees += q.cost;
    let realized = 0;
    if (o.side === "achat") {
      const cur = p || { qty: 0, cost: 0 };
      pos.set(o.id, { qty: cur.qty + o.qty, cost: cur.cost - q.cash });
    } else {
      const part = (p.cost * o.qty) / p.qty;
      realized = q.cash - part;
      totals.realized += realized;
      if (p.qty === o.qty) pos.delete(o.id); else pos.set(o.id, { qty: p.qty - o.qty, cost: p.cost - part });
    }
    fills.push({ ...o, t, ...q, realized });
  };
  const reaches = (o, t) => {
    if (!isAlive(m, o.id, t)) return true; // refusé aussitôt, avec son motif
    const { local } = quoteOrder(m, t, o.id, o.side, o.qty);
    return o.side === "achat" ? local <= o.limit : local >= o.limit;
  };

  for (let t = pf.start; t <= tEnd; t++) {
    if (t > pf.start) {
      const interest = (cash * m.riskFree[t - 1]) / TRADING_DAYS;
      cash += interest;
      totals.interest += interest;
      for (const [id, p] of [...pos]) {
        const f = m.flow[id];
        if (!f) continue;
        const fx = m.fx[BY_ID[id].ccy][t];
        if (f[t]) { const c = p.qty * f[t] * fx; cash += c; totals.coupons += c; fills.push({ t, id, side: "coupon", qty: p.qty, cash: c, cost: 0, realized: 0 }); }
        if (m.redeemed[id] === t) {
          const c = p.qty * 100 * fx;
          cash += c;
          totals.realized += c - p.cost;
          pos.delete(id);
          fills.push({ t, id, side: "remboursement", qty: p.qty, cash: c, cost: 0, realized: c - p.cost });
        }
      }
    }
    const today = byDay.get(t) || [];
    const waiting = [];
    for (const o of [...pending, ...today]) {
      if (o.limit === undefined || reaches(o, t)) execute(o, t); else waiting.push(o);
    }
    pending = waiting;
    // Couvertures : gain du jour, puis clôture, échéance ou ouverture à la clôture de la séance.
    for (const h of hedges) {
      const last = Math.min(h.end ?? Infinity, h.kind === "put" ? h.expiry : Infinity);
      if (t > h.d && t <= last) { const g = hedgePnl(m, h, t); hedgeGain[t - pf.start] += g; hedgeTotal[h.id] += g; if (h.kind !== "put") cash += g; }
      const fee = (t === h.d ? hedgeCost(m, h, t) : 0) + (t === h.end && t <= last ? hedgeCost(m, h, t) : 0);
      if (fee) { cash -= fee; totals.fees += fee; hedgeTotal[h.id] -= fee; }
      if (t === h.d) cash -= hedgeValue(m, h, t);
      if (t === last) cash += hedgeValue(m, h, t);
      if (isOpen(h, t)) putValue[t - pf.start] += hedgeValue(m, h, t);
    }
    let v = cash + putValue[t - pf.start];
    for (const [id, p] of pos) v += p.qty * priceEur(m, id, t);
    values[t - pf.start] = v;
  }
  return { cash, positions: [...pos].map(([id, p]) => ({ id, qty: p.qty, cost: p.cost })), values, fills, refused, pending, hedges: hedges.filter(h => isOpen(h, tEnd)), hedgeTotal, hedgeGain, putValue, ...totals };
}

/** Gain en euros de chaque ligne entre la clôture de t − 1 et celle de t, pour les quantités détenues la veille. */
export function dayPnl(m, positionsBefore, t) {
  return positionsBefore.map(({ id, qty }) => ({ id, pnl: qty * priceEur(m, id, t - 1) * m.ret[id][t] }));
}

/** Gain de chaque ligne entre deux dates : variation de valeur, plus ventes et coupons, moins achats. */
export function periodPnl(m, before, after, t0, t1) {
  const out = new Map();
  const add = (id, x) => out.set(id, (out.get(id) || 0) + x);
  before.positions.forEach(p => add(p.id, -p.qty * priceEur(m, p.id, t0)));
  after.positions.forEach(p => add(p.id, p.qty * priceEur(m, p.id, t1)));
  after.fills.filter(f => f.t > t0).forEach(f => add(f.id, f.cash));
  return [...out].map(([id, pnl]) => ({ id, pnl }));
}

/** Rendements quotidiens du portefeuille, sans apport ni retrait : la première séance part du capital versé. */
export function dailyReturns(values, capital) {
  return values.map((v, i) => v / (i ? values[i - 1] : capital) - 1);
}
