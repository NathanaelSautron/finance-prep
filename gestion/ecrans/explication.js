/* finance-prep · gestion/ecrans/explication.js
   Volet « Pourquoi ce chiffre ? » : une phrase sur MON portefeuille, la formule, le calcul, les limites, la synthèse CFA. */

import { esc } from "../../shared/js/utils.js";
import { renderLatexToHtml } from "../../shared/js/formula-engine.js";
import { BY_ID } from "../moteur/univers.js";
import { ruleText } from "./attention.js";
import { WINDOW, instrumentStats, rateImpact } from "../moteur/risque.js";
import { benchmarkReturns, priceEur } from "../moteur/marche.js";
import { covariance, variance, stdev } from "../moteur/stats.js";
import { yieldToMaturity } from "../moteur/obligations.js";
import { eur, pct, num, signedEur, signedPct, points, date, shortDate } from "./format.js";

const BASE = `Poids actuels appliqués aux ${WINDOW} dernières séances, soit deux ans ; rendements simples quotidiens en euros ; 252 séances par an.`;
const R = { twr: "t02-quant/r03", vol: "t02-quant/r08", beta: "t10-portfolio/r88", risk: "t10-portfolio/r92", dur: "t07-fi/r62", ytm: "t07-fi/r56", plan: "t10-portfolio/r90", cor: "t10-portfolio/r87" };

/** Chaque entrée reçoit (ctx, arg) et rend { title, say, tex, calc, limits, link, linkLabel }. */
const ENTRIES = {
  valeur: c => ({
    title: "Valeur du portefeuille",
    say: `Si tu vendais tout au dernier cours, avant frais, tu aurais ${eur(c.snap.value)}.`,
    tex: "V_t = L_t + \\sum_i q_i \\, P_{i,t} \\, FX_{i,t}",
    calc: `Titres : ${eur(c.snap.value - c.snap.cash)}<br>Liquidités : ${eur(c.snap.cash)}<br><b>Total : ${eur(c.snap.value)}</b>`,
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
    link: R.twr, linkLabel: "TWR, MWR et indices"
  }),
  volatilite: c => ({
    title: "Volatilité (volatility)",
    say: `Avec tes poids actuels, ton rendement annuel s'écarte typiquement de ${pct(c.snap.risk.vol)} autour de sa moyenne. Pour l'indice, c'est ${pct(c.snap.risk.benchVol)}.`,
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
    link: R.risk, linkLabel: "Introduction à la gestion du risque"
  }),
  beta: c => {
    const b = benchmarkReturns(c.m, c.profile.equityShare, c.t - WINDOW + 1, c.t);
    return {
      title: "Bêta (beta)",
      say: `Quand ton indice de référence bouge de 1 %, ton portefeuille bouge en moyenne de ${num(c.snap.risk.beta)} % dans le même sens.`,
      tex: "\\beta = \\frac{\\operatorname{cov}(r_p, r_b)}{\\operatorname{var}(r_b)}",
      calc: `Covariance : ${num(covariance(c.snap.series, b) * 1e4, 4)} (en %²)<br>Variance de l'indice : ${num(variance(b) * 1e4, 4)} (en %²)<br><b>Bêta : ${num(c.snap.risk.beta)}</b>`,
      limits: `${BASE} Ce bêta se mesure contre ton indice mixte, pas contre un marché d'actions pur.`, link: R.beta, linkLabel: "Bêta et CAPM"
    };
  },
  te: c => ({
    title: "Écart de suivi (tracking error)",
    say: `Sur un an, ton rendement s'écarte typiquement de ${pct(c.snap.risk.te)} de celui de l'indice. Zéro voudrait dire que tu le copies.`,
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
    title: "Plus ou moins-value réalisée", say: `Tes ventes et remboursements t'ont rapporté ${signedEur(c.now.realized)} par rapport au prix de revient.`,
    tex: "\\text{Réalisée} = \\text{produit net de la vente} - q \\times \\text{PRU}",
    calc: c.now.fills.filter(f => f.side === "vente" || f.side === "remboursement").slice(-8).map(f => `${shortDate(c.m.days[f.t])} ${esc(BY_ID[f.id].name)} : ${signedEur(f.realized)}`).join("<br>") || "Aucune vente pour l'instant.",
    limits: "Avant impôts. Les huit dernières opérations sont listées.", link: R.twr, linkLabel: "Mesurer la performance"
  }),
  revenus: c => ({
    title: "Coupons et intérêts", say: `Tu as encaissé ${eur(c.now.coupons)} de coupons et ${eur(c.now.interest)} d'intérêts sur tes liquidités.`,
    tex: "I_t = L_{t-1} \\times \\frac{r_{f,t-1}}{252}",
    calc: `Taux sans risque simulé aujourd'hui : ${pct(c.m.riskFree[c.t], 2)}`,
    limits: "Pour les actions, les fonds et l'or, les dividendes sont supposés réinvestis dans le cours : ils n'apparaissent pas ici.", link: "t07-fi/r51", linkLabel: "Caractéristiques des obligations"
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
      ${e.link ? `<a href="${esc(cfaBase)}#synthese/${e.link}" style="font-weight:600">Lire la synthèse CFA : ${esc(e.linkLabel)} →</a>` : ""}`
  };
}
