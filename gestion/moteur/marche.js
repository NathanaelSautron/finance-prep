/* finance-prep · gestion/moteur/marche.js
   Marché simulé. Même graine, mêmes cours. Aucune donnée réelle.

   Rendement quotidien d'une action, dans sa devise :
     taux court + bêta × marché + région + secteur + styles + risque propre (+ résultats trimestriels)
   Trois régimes (calme, agité, crise) : en crise, le facteur commun grossit plus que le risque propre,
   donc les corrélations montent. Un choc d'échelle partagé donne des queues épaisses simultanées.
   Les cours des actions, fonds et de l'or supposent les dividendes réinvestis.

   RÈGLE : tout calcul reçoit une date `t` et ne lit rien au-delà. */

import { mulberry32, normalSampler } from "../../shared/js/lab-engine.js";
import { INSTRUMENTS, BY_ID, SECTORS, REGIONS, BOND_INDEX, BOND_MIX } from "./univers.js";
import { priceBond, zeroRate } from "./obligations.js";
import { TRADING_DAYS } from "./stats.js";

const DAY = 86400000;
const SQ = Math.sqrt(TRADING_DAYS);
const START = Date.UTC(2017, 0, 2);
const FIRST_LIVE_DAY = Date.UTC(2027, 0, 4);
const END = Date.UTC(2031, 11, 31);

/** Un générateur par nom : ajouter un instrument ne change pas les autres. */
function stream(seed, name) {
  let h = 2166136261 ^ seed;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return mulberry32(h);
}

/** Dimanche de Pâques (algorithme de Meeus). */
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return Date.UTC(y, Math.floor(n / 31) - 1, (n % 31) + 1);
}

/** Jours de bourse : du lundi au vendredi, sauf les six jours fériés du calendrier européen T2. */
export function tradingCalendar(from = START, to = END) {
  const days = [];
  let year = 0, closed = new Set();
  for (let d = from; d <= to; d += DAY) {
    const dt = new Date(d);
    if (dt.getUTCFullYear() !== year) {
      year = dt.getUTCFullYear();
      const e = easter(year);
      closed = new Set([Date.UTC(year, 0, 1), e - 2 * DAY, e + DAY, Date.UTC(year, 4, 1), Date.UTC(year, 11, 25), Date.UTC(year, 11, 26)]);
    }
    if (dt.getUTCDay() % 6 && !closed.has(d)) days.push(d);
  }
  return days;
}

const REGIMES = {
  next: [[0.992, 0.0075, 0.0005], [0.022, 0.973, 0.005], [0.003, 0.027, 0.97]],
  drift: [0.125, 0.02, -0.55], // prime annuelle du marché actions
  common: [0.75, 1.2, 2.3],   // multiplicateur de volatilité des facteurs communs
  own: [0.9, 1.1, 1.35]       // multiplicateur du risque propre
};
const VOL = { market: 0.145, region: 0.045, sector: 0.075, value: 0.045, size: 0.04 };
const FX0 = { USD: [0.9, 0.075, -0.07], GBP: [1.15, 0.06, 0.03], JPY: [0.0072, 0.09, -0.2] }; // niveau, volatilité, bêta au marché

export function createMarket(seed) {
  const days = tradingCalendar();
  const N = days.length;
  const arr = () => new Float64Array(N);
  const T0 = days.findIndex(d => d >= FIRST_LIVE_DAY);

  /* ---- Facteurs communs ---- */
  const uRegime = stream(seed, "regime");
  const z = name => normalSampler(stream(seed, name));
  const zScale = z("scale");
  /** Échelle d'une loi de Student à 6 degrés de liberté, de variance 1. */
  const fatTail = g => { let c = 0; for (let k = 0; k < 6; k++) c += g() ** 2; return Math.sqrt(4 / c); };

  const market = arr(), commonMult = arr(), ownMult = arr();
  const zM = z("market");
  let regime = 0;
  for (let t = 1; t < N; t++) {
    const u = uRegime();
    const p = REGIMES.next[regime];
    regime = u < p[0] ? 0 : u < p[0] + p[1] ? 1 : 2;
    commonMult[t] = REGIMES.common[regime] * fatTail(zScale);
    ownMult[t] = REGIMES.own[regime];
    market[t] = REGIMES.drift[regime] / TRADING_DAYS + (VOL.market / SQ) * commonMult[t] * zM();
  }
  const factor = (name, vol) => { const g = z(name), out = arr(); for (let t = 1; t < N; t++) out[t] = (vol / SQ) * commonMult[t] * g(); return out; };
  const regions = Object.fromEntries(Object.keys(REGIONS).map(k => [k, factor(`region-${k}`, VOL.region)]));
  const sectors = Object.fromEntries([...new Set(INSTRUMENTS.filter(i => i.kind === "stock").map(i => i.sector))].map(k => [k, factor(`secteur-${k}`, VOL.sector)]));
  const styles = { value: factor("style-value", VOL.value), size: factor("style-size", VOL.size) };

  /* ---- Taux, spreads, change ---- */
  const events = [];
  const rates = { EUR: { level: arr(), slope: arr() }, USD: { level: arr(), slope: arr() } };
  const zR = z("taux"), zU = z("taux-usd"), zS = z("pente"), zB = z("banque-centrale"), uB = stream(seed, "banque-centrale-u");
  const e = rates.EUR, u$ = rates.USD;
  e.level[0] = 0.022; e.slope[0] = -0.009; u$.level[0] = 0.031; u$.slope[0] = -0.008;
  const calm = t => Math.min(commonMult[t], 3);
  for (let t = 1; t < N; t++) {
    let surprise = 0;
    if (t % 31 === 0) {
      surprise = 0.0004 * zB();
      if (uB() < 0.16) surprise = (uB() < 0.5 ? -1 : 1) * (0.0014 + 0.0012 * uB());
    }
    const shock = 0.00034 * calm(t) * zR() + 0.012 * market[t]; // les taux baissent souvent quand les actions chutent
    e.level[t] = e.level[t - 1] + (0.25 * (0.029 - e.level[t - 1])) / TRADING_DAYS + shock + surprise;
    e.slope[t] = e.slope[t - 1] + (0.5 * (-0.008 - e.slope[t - 1])) / TRADING_DAYS + 0.00022 * zS();
    u$.level[t] = u$.level[t - 1] + (0.25 * (0.036 - u$.level[t - 1])) / TRADING_DAYS + 0.8 * shock + 0.5 * surprise + 0.00026 * calm(t) * zU();
    u$.slope[t] = u$.slope[t - 1] + (0.5 * (-0.006 - u$.slope[t - 1])) / TRADING_DAYS + 0.00022 * zS();
    if (Math.abs(surprise) >= 0.0012) events.push({ t, type: "taux", move: e.level[t] - e.level[t - 1] });
  }
  const spread = arr(); // multiplicateur commun des spreads de crédit
  spread[0] = 1;
  const zC = z("credit");
  for (let t = 1; t < N; t++) spread[t] = Math.exp(Math.log(spread[t - 1]) * (1 - 1.5 / TRADING_DAYS) + (0.18 / SQ) * calm(t) * zC() - 1.6 * (market[t] - 0.07 / TRADING_DAYS));

  const fx = { EUR: arr().fill(1) }; // euros pour une unité de devise
  for (const [ccy, [x0, vol, beta]] of Object.entries(FX0)) {
    const g = z(`change-${ccy}`), out = arr();
    out[0] = x0;
    for (let t = 1; t < N; t++) out[t] = out[t - 1] * Math.exp((-0.3 * Math.log(out[t - 1] / x0)) / TRADING_DAYS + (vol / SQ) * Math.min(calm(t), 2) * g() + beta * market[t]);
    fx[ccy] = out;
  }
  /** Taux sans risque en euros : le taux court de la courbe, connu la veille. */
  const riskFree = arr();
  for (let t = 0; t < N; t++) riskFree[t] = Math.max(0, zeroRate(e.level[t], e.slope[t], 0));

  /* ---- Instruments ---- */
  const price = {};    // en devise, coupon couru inclus
  const flow = {};     // coupon versé ce jour, en devise
  const redeemed = {}; // premier jour où l'obligation est remboursée
  const duration = {}, convexity = {};
  const curveOf = ins => rates[ins.ccy];
  const spreadAt = (ins, t) => ins.spread * spread[t];

  for (const ins of INSTRUMENTS) {
    if (ins.kind === "stock") {
      const p = arr(), g = z(ins.id), gJ = z(`${ins.id}-resultats`), scale = z(`${ins.id}-echelle`);
      const offset = Math.floor(stream(seed, `${ins.id}-date`)() * 40) + 10;
      const short = rates[ins.ccy] || e;
      p[0] = ins.price;
      for (let t = 1; t < N; t++) {
        const surprise = t % 64 === offset ? 0.032 * gJ() : 0;
        const r = Math.max(0, zeroRate(short.level[t - 1], short.slope[t - 1], 0)) / TRADING_DAYS
          + ins.beta * market[t] + regions[ins.zone][t] + sectors[ins.sector][t] + ins.value * styles.value[t] + ins.size * styles.size[t]
          + (ins.idio / SQ) * ownMult[t] * fatTail(scale) * g() + surprise;
        p[t] = p[t - 1] * (1 + Math.max(-0.6, r));
        if (Math.abs(surprise) > 0.025) events.push({ t, type: "resultats", id: ins.id, good: surprise > 0, move: p[t] / p[t - 1] - 1 });
      }
      price[ins.id] = p;
    } else if (ins.kind === "gold") {
      const p = arr(), g = z(ins.id);
      p[0] = ins.price;
      for (let t = 1; t < N; t++) p[t] = p[t - 1] * (1 + 0.045 / TRADING_DAYS + (0.13 / SQ) * Math.min(calm(t), 2) * g() - 0.08 * market[t] - 5 * (u$.level[t] - u$.level[t - 1]));
      price[ins.id] = p;
    } else if (ins.kind === "bond") {
      const p = arr(), f = arr(), dur = arr(), cvx = arr(), g = z(ins.id);
      const c = curveOf(ins);
      let own = 0;
      redeemed[ins.id] = N;
      for (let t = 0; t < N; t++) {
        if (ins.spread) own = own * 0.99 + 0.007 * g();
        const mat = ins.maturity;
        // Coupon versé si son anniversaire tombe entre la séance précédente (exclue) et celle-ci (comprise).
        if (t) for (let y = new Date(days[t - 1]).getUTCFullYear(); y <= new Date(days[t]).getUTCFullYear(); y++) {
          const d = Date.UTC(y, new Date(mat).getUTCMonth(), new Date(mat).getUTCDate());
          if (d > days[t - 1] && d <= days[t] && d <= mat) f[t] = ins.coupon * 100;
        }
        if (days[t] >= mat) { redeemed[ins.id] = Math.min(redeemed[ins.id], t); continue; }
        const b = priceBond({ coupon: ins.coupon, maturity: mat, now: days[t], level: c.level[t], slope: c.slope[t], spread: spreadAt(ins, t) * Math.exp(own) });
        p[t] = b.price; dur[t] = b.duration; cvx[t] = b.convexity;
      }
      price[ins.id] = p; flow[ins.id] = f; duration[ins.id] = dur; convexity[ins.id] = cvx;
    }
  }

  /** Rendement total quotidien en euros : (cours + coupon ou remboursement) / cours de la veille − 1. */
  const ret = {};
  const totalReturn = (id, local = false) => {
    const ins = BY_ID[id], p = price[id], f = flow[id], x = fx[ins.ccy], out = arr();
    for (let t = 1; t < N; t++) {
      if (!p[t - 1]) continue;
      const end = p[t] + (f ? f[t] : 0) + (redeemed[id] === t ? 100 : 0);
      out[t] = local ? end / p[t - 1] - 1 : (end * x[t]) / (p[t - 1] * x[t - 1]) - 1;
    }
    return out;
  };
  for (const ins of INSTRUMENTS) if (ins.kind !== "fund") ret[ins.id] = totalReturn(ins.id);

  /* ---- Indices et fonds ---- */
  const index = {}; // rendements quotidiens : actions en euros ("USD" en dollars), obligations en euros
  const stocks = INSTRUMENTS.filter(i => i.kind === "stock");
  /** Indice actions pondéré par la capitalisation, sans rééquilibrage. */
  const equityIndex = (list, local) => {
    const out = arr();
    const shares = list.map(i => i.cap / (i.price * fx[i.ccy][0]));
    const level = t => list.reduce((s, i, k) => s + shares[k] * price[i.id][t] * (local ? fx[i.ccy][0] : fx[i.ccy][t]), 0);
    let prev = level(0);
    for (let t = 1; t < N; t++) { const v = level(t); out[t] = v / prev - 1; prev = v; }
    return out;
  };
  index.monde = equityIndex(stocks);
  index.EUR = equityIndex(stocks.filter(i => i.ccy === "EUR"));
  index.USD = equityIndex(stocks.filter(i => i.zone === "USD"), true);
  for (const [name, weights] of Object.entries(BOND_INDEX)) {
    const out = arr(), dur = arr(), cvx = arr();
    for (let t = 0; t < N; t++) {
      let w = 0, r = 0, wd = 0, d = 0, c = 0;
      for (const [id, wi] of Object.entries(weights)) {
        if (t && price[id][t - 1]) { w += wi; r += wi * ret[id][t]; }
        if (price[id][t]) { wd += wi; d += wi * duration[id][t]; c += wi * convexity[id][t]; }
      }
      out[t] = w ? r / w : 0; dur[t] = wd ? d / wd : 0; cvx[t] = wd ? c / wd : 0;
    }
    index[name] = out;
    index[`${name}-duration`] = dur;
    index[`${name}-convexity`] = cvx;
  }
  index.obligations = arr().map((_, t) => BOND_MIX.etat * index.etat[t] + BOND_MIX.entreprises * index.entreprises[t]);
  for (const ins of INSTRUMENTS.filter(i => i.kind === "fund")) {
    const p = arr();
    p[0] = ins.price;
    for (let t = 1; t < N; t++) p[t] = p[t - 1] * (1 + index[ins.index][t] - ins.fee / TRADING_DAYS);
    price[ins.id] = p;
    if (ins.cls === "obligations") { duration[ins.id] = index[`${ins.index}-duration`]; convexity[ins.id] = index[`${ins.index}-convexity`]; }
    ret[ins.id] = totalReturn(ins.id);
  }

  /* ---- Chocs de marché, repérés sur le mouvement observé le jour même ---- */
  for (let t = 1; t < N; t++) if (Math.abs(index.monde[t]) >= 0.03) events.push({ t, type: "choc", move: index.monde[t] });
  events.sort((a, b) => a.t - b.t);

  return { seed, days, N, T0, price, fx, flow, redeemed, ret, duration, convexity, rates, riskFree, index, events };
}

/* ---------- Lectures à une date ---------- */
export const priceEur = (m, id, t) => m.price[id][t] * m.fx[BY_ID[id].ccy][t];
export const isAlive = (m, id, t) => m.redeemed[id] === undefined || t < m.redeemed[id];
export const eventsBetween = (m, from, to) => m.events.filter(ev => ev.t > from && ev.t <= to);

/** Indice de référence : part actions monde, le reste en obligations euro, rééquilibré chaque jour. */
export function benchmarkReturns(m, equityShare, from, to) {
  const out = new Float64Array(to - from + 1);
  for (let t = from; t <= to; t++) out[t - from] = equityShare * m.index.monde[t] + (1 - equityShare) * m.index.obligations[t];
  return out;
}
/** Rendement composé d'un instrument en euros, de la clôture de `from` à celle de `to`. */
export function compound(series, from, to) {
  let v = 1;
  for (let t = from + 1; t <= to; t++) v *= 1 + series[t];
  return v - 1;
}
