// finance-prep · gestion/tests/moteur.test.mjs
// Tests du moteur de gestion : node --test gestion/tests/moteur.test.mjs
// Cas à la main, identités, absence d'information future, comparaison avec NumPy et SciPy (reference.py).

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createMarket, tradingCalendar, priceEur, benchmarkReturns, compound } from "../moteur/marche.js";
import { INSTRUMENTS, BY_ID } from "../moteur/univers.js";
import { priceBond, yieldToMaturity, zeroRate, couponDates } from "../moteur/obligations.js";
import { quantile, stdev, covariance, correlation, TRADING_DAYS } from "../moteur/stats.js";
import { replay, dailyReturns, dayPnl, periodPnl } from "../moteur/portefeuille.js";
import { snapshot, instrumentStats, rateImpact, WINDOW } from "../moteur/risque.js";
import { createPortfolio, checkMandate, fixRule, policyOf, PROFILES, CAPITAL } from "../moteur/mandat.js";
import { buildOrders, applyOrders, whatIf } from "../moteur/et-si.js";
import { attribution, monthlyReturns, drawdowns } from "../moteur/attribution.js";
import { reduceRisk, lossEstimates, correlationMatrix, diversification } from "../moteur/risque.js";
import * as C from "../moteur/calculs.js";
import * as H from "../moteur/couverture.js";
import * as B from "../moteur/construction.js";
import * as K from "../moteur/risque.js";
import { SCENARIOS, applyScenario, lineShock, stressedVar } from "../moteur/scenarios.js";
const { monteCarlo, simulatedLoss, kupiec, concentration, factorExposures } = K;

const near = (a, b, eps = 1e-9, msg = "") => assert.ok(Math.abs(a - b) <= eps, `${msg} ${a} ≠ ${b}`);
const m = createMarket(64);
const T = m.T0;

/** Petit marché de quatre séances, écrit à la main : une action en euros, une en dollars. */
function handMarket() {
  const f = a => Float64Array.from(a);
  return {
    N: 4, price: { ASML: f([100, 110, 99, 120]), MSFT: f([50, 50, 55, 60]), G29: f([100, 101, 99, 0]) },
    fx: { EUR: f([1, 1, 1, 1]), USD: f([0.9, 1, 0.8, 0.8]) }, riskFree: f([0.0252, 0.0252, 0, 0]),
    flow: { G29: f([0, 0, 2, 2]) }, redeemed: { G29: 3 }, ret: {}
  };
}
const flat = fn => { const saved = Object.fromEntries(["ASML", "MSFT", "G29"].map(i => [i, BY_ID[i].half])); try { for (const i in saved) BY_ID[i].half = 0; fn(); } finally { for (const i in saved) BY_ID[i].half = saved[i]; } };

test("statistiques : cas calculés à la main", () => {
  near(stdev([1, 2, 3, 4]), Math.sqrt(5 / 3));
  near(covariance([1, 2, 3], [2, 4, 9]), 3.5);
  near(correlation([1, 2, 3], [3, 2, 1]), -1);
  near(quantile([4, 1, 3, 2], 0.25), 1.75);
});

test("calendrier : week-ends et six jours fériés exclus", () => {
  const days = new Set(tradingCalendar(Date.UTC(2027, 0, 1), Date.UTC(2027, 11, 31)));
  for (const [mo, d] of [[0, 1], [2, 26], [2, 29], [0, 2]]) assert.ok(!days.has(Date.UTC(2027, mo, d)), `${d}/${mo + 1}`);
  assert.ok(days.has(Date.UTC(2027, 0, 4)));
  assert.ok(days.size > 252 && days.size < 262);
});

test("obligation : au pair quand le coupon égale le taux, duration d'un zéro-coupon", () => {
  const now = Date.UTC(2027, 0, 1);
  const par = priceBond({ coupon: 0.03, maturity: Date.UTC(2032, 0, 1), now, level: 0.03, slope: 0 });
  near(par.price, 100, 0.01);
  const zero = priceBond({ coupon: 0, maturity: Date.UTC(2032, 0, 1), now, level: 0.03, slope: 0 });
  const tau = (Date.UTC(2032, 0, 1) - now) / 86400000 / 365.25;
  near(zero.duration, tau / 1.03, 1e-12);
  near(zero.price, 100 / 1.03 ** tau, 1e-10);
  near(yieldToMaturity({ coupon: 0, maturity: Date.UTC(2032, 0, 1), now, price: zero.price }), 0.03, 1e-10);
});

test("obligation : duration, convexité et DV01 retrouvées par réévaluation complète", () => {
  const a = { coupon: 0.04, maturity: Date.UTC(2041, 5, 15), now: Date.UTC(2027, 2, 3), level: 0.035, slope: -0.01, spread: 0.01 };
  const h = 1e-4, p = priceBond(a), up = priceBond({ ...a, shift: h }).price, dn = priceBond({ ...a, shift: -h }).price;
  near(p.duration, (dn - up) / (2 * h * p.price), 1e-5);
  near(p.convexity, (dn + up - 2 * p.price) / (h * h * p.price), 1e-3);
  near(p.dv01, p.price - up, 1e-3);
});

test("obligation du marché : le cours est bien celui de la courbe du jour", () => {
  const b = BY_ID.G37, c = m.rates.EUR;
  let v = 0;
  for (const d of couponDates(b.maturity, m.days[T])) {
    const tau = (d - m.days[T]) / 86400000 / 365.25;
    v += (b.coupon * 100 + (d === b.maturity ? 100 : 0)) / (1 + zeroRate(c.level[T], c.slope[T], tau)) ** tau;
  }
  near(m.price.G37[T], v, 1e-9);
});

test("comptabilité : achat, vente, change et prix de revient calculés à la main", () => flat(() => {
  const h = handMarket();
  const pf = { capital: 10000, start: 0, orders: [
    { d: 0, id: "ASML", side: "achat", qty: 10 }, { d: 1, id: "ASML", side: "achat", qty: 10 }, { d: 3, id: "ASML", side: "vente", qty: 5 }, { d: 0, id: "MSFT", side: "achat", qty: 20 }] };
  const r = replay(h, pf, 3);
  // Jour 0 : 1 000 + 1 de commission ; 20 × 50 × 0,9 = 900 + 0,2 % de frais.
  let cash = 10000 - 1001 - 901.8;
  cash += (cash * 0.0252) / 252;
  cash -= 1101.1;
  cash += (cash * 0.0252) / 252;
  const pru = (1001 + 1101.1) / 20;
  cash += 600 * 0.999;
  near(r.cash, cash, 1e-9);
  const norv = r.positions.find(p => p.id === "ASML");
  assert.equal(norv.qty, 15);
  near(norv.cost / norv.qty, pru, 1e-10);
  near(r.realized, 599.4 - 5 * pru, 1e-9);
  near(r.values[3], cash + 15 * 120 + 20 * 60 * 0.8, 1e-9);
}));

test("comptabilité : coupons et remboursement à l'échéance", () => flat(() => {
  const h = handMarket();
  h.riskFree.fill(0);
  const r = replay(h, { capital: 1000, start: 0, orders: [{ d: 0, id: "G29", side: "achat", qty: 5 }] }, 3);
  near(r.coupons, 20);
  near(r.cash, 1000 - 500.5 + 20 + 500);
  near(r.realized, -0.5);
  assert.equal(r.positions.length, 0);
}));

test("ordre à cours limité : exécuté à la première clôture qui respecte la limite", () => flat(() => {
  const h = handMarket();
  const pf = { capital: 10000, start: 0, orders: [{ d: 0, id: "ASML", side: "achat", qty: 1, limit: 99.5 }, { d: 0, id: "ASML", side: "achat", qty: 1, limit: 90 }] };
  const r = replay(h, pf, 3);
  assert.equal(r.fills.length, 1);
  assert.equal(r.fills[0].t, 2);
  assert.equal(r.pending.length, 1);
}));

test("ordres impossibles : refusés, sans effet", () => {
  const r = replay(m, { capital: 1000, start: T, orders: [{ d: T, id: "ASML", side: "achat", qty: 1000 }, { d: T, id: "AAPL", side: "vente", qty: 1 }] }, T);
  assert.equal(r.refused.length, 2);
  assert.equal(r.cash, 1000);
});

for (const profile of Object.keys(PROFILES)) {
  test(`${profile} : identités comptables et de risque`, () => {
    const pf = createPortfolio(m, profile, T);
    const t = T + 300;
    const r = replay(m, pf, t);
    assert.equal(r.refused.length, 0);
    assert.ok(r.cash >= 0);
    const s = snapshot(m, t, r.positions, r.cash, PROFILES[profile].equityShare);
    near(s.value, r.values.at(-1), 1e-6, "valeur = positions + liquidités");
    near(s.items.reduce((a, l) => a + l.weight, 0) + s.cashWeight, 1, 1e-12, "poids");
    const latent = s.items.reduce((a, l) => a + l.value - l.cost, 0);
    near(s.value - CAPITAL, latent + r.realized + r.coupons + r.interest, 1e-6, "gain = latent + réalisé + coupons + intérêts");
    near(dailyReturns(r.values, CAPITAL).reduce((v, x) => v * (1 + x), 1), s.value / CAPITAL, 1e-9, "TWR");
    if (s.items.length) near(s.items.reduce((a, l) => a + l.riskShare, 0), 1, 1e-4, "contributions au risque");
    assert.ok(s.risk.es >= s.risk.varRate);
    const before = replay(m, pf, t - 1), day = dayPnl(m, before.positions, t).reduce((a, x) => a + x.pnl, 0);
    const fills = r.fills.filter(f => f.t === t && f.cost).length;
    if (!fills) near(day + (before.cash * m.riskFree[t - 1]) / 252, r.values.at(-1) - r.values.at(-2), 1e-6, "gain du jour");
  });
}

test("gains par ligne sur une période : leur somme et les intérêts redonnent la variation de valeur", () => {
  const pf = createPortfolio(m, "equilibre", T);
  pf.orders.push({ d: T, id: "NEE", side: "achat", qty: 5, limit: m.price.NEE[T] * 0.99 });
  const a = replay(m, pf, T), b = replay(m, pf, T + 260);
  const total = periodPnl(m, a, b, T, T + 260).reduce((s, x) => s + x.pnl, 0);
  near(total + b.interest - a.interest, b.values.at(-1) - a.values.at(-1), 1e-6);
});

test("hausse des taux de 1 point : l'approximation colle à la réévaluation complète", () => {
  const s = snapshot(m, T, [{ id: "G37", qty: 100, cost: 0 }], 0, 0.6), b = BY_ID.G37, c = m.rates.EUR;
  const p = priceBond({ coupon: b.coupon, maturity: b.maturity, now: m.days[T], level: c.level[T], slope: c.slope[T], shift: 0.01 }).price;
  near(rateImpact(s, 0.01), 100 * (p - m.price.G37[T]), 0.005 * s.value * 0.1);
});

test("mandat : chaque ligne trop grosse est comptée", () => {
  const items = [["NVDA", 0.13], ["AAPL", 0.112], ["FMON", 0.3], ["G29", 0.2]].map(([id, weight]) => ({ id, weight }));
  const snap = { items, classes: { actions: 0.6 }, foreign: 0.1, cashWeight: 0.1, risk: { vol: 0.1 }, crash: -0.1 };
  assert.deepEqual(checkMandate("equilibre", snap).filter(r => !r.ok).map(r => r.line), ["NVDA", "AAPL"]);
});

test("obligation conservée après l'échéance : gain du remboursement compris dans la valeur", () => {
  const t = m.redeemed.G29;
  const pf = { capital: CAPITAL, start: t - 20, orders: [{ d: t - 20, id: "G29", side: "achat", qty: 500 }] };
  const a = replay(m, pf, t - 1), b = replay(m, pf, t);
  near(b.values.at(-1) - a.values.at(-1), dayPnl(m, a.positions, t)[0].pnl + (a.cash * m.riskFree[t - 1]) / 252, 1e-7);
  assert.equal(b.positions.length, 0);
});

test("« Et si ? » : la photo après = le portefeuille obtenu en passant les ordres", () => {
  const pf = createPortfolio(m, "equilibre", T);
  const now = replay(m, pf, T);
  for (const [targets, mode] of [[{ NVDA: 0.05 }, "liquidites"], [{ MSFT: 0.08 }, "prorata"], [{ OR: 0.6 }, "liquidites"], [{ NVDA: 0, AAPL: 0.12, U34: 0.1 }, "prorata"]]) {
    const w = whatIf(m, T, now, targets, mode, 0.6);
    const real = replay(m, { ...pf, orders: [...pf.orders, ...w.orders.map(o => ({ ...o, d: T }))] }, T);
    assert.equal(real.refused.length, 0);
    near(real.cash, w.cash, 1e-7);
    near(real.values.at(-1), w.snap.value, 1e-6);
    near(real.fees - now.fees, w.cost, 1e-7);
    near(now.values.at(-1) - w.snap.value, w.cost, 1e-6, "les ordres ne coûtent que leurs frais");
    assert.ok(w.cash >= -1e-6);
  }
  assert.equal(buildOrders(m, T, now.positions, now.cash, { OR: 0.9 }).short, true);
  assert.equal(whatIf(m, T, now, {}, "liquidites", 0.6).orders.length, 0);
});

test("mandat : la correction proposée rétablit chaque règle dépassée", () => {
  let fixed = 0;
  for (const seed of [6, 8, 9, 14, 18, 64]) {
    const k = createMarket(seed);
    for (const profile of ["prudent", "equilibre", "offensif"]) {
      const now = replay(k, createPortfolio(k, profile, k.T0), k.T0);
      const share = PROFILES[profile].equityShare;
      const s = snapshot(k, k.T0, now.positions, now.cash, share);
      const evaluate = (targets, mode) => whatIf(k, k.T0, now, targets, mode, share).snap;
      for (const rule of checkMandate(profile, s).filter(r => !r.ok)) {
        const { targets, mode } = fixRule(rule, s, evaluate, profile);
        const after = checkMandate(profile, evaluate(targets, mode)).find(r => r.id === rule.id);
        assert.ok(!after || after.ok, `graine ${seed}, ${profile}, ${rule.id} : ${rule.value} → ${after?.value}`);
        fixed++;
      }
    }
  }
  assert.ok(fixed > 8);
});

test("même graine, même marché", () => {
  const b = createMarket(64);
  for (const i of INSTRUMENTS) assert.deepEqual(b.price[i.id].subarray(0, 50), m.price[i.id].subarray(0, 50));
  assert.notEqual(createMarket(36).price.NVDA[100], m.price.NVDA[100]);
});

test("aucune information future : brouiller les cours après la date courante ne change rien", () => {
  const read = k => {
    const pf = createPortfolio(k, "equilibre", T);
    const r = replay(k, pf, T), s = snapshot(k, T, r.positions, r.cash, 0.6);
    const w = whatIf(k, T, r, { NVDA: 0.05, H31: 0.05 }, "prorata", 0.6);
    return JSON.stringify([r.cash, r.positions, [...r.values], s, w.snap, checkMandate("equilibre", s), instrumentStats(k, T, "OR", s.series, 0.6)]);
  };
  const before = read(m);
  const k = createMarket(64);
  const spoil = a => { for (let t = T + 1; t < a.length; t++) a[t] = 1e6 * Math.sin(t); };
  for (const group of [k.price, k.fx, k.flow, k.ret, k.duration, k.convexity, k.index]) Object.values(group).forEach(spoil);
  Object.values(k.rates).forEach(c => { spoil(c.level); spoil(c.slope); });
  spoil(k.riskFree);
  assert.equal(read(k), before);
});

test("NumPy et SciPy retrouvent les mêmes chiffres sur les mêmes séries", t => {
  const py = [["python3", []], ["python", []], ["py", ["-3"]]].find(([c, a]) => spawnSync(c, [...a, "-c", "import numpy, scipy"]).status === 0);
  if (!py) { t.skip("Python, NumPy ou SciPy absent"); return; }
  const pf = createPortfolio(m, "equilibre", T);
  const r = replay(m, pf, T);
  const s = snapshot(m, T, r.positions, r.cash, 0.6);
  const cut = a => [...a.subarray(T - WINDOW, T + 1)];
  const input = {
    qty: Object.fromEntries(r.positions.map(p => [p.id, p.qty])), cash: r.cash,
    prices: Object.fromEntries(r.positions.map(p => [p.id, [...Array(WINDOW + 1)].map((_, k) => priceEur(m, p.id, T - WINDOW + k))])),
    flows: Object.fromEntries(r.positions.filter(p => m.flow[p.id]).map(p => [p.id, cut(m.flow[p.id]).map((f, k) => f * m.fx[BY_ID[p.id].ccy][T - WINDOW + k])])),
    risk_free: cut(m.riskFree), equity: cut(m.index.monde), bonds: cut(m.index.obligations), equity_share: 0.6,
    bond: { coupon: BY_ID.E33.coupon, maturity: BY_ID.E33.maturity, now: m.days[T], level: m.rates.EUR.level[T], slope: m.rates.EUR.slope[T], price: m.price.E33[T] }
  };
  const out = spawnSync(py[0], [...py[1], path.join(path.dirname(fileURLToPath(import.meta.url)), "reference.py")], { input: JSON.stringify(input), encoding: "utf8", maxBuffer: 1e8 });
  assert.equal(out.status, 0, out.stderr);
  const ref = JSON.parse(out.stdout);
  for (const k of ["vol", "varRate", "es", "beta", "te"]) near(s.risk[k], ref[k], 1e-9, k);
  for (const l of s.items) near(l.riskShare, ref.riskShare[l.id], 1e-9, `contribution ${l.id}`);
  const b = priceBond({ ...input.bond, spread: ref.spread });
  near(b.price, input.bond.price, 1e-7);
  near(b.duration, ref.duration, 1e-5);
});

test("calculs : cas faits à la main", () => {
  near(C.holdingPeriodReturn({ start: 1000, end: 1080, income: 30 }), 0.11);
  near(C.annualize({ total: 0.21, days: 730 }), 0.1);
  near(C.geometricMean({ returns: [0.25, -0.2] }), 0);
  // +10 %, versement de 90, puis 0 % : le TWR ne voit que les +10 %.
  near(C.timeWeighted({ start: 100, mid: 110, flow: 90, end: 200 }), 0.1);
  near(C.moneyWeighted({ start: 100, flow: 0, end: 121 }), 0.21);
  const r = C.moneyWeighted({ start: 100, flow: 50, end: 160 });
  near(100 * (1 + r) + 50 * Math.sqrt(1 + r), 160);
  near(C.realReturn({ nominal: 0.071, inflation: 0.02 }), 0.05);
  near(C.feeDrag({ start: 100, gross: 0.1, fee: 0.1, years: 2 }), 121 - 0.99 ** 2 * 100);
  near(C.targetSemideviation({ returns: [0.03, -0.03, 0.01, -0.04, 0.02], target: 0 }), 0.025);
  near(C.maxDrawdown({ values: [100, 90, 120, 60, 110] }), 0.5);
  near(C.parametricVar({ value: 1000, mu: 0.001, sigma: 0.01, z: 2 }), 19);
  near(C.sharpe({ rp: 0.08, rf: 0.02, sigma: 0.12 }), 0.5);
  near(C.sortino({ rp: 0.08, target: 0.02, semi: 0.06 }), 1);
  near(C.treynor({ rp: 0.08, rf: 0.02, beta: 1.2 }), 0.05);
  near(C.jensenAlpha({ rp: 0.08, rf: 0.02, beta: 1.2, rb: 0.06 }), 0.012);
  near(C.mSquared({ rp: 0.08, rf: 0.02, sigma: 0.12, sigmaB: 0.1 }), 0.07);
  near(C.informationRatio({ rp: 0.08, rb: 0.06, te: 0.04 }), 0.5);
  near(C.betaFrom({ rho: 0.8, sigmaP: 0.15, sigmaB: 0.12 }), 1);
  near(C.bondPriceChange({ value: 1000, duration: 5, convexity: 40, dy: 0.01 }), -48);
});

test("calculs : le poids de variance minimale est bien un minimum", () => {
  const a = { s1: 0.2, s2: 0.1, rho: 0.2 }, w = C.minVarianceWeight(a), vol = x => C.twoAssetVolatility({ w: x, ...a });
  assert.ok(vol(w) < vol(w + 0.01) && vol(w) < vol(w - 0.01));
  near(C.twoAssetVolatility({ w: 0.3, s1: 0.2, s2: 0.1, rho: 1 }), 0.13);
});

test("calculs : le portefeuille vécu est cohérent et ne lit rien au-delà de la date", () => {
  const pf = createPortfolio(m, "equilibre", T), r = replay(m, pf, T), l = C.lived(m, T, pf, r.values, 0.6);
  near(l.end, r.values.at(-1));
  near(l.total, l.end / l.start - 1);
  near(l.beta, l.rho * l.sigma / l.sigmaB);
  assert.equal(l.monthly.length, 13);
  near(l.monthly.at(-1), r.values.at(-1));
  const cut = { ...m, index: Object.fromEntries(Object.entries(m.index).map(([k, a]) => [k, a.slice(0, T + 1)])), riskFree: m.riskFree.slice(0, T + 1), days: m.days.slice(0, T + 1) };
  assert.deepEqual(C.lived(cut, T, pf, r.values, 0.6), l);
  assert.equal(C.lived(m, pf.start + C.MIN_DAYS - 1, pf, r.values, 0.6), null);
});

test("attribution : la somme des causes égale l'écart, avec ventes, coupons et tous les profils", () => {
  for (const profile of ["prudent", "equilibre", "offensif", "liquidites"]) {
    const pf = createPortfolio(m, profile, T), t = T + 200;
    pf.orders.push({ d: T + 5, id: "GOOGL", side: "achat", qty: 5, group: "x" }, { d: T + 60, id: "GOOGL", side: "vente", qty: 3, group: "y" });
    const r = replay(m, pf, t), share = PROFILES[profile].equityShare;
    for (const from of [pf.start, Math.max(pf.start, T), T + 30]) {
      const a = attribution(m, pf, r, from, t, share);
      const sum = Object.values(a.allocation).reduce((s, v) => s + v, 0) + a.selection.actions + a.selection.obligations + a.fees;
      near(sum, a.gap, 1e-6, profile);
      const b = [...benchmarkReturns(m, share, from + 1, t)].reduce((v, x) => v * (1 + x), a.start);
      near(a.bench, b, 1e-6);
      near(Object.values(a.weights).reduce((s, v) => s + v, 0), 1, 1e-9);
      assert.ok(a.fees <= 1e-6, `frais positifs : ${a.fees}`);
    }
  }
});

test("mois et baisses : les mois se composent, la baisse part du sommet", () => {
  const pf = createPortfolio(m, "equilibre", T), r = replay(m, pf, T), b = benchmarkReturns(m, 0.6, pf.start + 1, T);
  const months = monthlyReturns(m, pf, r.values, T, d => b[d - pf.start - 1]);
  near(months.reduce((v, x) => v * (1 + x.mine), pf.capital), r.values.at(-1), 1e-6);
  near(months.reduce((v, x) => v * (1 + x.bench), 1), b.reduce((v, x) => v * (1 + x), 1), 1e-9);
  assert.deepEqual(drawdowns([100, 120, 90, 120, 60]).map(x => Math.round(x * 100)), [0, 0, -25, 0, -50]);
});

test("pertes possibles : méthodes, seuils et horizon", () => {
  const s = snapshot(m, T, replay(m, createPortfolio(m, "equilibre", T), T).positions, 0, 0.6);
  const a = lossEstimates(s.series, 0.95, 1), b = lossEstimates(s.series, 0.99, 1), c = lossEstimates(s.series, 0.95, 10);
  near(a.historique.var, s.risk.varRate);
  near(a.historique.es, s.risk.es);
  near(c.historique.var, a.historique.var * Math.sqrt(10));
  for (const k of ["historique", "normale", "recente"]) { assert.ok(b[k].var > a[k].var && a[k].es > a[k].var); }
  const ids = s.items.slice(0, 4).map(l => l.id), k = correlationMatrix(m, T, ids);
  near(k[0][1], k[1][0]); near(k[2][2], 1);
  assert.ok(diversification(m, T, s).ratio > 1);
});

test("réduire le risque : la VaR visée est atteinte sans tout vendre", () => {
  for (const profile of ["prudent", "equilibre", "offensif"]) {
    const r = replay(m, createPortfolio(m, profile, T), T), share = PROFILES[profile].equityShare;
    const s = snapshot(m, T, r.positions, r.cash, share), evaluate = (w, mode) => whatIf(m, T, r, w, mode, share).snap;
    const targets = reduceRisk(s, evaluate, s.risk.varEur * 0.8), after = evaluate(targets, "liquidites").risk.varEur;
    assert.ok(after <= s.risk.varEur * 0.8 && after > s.risk.varEur * 0.77, `${profile} : ${after / s.risk.varEur}`);
    assert.ok(Object.keys(targets).length < s.items.length);
  }
});

/* ---------- Couvertures, scénarios, construction ---------- */
const hold = (profile, t = T, hedges = []) => { const pf = { ...createPortfolio(m, profile, T), hedges }, r = replay(m, pf, t), share = PROFILES[profile].equityShare; return { pf, r, share, s: snapshot(m, t, r.positions, r.cash, share, r.hedges) }; };
const three = t => { const S = H.indexLevel(m, t); return [{ id: "a", kind: "terme", d: t, n: 4, group: "o1" }, { id: "b", kind: "change", ccy: "USD", d: t, n: 20000, group: "o1" }, { id: "c", kind: "put", d: t, n: 8, strike: 0.95 * S, expiry: t + 63, group: "o1" }]; };

test("put : valeur connue, parité put-call et bornes", () => {
  near(H.normCdf(0), 0.5); near(H.normCdf(1.96), 0.9750021048517795, 1e-13); near(H.normCdf(-6), 9.865876450376981e-10, 1e-16);
  // S = K = 100, r = 5 %, σ = 20 %, un an : 5,5735 (cas d'école, recalculé avec SciPy plus bas).
  near(H.putPrice(100, 100, 1, 0.05, 0.2).price, 5.573526022256971, 1e-9);
  assert.equal(H.putPrice(90, 100, 0, 0.05, 0.2).price, 10);
  const up = H.putPrice(100.01, 95, 0.5, 0.03, 0.2).price, down = H.putPrice(99.99, 95, 0.5, 0.03, 0.2).price;
  near(H.putPrice(100, 95, 0.5, 0.03, 0.2).delta, (up - down) / 0.02, 1e-6);
});

test("couvertures : gains faits à la main, puis comptabilité identique", () => {
  const [f, c, p] = three(T), a = H.indexLevel(m, T), b = H.indexLevel(m, T + 1);
  near(H.hedgePnl(m, f, T + 1), -4 * 25 * (b - a * (1 + m.riskFree[T] / 252)), 1e-9);
  near(H.hedgePnl(m, c, T + 1), -20000 * (m.fx.USD[T + 1] - m.fx.USD[T] * (1 + (m.riskFree[T] - H.foreignRate(m, "USD", T)) / 252)), 1e-9);
  assert.equal(H.hedgeCost(m, f, T), 8);
  near(H.openingCash(m, p, T), 1.02 * H.hedgeValue(m, p, T) + 16, 1e-9);
  // Valeur avec couvertures = valeur sans + gains nets, aux intérêts près sur l'argent déplacé.
  for (const t of [T, T + 1, T + 40, T + 63, T + 90]) {
    const { r, s } = hold("equilibre", t, three(T)), bare = hold("equilibre", t).r;
    near(s.value, r.values.at(-1), 1e-6, "photo et comptabilité");
    near(r.values.at(-1) - bare.values.at(-1), Object.values(r.hedgeTotal).reduce((x, y) => x + y, 0) + r.interest - bare.interest, 1e-6);
  }
  // À l'échéance, le put vaut sa valeur intrinsèque et sort du portefeuille.
  near(H.hedgeValue(m, p, p.expiry), 8 * 25 * Math.max(0, p.strike - H.indexLevel(m, p.expiry)), 1e-9);
  assert.deepEqual(hold("equilibre", T + 63, three(T)).r.hedges.map(h => h.id), ["a", "b"]);
  // Ouverte puis clôturée le même jour : seuls les frais restent.
  const { r } = hold("equilibre", T, three(T).map(h => ({ ...h, end: T })));
  near(r.values.at(-1), hold("equilibre").r.values.at(-1) - three(T).reduce((x, h) => x + 2 * H.hedgeCost(m, h, T), 0), 1e-6);
});

test("couvertures : attribution exacte, contributions au risque et « Et si ? » cohérents", () => {
  const { pf, r, share, s } = hold("equilibre", T + 40, three(T));
  const a = attribution(m, pf, r, T - 30, T + 40, share);
  near(Object.values(a.allocation).reduce((x, y) => x + y, 0) + a.selection.actions + a.selection.obligations + a.fees + a.hedge, a.gap, 1e-6);
  // Les liquidités portent le reste : leur part est négligeable, car leur rendement varie à peine.
  near(s.items.reduce((x, l) => x + l.riskShare, 0) + s.hedgeShare, 1, 1e-3);
  const base = hold("equilibre"), fresh = three(T).map(({ id, group, ...h }) => h), w = whatIf(m, T, base.r, { NVDA: 0.05 }, "liquidites", 0.6, fresh);
  const pf2 = { ...base.pf, hedges: three(T), orders: [...base.pf.orders, ...w.orders.map(o => ({ d: T, id: o.id, side: o.side, qty: o.qty, group: "o1" }))] }, r2 = replay(m, pf2, T), s2 = snapshot(m, T, r2.positions, r2.cash, 0.6, r2.hedges);
  near(w.snap.value, s2.value, 1e-6); near(w.snap.risk.varEur, s2.risk.varEur, 1e-6); near(w.cash, r2.cash, 1e-6);
  const n = H.futuresFor(m, T, base.s.value, 0.62, 0), hedged = whatIf(m, T, base.r, {}, "liquidites", 0.6, [{ kind: "terme", n, d: T }]).snap;
  assert.ok(Math.abs(hedged.risk.beta) < 0.15 && hedged.risk.vol < base.s.risk.vol, "vendre tout le bêta le ramène près de zéro");
});

test("scénarios : cas simples, somme des lignes et corrélations tendues", () => {
  const zero = { equity: 0, rates: 0, spread: 0, fx: 0, gold: 0, corr: 0 }, { s } = hold("equilibre");
  near(applyScenario(m, T, s, zero, 0.6).total, 0, 1e-9);
  const r = applyScenario(m, T, s, SCENARIOS.krach, 0.6);
  near(r.lines.reduce((x, l) => x + l.pnl, 0), r.total, 1e-9);
  near(lineShock(m, T, "OR", { ...zero, gold: 0.1 }), 0.1);
  near(lineShock(m, T, "MSFT", { ...zero, fx: -0.15 }), -0.15);
  near(lineShock(m, T, "FMON", { ...zero, equity: -0.2 }), -0.2);
  // Obligation d'État : même effet que la duration et la convexité du portefeuille.
  near(lineShock(m, T, "G32", { ...zero, rates: 0.01 }), -0.01 * m.duration.G32[T] + 0.5 * m.convexity.G32[T] * 1e-4, 1e-12);
  const calm = stressedVar(m, T, s, 0), tense = stressedVar(m, T, s, 0.6), one = stressedVar(m, T, s, 1);
  assert.ok(calm < tense && tense < one);
  near(one, 1.6448536269514722 * s.items.reduce((x, l) => x + l.weight * stdev(m.ret[l.id].subarray(T - WINDOW + 1, T + 1)), 0) - s.series.reduce((x, r) => x + r, 0) / WINDOW, 1e-12);
  // Sans rapprochement ni couverture, c'est la VaR par la loi normale.
  near(calm, lossEstimates(s.series, 0.95, 1).normale.var, 1e-6);
});

test("Monte-Carlo, Kupiec, concentration et facteurs", () => {
  const { s } = hold("equilibre"), sim = monteCarlo(s.series, 1, 1, 60000);
  near(stdev(sim), stdev(s.series), 0.03 * stdev(s.series));
  const a = simulatedLoss(sim, 0.95), b = simulatedLoss(sim, 0.99);
  assert.ok(a.es > a.var && b.var > a.var && b.es > b.var);
  assert.deepEqual([...monteCarlo(s.series, 10, 3, 50)], [...monteCarlo(s.series, 10, 3, 50)]);
  const k = kupiec(m, T, s, 0.95), p = 0.05, q = k.x / k.n;
  near(k.lr, 2 * (k.x * Math.log(q / p) + (k.n - k.x) * Math.log((1 - q) / (1 - p))), 1e-9);
  assert.equal(k.breaches.length, k.x);
  near(concentration({ items: [{ weight: 0.2 }, { weight: 0.2 }, { weight: 0.2 }, { weight: 0.2 }] }).effective, 4, 1e-12);
  // Un portefeuille égal à l'indice d'actions n'est sensible qu'à lui.
  const f = factorExposures(m, T, m.index.monde.subarray(T - WINDOW + 1, T + 1));
  near(f.beta.actions, 1, 1e-9); near(f.beta.taux, 0, 1e-7); near(f.beta.dollar, 0, 1e-9); near(f.r2, 1, 1e-9);
  const x = K.solve([[2, 1], [1, 3]], [5, 10]); near(x[0], 1); near(x[1], 3);
});

test("construction : contraintes tenues, optimum vérifié et recettes exactes", () => {
  const { s } = hold("equilibre"), ids = s.items.map(l => l.id), total = 1 - s.cashWeight, S = B.covarianceMatrix(m, T, ids), pi = B.equilibrium(m, T, ids, 0.6, 0.03);
  const c = B.constraints(ids, total, { cap: 0.1, min: 0.45, max: 0.69 }), path = B.frontier(S, pi, c), best = B.maxSharpe(S, pi, c, path);
  const fits = w => { near(w.reduce((x, y) => x + y, 0), total, 1e-6); w.forEach((x, i) => assert.ok(x >= -1e-9 && x <= c.cap[i] + 1e-9)); const e = w.reduce((x, y, i) => x + (c.equity[i] ? y : 0), 0); assert.ok(e >= 0.45 - 1e-6 && e <= 0.69 + 1e-6); };
  for (const q of [...path, best]) fits(q.w);
  path.slice(1).forEach((q, i) => assert.ok(q.vol >= path[i].vol - 1e-7 && q.excess >= path[i].excess - 1e-7, "la frontière monte"));
  // Aucun petit échange entre deux titres, dans les contraintes, n'améliore le Sharpe ni ne baisse la variance.
  const ratio = w => w.reduce((x, y, i) => x + y * pi[i], 0) / B.portfolioVol(w, S);
  for (const [w, score, eps] of [[best.w, ratio, 2e-5], [path[0].w, x => -B.portfolioVol(x, S), 2e-6]]) for (let i = 0; i < ids.length; i++) for (let j = 0; j < ids.length; j++) {
    const d = Math.min(0.002, w[j], c.cap[i] - w[i]); if (i === j || d < 1e-5) continue;
    const y = [...w]; y[i] += d; y[j] -= d;
    const e = y.reduce((a, v, k) => a + (c.equity[k] ? v : 0), 0); if (e < 0.45 || e > 0.69) continue;
    assert.ok(score(y) <= score(w) + eps, `${ids[i]} contre ${ids[j]} : ${score(y) - score(w)}`);
  }
  const rp = B.riskParity(S, total), part = rp.map((x, i) => x * S[i].reduce((a, v, j) => a + v * rp[j], 0));
  part.forEach(x => near(x / part[0], 1, 1e-6)); near(rp.reduce((x, y) => x + y, 0), total, 1e-9);
  // Black-Litterman : sans vue, l'équilibre ; une vue seule à 50 % fait la moitié du chemin.
  assert.deepEqual(B.blackLitterman(pi, S, []), pi);
  near(B.blackLitterman(pi, S, [{ index: 0, excess: pi[0] + 0.04, confidence: 0.5 }])[0], pi[0] + 0.02, 1e-12);
  assert.equal(B.constraints(["NVDA", "MSFT"], 0.95, { cap: 0.1 }), null);
  const range = B.sensitivity(S, pi, c, [ids.map(() => 0), ids.map((_, i) => (i ? 0 : 0.03))]); range.forEach(x => assert.ok(x.high >= x.low - 1e-12));
});

test("ratios : ceux de l'indice contre lui-même, et ratio de Sharpe glissant", () => {
  const { pf, r } = hold("equilibre"), x = C.ratios(m, T, pf, r.values, 0.6), l = C.lived(m, T, pf, r.values, 0.6);
  near(x.mine.sharpe, (l.rp - l.rf) / l.sigma); near(x.mine.calmar, l.rp / x.mine.mdd);
  assert.equal(C.ratios(m, T, createPortfolio(m, "liquidites", T), new Float64Array([100000]), 0.6), null);
  const a = [0.01, -0.01, 0.02, 0], f = [0, 0, 0, 0], roll = C.rollingSharpe(a, f, 3);
  assert.equal(roll.length, 2); near(roll[0], ((0.02 / 3) / stdev([0.01, -0.01, 0.02])) * Math.sqrt(252), 1e-12);
});

test("mandat réglé par la personne : ses limites remplacent celles du profil", () => {
  const { pf, s } = hold("equilibre"), mine = { ...pf, policy: { ...policyOf(pf), limits: { line: 0.2, foreign: 0.1 } } };
  assert.deepEqual(checkMandate(mine, s).map(r => r.id), ["line", "foreign", "crash"]);
  assert.deepEqual(checkMandate(mine, s).filter(r => !r.ok).map(r => r.id), ["foreign"]);
  assert.deepEqual(checkMandate(pf, s), checkMandate("equilibre", s));
});

test("aucune information future dans les couvertures, les scénarios et la construction", () => {
  const read = k => {
    const pf = { ...createPortfolio(k, "equilibre", T), hedges: three(T - 20) }, r = replay(k, pf, T), s = snapshot(k, T, r.positions, r.cash, 0.6, r.hedges), ids = s.items.map(l => l.id);
    return JSON.stringify([[...r.values], s, r.hedgeTotal, applyScenario(k, T, s, SCENARIOS.krach, 0.6), stressedVar(k, T, s, 0.5), kupiec(k, T, s, 0.95), factorExposures(k, T, s.series), B.covarianceMatrix(k, T, ids), B.equilibrium(k, T, ids, 0.6, 0.03), C.ratios(k, T, pf, r.values, 0.6)]);
  };
  const before = read(m), k = createMarket(64), spoil = a => { for (let t = T + 1; t < a.length; t++) a[t] = 1e3 * Math.sin(t); };
  for (const group of [k.price, k.fx, k.flow, k.ret, k.duration, k.convexity, k.index]) Object.values(group).forEach(spoil);
  Object.values(k.rates).forEach(c => { spoil(c.level); spoil(c.slope); });
  spoil(k.riskFree);
  assert.equal(read(k), before);
});

test("SciPy retrouve le put, la variance minimale et le Sharpe maximal", t => {
  const py = [["python3", []], ["python", []], ["py", ["-3"]]].find(([c, a]) => spawnSync(c, [...a, "-c", "import numpy, scipy"]).status === 0);
  if (!py) { t.skip("Python, NumPy ou SciPy absent"); return; }
  const { s } = hold("equilibre"), ids = s.items.map(l => l.id), total = 1 - s.cashWeight, S = B.covarianceMatrix(m, T, ids), mu = B.equilibrium(m, T, ids, 0.6, 0.03), c = B.constraints(ids, total, { cap: 0.1, min: 0.45, max: 0.69 });
  const out = spawnSync(py[0], [...py[1], path.join(path.dirname(fileURLToPath(import.meta.url)), "reference_construction.py")], { input: JSON.stringify({ S, mu, total, cap: c.cap, equity: c.equity, min: c.min, max: c.max }), encoding: "utf8" });
  assert.equal(out.status, 0, out.stderr);
  const ref = JSON.parse(out.stdout), paths = B.frontier(S, mu, c);
  near(H.putPrice(292, 277, 0.5, 0.021, 0.163).price, ref.put, 1e-9);
  near(paths[0].vol, ref.minVol, 1e-6);
  const best = B.maxSharpe(S, mu, c, paths); near(best.excess / best.vol, ref.maxSharpe, 1e-5);
});

test("mandat : la perte dans un krach compte les couvertures, et la correction la ramène dans la limite", () => {
  const { pf, s } = hold("equilibre"), strict = { ...pf, policy: { ...policyOf(pf), loss: 0.05 } }, rule = checkMandate(strict, s).find(r => r.id === "crash");
  near(rule.value, -applyScenario(m, T, s, SCENARIOS.krach, 0.6).rate, 1e-12);
  assert.equal(rule.ok, false);
  const now = replay(m, pf, T), evaluate = (targets, mode) => whatIf(m, T, now, targets, mode, 0.6).snap, f = fixRule(rule, s, evaluate, strict);
  assert.ok(evaluate(f.targets, f.mode).crash >= -0.05);
});
