/* finance-prep · gestion/ecrans/explication.js
   Volet « Pourquoi ce chiffre ? » : une phrase sur MON portefeuille, la formule, le calcul, les limites, la synthèse CFA. */

import { esc } from "../../shared/js/utils.js";
import { renderLatexToHtml } from "../../shared/js/formula-engine.js";
import { BY_ID } from "../moteur/univers.js";
import { ruleText } from "./attention.js";
import { WINDOW, FACTORS, instrumentStats, rateImpact, lossEstimates, diversification, concentration, factorExposures, kupiec } from "../moteur/risque.js";
import { benchmarkReturns, priceEur } from "../moteur/marche.js";
import { covariance, variance, stdev } from "../moteur/stats.js";
import { period, causes, lineGain } from "./performance.js";
import { settings, METHODS, exitCost } from "./risque.js";
import { current } from "./scenarios.js";
import { result, RECIPES } from "./construction.js";
import { SCENARIOS, applyScenario, lineShock, localBeta, foreignShare, spreadBeta, stressedVar } from "../moteur/scenarios.js";
import { hedgeShock } from "../moteur/couverture.js";
import { hedgeName } from "./couverture.js";
import { ratios } from "../moteur/calculs.js";
import { yieldToMaturity } from "../moteur/obligations.js";
import { eur, pct, num, signedEur, signedPct, points, date, shortDate } from "./format.js";

const BASE = `Poids actuels appliqués aux ${WINDOW} dernières séances, soit deux ans ; rendements simples quotidiens en euros ; 252 séances par an.`;
const R = { twr: "t02-quant/r03", vol: "t02-quant/r08", beta: "t10-portfolio/r88", risk: "t10-portfolio/r92", dur: "t07-fi/r62", ytm: "t07-fi/r56", plan: "t10-portfolio/r90", cor: "t10-portfolio/r87" };

const ATTRIB = "Méthode de Brinson et Fachler, calculée chaque jour ; chaque effet du jour est ensuite réinvesti dans l'indice jusqu'à la fin de la période. Ainsi, la somme des effets donne exactement l'écart en euros.";

/** Chaque entrée reçoit (ctx, arg) et rend { title, say, tex, calc, limits, link, linkLabel }. */
const ENTRIES = {
  valeur: c => ({
    title: "Valeur du portefeuille",
    say: `Si tu vendais tout au dernier cours, avant frais, tu aurais ${eur(c.snap.value)}.`,
    tex: "V_t = L_t + \\sum_i q_i \\, P_{i,t} \\, FX_{i,t}",
    calc: `Titres : ${eur(c.snap.value - c.snap.cash - c.snap.puts)}${c.snap.puts ? `<br>Puts : ${eur(c.snap.puts)}` : ""}<br>Liquidités : ${eur(c.snap.cash)}<br><b>Total : ${eur(c.snap.value)}</b>`,
    limits: "Les cours sont ceux de la clôture. Une vente réelle coûterait en plus la commission et la moitié de l'écart achat-vente.",
    link: R.twr, linkLabel: "Mesurer la performance"
  }),
  jour: c => ({
    title: "Gain du jour",
    say: c.t === c.pf.start ? "Tu viens de commencer : le premier gain apparaîtra à la séance suivante." : `Entre la clôture de la veille et celle d'aujourd'hui, ta valeur a bougé de ${signedEur(c.day)}.`,
    tex: "G_t = V_t - V_{t-1}",
    calc: c.t === c.pf.start ? "Pas encore de séance précédente." : `${eur(c.now.values.at(-1))} − ${eur(c.now.values.at(-2))} = <b>${signedEur(c.day)}</b>`,
    limits: "Les frais des ordres passés aujourd'hui sont compris.", link: R.twr, linkLabel: "Mesurer la performance"
  }),
  performance: c => ({
    title: "Performance depuis le départ",
    say: `Depuis le ${date(c.m.days[c.pf.start])}, ton portefeuille a fait ${signedPct(c.perf)}. L'indice de référence a fait ${signedPct(c.benchPerf)}, soit un écart de ${points(c.perf - c.benchPerf)}.`,
    tex: "\\text{TWR} = \\prod_{t}(1+r_t) - 1 = \\frac{V_T}{V_0} - 1",
    calc: `${eur(c.snap.value)} / ${eur(c.pf.capital)} − 1 = <b>${signedPct(c.perf, 2)}</b><br>Indice : ${pct(c.profile.equityShare, 0)} actions monde, ${pct(1 - c.profile.equityShare, 0)} obligations euro, rééquilibré chaque jour : ${signedPct(c.benchPerf, 2)}`,
    limits: "Sans apport ni retrait, le rendement pondéré par le temps (time-weighted return, TWR) se réduit au rapport des valeurs. L'indice ne paie pas de frais et ne garde pas de liquidités.",
    link: R.twr, linkLabel: "TWR, MWR et indices", go: "performance", goLabel: "Voir d'où vient l'écart"
  }),
  volatilite: c => ({
    title: "Volatilité (volatility)",
    say: `Avec tes poids actuels, ton rendement annuel s'écarte typiquement de ${num(100 * c.snap.risk.vol, 1)} points de sa moyenne. Pour l'indice, c'est ${pct(c.snap.risk.benchVol)}.`,
    tex: ["\\sigma_p = \\sqrt{252}\\; s(r_p)", "r_{p,t} = \\sum_i w_i \\, r_{i,t}"],
    calc: `Écart-type quotidien : ${pct(stdev(c.snap.series), 3)}<br>× √252 = <b>${pct(c.snap.risk.vol, 2)}</b> par an`,
    limits: `${BASE} Une période calme donne une volatilité trop rassurante.`, link: R.vol, linkLabel: "Rendement et risque d'un portefeuille"
  }),
  var: c => ({
    title: "VaR 95 % à un jour (Value at Risk)",
    say: c.snap.risk.varEur > 0.5 ? `Un jour sur vingt, tu peux t'attendre à perdre au moins ${eur(c.snap.risk.varEur)}. Ces mauvais jours, la perte moyenne serait de ${eur(c.snap.risk.es * c.snap.value)}.` : "Sans titre risqué, tu n'as presque rien à perdre d'un jour à l'autre.",
    tex: "\\text{VaR}_{95\\%} = -\\,Q_{5\\%}(r_p) \\times V",
    calc: `${WINDOW} rendements classés du pire au meilleur ; quantile à 5 % : ${signedPct(-c.snap.risk.varRate, 3)}<br>${pct(c.snap.risk.varRate, 3)} × ${eur(c.snap.value)} = <b>${eur(c.snap.risk.varEur)}</b>`,
    limits: `Méthode historique, horizon un jour, seuil 95 %, fenêtre de ${WINDOW} séances. Perte écrite en montant positif. La VaR ne dit pas jusqu'où la perte peut aller au-delà du seuil. Elle ne regarde que les mauvais jours : elle peut donc bouger un peu autrement que la volatilité.`,
    link: R.risk, linkLabel: "Introduction à la gestion du risque", go: "risque", goLabel: "Voir qui porte ce risque"
  }),
  periode: c => {
    const a = period(c), mine = a.end / a.start - 1, bench = a.bench / a.start - 1;
    return {
      title: "Ta performance et celle de l'indice", say: `Du ${date(c.m.days[a.from])} au ${date(c.m.days[c.t])}, tu as fait ${signedPct(mine, 2)} et ton indice ${signedPct(bench, 2)}. La même somme placée dans l'indice vaudrait ${eur(a.bench)} ; ton portefeuille vaut ${eur(a.end)}.`,
      tex: ["R = \\frac{V_T}{V_0} - 1", "\\text{Écart} = V_T - V_0\\,(1 + R_b)"],
      calc: `Toi : ${eur(a.end, 2)} / ${eur(a.start, 2)} − 1 = ${signedPct(mine, 2)}<br>Écart : ${eur(a.end, 2)} − ${eur(a.bench, 2)} = <b>${signedEur(a.end - a.bench, 2)}</b>`,
      limits: "L'indice est rééquilibré chaque jour, sans frais ni liquidités : aucun fonds réel ne fait exactement cela.", link: R.twr, linkLabel: "TWR, MWR et indices"
    };
  },
  baisse: c => ({
    title: "Pire baisse (maximum drawdown)", say: "C'est la plus forte chute entre un sommet et le creux qui le suit, sur la période affichée. Elle dit ce qu'il aurait fallu supporter sans vendre.",
    tex: "MDD = \\min_t \\left(\\frac{V_t}{\\max_{s \\le t} V_s} - 1\\right)", calc: "Valeurs de clôture, jour par jour. La courbe « Baisses » montre chaque chute et le temps mis pour la rattraper.",
    limits: "Une période sans crise donne une pire baisse trop rassurante.", link: R.risk, linkLabel: "Introduction à la gestion du risque", go: "calculs/drawdown", goLabel: "Faire le calcul"
  }),
  devises: c => {
    const a = period(c), out = c.snap.foreign, had = c.now.positions.some(p => BY_ID[p.id].ccy !== "EUR") || Object.keys(a.lines).some(id => BY_ID[id].ccy !== "EUR");
    return {
      title: "Effet du change", say: !had ? "Tu n'as pas détenu de titre hors euro sur cette période." : Math.abs(a.currency) < 0.5 ? "L'effet du change est presque nul sur cette période." : `Les variations des devises t'ont ${a.currency > 0 ? "rapporté" : "coûté"} ${eur(Math.abs(a.currency))} sur tes titres hors euro. Ils pèsent ${pct(out)} du portefeuille aujourd'hui.`,
      tex: "r_{EUR} = (1 + r_{local})(1 + r_{FX}) - 1", calc: `Somme, jour par jour, de la part du gain en euros due à la devise : <b>${signedEur(a.currency)}</b>`,
      limits: "Ce montant est déjà compris dans le choix des titres et, pour l'or, dans l'effet de son poids : ne l'ajoute pas à l'écart total. L'indice porte lui aussi un risque de change. Le fonds Actions monde, coté en euros, n'est pas décomposé ici.", link: R.beta, linkLabel: "Rendement et risque d'un portefeuille (II)"
    };
  },
  cause: (c, key) => {
    const a = period(c), eq = c.profile.equityShare, x = causes(a, eq).find(z => z.key === key), cls = key.split("-")[1];
    const amount = `<b>${signedEur(x.value)}</b>, soit ${points(x.value / a.start, 2)}`;
    if (key === "couvertures") return { title: "Couvertures", say: `Tes couvertures t'ont ${x.value > 0 ? "rapporté" : "coûté"} ${eur(Math.abs(x.value))} sur la période, face à un indice qui n'en a pas.`, calc: amount, limits: "Gain des contrats à terme, du change à terme et des puts, moins ce que la prime des puts aurait rapporté dans l'indice. Les frais sont comptés à part, dans « Frais d'ordres ». Une couverture qui perd n'est pas forcément une erreur : elle a pu servir d'assurance.", link: R.risk, linkLabel: "Introduction à la gestion du risque", go: "risque/couverture", goLabel: "Gérer mes couvertures" };
    if (key === "frais") return { title: "Frais d'ordres", say: `Passer tes ordres t'a coûté ${eur(-x.value)} sur la période, face à un indice qui ne paie rien.`, calc: amount, limits: "Commission, change et demi-écart achat-vente, ajustés de l'évolution de l'indice depuis chaque ordre.", link: R.plan, linkLabel: "Planifier et construire un portefeuille" };
    if (key.startsWith("choix")) {
      const lines = Object.entries(a.lines).filter(([id]) => BY_ID[id].cls === cls).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]));
      return {
        title: x.label, say: `Tes choix ${cls === "actions" ? "d'actions" : "d'obligations"} t'ont ${x.value > 0 ? "rapporté" : "coûté"} ${eur(Math.abs(x.value))} par rapport à ${cls === "actions" ? "l'indice d'actions du monde" : "l'indice d'obligations en euros"}.`,
        tex: "\\text{Choix} = \\sum_i w_i\\,(r_i - r_{\\text{classe}})",
        calc: `${lines.map(([id, v]) => `<button type="button" class="ge-link" data-go="titre/${id}">${esc(BY_ID[id].name)}</button> : ${signedEur(v)}`).join("<br>")}<br>Total : ${amount}`,
        limits: ATTRIB, link: R.beta, linkLabel: "Rendement et risque d'un portefeuille (II)"
      };
    }
    const base = { actions: eq, obligations: 1 - eq }[cls] || 0, name = { actions: "actions", obligations: "obligations", or: "or", liquidites: "liquidités" }[cls];
    return {
      title: x.label, say: `En moyenne, tu avais ${pct(a.weights[cls])} de ton portefeuille en ${name}, contre ${pct(base)} dans l'indice. Ces écarts de poids, jour après jour, t'ont ${x.value > 0 ? "rapporté" : "coûté"} ${eur(Math.abs(x.value))}.`,
      tex: "\\text{Répartition} = (w_k - w_{b,k})\\,(r_{b,k} - r_b)",
      calc: `Poids moyen : ${pct(a.weights[cls], 2)} − ${pct(base, 2)} = ${points(x.share, 2)}<br>Effet, jour par jour : ${amount}`,
      limits: `${ATTRIB} Le rendement utilisé est celui de l'indice de la classe : ce que tes propres titres ont fait de mieux ou de moins bien est compté dans « Choix ». Avoir plus d'une classe coûte les jours où elle fait moins bien que l'ensemble de l'indice. Les jours comptent un par un : le poids moyen ne suffit pas à prévoir le signe.`, link: R.plan, linkLabel: "Planifier et construire un portefeuille"
    };
  },
  effetLigne: (c, id) => {
    const a = period(c), v = a.lines[id], stock = BY_ID[id].cls === "actions";
    return {
      title: esc(BY_ID[id].name), say: `Cette ligne t'a fait ${v > 0 ? "gagner" : "perdre"} ${eur(Math.abs(v))} par rapport à ${stock ? "l'indice d'actions du monde" : "l'indice d'obligations en euros"}, pendant que tu la détenais.`,
      tex: "\\text{Effet} = \\sum_t w_{i,t}\\,(r_{i,t} - r_{\\text{classe},t})", calc: `Gain de la ligne sur la période : <b>${signedEur(lineGain(c, id))}</b><br>Effet face à l'indice : <b>${signedEur(v)}</b>, soit ${points(v / a.start, 2)}`,
      limits: `L'effet n'est pas le gain : une action qui monte moins que l'indice d'actions a un effet négatif. ${ATTRIB}`, link: R.beta, linkLabel: "Rendement et risque d'un portefeuille (II)", go: `titre/${id}`, goLabel: "Voir la fiche du titre"
    };
  },
  methode: (c, key) => {
    if (key === "simulee") {
      const { level, horizon } = settings, s = settings.simulated, v = c.snap.value, ok = s && s.t === c.t && s.value === v && s.level === level && s.horizon === horizon;
      return {
        title: "VaR : simulation (Monte-Carlo)", say: `On invente 40 000 suites ${horizon === 1 ? "d'une séance" : `de ${horizon} séances`} au hasard, avec ta moyenne et ta volatilité, mais des chocs plus extrêmes que la loi normale. Puis on lit la perte au seuil.${ok ? ` Résultat : ${eur(s.var * v)} au seuil de ${pct(level, 0)}.` : ""}`,
        tex: "r_t = \\mu + \\sigma\\sqrt{\\tfrac{\\nu-2}{\\nu}}\\;T_\\nu,\\quad \\nu = 6", calc: ok ? `VaR : ${pct(s.var, 3)} × ${eur(v)} = <b>${eur(s.var * v)}</b><br>Perte moyenne au-delà (expected shortfall) : ${eur(s.es * v)}` : "Calcul en cours : rouvre cette explication dans un instant.",
        limits: `Loi de Student à 6 degrés de liberté, tirages indépendants d'un jour à l'autre, ${horizon === 1 ? "" : "rendements composés, "}graine fixe : le même portefeuille donne toujours le même chiffre. Une autre série de tirages le déplacerait, d'environ 1 à 2 % de sa valeur. Tous les titres subissent des chocs de même forme.`, link: R.risk, linkLabel: "Introduction à la gestion du risque"
      };
    }
    const { level, horizon } = settings, e = lossEstimates(c.snap.series, level, horizon)[key], v = c.snap.value, h = horizon === 1 ? "1 jour" : `${horizon} jours`, z = { 0.9: 1.282, 0.95: 1.645, 0.99: 2.326 }[level];
    const text = {
      historique: ["On classe les 504 derniers jours du pire au meilleur, avec tes poids d'aujourd'hui, et on lit la perte au seuil.", "\\text{VaR} = -Q_{1-\\alpha}(r_p)\\,\\sqrt{h}\\;V", `${horizon === 1 ? "Aucune loi supposée à un jour, mais un choc" : "Aucune loi supposée à un jour ; sur dix jours, on multiplie par √10, en négligeant le rendement moyen. Un choc"} absent des deux dernières années reste invisible.`],
      normale: ["On suppose que tes rendements suivent une loi normale, avec leur moyenne et leur volatilité des deux dernières années.", "\\text{VaR} = (z_\\alpha\\,\\sigma\\,\\sqrt{h} - \\mu\\,h)\\,V", "Les vrais marchés ont des queues plus épaisses : au seuil de 99 %, la loi normale sous-estime souvent la perte."],
      recente: ["Même loi normale, mais les jours récents comptent plus : le poids d'un jour baisse de 6 % à chaque séance.", "\\sigma_t^2 = 0{,}94\\,\\sigma_{t-1}^2 + 0{,}06\\,r_t^2", "Réagit vite quand le marché s'agite, mais oublie vite aussi. Le rendement moyen est pris égal à zéro."]
    }[key];
    return {
      title: `VaR : ${METHODS[key].toLowerCase()}`, say: `${text[0]} Résultat : ${eur(e.var * v)} au seuil de ${pct(level, 0)}, sur ${h}.`, tex: text[1],
      calc: `${key === "recente" ? `Volatilité récente : ${pct(e.vol, 2)} par an<br>` : ""}${key === "historique" ? "" : `z = ${num(z, 3)}<br>`}VaR : ${pct(e.var, 3)} × ${eur(v)} = <b>${eur(e.var * v)}</b><br>Perte moyenne au-delà (expected shortfall) : ${eur(e.es * v)}`,
      limits: `${text[2]}${horizon > 1 ? " Le passage à 10 jours par la racine du temps suppose des rendements indépendants et une volatilité constante : c'est une approximation." : ""}`, link: R.risk, linkLabel: "Introduction à la gestion du risque"
    };
  },
  calmar: c => {
    const x = ratios(c.m, c.t, c.pf, c.now.values, c.profile.equityShare), a = x.mine;
    return { title: "Ratio de Calmar", say: a.calmar === null ? "Tu n'as connu aucune baisse sur cette période : le ratio n'a pas de sens." : `Ton rendement annuel vaut ${num(a.calmar)} fois ta pire baisse. Celui de l'indice : ${x.bench.calmar === null ? "–" : num(x.bench.calmar)}.`, tex: "\\text{Calmar} = \\frac{R_{an}}{MDD}", calc: `${signedPct(a.annual, 2)} / ${pct(a.mdd, 2)} = <b>${a.calmar === null ? "–" : num(a.calmar)}</b>`, limits: `Sur ${x.n} séances. À l'origine, ce ratio se calcule sur trois ans : sur un an, il bouge beaucoup.`, link: R.risk, linkLabel: "Introduction à la gestion du risque", go: "calculs/drawdown", goLabel: "Calculer une perte maximale" };
  },
  kupiec: c => {
    const k = kupiec(c.m, c.t, c.snap, settings.level), p = 1 - settings.level;
    return { title: "Test de Kupiec (backtesting)", say: `La VaR ${pct(settings.level, 0)} a été dépassée ${k.x} fois en ${k.n} jours, pour ${num(k.expected, 1)} attendus. ${k.ok ? "Un tel écart peut venir du hasard : on ne rejette pas la méthode, sans prouver qu'elle est bonne." : "Un tel écart est rare si la méthode est bonne : on la rejette."}`, tex: ["LR = -2\\ln\\frac{(1-p)^{n-x}p^x}{(1-\\hat p)^{n-x}\\hat p^x}", "\\hat p = \\frac{x}{n}"], calc: `n = ${k.n}, x = ${k.x}, p = ${pct(p, 0)}, p̂ = ${pct(k.x / k.n, 2)}<br>LR = <b>${num(k.lr, 2)}</b>, à comparer à 3,84`, limits: "3,84 est le quantile à 95 % d'une loi du khi-deux à un degré de liberté. Avec 252 jours, le test repère mal les petites erreurs, surtout au seuil de 99 %. Il compte les dépassements, sans regarder s'ils arrivent en série. Poids d'aujourd'hui, sans les couvertures, VaR historique à un jour.", link: R.risk, linkLabel: "Introduction à la gestion du risque" };
  },
  concentration: c => {
    const k = concentration(c.snap);
    return { title: "Concentration", say: `Tes ${c.snap.items.length} lignes diversifient comme ${num(k.effective, 1)} lignes de même poids. Les cinq premières pèsent ${pct(k.top5)} du portefeuille.`, tex: "N_{eq} = \\frac{1}{\\sum_i w_i^2}", calc: `Poids recalculés sur la partie investie.<br>Somme des carrés (indice de Herfindahl) : ${num(1 / k.effective, 4)}<br><b>1 / ${num(1 / k.effective, 4)} = ${num(k.effective, 1)}</b>`, limits: "Un fonds compte ici pour une seule ligne alors qu'il contient de nombreux titres. La mesure ignore aussi les corrélations.", link: R.cor, linkLabel: "Rendement et risque d'un portefeuille (I)" };
  },
  liquidite: c => {
    const list = exitCost(c), total = list.reduce((s, x) => s + x.cost, 0);
    return { title: "Coût de sortie (liquidité)", say: `Tout vendre aujourd'hui te coûterait ${eur(total)} : commission, change et demi-écart achat-vente.`, tex: "\\text{Coût} = \\sum_i V_i\\,(\\text{commission} + \\text{change} + \\tfrac12\\text{écart})", calc: `${list.slice(0, 6).map(x => `${esc(BY_ID[x.id].name)} : ${eur(x.cost, 2)}, soit ${pct(x.cost / x.value, 2)}`).join("<br>")}${list.length > 6 ? "<br>…" : ""}<br><b>Total : ${eur(total, 2)}</b>`, limits: "En temps normal. Pendant une crise, l'écart entre acheteurs et vendeurs s'élargit, et le simulateur ne le montre pas. Tes montants sont petits : un gros fonds ferait en plus bouger les cours.", link: R.plan, linkLabel: "Planifier et construire un portefeuille" };
  },
  facteur: (c, key) => {
    const f = factorExposures(c.m, c.t, c.snap.series), x = FACTORS[key], v = f.beta[key] * x.unit;
    return { title: "Sensibilité à un facteur", say: `Si ${x.label} et que les trois autres facteurs ne bougent pas, ton portefeuille ${v < 0 ? "perd" : "gagne"} environ ${eur(Math.abs(v * c.snap.value))}.`, tex: "r_p = a + b_1 F_1 + b_2 F_2 + b_3 F_3 + b_4 F_4 + e", calc: `Sensibilité mesurée : ${num(f.beta[key], 3)}<br>Mouvement : ${key === "taux" ? "0,10 point" : "1 %"}<br>Effet : ${signedPct(v, 3)} × ${eur(c.snap.value)} = <b>${signedEur(v * c.snap.value)}</b><br>Part de la variance expliquée par les quatre facteurs (R²) : ${pct(f.r2, 0)}`, limits: `${BASE} Régression multiple. L'indice d'actions du monde, en euros, contient déjà beaucoup de titres en dollars : l'effet du dollar mesuré ici est ce qui reste une fois cet indice fixé, d'où un signe parfois surprenant.${key === "taux" ? " Le tableau de bord, lui, part de la duration de tes obligations : les deux chiffres diffèrent un peu." : ""}`, link: R.beta, linkLabel: "Rendement et risque d'un portefeuille (II)" };
  },
  scenario: c => {
    const r = applyScenario(c.m, c.t, c.snap, current, c.profile.equityShare), s = k => r.lines.filter(l => BY_ID[l.id].cls === k).reduce((a, l) => a + l.pnl, 0);
    return { title: "Effet du scénario", say: `${current.key ? `Dans le scénario « ${SCENARIOS[current.key].name} »` : "Dans ton scénario"}, ta valeur changerait de ${signedEur(r.total)}, en un seul choc.`, calc: `Actions : ${signedEur(s("actions"))}<br>Obligations : ${signedEur(s("obligations"))}<br>Or : ${signedEur(s("or"))}${c.snap.hedges.length ? `<br>Couvertures : ${signedEur(r.hedges)}` : ""}<br><b>Total : ${signedEur(r.total)}</b>, soit ${signedPct(r.rate, 2)}`, limits: "Chaque titre réagit selon son bêta, sa duration, son spread et sa devise. Dans un vrai krach, les bêtas changent et certains titres tombent bien plus que d'autres. Les liquidités ne bougent pas.", link: R.risk, linkLabel: "Introduction à la gestion du risque" };
  },
  krach: c => {
    const r = applyScenario(c.m, c.t, c.snap, SCENARIOS.krach, c.profile.equityShare), s = SCENARIOS.krach;
    return { title: "Effet d'un krach", say: `Aujourd'hui, avant cet essai, un krach te ferait ${r.total < 0 ? "perdre" : "gagner"} ${eur(Math.abs(r.total))}. La colonne Après montre l'effet avec la couverture.`, calc: `Actions du monde ${signedPct(s.equity, 0)}, taux ${points(s.rates, 1)}, spreads ${points(s.spread, 1)}, devises ${signedPct(s.fx, 0)}, or ${signedPct(s.gold, 0)}`, limits: "Scénario inventé pour l'exercice. Contrairement à la VaR, qui regarde les mauvais jours ordinaires, il montre un choc extrême : c'est là qu'un put est utile.", link: R.risk, linkLabel: "Introduction à la gestion du risque", go: "risque/scenarios/krach", goLabel: "Ouvrir ce scénario" };
  },
  varTendue: c => {
    const a = stressedVar(c.m, c.t, c.snap, 0), b = stressedVar(c.m, c.t, c.snap, current.corr);
    return { title: "VaR avec des corrélations tendues", say: `En crise, les actions tombent souvent ensemble. Si chaque corrélation faisait ${pct(current.corr, 0)} du chemin vers 1, ta VaR passerait de ${eur(a * c.snap.value)} à ${eur(b * c.snap.value)}.`, tex: ["\\rho'_{ij} = \\rho_{ij} + c\\,(1 - \\rho_{ij})", "\\text{VaR} = \\left(1{,}645\\;\\sqrt{w^\\top \\Sigma'\\, w} - \\mu\\right)V"], calc: `${pct(b, 3)} × ${eur(c.snap.value)} = <b>${eur(b * c.snap.value)}</b>`, limits: "Seuil 95 %, un jour, loi normale : le point de départ diffère de la VaR historique du tableau de bord. La formule rapproche toutes les corrélations de 1, même celles des obligations d'État, qui servent souvent de refuge : c'est sévère pour tes titres, mais tes couvertures y paraissent aussi plus efficaces. À corrélations inchangées, un léger écart avec la ligne « Loi normale » vient des puts, assimilés ici à une position sur l'indice. Les volatilités restent celles des 504 dernières séances, alors qu'elles monteraient aussi en crise.", link: R.cor, linkLabel: "Rendement et risque d'un portefeuille (I)" };
  },
  choc: (c, id) => {
    if (id === "couvertures") { const eqy = (1 + current.equity) * (1 + foreignShare(c.m, c.t) * current.fx) - 1; return { title: "Tes couvertures dans ce scénario", say: "Elles sont réévaluées avec le même choc.", calc: `${c.snap.hedges.map(h => `${esc(hedgeName(c.m, h))} : ${signedEur(hedgeShock(c.m, h, c.t, { equity: eqy, fx: current.fx }))}`).join("<br>")}`, limits: "La volatilité utilisée pour le put reste celle d'aujourd'hui. Dans un vrai krach, elle monterait et le put vaudrait davantage.", link: R.risk, linkLabel: "Introduction à la gestion du risque", go: "risque/couverture", goLabel: "Gérer mes couvertures" }; }
    const l = c.snap.items.find(x => x.id === id), i = BY_ID[id], rate = lineShock(c.m, c.t, id, current), fx = i.ccy === "EUR" ? 0 : current.fx;
    const how = i.cls === "or" ? `Choc sur l'or, déjà en euros : ${signedPct(current.gold)}` : i.cls === "obligations" ? `Duration : ${num(c.m.duration[id][c.t], 1)}, convexité : ${num(c.m.convexity[id][c.t], 0)}<br>Taux : ${points(current.rates, 1)}, spreads : ${points(current.spread, 1)}, × ${num(spreadBeta(id), 2)} pour cet émetteur (k)` : id === "FMON" ? `Actions du monde : ${signedPct(current.equity)}<br>Part cotée hors euro (h) : ${pct(foreignShare(c.m, c.t), 0)}` : `Bêta face aux actions du monde : ${num(localBeta(c.m, c.t, id))} × ${signedPct(current.equity)}`;
    return { title: esc(i.name), say: `Dans ce scénario, cette ligne ferait ${signedPct(rate)}, soit ${signedEur(rate * l.value)}.`, tex: i.cls === "or" ? null : i.cls === "obligations" ? "r \\approx -D\\,\\Delta y + \\tfrac12 C\\,\\Delta y^2 - D\\,k\\,\\Delta s" : id === "FMON" ? "r = (1 + r_m)(1 + h\\, r_{FX}) - 1" : "r = (1 + \\beta\\, r_m)(1 + r_{FX}) - 1", calc: `${how}${(fx && i.cls !== "or") || id === "FMON" ? `<br>Devise : ${signedPct(current.fx)}` : ""}<br>${eur(l.value)} × ${signedPct(rate, 2)} = <b>${signedEur(rate * l.value)}</b>`, limits: `${i.cls === "obligations" ? "k = spread de l'émetteur divisé par 1,2 % ; pour un fonds, moyenne pondérée des k de ses obligations. Il vaut 0 pour un État sans spread et dépasse 1 pour un émetteur fragile. " : i.cls === "actions" && id !== "FMON" ? "Bêta mesuré sur 504 séances, en devise locale. " : ""}Un scénario n'est pas une prévision : il montre où tu es fragile.`, link: { obligations: R.dur, or: R.risk }[i.cls] || R.beta, linkLabel: { obligations: "Convexité et duration d'un portefeuille", or: "Introduction à la gestion du risque" }[i.cls] || "Bêta et CAPM", go: `titre/${id}`, goLabel: "Voir la fiche du titre" };
  },
  frontiere: c => {
    const r = result.t === c.t && result.mine;
    return { title: "Frontière efficiente (efficient frontier)", say: "Aucun mélange de tes titres, avec tes contraintes, ne fait mieux que cette courbe : plus de rendement attendu à risque égal, ou moins de risque à rendement égal. Si ton point est en dessous, tu prends un risque qui n'est pas payé, selon ces hypothèses.", tex: "\\min_w \\tfrac12 w^\\top\\Sigma w - \\lambda\\,\\mu^\\top w", calc: r ? `Toi : volatilité ${pct(result.mine.x, 2)}, rendement attendu ${pct(result.mine.y, 2)}<br>${RECIPES[result.recipe].name} : ${pct(result.goal.x, 2)} et ${pct(result.goal.y, 2)}` : "", limits: "Covariances des 504 dernières séances. Poids positifs, somme fixe, plafond par titre et part d'actions selon tes réglages. Frais d'arbitrage non comptés. Un point peut dépasser la courbe s'il ne respecte pas ces contraintes : le tien si une de tes lignes est trop grosse, ou ceux de la parité et de l'équipondéré.", link: R.cor, linkLabel: "Rendement et risque d'un portefeuille (I)" };
  },
  attendus: () => ({ title: "D'où viennent les rendements attendus", say: "Personne ne les connaît. « Ceux du marché » supposent que chaque titre est payé selon son risque : plus son bêta est élevé, plus on en attend. « Les deux ans passés » prolongent simplement les cours récents, ce qui est tentant mais trompeur.", tex: "E(R_i) = r_f + \\beta_i \\times \\text{prime}", calc: result.ids ? result.ids.slice(0, 6).map((id, i) => `${esc(BY_ID[id].name)} : ${pct(result.rf + result.pi[i])} selon le marché`).join("<br>") : "", limits: "Bêta mesuré contre ton indice, sur 504 séances ; la prime est ton hypothèse. Un gagnant des deux dernières années n'a aucune raison de le rester : les poids tirés du passé sont souvent les plus fragiles.", link: R.beta, linkLabel: "Bêta et CAPM" }),
  recette: () => {
    const r = result, k = r.recipe || "sharpe", x = {
      sharpe: ["On cherche sur la frontière le point qui donne le plus de rendement attendu, au-dessus du taux sans risque, par point de volatilité.", "\\max_w \\frac{(\\mu - r_f)^\\top w}{\\sqrt{w^\\top\\Sigma w}}", "Avec les rendements du marché, la réponse ressemble beaucoup à ton indice : c'est logique, puisqu'on suppose que le marché a déjà bien réparti le risque."],
      variance: ["On cherche le mélange le moins volatil qui respecte tes contraintes. Aucun rendement attendu n'entre dans le choix ; celui qui s'affiche est calculé après coup.", "\\min_w \\sqrt{w^\\top\\Sigma w}", "Il charge les titres calmes, souvent les obligations courtes. Peu de risque, donc peu de rendement à attendre."],
      parite: ["On règle les poids pour que chaque ligne porte la même part du risque.", "w_i\\,(\\Sigma w)_i = w_j\\,(\\Sigma w)_j", "Les actions, plus risquées, reçoivent moins ; les obligations, davantage. Les réglages de plafond et de mandat ne s'appliquent pas."],
      egal: ["On met le même poids partout.", "w_i = \\frac{W}{n}", "Aucune estimation, donc aucune erreur d'estimation. Les réglages de plafond et de mandat ne s'appliquent pas."],
      bl: ["On part des rendements du marché, puis on les déplace vers tes vues, d'autant plus que tu es sûr. Un titre lié à celui de ta vue bouge aussi.", "\\mu_e = \\pi + \\tau\\Sigma P^\\top(P\\tau\\Sigma P^\\top + \\Omega)^{-1}(q - P\\pi)", "Dans la formule, π, q et μ sont comptés au-dessus du taux sans risque ; les chiffres ci-dessus l'incluent. τ = 0,05. L'incertitude d'une vue vaut τσ²(1 − c)/c : 25 % de confiance si tu es peu sûr, 50 % si tu es assez sûr, 80 % si tu es très sûr. Seule, une vue à 50 % déplace le titre de la moitié du chemin."]
    }[k];
    return { title: RECIPES[k].name, say: x[0], tex: x[1], calc: k === "bl" && r.views?.length ? r.views.map(v => { const i = r.ids.indexOf(v.id); return `${esc(BY_ID[v.id].name)} : marché ${pct(r.rf + r.pi[i])}, ta vue ${pct(v.value)}, retenu <b>${pct(r.rf + r.mu[i])}</b>`; }).join("<br>") : r.goal ? `Volatilité : ${pct(r.goal.x, 2)}<br>Rendement attendu : ${pct(r.goal.y, 2)}<br>Taux sans risque : ${pct(r.rf, 2)}<br>Sharpe attendu : <b>${num((r.goal.y - r.rf) / r.goal.x)}</b>` : "", limits: x[2], link: R.plan, linkLabel: "Planifier et construire un portefeuille" };
  },
  diversification: c => {
    const d = diversification(c.m, c.t, c.snap);
    return {
      title: "Diversification", say: `${c.snap.hedges.length ? "Sans compter tes couvertures. " : ""}Prises séparément, tes lignes ont une volatilité moyenne, pondérée par leur poids, de ${pct(d.alone)}. Ensemble, elle ${d.alone - d.vol < 5e-4 ? "ne baisse pas : une seule ligne ne se compense avec aucune autre" : `tombe à ${pct(d.vol)}, parce qu'elles ne bougent pas toutes en même temps`}.`,
      tex: "\\text{Gain} = \\sum_i w_i\\,\\sigma_i - \\sigma_p", calc: `Moyenne pondérée : ${pct(d.alone, 2)}<br>Portefeuille : ${pct(d.vol, 2)}<br><b>Gain : ${num(100 * (d.alone - d.vol), 2)} point${Math.abs(d.alone - d.vol) >= 0.02 ? "s" : ""}</b><br>Ratio de diversification : ${num(d.ratio)}`,
      limits: `${BASE} Les liquidités comptent pour une volatilité nulle. En crise, les corrélations montent souvent et ce gain fond.`, link: R.cor, linkLabel: "Rendement et risque d'un portefeuille (I)", go: "calculs/deux-actifs", goLabel: "Essayer avec deux actifs"
    };
  },
  beta: c => {
    const b = benchmarkReturns(c.m, c.profile.equityShare, c.t - WINDOW + 1, c.t);
    return {
      title: "Bêta (beta)",
      say: `Quand ton indice de référence bouge de 1 %, ton portefeuille bouge en moyenne de ${num(Math.abs(c.snap.risk.beta))} %, ${c.snap.risk.beta < 0 ? "en sens inverse" : "dans le même sens"}.`,
      tex: "\\beta = \\frac{\\operatorname{cov}(r_p, r_b)}{\\operatorname{var}(r_b)}",
      calc: `Covariance : ${num(covariance(c.snap.series, b) * 1e4, 4)} (en %²)<br>Variance de l'indice : ${num(variance(b) * 1e4, 4)} (en %²)<br><b>Bêta : ${num(c.snap.risk.beta)}</b>`,
      limits: `${BASE} Ce bêta se mesure contre ton indice mixte, pas contre un marché d'actions pur.`, link: R.beta, linkLabel: "Bêta et CAPM"
    };
  },
  te: c => ({
    title: "Écart de suivi (tracking error)",
    say: `Sur un an, ton rendement s'écarte typiquement de ${num(100 * c.snap.risk.te, 1)} points de celui de l'indice. Proche de zéro, tu évolues presque comme lui.`,
    tex: "TE = \\sqrt{252}\\; s(r_p - r_b)",
    calc: `Écart-type quotidien de l'écart : ${pct(c.snap.risk.te / Math.sqrt(252), 3)}<br>× √252 = <b>${pct(c.snap.risk.te, 2)}</b> par an`,
    limits: `${BASE} Il mesure la taille des écarts, pas s'ils sont bons ou mauvais.`, link: R.beta, linkLabel: "Rendement et risque d'un portefeuille (II)"
  }),
  duration: c => ({
    title: "Hausse des taux : duration et DV01",
    say: c.snap.duration === null ? "Tu ne détiens aucune obligation : une hausse des taux ne te touche pas directement." : `Si tous les taux montent de 0,01 point, tes obligations perdent environ ${eur(c.snap.dv01, 1)}. Si tous les taux montent de 1 point, elles perdent environ <b>${eur(-rateImpact(c.snap, 0.01))}</b>.`,
    tex: ["D = -\\frac{1}{P}\\frac{\\partial P}{\\partial y}", "\\text{DV01} = D \\times P \\times 0{,}0001", "\\Delta P \\approx -D\\,P\\,\\Delta y + \\tfrac12\\,C\\,P\\,(\\Delta y)^2"],
    calc: c.snap.duration === null ? "Aucune obligation en portefeuille." : `${c.snap.items.filter(l => c.m.duration[l.id]).map(l => `${esc(BY_ID[l.id].name)} : ${num(c.m.duration[l.id][c.t], 1)} × ${eur(l.value)}`).join("<br>")}<br>Moyenne pondérée : <b>${num(c.snap.duration, 2)}</b><br>DV01 : ${num(c.snap.duration, 2)} × ${eur(c.snap.bondValue)} × 0,0001 = <b>${eur(c.snap.dv01, 2)}</b> (perte pour +0,01 point)<br>Pour +1 point : ${signedEur(-c.snap.dollarDuration * 0.01)} de duration, ${signedEur(0.5 * c.snap.dollarConvexity * 1e-4)} de convexité = <b>${signedEur(rateImpact(c.snap, 0.01))}</b>`,
    limits: "Déplacement parallèle de toutes les courbes, spreads inchangés, le jour même. L'effet sur tes actions n'est pas compté. Il s'agit de la duration modifiée, pas de celle de Macaulay.",
    link: R.dur, linkLabel: "Convexité et duration d'un portefeuille"
  }),
  mandat: c => ({
    title: "Mandat (investment policy statement)",
    say: c.broken.length ? `${c.broken.length} limite${c.broken.length > 1 ? "s sont dépassées" : " est dépassée"} : ${c.broken.map(ruleText).join(" ; ")}.` : "Toutes les limites de ton profil sont respectées.",
    calc: `<table class="ge-table ge-ba"><thead><tr><th>Règle</th><th>Toi</th><th>Limite</th><th></th></tr></thead><tbody>${c.rules.map(r => `<tr><td>${esc(r.label)}${r.line && r.value ? `<span class="ge-small">${esc(BY_ID[r.line].name)}</span>` : ""}</td><td>${pct(r.value)}</td><td>${r.kind === "max" ? "≤" : "≥"} ${pct(r.limit, 0)}</td><td class="${r.ok ? "ge-up" : "ge-down"}">${r.ok ? "✓ oui" : "✕ non"}</td></tr>`).join("")}</tbody></table>`,
    go: "mandat", goLabel: "Ouvrir mon mandat",
    limits: "La limite par ligne vise les actions et les obligations d'entreprise. Les fonds, déjà diversifiés, et les États en sont exclus. « Hors euro » regarde la devise de cotation : le fonds Actions monde, coté en euros, n'y entre pas, même s'il porte un risque de change. Deux titres d'un même émetteur comptent séparément.", link: R.plan, linkLabel: "Planifier et construire un portefeuille"
  }),
  frais: c => ({
    title: "Frais des ordres",
    say: `Depuis le départ, tes ordres t'ont coûté ${eur(c.now.fees)}, soit ${pct(c.now.fees / c.pf.capital, 2)} du capital.`,
    tex: ["\\text{Coût} = \\text{commission} + \\text{change}", "{} + \\tfrac12\\,\\text{écart achat-vente}"],
    calc: "Commission : 0,10 % du montant<br>Change, hors euro : 0,10 %<br>Demi-écart : de 0,02 % (États) à 0,40 % (haut rendement)",
    limits: "Un gros ordre réel ferait aussi bouger le cours contre toi. Le simulateur l'ignore.", link: R.plan, linkLabel: "Planifier et construire un portefeuille"
  }),
  latent: (c, id) => {
    const items = id ? c.snap.items.filter(l => l.id === id) : c.snap.items;
    const cost = items.reduce((s, l) => s + l.cost, 0), value = items.reduce((s, l) => s + l.value, 0);
    const l = items[0];
    return {
      title: "Plus ou moins-value latente", say: `${id ? esc(BY_ID[id].name) : "L'ensemble de tes lignes"} vaut ${signedEur(value - cost)} par rapport à ce que tu as payé. Ce gain n'est acquis qu'à la vente.`,
      tex: ["\\text{Latente} = q \\times (P - \\text{PRU})", "\\text{PRU} = \\frac{\\text{achats, frais compris}}{\\text{quantité}}"],
      calc: id ? `PRU : ${eur(l.cost / l.qty, 2)}<br>Cours : ${eur(l.value / l.qty, 2)}<br>${num(l.qty, 0)} × (${eur(l.value / l.qty, 2)} − ${eur(l.cost / l.qty, 2)}) = <b>${signedEur(value - cost)}</b>` : `Valeur : ${eur(value)}<br>Coût d'achat : ${eur(cost)}<br><b>${signedEur(value - cost)}</b>`,
      limits: "Prix de revient moyen pondéré, en euros : le change est donc compris. Les coupons reçus sont comptés à part. Pour une obligation, les prix incluent le coupon couru.", link: R.twr, linkLabel: "Mesurer la performance"
    };
  },
  realise: c => ({
    title: "Plus ou moins-value réalisée", say: `Tes ventes et remboursements t'ont ${c.now.realized < 0 ? "coûté" : "rapporté"} ${eur(Math.abs(c.now.realized))} par rapport au prix de revient.`,
    tex: "\\text{Réalisée} = \\text{produit net de la vente} - q \\times \\text{PRU}",
    calc: c.now.fills.filter(f => f.side === "vente" || f.side === "remboursement").slice(-8).map(f => `${shortDate(c.m.days[f.t])} ${esc(BY_ID[f.id].name)} : ${signedEur(f.realized)}`).join("<br>") || "Aucune vente pour l'instant.",
    limits: "Avant impôts. Les huit dernières opérations sont listées.", link: R.twr, linkLabel: "Mesurer la performance"
  }),
  revenus: c => ({
    title: "Coupons et intérêts", say: `Tu as encaissé ${eur(c.now.coupons)} de coupons et ${eur(c.now.interest)} d'intérêts sur tes liquidités.`,
    tex: "I_t = L_{t-1} \\times \\frac{r_{f,t-1}}{252}",
    calc: `Taux sans risque simulé aujourd'hui : ${pct(c.m.riskFree[c.t], 2)}`,
    limits: "Pour les actions et les fonds, les revenus sont supposés réinvestis dans le cours : ils n'apparaissent pas ici. L'or n'en verse pas.", link: "t07-fi/r51", linkLabel: "Caractéristiques des obligations"
  }),
  partRisque: (c, id) => {
    const l = c.snap.items.find(x => x.id === id);
    return {
      title: "Part du risque", say: `${esc(BY_ID[id].name)} pèse ${pct(l.weight)} de ton portefeuille et porte ${pct(l.riskShare)} de son risque.`,
      tex: ["RC_i = \\frac{w_i \\, \\operatorname{cov}(r_i, r_p)}{\\sigma_p^2}", "\\sum_i RC_i = 1"],
      calc: `Poids : ${pct(l.weight, 2)}<br>Bêta du titre contre TON portefeuille : ${num(l.riskShare / l.weight)}<br>${pct(l.weight, 2)} × ${num(l.riskShare / l.weight)} = <b>${pct(l.riskShare)}</b>`,
      limits: `${BASE} Une part négative signale un titre qui amortit les chocs.`, link: R.cor, linkLabel: "Rendement et risque d'un portefeuille (I)"
    };
  },
  correlation: (c, id) => {
    const s = instrumentStats(c.m, c.t, id, c.snap.series, c.profile.equityShare);
    return {
      title: "Corrélation avec ton portefeuille", say: s.correlation === null ? "Ton portefeuille ne contient que des liquidités : la corrélation n'a pas de sens." : `La corrélation vaut ${num(s.correlation)}. ${s.correlation > 0.7 ? "Ce titre bouge presque comme toi : il diversifie peu." : s.correlation > 0.3 ? "Ce titre bouge en partie comme toi : il diversifie un peu." : "Ce titre suit son propre chemin : il diversifie bien."}`,
      tex: "\\rho = \\frac{\\operatorname{cov}(r_i, r_p)}{\\sigma_i \\, \\sigma_p}", calc: s.correlation === null ? "–" : `<b>${num(s.correlation, 3)}</b> sur ${WINDOW} séances`,
      limits: "Les corrélations montent pendant les crises, justement quand la diversification servirait le plus.", link: R.cor, linkLabel: "Rendement et risque d'un portefeuille (I)"
    };
  },
  rendement: (c, id) => {
    const ins = BY_ID[id];
    const y = yieldToMaturity({ coupon: ins.coupon, maturity: ins.maturity, now: c.m.days[c.t], price: c.m.price[id][c.t] });
    return {
      title: "Rendement à l'échéance (yield to maturity)", say: `En gardant ce titre jusqu'au ${date(ins.maturity)}, tu gagnerais ${pct(y, 2)} par an si l'émetteur paie tout et si tu réinvestis les coupons à ce taux.`,
      tex: "P = \\sum_k \\frac{CF_k}{(1+y)^{\\tau_k}}", calc: `Cours, coupon couru inclus : ${num(c.m.price[id][c.t])} pour 100 de nominal<br>Coupon annuel : ${pct(ins.coupon, 2)}<br><b>y = ${pct(y, 2)}</b>`,
      limits: "Composition annuelle, durées en jours réels / 365,25. Le simulateur ne prévoit aucun défaut : le spread bouge, mais l'émetteur rembourse toujours.", link: R.ytm, linkLabel: "Prix et rendement"
    };
  }
};

export const hasExplanation = key => key in ENTRIES;

export function explanationHtml(ctx, key, arg, cfaBase) {
  const noRisk = !ctx.snap.risk && ["volatilite", "var", "beta", "te"].includes(key);
  const e = noRisk ? { title: "Historique insuffisant", say: "Il faut deux ans de cours pour estimer ce chiffre.", calc: "", limits: "" } : ENTRIES[key](ctx, arg);
  return {
    title: e.title,
    html: `<p style="font-size:15.5px;line-height:1.55">${e.say}</p>
      ${e.tex ? `<div><h3>La formule</h3>${[e.tex].flat().map(x => renderLatexToHtml(x)).join("")}</div>` : ""}
      ${e.calc ? `<div><h3 style="margin-bottom:6px">Avec tes chiffres</h3><div class="ge-calc">${e.calc}</div></div>` : ""}
      ${e.limits ? `<div><h3 style="margin-bottom:4px">Conventions et limites</h3><p class="fp-sm fp-muted">${e.limits}</p></div>` : ""}
      ${e.go ? `<div><button type="button" class="fp-btn fp-btn-primary" data-go="${esc(e.go)}">${esc(e.goLabel)} →</button></div>` : ""}
      ${e.link ? `<a href="${esc(cfaBase)}#synthese/${e.link}" style="font-weight:600">Lire la synthèse CFA : ${esc(e.linkLabel)} →</a>` : ""}`
  };
}
