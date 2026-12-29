/* finance-prep · gestion/moteur/et-si.js
   Transforme des poids cibles en ordres, puis compare le portefeuille avant et après. Rien n'est exécuté ici. */

import { BY_ID } from "./univers.js";
import { priceEur, isAlive } from "./marche.js";
import { COMMISSION, FX_FEE, quoteOrder } from "./portefeuille.js";
import { snapshot } from "./risque.js";
import { hedgeValue, hedgeCost, openingCash } from "./couverture.js";

/** Achat unitaire tout compris, en euros. */
export function unitCost(m, t, id) {
  const ins = BY_ID[id];
  return priceEur(m, id, t) * (1 + ins.half) * (1 + COMMISSION + (ins.ccy === "EUR" ? 0 : FX_FEE));
}

/**
 * `targets` : { id: poids }. `mode` : d'où vient l'argent.
 *  - "liquidites" : les liquidités absorbent la différence ;
 *  - "prorata" : les autres lignes sont réduites ou augmentées dans la même proportion, les liquidités ne bougent pas.
 * Les achats sont rabotés, tous dans la même proportion, s'ils dépassent l'argent disponible : `short` vaut alors true.
 */
export function buildOrders(m, t, positions, cash, targets, mode = "liquidites", hedges = [], fresh = []) {
  const held = Object.fromEntries(positions.map(p => [p.id, p.qty]));
  const valueOf = id => (held[id] || 0) * priceEur(m, id, t);
  const total = cash + hedges.reduce((s, h) => s + hedgeValue(m, h, t), 0) + positions.reduce((s, p) => s + valueOf(p.id), 0);
  const goal = {};
  for (const [id, w] of Object.entries(targets)) if (isAlive(m, id, t)) goal[id] = Math.max(0, w) * total;
  if (mode === "prorata") {
    const others = positions.filter(p => !(p.id in goal));
    const now = others.reduce((s, p) => s + valueOf(p.id), 0);
    const left = Math.max(0, total - cash - hedges.reduce((s, h) => s + hedgeValue(m, h, t), 0) - Object.values(goal).reduce((s, v) => s + v, 0));
    if (now > 0) others.forEach(p => { goal[p.id] = (valueOf(p.id) / now) * left; });
  }
  const sells = [], buys = [];
  for (const [id, g] of Object.entries(goal)) {
    const q = Math.round(g / priceEur(m, id, t)) - (held[id] || 0);
    if (q < 0) sells.push({ id, side: "vente", qty: -q });
    else if (q > 0) buys.push({ id, side: "achat", qty: q });
  }
  const available = cash - fresh.reduce((s, h) => s + openingCash(m, h, t), 0) + sells.reduce((s, o) => s + quoteOrder(m, t, o.id, o.side, o.qty).cash, 0);
  const need = buys.reduce((s, o) => s + o.qty * unitCost(m, t, o.id), 0);
  const short = need > available + 1e-6;
  if (short) {
    const f = Math.max(0, available) / need;
    buys.forEach(o => { o.qty = Math.floor(o.qty * f); });
  }
  return { orders: [...sells, ...buys.filter(o => o.qty > 0)], short };
}

/** Portefeuille après les ordres : { positions, cash, cost, snap }. */
export function applyOrders(m, t, positions, cash, orders, equityShare, hedges = [], fresh = []) {
  const qty = new Map(positions.map(p => [p.id, p.qty]));
  let c = cash - fresh.reduce((s, h) => s + openingCash(m, h, t), 0), cost = fresh.reduce((s, h) => s + hedgeCost(m, h, t), 0);
  for (const o of orders) {
    const q = quoteOrder(m, t, o.id, o.side, o.qty);
    c += q.cash;
    cost += q.cost;
    qty.set(o.id, (qty.get(o.id) || 0) + (o.side === "achat" ? o.qty : -o.qty));
  }
  const after = [...qty].filter(([, q]) => q > 0).map(([id, q]) => ({ id, qty: q }));
  return { positions: after, cash: c, cost, snap: snapshot(m, t, after, c, equityShare, [...hedges, ...fresh]) };
}

/** Raccourci : photo du portefeuille après des poids cibles, et d'éventuelles couvertures nouvelles (`fresh`). */
export function whatIf(m, t, state, targets, mode, equityShare, fresh = []) {
  const { orders, short } = buildOrders(m, t, state.positions, state.cash, targets, mode, state.hedges, fresh);
  return { orders, short, ...applyOrders(m, t, state.positions, state.cash, orders, equityShare, state.hedges, fresh) };
}
