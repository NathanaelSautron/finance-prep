/* finance-prep · gestion/moteur/mandat.js
   Profils de départ et règles du mandat. Une règle : { id, label, value(photo), min | max, scope(ligne) }. */

import { BY_ID } from "./univers.js";
import { isAlive, priceEur } from "./marche.js";
import { COMMISSION, FX_FEE } from "./portefeuille.js";

export const CAPITAL = 100000;

export const PROFILES = {
  prudent: {
    name: "Prudent", equityShare: 0.25,
    pitch: "Surtout des obligations. Tu acceptes de gagner moins pour perdre moins.",
    targets: { FETA: 0.27, G29: 0.12, E30: 0.09, E33: 0.07, FENT: 0.08, FMON: 0.1, SANOFI: 0.03, BN: 0.03, IBE: 0.03, JNJ: 0.03, OR: 0.05 },
    limits: { line: 0.1, equityMin: 0.1, equityMax: 0.35, vol: 0.07, foreign: 0.2, cash: 0.02 },
    trades: [[130, "SANOFI", 0.5], [330, "H31", 0.03]]
  },
  equilibre: {
    name: "Équilibré", equityShare: 0.6,
    pitch: "Autour de 60 % d'actions et 30 % d'obligations, le reste en or et en liquidités. Le compromis classique.",
    targets: { NVDA: 0.09, MSFT: 0.05, SANOFI: 0.05, BNP: 0.05, TTE: 0.05, SU: 0.05, MC: 0.05, WMT: 0.05, FMON: 0.15, FETA: 0.13, G32: 0.08, E33: 0.07, OR: 0.05 },
    limits: { line: 0.1, equityMin: 0.45, equityMax: 0.7, vol: 0.13, foreign: 0.35, cash: 0.02 },
    trades: [[150, "TTE", 0.4], [150, "IBE", 0.03], [350, "AIR", 0.03]]
  },
  offensif: {
    name: "Offensif", equityShare: 0.85,
    pitch: "Presque tout en actions. Les écarts seront larges, dans les deux sens.",
    targets: { NVDA: 0.09, AAPL: 0.08, ASML: 0.08, LLY: 0.05, JPM: 0.07, BNP: 0.06, TSLA: 0.04, AIR: 0.06, MC: 0.07, RIO: 0.05, MHI: 0.04, FMON: 0.16, H31: 0.06 },
    limits: { line: 0.1, equityMin: 0.7, equityMax: 0.95, vol: 0.2, foreign: 0.55, cash: 0.01 },
    trades: [[120, "LLY", 0.5], [120, "CAT", 0.04], [360, "SHEL", 0.03]]
  },
  liquidites: {
    name: "Liquidités", equityShare: 0.6,
    pitch: "100 000 € à investir, sans historique. Tu construis tout toi-même.",
    targets: {},
    limits: { line: 0.1, foreign: 0.5 },
    trades: []
  }
};

/** Portefeuille d'un profil : achats initiaux, puis quelques arbitrages passés. `today` est la date du jeu. */
export function createPortfolio(m, profile, today, name) {
  const p = PROFILES[profile];
  const start = profile === "liquidites" ? today : today - 510;
  const orders = [];
  const held = {}, goals = { ...p.targets };
  let cash = CAPITAL;
  const buy = (d, id, amount, group) => {
    const ins = BY_ID[id];
    const unit = priceEur(m, id, d) * (1 + ins.half) * (1 + COMMISSION + (ins.ccy === "EUR" ? 0 : FX_FEE));
    const qty = Math.floor(Math.min(amount, cash) / unit);
    if (qty < 1) return;
    cash -= qty * unit;
    held[id] = (held[id] || 0) + qty;
    orders.push({ d, id, side: "achat", qty, group });
  };
  for (const [id, w] of Object.entries(p.targets)) buy(start, id, w * CAPITAL, "depart");
  for (const [after, id, x] of p.trades) {
    const d = start + after;
    if (held[id] && isAlive(m, id, d)) {
      const qty = Math.floor(held[id] * x);
      const ins = BY_ID[id];
      cash += qty * priceEur(m, id, d) * (1 - ins.half) * (1 - COMMISSION - (ins.ccy === "EUR" ? 0 : FX_FEE));
      held[id] -= qty;
      goals[id] = Math.round(goals[id] * (1 - x) * 1000) / 1000;
      orders.push({ d, id, side: "vente", qty, group: `passe-${after}` });
    } else if (isAlive(m, id, d)) { buy(d, id, x * CAPITAL, `passe-${after}`); goals[id] = x; }
  }
  return { id: `p${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`, name: name || p.name, profile, capital: CAPITAL, start, orders, targets: goals };
}

/** Limites en vigueur : celles que la personne a réglées dans son mandat, sinon celles du profil. Accepte aussi un nom de profil. */
export const limitsOf = p => (typeof p === "string" ? PROFILES[p].limits : p.policy?.limits || PROFILES[p.profile].limits);

/** Politique d'investissement : objectif, horizon en années, perte acceptée dans un krach, limites. */
const POLICY = { prudent: ["preservation", 4, 0.12], equilibre: ["croissance", 8, 0.25], offensif: ["croissance", 15, 0.4], liquidites: ["croissance", 8, 0.25] };
export const OBJECTIVES = { preservation: "Préserver mon capital", revenu: "Toucher un revenu régulier", croissance: "Faire grandir mon capital" };
export function policyOf(pf) {
  const [objective, horizon, loss] = POLICY[pf.profile];
  return { objective, horizon, loss, ...pf.policy, limits: { ...limitsOf(pf) } };
}

/** Liquidités que le mandat demande de garder, avec une petite marge. */
export const cashFloor = profile => (limitsOf(profile).cash || 0) * 1.05;

const isEquity = l => BY_ID[l.id].cls === "actions";
const isSingle = l => BY_ID[l.id].kind === "stock" || ["entreprises", "haut-rendement"].includes(BY_ID[l.id].sector);

/** Contrôle du mandat sur une photo. Rend une ligne par règle : { id, label, value, limit, kind, ok, line? }. */
export function checkMandate(profile, snap) {
  const L = limitsOf(profile);
  const out = [];
  const add = (id, label, value, limit, kind, line) => out.push({ id, label, value, limit, kind, line, ok: kind === "max" ? value <= limit + 1e-9 : value >= limit - 1e-9 });
  const singles = snap.items.filter(isSingle).sort((a, b) => b.weight - a.weight);
  add("line", "Plus gros titre, hors fonds, États et or", singles[0]?.weight || 0, L.line, "max", singles[0]?.id);
  // Chaque autre ligne trop grosse compte pour un dépassement de plus.
  for (const l of singles.slice(1).filter(x => x.weight > L.line + 1e-9)) add(`line-${l.id}`, "Autre titre trop gros", l.weight, L.line, "max", l.id);
  if (L.equityMax) add("equityMax", "Part d'actions, maximum", snap.classes.actions, L.equityMax, "max");
  if (L.equityMin) add("equityMin", "Part d'actions, minimum", snap.classes.actions, L.equityMin, "min");
  if (L.vol && snap.risk) add("vol", "Volatilité", snap.risk.vol, L.vol, "max");
  add("foreign", "Titres cotés hors euro", snap.foreign, L.foreign, "max");
  if (L.cash) add("cash", "Liquidités", snap.cashWeight, L.cash, "min");
  if (snap.risk) add("crash", "Perte dans un krach", Math.max(0, -snap.crash), typeof profile === "string" ? POLICY[profile][2] : policyOf(profile).loss, "max");
  return out;
}

/**
 * Poids cibles qui ramènent une règle dans sa limite, avec une petite marge. Rend { cibles, contrepartie }.
 * `evaluate(targets, mode)` calcule la photo après arbitrage.
 */
export function fixRule(rule, snap, evaluate, profile) {
  const goal = rule.kind === "max" ? rule.limit * (rule.line ? 0.9 : 0.97) : rule.limit * 1.05;
  if (rule.id.startsWith("line")) {
    const big = snap.items.filter(l => isSingle(l) && l.weight > rule.limit);
    return { targets: Object.fromEntries(big.map(l => [l.id, goal])), mode: "liquidites" };
  }
  if (rule.id === "equityMin") {
    const now = snap.items.find(l => l.id === "FMON")?.weight || 0;
    const need = goal - snap.classes.actions;
    return { targets: { FMON: now + need }, mode: need < snap.cashWeight - 0.02 ? "liquidites" : "prorata" };
  }
  const scope = { equityMax: isEquity, vol: isEquity, crash: isEquity, foreign: l => BY_ID[l.id].ccy !== "EUR", cash: () => true }[rule.id];
  const lines = snap.items.filter(scope);
  const scaled = f => Object.fromEntries(lines.map(l => [l.id, l.weight * f]));
  const read = f => checkMandate(profile, evaluate(scaled(f), "liquidites")).find(r => r.id === rule.id).value;
  let lo = 0, hi = 1;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    const good = rule.kind === "max" ? read(mid) <= goal : read(mid) >= goal;
    if (good) lo = mid; else hi = mid;
  }
  return { targets: scaled(lo), mode: "liquidites" };
}
