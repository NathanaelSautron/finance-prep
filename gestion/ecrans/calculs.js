/* finance-prep · gestion/ecrans/calculs.js
   Les calculs essentiels de la gestion d'actifs : avec les chiffres du portefeuille, avec les siens, ou en exercice. */

import { $, $$, esc } from "../../shared/js/utils.js";
import { renderLatexToHtml } from "../../shared/js/formula-engine.js";
import * as C from "../moteur/calculs.js";
import { mean, stdev, correlation, TRADING_DAYS } from "../moteur/stats.js";
import { WINDOW } from "../moteur/risque.js";
import { eur, pct, num, signedEur, signedPct, signedNum, shortDate } from "./format.js";

/** Un champ : unité, tirage d'exercice [min, max, pas], décimales, et bornes de saisie [min, max] selon sa nature. */
const p = (key, label, range, d = 1) => ({ key, label, unit: "%", range, d, limits: LIMITS[key] || [-1, 10] });
const LIMITS = { w: [0, 1], fee: [0, 1], rf: [-1, 1], ...Object.fromEntries(["sigma", "sigmaP", "sigmaB", "s1", "s2", "semi", "te"].map(k => [k, [0, 10]])) };
const pts = (x, d = 2) => `${num(x, d)} point${Math.abs(x) >= 2 ? "s" : ""}`;
const e = (key, label, range) => ({ key, label, unit: "€", range, d: 0, limits: [["start", "mid", "value"].includes(key) ? 1 : key === "flow" ? -1e9 : 0, 1e9] });
const x = (key, label, range, d = 2) => ({ key, label, unit: "", range, d, limits: { rho: [-1, 1], days: [1, 36500], years: [0, 100], periods: [1, 1e5], duration: [-50, 100], z: [0, 10] }[key] || [-1e4, 1e4] });
const list = (key, label, unit, range, n, d = 1) => ({ key, label, unit, range, n, d, list: true, limits: unit === "€" ? [0.01, 1e9] : [-1, 10] });
const RF = p("rf", "Taux sans risque", [0.01, 0.04, 0.005]);
const RP = p("rp", "Rendement du portefeuille", [-0.06, 0.18, 0.005]);
const RB = p("rb", "Rendement de l'indice", [-0.04, 0.14, 0.005]);
const SIG = p("sigma", "Volatilité du portefeuille", [0.06, 0.22, 0.005]);
const BETA = x("beta", "Bêta", [0.5, 1.6, 0.05]);
const share = c => pct(c.profile.equityShare, 0);
const Q = { hpr: "t02-quant/r02", twr: "t02-quant/r03", mean: "t02-quant/r02", risk: "t10-portfolio/r92", p1: "t10-portfolio/r87", p2: "t10-portfolio/r88", dur: "t07-fi/r62" };

export const GROUPS = { rendement: "Mesurer un rendement", risque: "Mesurer un risque", ratios: "Comparer rendement et risque", construction: "Construire un portefeuille" };

/**
 * Un calcul : `ask` (la question), `tex`, `inputs`, `fn`, `out` (unité et décimales du résultat),
 * `mine(l, ctx)` (les chiffres du portefeuille ; l : portefeuille vécu), `steps(v, r)`, `read(v, r)`, `trap`.
 */
export const CALCS = [
  { id: "hpr", group: "rendement", title: "HPR (rendement sur la période de détention)", short: "HPR", ask: "Combien ai-je gagné entre le début et la fin, revenus compris ?",
    tex: "HPR = \\frac{V_1 + D}{V_0} - 1", inputs: [e("start", "Valeur de départ", [2000, 20000, 500]), e("end", "Valeur de fin", [2000, 24000, 500]), e("income", "Revenus reçus", [0, 600, 50])], fn: C.holdingPeriodReturn, out: ["%", 2],
    mine: l => ({ start: l.start, end: l.end, income: 0 }), note: "Tes coupons sont déjà dans la valeur du portefeuille : les revenus restent à zéro pour ne pas les compter deux fois.",
    steps: (v, r) => [`(${eur(v.end)} + ${eur(v.income)}) / ${eur(v.start)} − 1`, signedPct(r, 2)], read: (v, r) => `Chaque euro placé au départ en vaut ${num(1 + r)} à la fin, revenus compris.`,
    trap: "Le HPR ne dit pas en combien de temps. 10 % en un mois et 10 % en cinq ans donnent le même HPR.", link: Q.hpr },
  { id: "annualise", group: "rendement", title: "Rendement annualisé", short: "Annualisé", ask: "Quel rendement par an donnerait le même résultat ?",
    tex: "R_{an} = (1 + HPR)^{365/j} - 1", inputs: [p("total", "Rendement total (HPR)", [-0.2, 0.5, 0.01]), x("days", "Nombre de jours", [90, 1460, 5], 0)], fn: C.annualize, out: ["%", 2],
    mine: (l, c) => ({ total: c.perf, days: Math.round((c.m.days[c.t] - c.m.days[c.pf.start]) / 86400000) }), note: "Depuis le départ de ton portefeuille.",
    steps: (v, r) => [`(1 + ${pct(v.total, 2)})^(365 / ${num(v.days, 0)}) − 1`, signedPct(r, 2)], read: (v, r) => `${signedPct(v.total)} en ${num(v.days, 0)} jours équivaut à ${signedPct(r)} par an.`,
    trap: "Annualiser quelques semaines suppose que la même chance se répète toute l'année. Sous un an, garde le HPR.", link: Q.hpr },
  { id: "moyenne", group: "rendement", title: "Moyennes géométrique et arithmétique", short: "Moyenne géométrique", ask: "Quel rendement régulier m'aurait mené au même point ?",
    tex: "\\bar R_G = \\left[\\prod_{t=1}^{n}(1+R_t)\\right]^{1/n} - 1", inputs: [list("returns", "Rendements, période par période", "%", [-0.12, 0.2, 0.01], 4)], fn: C.geometricMean, out: ["%", 2],
    mine: l => ({ returns: monthly(l) }), note: "Tes rendements mois par mois, du plus ancien au plus récent.",
    steps: (v, r) => [`Produit des (1 + R) : ${num(v.returns.reduce((a, y) => a * (1 + y), 1), 5)}`, `Racine ${v.returns.length}ᵉ, moins 1 : ${signedPct(r, 2)}`, `Pour comparer, moyenne arithmétique : ${signedPct(mean(v.returns), 2)}`],
    read: (v, r) => `La moyenne arithmétique dépasse la géométrique de ${pts(100 * (mean(v.returns) - r))} par période : c'est le prix des à-coups.`,
    trap: "Pour décrire un gain passé, prends la géométrique. L'arithmétique la dépasse dès que les rendements varient.", link: Q.mean },
  { id: "twr", group: "rendement", title: "TWR (rendement pondéré par le temps)", short: "TWR", ask: "Quelle est la performance du gérant, sans l'effet des versements du client ?",
    tex: "TWR = \\frac{V_{1/2}}{V_0} \\times \\frac{V_1}{V_{1/2} + F} - 1", inputs: [e("start", "Valeur de départ", [50000, 150000, 5000]), e("mid", "Valeur avant le versement", [45000, 170000, 5000]), e("flow", "Versement en milieu d'année", [10000, 60000, 5000]), e("end", "Valeur de fin", [70000, 220000, 5000])], fn: C.timeWeighted, out: ["%", 2],
    mine: l => { const flow = 50000; return { start: l.start, mid: l.half, flow, end: ((l.half + flow) * l.end) / l.half }; }, note: "Tu n'as rien versé en route. On imagine donc 50 000 € ajoutés en milieu de période : le TWR n'en est pas changé.",
    steps: (v, r) => [`Première moitié : ${eur(v.mid)} / ${eur(v.start)} = ${num(v.mid / v.start, 4)}`, `Seconde moitié : ${eur(v.end)} / (${eur(v.mid)} + ${eur(v.flow)}) = ${num(v.end / (v.mid + v.flow), 4)}`, `Produit moins 1 : ${signedPct(r, 2)}`],
    read: (v, r) => `Un euro placé dès le début aurait fait ${signedPct(r)}, quel que soit le montant versé en route.`, trap: "Il faut connaître la valeur juste avant chaque versement. La valeur de fin comprend le versement et ce qu'il a rapporté.", link: Q.twr },
  { id: "mwr", group: "rendement", title: "MWR (rendement pondéré par l'argent)", short: "MWR", ask: "Quel rendement le client a-t-il vraiment obtenu sur son argent ?",
    tex: "V_0(1+r) + F(1+r)^{1/2} = V_1", inputs: [e("start", "Valeur de départ", [50000, 150000, 5000]), e("flow", "Versement en milieu d'année", [10000, 60000, 5000]), e("end", "Valeur de fin", [70000, 220000, 5000])], fn: C.moneyWeighted, out: ["%", 2],
    mine: l => { const flow = 50000; return { start: l.start, flow, end: ((l.half + flow) * l.end) / l.half }; }, note: "Même versement imaginaire de 50 000 € que pour le TWR : compare les deux résultats. La période est traitée comme une année.",
    steps: (v, r) => [`On pose y = (1 + r)^½, puis ${eur(v.start)} · y² + ${eur(v.flow)} · y = ${eur(v.end)}`, `y = ${num(Math.sqrt(1 + r), 5)}`, `r = y² − 1 = ${signedPct(r, 2)}`],
    read: (v, r) => `C'est le taux de rendement interne : ${signedPct(r)} par an sur l'argent investi, versement compris.`, trap: "Le MWR dépend de la date des versements. Quand c'est le client qui les décide, on juge le gérant avec le TWR.", link: Q.twr },
  { id: "reel", group: "rendement", title: "Rendement réel", short: "Rendement réel", ask: "Combien ai-je gagné en pouvoir d'achat ?",
    tex: "R_{réel} = \\frac{1 + R_{nominal}}{1 + \\pi} - 1", inputs: [p("nominal", "Rendement nominal", [-0.04, 0.12, 0.005]), p("inflation", "Inflation", [0.005, 0.06, 0.005])], fn: C.realReturn, out: ["%", 2],
    mine: l => ({ nominal: l.rp, inflation: 0.02 }), note: "L'inflation n'est pas simulée : 2 % est une hypothèse, change-la.",
    steps: (v, r) => [`(1 + ${pct(v.nominal, 2)}) / (1 + ${pct(v.inflation, 2)}) − 1`, signedPct(r, 2)], read: (v, r) => (r >= 0 ? `Ton argent achète ${pct(r)} de biens en plus qu'il y a un an.` : `Ton argent achète ${pct(-r)} de biens en moins qu'il y a un an.`),
    trap: "Soustraire l'inflation donne une valeur approchée, un peu trop haute quand le rendement réel et l'inflation sont positifs.", link: Q.mean },
  { id: "frais", group: "rendement", title: "Poids des frais dans la durée", short: "Coût des frais", ask: "Que me coûtent des frais annuels au bout de plusieurs années ?",
    tex: "\\begin{aligned}V_{sans} &= V_0(1+R)^n\\\\ V_{avec} &= V_0\\big[(1+R)(1-f)\\big]^n\\\\ \\text{Coût} &= V_{sans} - V_{avec}\\end{aligned}", inputs: [e("start", "Somme placée", [5000, 100000, 5000]), p("gross", "Rendement brut par an", [0.03, 0.08, 0.005]), p("fee", "Frais par an", [0.002, 0.02, 0.001], 2), x("years", "Années", [5, 30, 1], 0)], fn: C.feeDrag, out: ["€", 0],
    mine: (l, c) => ({ start: c.snap.value, gross: 0.05, fee: 0.015, years: 20 }), note: "Valeur de ton portefeuille aujourd'hui ; 5 % de rendement, 1,5 % de frais et 20 ans sont des hypothèses.",
    steps: (v, r) => [`Sans frais : ${eur(v.start * (1 + v.gross) ** v.years)}`, `Avec frais : ${eur(v.start * ((1 + v.gross) * (1 - v.fee)) ** v.years)}`, `Différence : ${eur(r)}`], read: (v, r) => `Les frais emportent ${pct(r / (v.start * (1 + v.gross) ** v.years), 0)} de ce que tu aurais eu sans eux.`,
    trap: "Des frais de 1,5 % paraissent petits, mais ils se composent chaque année, comme le rendement.", link: Q.twr },

  { id: "volatilite", group: "risque", title: "Volatilité annualisée", short: "Volatilité", ask: "De combien mon rendement annuel s'écarte-t-il, d'habitude, de sa moyenne ?",
    tex: "\\sigma_{an} = \\sigma_{période} \\times \\sqrt{N}", inputs: [p("sigma", "Écart-type par période", [0.004, 0.06, 0.001], 3), x("periods", "Périodes par an", [12, 252, 240], 0)], fn: C.annualVolatility, out: ["%", 2],
    mine: l => ({ sigma: l.daily, periods: TRADING_DAYS }), note: "Mesurée sur ton portefeuille tel que tu l'as vécu. Le tableau de bord applique tes poids d'aujourd'hui à deux ans de cours : les deux chiffres peuvent différer.",
    steps: (v, r) => [`${pct(v.sigma, 4)} × √${num(v.periods, 0)} = ${pct(v.sigma, 4)} × ${num(Math.sqrt(v.periods), 3)}`, pct(r, 2)], read: (v, r) => `Environ deux années sur trois, le rendement s'écarte de sa moyenne de moins de ${pct(r)}, si la loi est normale.`,
    trap: "On multiplie par la racine du temps, pas par le temps. La règle suppose des rendements indépendants et une volatilité constante.", link: Q.p1 },
  { id: "semiecart", group: "risque", title: "Semi-écart (target semideviation)", short: "Semi-écart", ask: "Quelle est l'ampleur des mauvais résultats, sous un seuil que je fixe ?",
    tex: "s_B = \\sqrt{\\frac{\\sum_{R_t < B}(R_t - B)^2}{n - 1}}", inputs: [list("returns", "Rendements, période par période", "%", [-0.09, 0.09, 0.01], 6), p("target", "Seuil B, par période", [0, 0.02, 0.005], 2)], fn: C.targetSemideviation, out: ["%", 2],
    mine: l => ({ returns: monthly(l), target: 0 }), note: "Tes rendements mensuels, avec un seuil de 0 %.",
    steps: (v, r) => [`Rendements sous le seuil : ${v.returns.filter(y => y < v.target).length} sur ${v.returns.length}`, `Somme des carrés des écarts : ${num(1e4 * v.returns.reduce((s, y) => s + Math.min(0, y - v.target) ** 2, 0), 2)} (en %²)`, `Divisée par ${v.returns.length - 1}, puis racine : ${pct(r, 2)}`],
    read: (v, r) => (r ? `Mesurés depuis le seuil de ${pct(v.target)}, les mauvais résultats ont une dispersion de ${pct(r)} par période, calculée sur toutes les périodes.` : "Aucun résultat sous le seuil : le semi-écart est nul."), trap: "Le diviseur compte tous les rendements, pas seulement les mauvais.", link: Q.mean },
  { id: "drawdown", group: "risque", title: "Perte maximale (maximum drawdown)", short: "Perte maximale", ask: "Quelle est la pire chute depuis un sommet ?",
    tex: "MDD = \\max_t \\left(1 - \\frac{V_t}{\\max_{s \\le t} V_s}\\right)", inputs: [list("values", "Valeurs successives", "€", [80, 130, 5], 6, 0)], fn: C.maxDrawdown, out: ["%", 2],
    mine: l => ({ values: l.monthly }), note: "Une valeur par mois. Entre deux points, la chute réelle a pu être plus forte.",
    steps: (v, r) => { let peak = v.values[0], top = peak, low = peak, worst = 0; for (const y of v.values) { if (y > peak) peak = y; if (1 - y / peak > worst) { worst = 1 - y / peak; top = peak; low = y; } } return [`Sommet : ${eur(top)}, creux suivant : ${eur(low)}`, `1 − ${eur(low)} / ${eur(top)} = ${pct(r, 2)}`]; },
    read: (v, r) => (r ? `Pour effacer cette chute, il faut ensuite gagner ${pct(1 / (1 - r) - 1)}.` : "Aucune baisse entre ces valeurs."), trap: "Le creux doit venir après le sommet. Le plus haut et le plus bas de la période ne suffisent pas.", link: Q.risk },
  { id: "var", group: "risque", title: "VaR paramétrique à un jour", short: "VaR paramétrique", ask: "Combien puis-je perdre un mauvais jour, si les rendements suivent une loi normale ?",
    tex: "VaR = V \\times (z_\\alpha\\, \\sigma - \\mu)", inputs: [e("value", "Valeur du portefeuille", [50000, 500000, 10000]), p("mu", "Rendement moyen par jour", [0, 0.0008, 0.0001], 3), p("sigma", "Écart-type par jour", [0.004, 0.018, 0.001], 3), x("z", "Quantile z (1,645 pour 95 %)", [1.645, 2.326, 0.681], 3)], fn: C.parametricVar, out: ["€", 0],
    mine: (l, c) => ({ value: c.snap.value, mu: l.mu, sigma: l.daily, z: 1.645 }), note: "Moyenne et écart-type de tes rendements quotidiens vécus.",
    steps: (v, r) => [`${num(v.z, 3)} × ${pct(v.sigma, 4)} − ${pct(v.mu, 4)} = ${pct(v.z * v.sigma - v.mu, 4)}`, `× ${eur(v.value)} = ${eur(r)}`], read: (v, r, c) => r <= 0 ? "À ce seuil, le modèle ne prévoit pas de perte, mais il peut y en avoir les jours encore plus mauvais." : `Si les rendements sont normaux, la perte dépasse ${eur(r)} ${Math.abs(v.z - 1.645) < 0.001 ? "un jour sur vingt" : Math.abs(v.z - 2.326) < 0.001 ? "un jour sur cent" : "dans les cas plus rares que ton seuil"}.${c ? ` La VaR historique du tableau de bord donne ${eur(c.snap.risk.varEur)} : elle applique tes poids d'aujourd'hui à deux ans de cours, sans loi normale.` : ""}`,
    trap: "Les vrais marchés ont des queues épaisses : aux seuils élevés, la loi normale sous-estime souvent la perte.", link: Q.risk },
  { id: "beta", group: "risque", title: "Bêta à partir de la corrélation", short: "Bêta", ask: "Combien mon portefeuille amplifie-t-il les mouvements de l'indice ?",
    tex: "\\beta = \\rho_{p,b} \\times \\frac{\\sigma_p}{\\sigma_b}", inputs: [x("rho", "Corrélation avec l'indice", [0.3, 0.95, 0.05]), p("sigmaP", "Volatilité du portefeuille", [0.06, 0.3, 0.01]), p("sigmaB", "Volatilité de l'indice", [0.08, 0.2, 0.01])], fn: C.betaFrom, out: ["", 2],
    mine: l => ({ rho: l.rho, sigmaP: l.sigma, sigmaB: l.sigmaB }), note: "Sur ton portefeuille tel que tu l'as vécu, face à ton indice de référence.",
    steps: (v, r) => [`${num(v.rho, 3)} × ${pct(v.sigmaP, 2)} / ${pct(v.sigmaB, 2)}`, num(r)], read: (v, r) => `Quand l'indice bouge de 1 %, le portefeuille bouge en moyenne de ${num(r)} %.`, trap: "Un titre très volatil mais peu corrélé peut avoir un bêta faible.", link: Q.p2 },

  { id: "sharpe", group: "ratios", title: "Ratio de Sharpe", short: "Sharpe", ask: "Combien de rendement ai-je reçu pour chaque unité de risque total ?",
    tex: "S = \\frac{R_p - R_f}{\\sigma_p}", inputs: [RP, RF, SIG], fn: C.sharpe, out: ["", 2], mine: l => ({ rp: l.rp, rf: l.rf, sigma: l.sigma }),
    steps: (v, r) => [`(${pct(v.rp, 2)} − ${pct(v.rf, 2)}) / ${pct(v.sigma, 2)}`, num(r)], read: (v, r) => (r < 0 ? "Négatif : le placement sans risque a fait mieux. Un Sharpe négatif ne sert pas à classer des portefeuilles." : `Pour 1 point de volatilité, tu as reçu ${pts(r)} au-dessus du taux sans risque.`),
    trap: "Compare des Sharpe calculés sur la même période et à la même fréquence.", link: Q.p2 },
  { id: "sortino", group: "ratios", title: "Ratio de Sortino", short: "Sortino", ask: "Et si je ne compte que le risque de baisse ?",
    tex: "\\text{Sortino} = \\frac{R_p - B}{s_B}", inputs: [RP, p("target", "Seuil B, par an", [0, 0.04, 0.005]), p("semi", "Semi-écart annualisé", [0.04, 0.15, 0.005])], fn: C.sortino, out: ["", 2], mine: l => ({ rp: l.rp, target: l.rf, semi: l.semi }), note: "Seuil : le taux sans risque. Le semi-écart vient ici de tes rendements quotidiens, puis il est annualisé : ce n'est pas celui du calcul « Semi-écart », qui est mensuel.",
    steps: (v, r) => [`(${pct(v.rp, 2)} − ${pct(v.target, 2)}) / ${pct(v.semi, 2)}`, num(r)], read: (v, r) => (r < 0 ? "Négatif : le rendement est resté sous le seuil." : `Pour 1 point de semi-écart, tu as reçu ${pts(r)} au-dessus du seuil.`), trap: "Le seuil du numérateur et celui du semi-écart doivent être le même.", link: Q.p2 },
  { id: "treynor", group: "ratios", title: "Ratio de Treynor", short: "Treynor", ask: "Combien ai-je reçu pour chaque unité de risque de marché ?",
    tex: "T = \\frac{R_p - R_f}{\\beta_p}", inputs: [RP, RF, BETA], fn: C.treynor, out: ["%", 2], mine: l => ({ rp: l.rp, rf: l.rf, beta: l.beta }),
    steps: (v, r) => [`(${pct(v.rp, 2)} − ${pct(v.rf, 2)}) / ${num(v.beta, 3)}`, pct(r, 2)], read: (v, r, c, l) => v.beta <= 0 ? "Bêta nul ou négatif : ce ratio ne se lit pas." : `${pct(r)} de rendement en excès par unité de bêta.${l ? ` Pour ton indice, dont le bêta est 1 : ${pct(l.rb - l.rf)}.` : ""}`,
    trap: "Il ignore le risque propre aux titres : il convient à un portefeuille bien diversifié. Avec un bêta nul ou négatif, il ne se lit plus.", link: Q.p2 },
  { id: "alpha", group: "ratios", title: "Alpha de Jensen", short: "Alpha", ask: "Ai-je fait mieux que ce que mon bêta laissait attendre ?",
    tex: "\\alpha = R_p - \\left[R_f + \\beta_p (R_b - R_f)\\right]", inputs: [RP, RF, BETA, RB], fn: C.jensenAlpha, out: ["%", 2], mine: l => ({ rp: l.rp, rf: l.rf, beta: l.beta, rb: l.rb }),
    steps: (v, r) => [`Attendu : ${pct(v.rf, 2)} + ${num(v.beta, 3)} × (${pct(v.rb, 2)} − ${pct(v.rf, 2)}) = ${pct(C.capm(v), 3)}`, `${pct(v.rp, 2)} − ${pct(C.capm(v), 3)} = ${signedPct(r, 2)}`], read: (v, r) => `Tu as fait ${pts(100 * Math.abs(r))} de ${r >= 0 ? "plus" : "moins"} que ce que ton exposition au marché explique.`,
    trap: "Un an ne suffit pas pour séparer le talent de la chance. L'alpha ne compte que le risque de marché, le M² compte le risque total : les deux peuvent donner un avis opposé.", link: Q.p2 },
  { id: "m2", group: "ratios", title: "M² (Modigliani)", short: "M²", ask: "Ai-je battu l'indice, à risque égal ?",
    tex: "M^2 = R_f + \\frac{R_p - R_f}{\\sigma_p}\\,\\sigma_b", inputs: [RP, RF, SIG, p("sigmaB", "Volatilité de l'indice", [0.08, 0.18, 0.005])], fn: C.mSquared, out: ["%", 2], mine: l => ({ rp: l.rp, rf: l.rf, sigma: l.sigma, sigmaB: l.sigmaB }),
    steps: (v, r) => [`Sharpe : ${num(C.sharpe(v), 4)}`, `${pct(v.rf, 2)} + ${num(C.sharpe(v), 4)} × ${pct(v.sigmaB, 2)} = ${pct(r, 2)}`], read: (v, r, c, l) => `${l ? (r > l.rb ? "Oui. " : "Non. ") : ""}Ramené au risque de l'indice, ton rendement serait de ${signedPct(r, 2)}.${l ? ` L'indice a fait ${signedPct(l.rb, 2)}.` : ""}`,
    trap: "Il classe les portefeuilles comme le Sharpe, mais se lit en pourcentage.", link: Q.p2 },
  { id: "information", group: "ratios", title: "Ratio d'information", short: "Ratio d'information", ask: "Mes écarts à l'indice sont-ils bien payés ?",
    tex: "RI = \\frac{R_p - R_b}{TE}", inputs: [RP, RB, p("te", "Écart de suivi (tracking error)", [0.01, 0.08, 0.005])], fn: C.informationRatio, out: ["", 2], mine: l => ({ rp: l.rp, rb: l.rb, te: l.te }),
    steps: (v, r) => [`(${pct(v.rp, 2)} − ${pct(v.rb, 2)}) / ${pct(v.te, 2)}`, num(r)], read: (v, r) => `Chaque point d'écart de suivi t'a rapporté ${signedNum(r)} point${Math.abs(r) >= 2 ? "s" : ""} face à l'indice.`, trap: "Si tu copies l'indice, le dénominateur est presque nul et le ratio devient instable.", link: Q.p2 },

  { id: "medaf", group: "construction", title: "Rendement attendu par le MEDAF (CAPM)", short: "MEDAF", ask: "Quel rendement demander pour ce niveau de bêta ?",
    tex: "E(R_i) = R_f + \\beta_i\\,[E(R_m) - R_f]", inputs: [RF, BETA, p("rb", "Rendement attendu du marché", [0.05, 0.1, 0.005])], fn: C.capm, out: ["%", 2], mine: l => ({ rf: l.rf, beta: l.beta, rb: 0.06 }), note: "Ton bêta et le taux sans risque de la dernière année ; 6 % pour le marché est une hypothèse, change-la. Ton indice sert ici d'approximation du portefeuille de marché.",
    steps: (v, r) => [`${pct(v.rf, 2)} + ${num(v.beta, 3)} × (${pct(v.rb, 2)} − ${pct(v.rf, 2)})`, pct(r, 2)], read: (v, r) => `Un placement de même bêta qui promet moins de ${pct(r)} serait trop cher, selon ce modèle.`, trap: "La prime de risque du marché est l'écart entre son rendement et le taux sans risque, pas son rendement entier.", link: Q.p2 },
  { id: "deux-actifs", group: "construction", title: "Volatilité d'un portefeuille de deux actifs", short: "Deux actifs", ask: "Que gagne-t-on à mélanger deux placements ?",
    tex: "\\begin{aligned}\\sigma_p^2 = {}& w^2\\sigma_1^2 + (1-w)^2\\sigma_2^2\\\\ &+ 2w(1-w)\\rho\\,\\sigma_1\\sigma_2\\end{aligned}", inputs: [p("w", "Poids du premier actif", [0.2, 0.8, 0.05], 0), p("s1", "Volatilité du premier", [0.12, 0.28, 0.01]), p("s2", "Volatilité du second", [0.03, 0.12, 0.01]), x("rho", "Corrélation", [-0.4, 0.8, 0.1])], fn: C.twoAssetVolatility, out: ["%", 2],
    mine: (l, c) => ({ w: c.profile.equityShare, ...market(c) }), note: "Actions du monde et obligations en euros, dans les proportions de ton indice, sur deux ans.",
    steps: (v, r) => [`Variance : ${num(1e4 * r ** 2, 2)} (en %²)`, `Racine : ${pct(r, 2)}`, `Moyenne pondérée des volatilités : ${pct(v.w * v.s1 + (1 - v.w) * v.s2, 2)}`], read: (v, r) => `La diversification enlève ${pts(100 * (v.w * v.s1 + (1 - v.w) * v.s2 - r))} de volatilité.`,
    trap: "La volatilité d'un mélange n'est la moyenne pondérée des volatilités que si la corrélation vaut 1.", link: Q.p1 },
  { id: "variance-minimale", group: "construction", title: "Poids de variance minimale", short: "Variance minimale", ask: "Quel dosage de deux actifs donne le moins de risque ?",
    tex: "w_1^* = \\frac{\\sigma_2^2 - \\rho\\,\\sigma_1\\sigma_2}{\\sigma_1^2 + \\sigma_2^2 - 2\\rho\\,\\sigma_1\\sigma_2}", inputs: [p("s1", "Volatilité du premier", [0.12, 0.28, 0.01]), p("s2", "Volatilité du second", [0.03, 0.12, 0.01]), x("rho", "Corrélation", [-0.4, 0.2, 0.1])], fn: C.minVarianceWeight, out: ["%", 1],
    mine: (l, c) => market(c), note: "Actions du monde et obligations en euros, sur deux ans.",
    steps: (v, r) => [`Numérateur : ${num(1e4 * (v.s2 ** 2 - v.rho * v.s1 * v.s2), 2)}`, `Dénominateur : ${num(1e4 * (v.s1 ** 2 + v.s2 ** 2 - 2 * v.rho * v.s1 * v.s2), 2)} (en %²)`, `Poids du premier : ${pct(r)}, du second : ${pct(1 - r)}`],
    read: (v, r) => (r < 0 || r > 1 ? "Le poids sort de l'intervalle 0 à 100 % : il faudrait vendre à découvert. Sans cette possibilité, tout va dans l'actif le moins risqué." : `Volatilité obtenue : ${pct(C.twoAssetVolatility({ w: r, ...v }))}, contre ${pct(Math.min(v.s1, v.s2))} pour l'actif le plus calme seul.`), trap: "Le risque le plus bas ne donne pas forcément le meilleur portefeuille : le rendement n'entre pas dans ce calcul.", link: Q.p1 },
  { id: "taux", group: "construction", title: "Effet d'une variation de taux sur les obligations", short: "Effet des taux", ask: "Combien mes obligations perdent-elles si les taux montent ?",
    tex: "\\Delta V \\approx V\\left(-D\\,\\Delta y + \\tfrac12\\, C\\,(\\Delta y)^2\\right)", inputs: [e("value", "Valeur des obligations", [10000, 200000, 5000]), x("duration", "Duration modifiée", [2, 14, 0.5], 2), x("convexity", "Convexité", [10, 200, 10], 1), p("dy", "Variation des taux", [-0.015, 0.015, 0.0025], 2)], fn: C.bondPriceChange, out: ["€", 0],
    mine: (l, c) => (c.snap.dv01 ? { value: c.snap.bondValue, duration: c.snap.duration, convexity: c.snap.dollarConvexity / c.snap.bondValue, dy: 0.01 } : null), note: "Tes obligations et fonds obligataires, pour une hausse de 1 point de tous les taux. D est la duration modifiée, C la convexité.",
    steps: (v, r) => [`Duration : ${signedEur(-v.value * v.duration * v.dy)}`, `Convexité : ${signedEur(0.5 * v.value * v.convexity * v.dy ** 2)}`, `Total : ${signedEur(r)}`], read: (v, r) => `La valeur ${r < 0 ? "baisse" : "monte"} de ${pct(Math.abs(r) / v.value)}.`, trap: "Pour une obligation classique, sans option, la convexité est positive : son terme s'ajoute, que les taux montent ou baissent.", link: Q.dur }
];
const CALC_BY_ID = Object.fromEntries(CALCS.map(c => [c.id, c]));

const monthly = l => l.monthly.slice(1).map((v, i) => v / l.monthly[i] - 1);
function market(c) {
  const a = c.m.index.monde.subarray(c.t - WINDOW + 1, c.t + 1), b = c.m.index.obligations.subarray(c.t - WINDOW + 1, c.t + 1), k = Math.sqrt(TRADING_DAYS);
  return { s1: stdev(a) * k, s2: stdev(b) * k, rho: correlation(a, b) };
}

/** Ce que recouvre le chiffre affiché dans la liste, quand ce n'est pas simplement la dernière année. */
const TAGS = {
  annualise: "depuis le départ", moyenne: "géométrique, par mois", twr: "versement imaginaire", mwr: "versement imaginaire", reel: "inflation supposée 2 %", frais: "supposés, sur 20 ans",
  semiecart: "par mois", medaf: "marché supposé à 6 %", "deux-actifs": "ton indice", "variance-minimale": "part d'actions", taux: "pour +1 point"
};

/** Symboles des formules, dans l'ordre des données. */
const SYMBOLS = {
  hpr: ["V_0", "V_1", "D"], annualise: ["HPR", "j"], moyenne: ["R_t"], twr: ["V_0", "V_{1/2}", "F", "V_1"], mwr: ["V_0", "F", "V_1"], reel: ["R_{nominal}", "\\pi"], frais: ["V_0", "R", "f", "n"],
  volatilite: ["\\sigma_{période}", "N"], semiecart: ["R_t", "B"], drawdown: ["V_t"], var: ["V", "\\mu", "\\sigma", "z_\\alpha"], beta: ["\\rho_{p,b}", "\\sigma_p", "\\sigma_b"],
  sharpe: ["R_p", "R_f", "\\sigma_p"], sortino: ["R_p", "B", "s_B"], treynor: ["R_p", "R_f", "\\beta_p"], alpha: ["R_p", "R_f", "\\beta_p", "R_b"], m2: ["R_p", "R_f", "\\sigma_p", "\\sigma_b"], information: ["R_p", "R_b", "TE"],
  medaf: ["R_f", "\\beta_i", "E(R_m)"], "deux-actifs": ["w", "\\sigma_1", "\\sigma_2", "\\rho"], "variance-minimale": ["\\sigma_1", "\\sigma_2", "\\rho"], taux: ["V", "D", "C", "\\Delta y"]
};
const symbol = (c, i) => `<span class="ge-sym">${renderLatexToHtml(SYMBOLS[c.id][c.inputs.indexOf(i)], false)}</span>`;

/** Erreurs fréquentes : le résultat qu'elles donnent, et l'indice affiché. */
const SLIPS = {
  hpr: [[v => v.end / v.start - 1, "Tu as oublié les revenus reçus."]],
  annualise: [[v => (v.total * 365) / v.days, "Tu as multiplié au prorata du temps : il faut composer."]],
  moyenne: [[v => mean(v.returns), "C'est la moyenne arithmétique : il faut composer les rendements."]],
  twr: [[v => v.end / (v.start + v.flow) - 1, "Coupe la période au moment du versement, puis multiplie les deux morceaux."], [v => v.end / v.start - 1, "Le versement n'est pas un gain : coupe la période à cette date."], [v => v.mid / v.start - 1, "C'est la première moitié seulement."], [v => v.end / (v.mid + v.flow) - 1, "C'est la seconde moitié seulement."]],
  mwr: [[v => v.end / (v.start + v.flow) - 1, "Le versement n'a travaillé qu'une demi-année."]],
  reel: [[v => v.nominal - v.inflation, "C'est l'approximation par soustraction : divise 1 + rendement par 1 + inflation, puis retire 1."]],
  volatilite: [[v => v.sigma * v.periods, "Multiplie par la racine du nombre de périodes."]],
  semiecart: [[v => C.targetSemideviation(v) * Math.sqrt((v.returns.length - 1) / v.returns.length), "Divise par n − 1, où n compte tous les rendements."]],
  sharpe: [[v => v.rp / v.sigma, "Tu as oublié le taux sans risque."]], sortino: [[v => v.rp / v.semi, "Tu as oublié de retirer le seuil."]], treynor: [[v => v.rp / v.beta, "Tu as oublié le taux sans risque."]],
  alpha: [[v => v.rp - v.rb, "C'est l'écart avec l'indice : tiens compte du bêta."], [v => v.rp - v.rf - v.beta * v.rb, "La prime du marché est son rendement moins le taux sans risque."]],
  m2: [[v => C.sharpe(v) * v.sigmaB, "Ajoute le taux sans risque à la fin."]], medaf: [[v => v.rf + v.beta * v.rb, "La prime du marché est son rendement moins le taux sans risque."]],
  "deux-actifs": [[v => v.w * v.s1 + (1 - v.w) * v.s2, "C'est la moyenne pondérée : tiens compte de la corrélation."], [v => C.twoAssetVolatility(v) ** 2, "C'est la variance : prends la racine."]],
  "variance-minimale": [[v => 1 - C.minVarianceWeight(v), "C'est le poids du second actif."]], taux: [[v => -v.value * v.duration * v.dy, "Ajoute le terme de convexité."]]
};

/* ---------- Valeurs, saisie et format ---------- */
const scale = i => (i.unit === "%" ? 100 : 1);
const show = (unit, d, v) => (unit === "%" ? pct(v, d) : unit === "€" ? eur(v, d) : num(v, d));
const places = i => i.d + (i.unit !== "€" && i.d ? 1 : 0);
const write = (i, v) => (i.list ? v.map(y => num(scale(i) * y, places(i))).join(" ; ") : num(scale(i) * v, places(i)));
const parseOne = s => (String(s).trim() === "" ? NaN : Number(String(s).replace(/[\s\u00a0\u202f%€]/g, "").replace("−", "-").replace(",", ".")));
const read = (i, text) => (i.list ? text.split(/[;\n]/).filter(s => s.trim()).map(s => parseOne(s) / scale(i)) : parseOne(text) / scale(i));
const isOk = (i, v) => (i.list ? v.length > 1 && v.every(y => inside(i, y)) : inside(i, v));
const inside = (i, y) => Number.isFinite(y) && y >= i.limits[0] && y <= i.limits[1];
function draw(i) {
  const [lo, hi, step] = i.range, one = () => lo + step * Math.floor(Math.random() * (Math.round((hi - lo) / step) + 1));
  return i.list ? Array.from({ length: i.n }, one) : one();
}
const round = (v, k = 1e9) => Math.round(v * k) / k;
const example = c => Object.fromEntries(c.inputs.map(i => [i.key, i.list ? [0.5, 0.2, 0.7, 0.35, 0.9, 0.6].slice(0, i.n).map(k => round(i.range[0] + i.range[2] * Math.round((k * (i.range[1] - i.range[0])) / i.range[2]))) : round(i.range[0] + i.range[2] * Math.round((0.6 * (i.range[1] - i.range[0])) / i.range[2]))]));
const near500 = v => 500 * Math.round(v / 500);
/** Énoncés avec versement : des rendements plausibles sur chaque moitié, plutôt que des valeurs sans lien. */
const LINKED = {
  hpr: v => ({ ...v, end: near500(v.start * (0.85 + 0.45 * Math.random())) }),
  twr: v => { const mid = near500(v.start * (0.88 + 0.3 * Math.random())); return { ...v, mid, end: near500((mid + v.flow) * (0.9 + 0.28 * Math.random())) }; },
  mwr: v => ({ ...v, end: near500((v.start + v.flow) * (0.88 + 0.35 * Math.random())) })
};
/** Tire un énoncé dont le résultat existe et n'est pas nul. */
function exercise(c) {
  for (;;) {
    const v = Object.fromEntries(c.inputs.map(i => { const y = draw(i); return [i.key, i.list ? y.map(z => round(z)) : round(y)]; }));
    Object.assign(v, LINKED[c.id]?.(v));
    const r = c.fn(v);
    if (Number.isFinite(r) && Math.abs(r) > 1e-3 && !(c.id === "taux" && !v.dy)) return v;
  }
}

/** Arrondit les données aux décimales affichées : le résultat se retrouve à la main avec ce qu'on lit. */
const shown = (c, v) => Object.fromEntries(c.inputs.map(i => { const k = scale(i) * 10 ** places(i), f = y => Math.round(y * k) / k; return [i.key, i.list ? v[i.key].map(f) : f(v[i.key])]; }));

/* ---------- Écran ---------- */
let mode = "mien";
let opened = null; // le dernier calcul ouvert : on y revient dans la liste
let drill = null; // { id, v } : l'énoncé en cours

export function renderCalcs(el, ctx, sub) {
  const l = C.lived(ctx.m, ctx.t, ctx.pf, ctx.now.values, ctx.profile.equityShare);
  const mineOf = c => { const v = l && c.mine(l, ctx); return v ? shown(c, v) : null; };
  if (CALC_BY_ID[sub]) { renderOne(el, ctx, CALC_BY_ID[sub], l, mineOf(CALC_BY_ID[sub])); return; }
  const done = ctx.calcs();
  el.innerHTML = `
    <div class="fp-page-head"><div><div class="fp-kicker">${esc(ctx.pf.name)} · ${CALCS.length} calculs essentiels${Object.keys(done).length ? `, ${CALCS.filter(c => done[c.id]).length} réussi${CALCS.filter(c => done[c.id]).length > 1 ? "s" : ""} en exercice` : ""}</div><h1 class="fp-h1" style="margin-top:2px">Comment ça se calcule ?</h1></div></div>
    ${l ? `<p>Résultats de ton portefeuille tel que tu l'as détenu, du ${shortDate(ctx.m.days[l.from])} au ${shortDate(ctx.m.days[ctx.t])}. Le tableau de bord diffère : il compte la performance depuis le premier jour, et mesure le risque avec tes poids d'aujourd'hui sur deux ans.</p>` : `<p class="ge-note">Ton portefeuille a moins de ${C.MIN_DAYS} séances d'historique : les calculs s'ouvrent avec des chiffres d'exemple.</p>`}
    ${Object.entries(GROUPS).map(([g, label]) => `<section class="fp-card"><h2 class="fp-h3">${label}</h2><div class="ge-calcs">
      ${CALCS.filter(c => c.group === g).map(c => { const v = mineOf(c); return `<button type="button" class="ge-calc-item" data-calc="${c.id}"><span><b>${esc(c.title)}</b>${done[c.id] ? ` <span class="ge-up" title="Exercice réussi">✓<span class="sr-only"> exercice réussi</span></span>` : ""}<span class="ge-small">${esc(c.ask)}</span></span><strong class="ge-num">${v ? `${show(...c.out, c.fn(v))}${TAGS[c.id] ? `<span class="ge-small">${TAGS[c.id]}</span>` : ""}` : ""}</strong></button>`; }).join("")}</div></section>`).join("")}`;
  $$("[data-calc]", el).forEach(b => b.addEventListener("click", () => { mode = "mien"; ctx.go("calculs", b.dataset.calc); }));
  const back = opened;
  opened = null;
  if (back) requestAnimationFrame(() => $(`[data-calc="${back}"]`, el)?.scrollIntoView({ block: "center" }));
}

function renderOne(el, ctx, c, l, mine) {
  const at = CALCS.indexOf(c), next = CALCS[(at + 1) % CALCS.length];
  if (drill?.id !== c.id) drill = null;
  opened = c.id;
  el.innerHTML = `
    <div><button type="button" class="ge-link" data-all>← Tous les calculs</button></div>
    <div class="fp-page-head"><div><div class="fp-kicker">${GROUPS[c.group]}</div><h1 class="fp-h1" style="margin-top:2px">${esc(c.title)}</h1><p style="margin-top:6px;font-size:16px">${esc(c.ask)}</p></div></div>
    <div class="ge-seg" role="group" aria-label="Mode" style="align-self:flex-start"><button type="button" data-mode="mien" aria-pressed="${mode === "mien"}">Avec mes chiffres</button><button type="button" data-mode="exercice" aria-pressed="${mode === "exercice"}">M'entraîner</button></div>
    <div class="ge-two is-even" data-one="${c.id}"><section class="fp-card fp-stack" data-left></section><section class="fp-card fp-stack" data-right></section></div>
    <div class="fp-row-between fp-wrap" style="gap:10px"><a href="${esc(ctx.cfaBase)}#synthese/${c.link}" style="font-weight:600">Lire la synthèse CFA →</a><button type="button" class="fp-btn" data-next>Calcul suivant : ${esc(next.short)} →</button></div>`;
  $("[data-all]", el).addEventListener("click", () => ctx.go("calculs"));
  $("[data-next]", el).addEventListener("click", () => ctx.go("calculs", next.id));
  $$("[data-mode]", el).forEach(b => b.addEventListener("click", () => { mode = b.dataset.mode; renderOne(el, ctx, c, l, mine); }));
  const left = $("[data-left]", el), right = $("[data-right]", el);
  const formula = `<div><h2 class="fp-h3">La formule</h2><div class="ge-formula">${renderLatexToHtml(c.tex)}</div></div>`;
  const solution = (v, r, own) => `<div class="ge-calc">${c.steps(v, r).map((s, i, a) => (i === a.length - 1 ? `<b>${s}</b>` : s)).join("<br>")}</div><p>${esc(c.read(v, r, own ? ctx : null, own ? l : null))}</p>`;
  const trap = `<p class="ge-note"><b>Piège :</b> ${esc(c.trap)}</p>`;

  if (mode === "exercice") {
    drill ||= { id: c.id, v: exercise(c) };
    const v = drill.v, [unit, d] = c.out;
    left.innerHTML = `<h2 class="fp-h3">Énoncé</h2><dl class="ge-given">${c.inputs.map(i => `<div><dt>${esc(i.label)} ${symbol(c, i)}</dt><dd>${i.list ? v[i.key].map(y => show(i.unit, i.d, y)).join(" ; ") : show(i.unit, i.d, v[i.key])}</dd></div>`).join("")}</dl>
      <form class="ge-filters" style="align-items:flex-end"><label class="fp-sm">Ta réponse${unit ? `, en ${unit}` : ""}, ${d ? `${d} décimale${d > 1 ? "s" : ""}` : "sans décimale"}<br><input class="fp-input" inputmode="text" autocomplete="off" data-answer style="width:150px"></label><button class="fp-btn fp-btn-primary">Vérifier</button></form><div role="status" data-verdict></div>`;
    right.innerHTML = `${formula}<div data-solution class="fp-stack"><button type="button" class="fp-btn" data-reveal style="align-self:flex-start">Voir la solution</button></div>`;
    const r = c.fn(v), verdict = $("[data-verdict]", left);
    const reveal = () => {
      $("[data-solution]", right).innerHTML = `${solution(v, r)}${trap}<button type="button" class="fp-btn fp-btn-primary" data-again style="align-self:flex-start">Autre énoncé</button>`;
      $("[data-again]", right).addEventListener("click", () => { drill = null; renderOne(el, ctx, c, l, mine); $("[data-answer]", el).focus({ preventScroll: true }); $("[data-left]", el).scrollIntoView({ block: "start" }); });
    };
    $("[data-reveal]", right).addEventListener("click", reveal);
    $("form", left).addEventListener("submit", ev => {
      ev.preventDefault();
      const k = unit === "%" ? 100 : 1, a = parseOne($("[data-answer]", left).value), good = k * r;
      if (!Number.isFinite(a)) { verdict.innerHTML = `<span class="ge-down">Entre un nombre, par exemple ${num(1.25)}.</span>`; return; }
      if (Math.abs(a - good) <= 1.01 * 10 ** -d + 1e-3 * Math.abs(good)) { verdict.innerHTML = `<b class="ge-up">✓ Juste.</b>`; ctx.calcDone(c.id); reveal(); return; }
      const slip = (SLIPS[c.id] || []).find(([f]) => Math.abs(a - k * f(v)) <= 1.01 * 10 ** -d + 1e-3 * Math.abs(good));
      const hint = slip ? slip[1] : Math.abs(a + good) <= 0.01 * Math.abs(good) + 10 ** -d ? "La valeur est bonne, mais pas le signe." : k === 100 && Math.abs(100 * a - good) <= 0.02 * Math.abs(good) ? "Tu as donné une fraction : réponds en pourcentage." : a > good ? "Trop haut." : "Trop bas.";
      verdict.innerHTML = `<span class="ge-down">✕ Pas encore. ${hint}</span>`;
    });
    return;
  }

  const base = mine || example(c), v = structuredClone(base);
  left.innerHTML = `<h2 class="fp-h3">${mine ? "Tes chiffres" : "Chiffres d'exemple"}</h2>
    ${c.inputs.map(i => `<label class="ge-field${i.list ? " is-list" : ""}"><span>${esc(i.label)} ${symbol(c, i)}</span><span class="ge-box">${i.list ? `<textarea class="fp-textarea" rows="3" data-in="${i.key}"></textarea>` : `<input class="fp-input" inputmode="text" autocomplete="off" data-in="${i.key}">`}<span aria-hidden="true">${i.unit}</span></span></label>`).join("")}
    ${mine && c.group !== "construction" && !["annualise", "frais"].includes(c.id) ? `<p class="fp-sm fp-muted" data-source>Ton portefeuille tel que tu l'as détenu, sur ${l.n} séances, du ${shortDate(ctx.m.days[l.from])} au ${shortDate(ctx.m.days[ctx.t])}.${l.n < TRADING_DAYS && c.group === "ratios" ? " Rendements ramenés à un an." : ""}</p>` : ""}
    ${mine && c.note ? `<p class="fp-sm fp-muted" data-source>${esc(c.note)}</p>` : ""}${mine ? "" : `<p class="fp-sm fp-muted" data-source>${l ? "Tu n'as pas de ligne à mesurer ici." : `Tes propres chiffres apparaîtront après ${C.MIN_DAYS} séances.`}</p>`}
    <button type="button" class="ge-link" data-reset hidden style="align-self:flex-start">Revenir ${mine ? "à mes chiffres" : "à l'exemple"}</button>`;
  right.innerHTML = `${formula}<div aria-live="polite" data-result class="fp-stack"></div>${trap}`;
  const fill = () => c.inputs.forEach(i => { $(`[data-in="${i.key}"]`, left).value = write(i, v[i.key]); });
  const result = (asMine = true) => {
    const bad = c.inputs.filter(i => !isOk(i, v[i.key]));
    c.inputs.forEach(i => $(`[data-in="${i.key}"]`, left).setAttribute("aria-invalid", bad.includes(i)));
    const r = bad.length ? NaN : c.fn(v);
    $("[data-result]", right).innerHTML = Number.isFinite(r) ? `<div><h2 class="fp-h3">Résultat</h2><div class="ge-result-value ge-num">${show(...c.out, r)}</div></div>${solution(v, r, asMine && !!mine)}` : `<p class="ge-down">${bad.length ? `Valeur absente ou impossible : ${esc(bad.map(i => i.label.toLowerCase() + (i.unit !== "€" && i.limits[1] <= 1 ? ` (de ${num(scale(i) * i.limits[0], 0)} à ${num(scale(i) * i.limits[1], 0)}${i.unit && ` ${i.unit}`})` : "")).join(", "))}.` : "Ce calcul n'a pas de résultat avec ces valeurs : le diviseur est nul."}</p>`;
  };
  fill(); result();
  c.inputs.forEach(i => $(`[data-in="${i.key}"]`, left).addEventListener("input", ev => { v[i.key] = read(i, ev.target.value); $("[data-reset]", left).hidden = false; own(false); result(false); }));
  $$("input[data-in]", left).forEach(box => { box.addEventListener("focus", () => box.select()); box.addEventListener("mouseup", ev => { if (box.selectionStart === box.selectionEnd && !box.dataset.on) { ev.preventDefault(); box.select(); } box.dataset.on = "1"; }); box.addEventListener("blur", () => { delete box.dataset.on; }); });
  $("[data-reset]", left).addEventListener("click", ev => { Object.assign(v, structuredClone(base)); ev.target.hidden = true; own(true); fill(); result(); });
  function own(yes) { $("h2", left).textContent = !yes ? "Chiffres modifiés" : mine ? "Tes chiffres" : "Chiffres d'exemple"; $$("[data-source]", left).forEach(x => { x.hidden = !yes; }); }
}
