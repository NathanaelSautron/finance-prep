/* ============================================================
   finance-prep · entretiens/moteur/gabarits.js
   Gabarits du calcul mental : chacun tire ses nombres et rend un exercice.

   Un gabarit : { id, theme, niveau, tol, tire(r) }.
     r      : tirage à graine { ent(a, b, pas), choix(liste) } ; jamais Math.random ici.
     tol    : null, la réponse exacte est attendue ; "libre", la tolérance choisie par
              l'utilisateur s'applique ; un nombre (0.05), tolérance minimale de l'exercice ;
              { max: 0.01 }, tolérance maximale, là où une marge large accepterait l'erreur type.
   tire(r) rend { v, u, dec, q, calcul, astuce, erreurs?, abs? }.
     v      : résultat, dans l'unité u ("%", "€", "$", "pb", "M€", "Md€", "ans", "j", "CHF", "x" ou "").
     dec    : décimales affichées dans le corrigé.
     q, calcul, astuce : fonctions de L (mise en forme française ou anglaise, voir calcul.js).
     abs    : vrai si le signe ne compte pas (« combien perd-il ? »).
     erreurs : résultats d'erreurs réelles, [valeur, L => explication].
   Conventions : pb = point de base = 0,01 % ; année de 252 jours de Bourse ; taux et cours fictifs.
   ============================================================ */

export const THEMES = [
  { id: "operations", nom: "Opérations" },
  { id: "fractions", nom: "Fractions" },
  { id: "pourcentages", nom: "Pourcentages" },
  { id: "racines", nom: "Racines et volatilité" },
  { id: "composees", nom: "Variations composées" },
  { id: "pb", nom: "Points de base" },
  { id: "dv01", nom: "Duration et DV01" },
  { id: "pnl", nom: "Gains et pertes (P&L)" },
  { id: "change", nom: "Change" },
  { id: "annualise", nom: "Rendement annualisé" },
  { id: "ordres", nom: "Ordres de grandeur" }
];

const G = [];
const g = (id, theme, niveau, tol, tire) => G.push({ id, theme, niveau, tol, tire });
const pgcd = (a, b) => (b ? pgcd(b, a % b) : a);

/* ---------- Opérations ---------- */
g("somme", "operations", 1, null, r => {
  const a = r.ent(134, 876), c = 100 * r.ent(1, 6), d = r.choix([1, 2, 3, 4]), b = c - d;
  return { v: a + b, u: "", dec: 0, q: L => `${L.n(a)} + ${L.n(b)}`,
    calcul: L => `${L.n(a)} + ${L.n(c)} = ${L.n(a + c)} ; ${L.n(a + c)} − ${d} = ${L.n(a + b)}`,
    astuce: L => L("Arrondis à la centaine, puis corrige l'écart.", "Round to the nearest hundred, then correct the difference."),
    erreurs: [[a + c + d, L => L("Tu as corrigé dans le mauvais sens : tu avais trop ajouté, il faut retirer.", "You corrected the wrong way: you added too much, so subtract.")]] };
});
g("fois25", "operations", 1, null, r => {
  const a = r.ent(12, 96, 2);
  return { v: a * 25, u: "", dec: 0, q: L => `${a} × 25`, calcul: L => `${a} × 100 = ${L.n(a * 100)} ; ${L.n(a * 100)} ÷ 4 = ${L.n(a * 25)}`,
    astuce: L => L("25, c'est 100 divisé par 4. De même, 5 c'est 10 divisé par 2, et 125 c'est 1 000 divisé par 8.", "25 is 100 divided by 4. Likewise, 5 is 10 divided by 2, and 125 is 1,000 divided by 8.") };
});
g("carres", "operations", 2, null, r => {
  const m = r.choix([30, 40, 50, 60, 70, 80, 90]), d = r.ent(1, 6);
  return { v: m * m - d * d, u: "", dec: 0, q: L => `${m - d} × ${m + d}`, calcul: L => `${m}² − ${d}² = ${L.n(m * m)} − ${d * d} = ${L.n(m * m - d * d)}`,
    astuce: L => L("Deux nombres à égale distance d'un nombre rond : carré du milieu, moins carré de l'écart.", "Two numbers equally far from a round number: square of the middle, minus square of the gap."),
    erreurs: [[m * m, L => L("Tu as gardé le carré du milieu : il reste à retirer le carré de l'écart.", "You stopped at the square of the middle: subtract the square of the gap.")], [m * m + d * d, L => L("Le carré de l'écart se retire, il ne s'ajoute pas.", "The square of the gap is subtracted, not added.")]] };
});
g("produit", "operations", 2, null, r => {
  const a = r.ent(21, 79), b = r.ent(12, 19);
  return { v: a * b, u: "", dec: 0, q: L => `${a} × ${b}`, calcul: L => `${a} × 10 = ${a * 10} ; ${a} × ${b - 10} = ${a * (b - 10)} ; ${L("total", "total")} ${L.n(a * b)}`,
    astuce: L => L("Coupe le plus petit nombre en dizaine et unités, puis additionne les deux morceaux.", "Split the smaller number into ten and units, then add the two pieces.") };
});
g("division", "operations", 3, "libre", r => {
  const b = r.choix([7, 9, 11, 13, 17, 19]), a = r.ent(210, 980);
  const k = Math.floor(a / b / 10) * 10, reste = a - k * b;
  return { v: a / b, u: "", dec: 1, q: L => `${a} ÷ ${b}`, calcul: L => `${b} × ${k} = ${b * k} ; ${L("reste", "remainder")} ${reste} ; ${reste} ÷ ${b} ${L.a("n", reste / b, 1)} ; ${L("total", "total")} ${L.a("n", a / b, 1)}`,
    astuce: L => L("Prends d'abord les dizaines entières du résultat, puis divise ce qui reste.", "Take the whole tens of the answer first, then divide what is left.") };
});

/* ---------- Fractions ---------- */
g("frac-pct", "fractions", 1, null, r => {
  const n = r.choix([4, 5, 8, 20, 25, 40]); let k = r.ent(1, n - 1); while (pgcd(k, n) > 1) k = r.ent(1, n - 1);
  return { v: k / n * 100, u: "%", dec: 1, q: L => L(`Écris ${k}/${n} en pourcentage.`, `Write ${k}/${n} as a percentage.`), calcul: L => `1/${n} = ${L.p(100 / n)} ; ${k} × ${L.p(100 / n)} = ${L.p(k / n * 100)}`,
    astuce: L => L("Retiens la valeur de 1 divisé par le nombre du bas : 1/4 = 25 %, 1/5 = 20 %, 1/8 = 12,5 %, 1/20 = 5 %, 1/25 = 4 %, 1/40 = 2,5 %. Multiplie ensuite.", "Learn one over the bottom number: 1/4 = 25%, 1/5 = 20%, 1/8 = 12.5%, 1/20 = 5%, 1/25 = 4%, 1/40 = 2.5%. Then multiply.") };
});
g("frac-de", "fractions", 2, null, r => {
  const n = r.choix([3, 4, 5, 6, 7, 8, 9]); let k = r.ent(2, n - 1); while (pgcd(k, n) > 1) k = r.ent(2, n - 1); const m = n * r.ent(6, 45) * 10;
  return { v: k * m / n, u: "€", dec: 0, q: L => L(`${k}/${n} de ${L.e(m)}`, `${k}/${n} of ${L.e(m)}`), calcul: L => `${L.n(m)} ÷ ${n} = ${L.n(m / n)} ; ${L.n(m / n)} × ${k} = ${L.n(k * m / n)}`,
    astuce: L => L("Divise d'abord, multiplie ensuite : les nombres restent petits.", "Divide first, multiply second: the numbers stay small."),
    erreurs: [[(n - k) * m / n, L => L(`Tu as calculé ce qui reste, soit ${n - k}/${n}.`, `You worked out what is left, ${n - k}/${n}.`)]] };
});
g("inverse", "fractions", 2, "libre", r => {
  const n = r.choix([6, 7, 9, 11, 12, 13, 14, 15, 16, 18]);
  return { v: 100 / n, u: "%", dec: 2, q: L => L(`Écris 1/${n} en pourcentage.`, `Write 1/${n} as a percentage.`), calcul: L => `100 ÷ ${n} ${L.a("n", 100 / n, 2)}`,
    astuce: L => L("Pars d'un repère : 1/6 ≈ 16,7 %, 1/7 ≈ 14,3 %, 1/8 = 12,5 %, 1/9 ≈ 11,1 %, 1/11 ≈ 9,1 %, 1/13 ≈ 7,7 %. Divise par deux pour 1/12, 1/14, 1/16 et 1/18. 1/15 est le tiers de 20 %.", "Start from a benchmark: 1/6 ≈ 16.7%, 1/7 ≈ 14.3%, 1/8 = 12.5%, 1/9 ≈ 11.1%, 1/11 ≈ 9.1%, 1/13 ≈ 7.7%. Halve it for 1/12, 1/14, 1/16 and 1/18. 1/15 is a third of 20%.") };
});
g("frac-somme", "fractions", 3, "libre", r => {
  const b = r.choix([3, 6, 7]), d = r.choix([8, 9, 11]); let a, c; do { a = r.ent(1, b - 1); c = r.ent(1, 5); } while (pgcd(a, b) > 1 || pgcd(c, d) > 1); const v = (a / b + c / d) * 100;
  return { v, u: "%", dec: 1, q: L => L(`${a}/${b} + ${c}/${d}, en pourcentage`, `${a}/${b} + ${c}/${d}, as a percentage`), calcul: L => `${L.p(a / b * 100, 2)} + ${L.p(c / d * 100, 2)} ${L.a("p", v, 1)}`,
    astuce: L => L("Passe chaque fraction en pourcentage, puis additionne. Inutile de chercher un dénominateur commun.", "Turn each fraction into a percentage, then add. There is no need for a common denominator."),
    erreurs: [[(a + c) / (b + d) * 100, L => L("Tu as additionné les hauts entre eux et les bas entre eux : cela ne donne pas la somme.", "You added the tops together and the bottoms together: that is not the sum.")]] };
});

/* ---------- Pourcentages ---------- */
g("pct-de", "pourcentages", 1, null, r => {
  const p = r.ent(5, 45, 5), m = r.ent(6, 90) * 20;
  return { v: p * m / 100, u: "€", dec: 0, q: L => L(`${L.p(p)} de ${L.e(m)}`, `${L.p(p)} of ${L.e(m)}`), calcul: L => `${L.p(10)} = ${L.n(m / 10)} ; ${L.p(5)} = ${L.n(m / 20)} ; ${p / 5} × ${L.n(m / 20)} = ${L.n(p * m / 100)}`,
    astuce: L => L("Trouve 10 % en décalant la virgule, 5 % en prenant la moitié, puis assemble.", "Find 10% by moving the decimal point, 5% by halving, then combine.") };
});
g("pct-echange", "pourcentages", 2, null, r => {
  const p = r.ent(12, 88, 4), m = r.choix([25, 50, 75]);
  return { v: p * m / 100, u: "", dec: 0, q: L => L(`${L.p(p)} de ${m}`, `${L.p(p)} of ${m}`), calcul: L => `${L.p(p)} × ${m} = ${L.p(m)} × ${p} = ${L.n(p * m / 100)}`,
    astuce: L => L("a % de b vaut b % de a. Échange les deux quand cela donne 25 %, 50 % ou 75 %.", "a% of b equals b% of a. Swap them when that gives 25%, 50% or 75%.") };
});
g("variation", "pourcentages", 2, null, r => {
  const a = r.choix([40, 50, 60, 80, 120, 150, 200, 250]), p = r.choix([-40, -30, -25, -20, -15, -10, -5, 5, 10, 15, 20, 25, 30, 40]), b = a * (100 + p) / 100;
  return { v: p, u: "%", dec: 0, q: L => L(`Une action passe de ${L.e(a)} à ${L.e(b)}. Quelle est sa variation, avec son signe ?`, `A stock goes from ${L.e(a)} to ${L.e(b)}. What is the percentage change, with its sign?`), calcul: L => `(${L.n(b, 2)} − ${L.n(a)}) ÷ ${L.n(a)} = ${L.s(p)}`,
    astuce: L => L("Divise toujours l'écart par le prix de départ, jamais par le prix d'arrivée.", "Always divide the difference by the starting price, never by the final price."),
    erreurs: [[(b - a) / b * 100, L => L("Tu as divisé par le prix d'arrivée. La base est le prix de départ.", "You divided by the final price. The base is the starting price.")]] };
});
g("prix-avant", "pourcentages", 3, null, r => {
  const a = r.ent(4, 40) * 10, p = r.choix([-40, -30, -20, -10, 10, 20, 25, 30, 50]), b = a * (100 + p) / 100;
  const mot = L => p > 0 ? L(`une hausse de ${L.p(p)}`, `a rise of ${L.p(p)}`) : L(`une baisse de ${L.p(-p)}`, `a fall of ${L.p(-p)}`);
  return { v: a, u: "€", dec: 0, q: L => L(`Après ${mot(L)}, une action vaut ${L.e(b)}. Combien valait-elle avant ?`, `After ${mot(L)}, a stock trades at ${L.e(b)}. What was the price before?`), calcul: L => `${L.n(b, 2)} ÷ ${L.n(1 + p / 100, 2)} = ${L.n(a)}`,
    astuce: L => L("Pour remonter le temps, divise par le coefficient. N'applique pas le pourcentage inverse.", "To go back in time, divide by the growth factor. Do not apply the opposite percentage."),
    erreurs: [[b * (100 - p) / 100, L => L(`Tu as appliqué ${L.s(-p)} au prix d'arrivée, alors que le pourcentage portait sur le prix de départ.`, `You applied ${L.s(-p)} to the final price, but the percentage was taken on the starting price.`)]] };
});
g("recuperer", "pourcentages", 3, "libre", r => {
  const p = r.choix([10, 15, 20, 25, 30, 35, 40, 50, 60]), v = p / (100 - p) * 100;
  return { v, u: "%", dec: 1, q: L => L(`Un fonds a perdu ${L.p(p)}. Quelle hausse faut-il pour revenir au point de départ ?`, `A fund has lost ${L.p(p)}. What gain does it need to get back to where it started?`), calcul: L => `${p} ÷ (100 − ${p}) = ${p} ÷ ${100 - p} ${L.a("p", v, 1)}`,
    astuce: L => L("Perte divisée par ce qui reste. La hausse nécessaire dépasse toujours la perte.", "Loss divided by what is left. The gain needed is always larger than the loss."),
    erreurs: [[p, L => L("Une hausse égale à la perte ne suffit pas : elle s'applique à un montant plus petit.", "A gain equal to the loss is not enough: it applies to a smaller amount.")]] };
});

/* ---------- Racines et volatilité ---------- */
g("racine-exacte", "racines", 1, null, r => {
  const n = r.ent(11, 30);
  return { v: n, u: "", dec: 0, q: L => `√${n * n}`, calcul: L => `${n}² = ${n * n}`,
    astuce: L => L("Encadre par les dizaines, puis regarde le dernier chiffre : un carré finit par 1 si le nombre finit par 1 ou 9, par 4 pour 2 ou 8, par 9 pour 3 ou 7, par 6 pour 4 ou 6, par 5 pour 5, par 0 pour 0.", "Bracket it between tens, then look at the last digit: a square ends in 1 if the number ends in 1 or 9, in 4 for 2 or 8, in 9 for 3 or 7, in 6 for 4 or 6, in 5 for 5, in 0 for 0.") };
});
g("racine-approx", "racines", 2, { max: 0.01 }, r => {
  const a = r.ent(5, 19); let d = r.ent(-4, 5); if (!d) d = 2; const n = a * a + d;
  return { v: Math.sqrt(n), u: "", dec: 2, q: L => `√${n}`, calcul: L => `${a}² = ${a * a} ; ${a} ${d < 0 ? "−" : "+"} ${Math.abs(d)} ÷ ${2 * a} ${L.a("n", a + d / (2 * a), 2)}`,
    astuce: L => L("Pars du carré parfait le plus proche, puis ajoute l'écart divisé par deux fois sa racine. Retire-le si le carré parfait est plus grand.", "Start from the nearest perfect square, then add the difference divided by twice its root. Subtract it if the perfect square is larger."),
    erreurs: [[a + d / a, L => L("Divise l'écart par deux fois la racine, pas par la racine seule.", "Divide the difference by twice the root, not by the root alone.")]] };
});
g("vol-mois", "racines", 2, "libre", r => {
  const s = r.ent(8, 40, 2), v = s / Math.sqrt(12);
  return { v, u: "%", dec: 1, q: L => L(`Volatilité annuelle de ${L.p(s)}. Quelle est la volatilité mensuelle ?`, `Annual volatility of ${L.p(s)}. What is the monthly volatility?`), calcul: L => `√12 ≈ ${L.n(3.46, 2)} ; ${s} ÷ ${L.n(3.46, 2)} ${L.a("p", v, 1)}`,
    astuce: L => L("La volatilité suit la racine du temps : d'un an à un mois, divise par 3,46. Plus simple : divise par 3,5, puis augmente le résultat d'un centième. Hypothèse : rendements indépendants d'un mois à l'autre.", "Volatility scales with the square root of time: from a year to a month, divide by 3.46. Easier still: divide by 3.5, then increase the result by one hundredth of itself. This assumes independent monthly returns."),
    erreurs: [[s / 12, L => L("Tu as divisé par 12. La volatilité se divise par la racine de 12.", "You divided by 12. Volatility is divided by the square root of 12.")]] };
});
g("vol-jour", "racines", 3, "libre", r => {
  const versAn = r.choix([true, false]), s = versAn ? r.ent(5, 25) / 10 : r.ent(10, 48, 2), k = Math.sqrt(252), v = versAn ? s * k : s / k;
  return { v, u: "%", dec: versAn ? 1 : 2, q: L => versAn
      ? L(`Volatilité de ${L.p(s, 1)} par jour. Quelle est la volatilité annuelle, pour 252 jours de Bourse par an ?`, `Volatility of ${L.p(s, 1)} a day. What is the annual volatility, assuming 252 trading days a year?`)
      : L(`Volatilité annuelle de ${L.p(s)}. Quelle est la volatilité quotidienne, pour 252 jours de Bourse par an ?`, `Annual volatility of ${L.p(s)}. What is the daily volatility, assuming 252 trading days a year?`),
    calcul: L => `√252 ≈ ${L.n(15.87, 2)} ; ${L.n(s, versAn ? 1 : 0)} ${versAn ? "×" : "÷"} ${L.n(15.87, 2)} ${L.a("p", v, versAn ? 1 : 2)}`,
    astuce: L => L("√252 vaut presque 16. Multiplie par 16 pour passer du jour à l'an, divise par 16 dans l'autre sens. Hypothèse : rendements indépendants d'un jour à l'autre.", "√252 is almost 16. Multiply by 16 to go from a day to a year, divide by 16 the other way. This assumes independent daily returns."),
    erreurs: [[versAn ? s * 252 : s / 252, L => L("Tu as utilisé 252 au lieu de sa racine.", "You used 252 instead of its square root.")]] };
});

/* ---------- Variations composées ---------- */
g("coefficient", "composees", 1, null, r => {
  const p = r.choix([-65, -45, -35, -30, -22, -18, -12, -8, -5, -3, 4, 7, 12, 18, 25, 35, 60, 140]);
  return { v: p, u: "%", dec: 0, q: L => L(`Un prix est multiplié par ${L.f(1 + p / 100, 2)}. Quelle est sa variation, avec son signe ?`, `A price is multiplied by ${L.f(1 + p / 100, 2)}. What is the percentage change, with its sign?`), calcul: L => `${L.f(1 + p / 100, 2)} − 1 = ${L.s(p)}`,
    astuce: L => L("Retire 1 au coefficient : 1,12 signifie +12 %, 0,88 signifie −12 %.", "Take 1 off the factor: 1.12 means +12%, 0.88 means −12%."),
    erreurs: [[100 + p, L => L("Tu as donné le niveau d'arrivée en pourcentage du départ. La variation, c'est l'écart avec 100 %.", "You gave the final level as a percentage of the start. The change is the difference from 100%.")]] };
});
g("enchainer", "composees", 1, null, r => {
  const c = r.choix([100, 200, 400, 500, 1000]), a = r.choix([-50, -20, -10, 10, 20, 50]), b = r.choix([-50, -20, -10, 10, 20, 50]), m = c * (100 + a) / 100, v = m * (100 + b) / 100;
  return { v, u: "€", dec: 0, q: L => L(`${L.e(c)} varient de ${L.s(a)}, puis de ${L.s(b)}. Combien as-tu à la fin ?`, `${L.e(c)} changes by ${L.s(a)}, then by ${L.s(b)}. How much do you end up with?`), calcul: L => `${L.n(c)} → ${L.n(m)} → ${L.n(v)}`,
    astuce: L => L("Avance une étape à la fois : la seconde variation s'applique au nouveau montant.", "Take one step at a time: the second change applies to the new amount."),
    erreurs: a + b ? [[c * (100 + a + b) / 100, L => L("Tu as additionné les deux pourcentages. Le second porte sur un montant déjà modifié.", "You added the two percentages. The second one applies to an amount that has already moved.")]] : [[c, L => L("Les deux variations ne s'annulent pas : la seconde porte sur un montant déjà modifié.", "The two changes do not cancel out: the second one applies to an amount that has already moved.")]] };
});
g("deux-variations", "composees", 2, null, r => {
  let a, b; do { a = r.choix([-30, -20, -10, 10, 20, 30, 40, 50]); b = r.choix([-50, -40, -30, -20, -10, 10, 20, 30]); } while ((100 + a) * (100 + b) === 10000);
  const v = ((100 + a) * (100 + b) - 10000) / 100, coin = a * b / 100;
  return { v, u: "%", dec: 0, q: L => L(`${L.s(a)}, puis ${L.s(b)}. Quelle est la variation totale ?`, `${L.s(a)}, then ${L.s(b)}. What is the total change?`), calcul: L => `${L.s(a)} ${L.s(b)} ${L("et", "and")} ${L.s(coin)} (${L("produit", "product")}) = ${L.s(v)}`,
    astuce: L => L("Additionne les deux variations, puis ajoute leur produit divisé par 100, avec son signe.", "Add the two changes, then add their product divided by 100, with its sign."),
    erreurs: [[a + b, L => L("Tu as seulement additionné. La seconde variation s'applique à un montant déjà modifié.", "You only added them. The second change applies to an amount that has already moved.")]] };
});
g("interets", "composees", 2, { max: 0.01 }, r => {
  const c = r.choix([1000, 2000, 5000, 10000]), i = r.ent(3, 9), n = r.choix([2, 3]), v = c * (1 + i / 100) ** n, simple = c * i * n / 100;
  return { v: v - c, u: "€", dec: 0, q: L => L(`${L.e(c)} placés à ${L.p(i)} par an pendant ${n} ans, intérêts composés. Combien d'intérêts touches-tu en tout ?`, `${L.e(c)} invested at ${L.p(i)} a year for ${n} years, compounded. How much interest do you earn in total?`),
    calcul: L => `${L("intérêts simples", "simple interest")} ${L.n(simple)} ; ${L("intérêts sur intérêts", "interest on interest")} ${L.a("n", v - c - simple, 0)} ; ${L("total", "total")} ${L.a("n", v - c, 0)}`,
    astuce: L => L("Calcule les intérêts simples, puis ajoute les intérêts sur intérêts : le capital fois le carré du taux, une fois pour 2 ans, trois fois pour 3 ans (à très peu près).", "Work out simple interest, then add interest on interest: the capital times the squared rate, once for 2 years, three times for 3 years (very nearly)."),
    erreurs: [[simple, L => L("Ce sont les intérêts simples : il manque les intérêts sur les intérêts.", "That is simple interest: the interest on interest is missing.")], [v, L => L("C'est le capital final. La question porte sur les intérêts seuls.", "That is the final amount. The question asks for the interest only.")]] };
});
g("doubler", "composees", 2, 0.05, r => {
  const i = r.ent(2, 12), v = Math.log(2) / Math.log(1 + i / 100);
  return { v, u: "ans", dec: 1, q: L => L(`À ${L.p(i)} par an, en combien d'années un capital double-t-il, intérêts composés ?`, `At ${L.p(i)} a year, compounded, how many years does it take to double your money?`), calcul: L => `72 ÷ ${i} ${L.a("n", 72 / i, 1)} ; ${L("valeur exacte", "exact value")} ≈ ${L.n(v, 2)}`,
    astuce: L => L("Règle de 72 : divise 72 par le taux.", "Rule of 72: divide 72 by the rate."),
    erreurs: [[100 / i, L => L("100 divisé par le taux oublie que les intérêts rapportent aussi.", "100 divided by the rate forgets that interest earns interest.")]] };
});
g("trois-variations", "composees", 3, { max: 0.02 }, r => {
  let a, b, c, v; do { [a, b, c] = [0, 0, 0].map(() => r.choix([-20, -15, -10, -5, 5, 10, 15, 20, 25])); v = ((1 + a / 100) * (1 + b / 100) * (1 + c / 100) - 1) * 100; } while (Math.abs(v) < 8);
  return { v, u: "%", dec: 1, q: L => L(`Trois années : ${L.s(a)}, ${L.s(b)}, ${L.s(c)}. Quel est le rendement total ?`, `Three years: ${L.s(a)}, ${L.s(b)}, ${L.s(c)}. What is the total return?`), calcul: L => { const x = (1 + a / 100) * (1 + b / 100); return `${L.n(1 + a / 100, 2)} × ${L.n(1 + b / 100, 2)} = ${L.n(x, 4)} ; × ${L.n(1 + c / 100, 2)} ${L.a("n", 1 + v / 100, 3)} ; ${L("soit", "that is")} ${L.s(v, 1)}`; },
    astuce: L => L("Regroupe d'abord les deux variations les plus simples, puis applique la troisième.", "Combine the two easiest changes first, then apply the third."),
    erreurs: [[a + b + c, L => L("Tu as additionné trois variations qui se multiplient.", "You added three changes that multiply.")]] };
});

/* ---------- Points de base ---------- */
g("pb-pct", "pb", 1, null, r => {
  const x = r.choix([5, 8, 12, 15, 25, 35, 40, 60, 75, 110, 125, 150, 180, 240, 325]);
  return { v: x / 100, u: "%", dec: 2, q: L => L(`${x} points de base en pourcentage`, `${x} basis points as a percentage`), calcul: L => `${x} ÷ 100 = ${L.p(x / 100, 2)}`,
    astuce: L => L("100 points de base font 1 %. Décale la virgule de deux rangs.", "100 basis points make 1%. Move the decimal point two places.") };
});
g("pb-ecart", "pb", 1, null, r => {
  const a = r.ent(105, 460, 5), d = r.ent(5, 95, 5), s = r.choix([1, -1]), b = a + s * d;
  return { v: s * d, u: "pb", dec: 0, q: L => L(`Un taux passe de ${L.t(a / 100)} à ${L.t(b / 100)}. Quelle est sa variation en points de base, avec son signe ?`, `A rate moves from ${L.t(a / 100)} to ${L.t(b / 100)}. What is the change in basis points, with its sign?`), calcul: L => `${b} − ${a} = ${L.n(s * d)}`,
    astuce: L => L("Lis les deux taux sans virgule et soustrais.", "Read both rates without the decimal point and subtract."),
    erreurs: [[(b - a) / a * 100, L => L("Tu as calculé une variation relative. Un écart de taux se mesure par simple différence.", "You worked out a relative change. A move in rates is a simple difference.")]] };
});
g("pb-montant", "pb", 2, null, r => {
  const m = r.choix([2, 4, 5, 8, 10, 12, 20, 25, 40, 50, 80]), x = r.choix([5, 10, 15, 20, 25, 30, 40, 45, 60, 75]);
  return { v: m * x * 100, u: "€", dec: 0, q: L => L(`Frais de ${x} points de base par an sur ${L.m(m)}. Combien par an ?`, `Fees of ${x} basis points a year on ${L.m(m)}. How much a year?`), calcul: L => `${L("1 point de base", "1 basis point")} = ${L.e(m * 100)} ; × ${x} = ${L.e(m * x * 100)}`,
    astuce: L => L("Un point de base sur 1 M€ fait 100 €. Tout le reste est une multiplication.", "One basis point on €1m is €100. The rest is a multiplication.") };
});
g("pb-jours", "pb", 3, null, r => {
  const m = r.choix([3, 6, 9, 12, 18, 24, 30, 60]), x = r.choix([10, 20, 25, 40, 50]), j = r.choix([30, 60, 90, 180]), v = m * 100 * x * j / 360;
  return { v, u: "€", dec: 0, q: L => L(`Emprunter ${L.m(m)} pendant ${j} jours coûte ${x} points de base de plus par an. Quel est le surcoût, sur une base de 360 jours ?`, `Borrowing ${L.m(m)} for ${j} days costs ${x} basis points a year more. What is the extra cost, on a 360-day basis?`), calcul: L => `${L("par an", "per year")} ${L.e(m * 100 * x)} ; ÷ ${360 / j} = ${L.e(v)}`,
    astuce: L => L("Calcule le coût d'une année, puis prends la fraction : 30 jours font un douzième, 90 jours un quart.", "Work out the cost of a year, then take the fraction: 30 days is one twelfth, 90 days one quarter."),
    erreurs: [[m * 100 * x, L => L("C'est le coût d'une année entière.", "That is the cost of a full year.")]] };
});
g("pb-relatif", "pb", 3, "libre", r => {
  const a = r.choix([1.5, 2, 2.5, 3, 4, 5]), x = r.choix([10, 15, 20, 25, 30, 50, 75]), v = x / a;
  return { v, u: "%", dec: 1, q: L => L(`Le taux d'un emprunt passe de ${L.t(a)} à ${L.t(a + x / 100)}. De quel pourcentage la charge d'intérêts augmente-t-elle, à capital inchangé ?`, `The rate on a loan goes from ${L.t(a)} to ${L.t(a + x / 100)}. By what percentage does the interest bill rise, for the same principal?`), calcul: L => `${L.n(x / 100, 2)} ÷ ${L.n(a, 1)} ${L.a("p", v, 1)}`,
    astuce: L => L("Ici, on compare deux montants d'intérêts : divise la hausse du taux par le taux de départ.", "Here you compare two interest bills: divide the rise in the rate by the starting rate."),
    erreurs: [[x / 100, L => L("C'est la hausse du taux, en points de pourcentage. La question porte sur la charge d'intérêts.", "That is the rise in the rate, in percentage points. The question is about the interest bill.")]] };
});

/* ---------- Duration et DV01 ---------- */
g("dv01", "dv01", 1, null, r => {
  const m = r.choix([5, 10, 20, 25, 30, 40, 50, 80, 100]), d = r.choix([2, 3, 4, 5, 6, 7, 8, 4.5, 6.5, 7.5]);
  return { v: m * d * 100, u: "€", dec: 0, abs: true, q: L => L(`Portefeuille obligataire de ${L.m(m)}, duration modifiée ${L.n(d, 1)}. Combien perd-il quand les taux montent de 1 point de base ?`, `A ${L.m(m)} bond portfolio has a modified duration of ${L.n(d, 1)}. How much does it lose when rates rise by 1 basis point?`), calcul: L => `${m} × 100 = ${L.n(m * 100)} ; × ${L.n(d, 1)} = ${L.n(m * d * 100)}`,
    astuce: L => L("DV01 = montant en millions × 100 × duration. C'est la perte, en euros, pour un point de base.", "DV01 = amount in millions × 100 × duration. It is the loss, in euros, for one basis point."),
    erreurs: [[m * 100, L => L("Tu as oublié la duration.", "You left out the duration.")]] };
});
g("dv01-pnl", "dv01", 2, null, r => {
  const d = r.choix([4000, 5000, 8000, 12000, 15000, 20000, 25000, 40000]), x = r.choix([-30, -25, -20, -12, -8, 5, 8, 12, 15, 20, 25, 30]);
  return { v: -d * x, u: "€", dec: 0, q: L => L(`Ton portefeuille obligataire a une DV01 de ${L.e(d)}. Les taux ${x > 0 ? "montent" : "baissent"} de ${Math.abs(x)} points de base. Quel est ton résultat, avec son signe ?`, `Your bond portfolio has a DV01 of ${L.e(d)}. Rates ${x > 0 ? "rise" : "fall"} by ${Math.abs(x)} basis points. What is your P&L, with its sign?`), calcul: L => `${x > 0 ? "−" : "+"}${L.n(d)} × ${Math.abs(x)} = ${L.n(-d * x)}`,
    astuce: L => L("Tu détiens les obligations : quand les taux montent, tu perds. Fixe le signe avant de multiplier.", "You own the bonds: when rates rise, you lose. Set the sign before you multiply.") };
});
g("duration-prix", "dv01", 2, null, r => {
  const d = r.choix([2, 3, 4, 5, 6, 7, 8, 9, 12]), x = r.choix([-50, -40, -25, -20, 10, 20, 25, 30, 40, 50, 75]);
  return { v: -d * x / 100, u: "%", dec: 2, q: L => L(`Obligation de duration modifiée ${d}. Les taux ${x > 0 ? "montent" : "baissent"} de ${Math.abs(x)} points de base. Quelle est la variation du prix, sans convexité ?`, `A bond has a modified duration of ${d}. Rates ${x > 0 ? "rise" : "fall"} by ${Math.abs(x)} basis points. What is the price change, ignoring convexity?`), calcul: L => `−${d} × ${x < 0 ? "(" : ""}${L.p(x / 100, 2)}${x < 0 ? ")" : ""} = ${L.s(-d * x / 100, 2)}`,
    astuce: L => L("Duration multipliée par la variation des taux en pourcentage, avec le signe opposé.", "Duration times the change in rates in per cent, with the opposite sign.") };
});
g("contrats", "dv01", 3, null, r => {
  const c = r.choix([40, 50, 60, 75, 80]), n = r.ent(6, 40) * 10, b = r.choix([20000, 30000, 50000]), a = b + c * n;
  return { v: n, u: "", dec: 0, q: L => L(`Tu veux ramener ta DV01 de ${L.e(a)} à ${L.e(b)}. Un contrat à terme a une DV01 de ${L.e(c)}. Combien de contrats vends-tu ?`, `You want to cut your DV01 from ${L.e(a)} to ${L.e(b)}. One futures contract has a DV01 of ${L.e(c)}. How many contracts do you sell?`), calcul: L => `${L.n(a)} − ${L.n(b)} = ${L.n(a - b)} ; ÷ ${c} = ${n}`,
    astuce: L => L("Calcule d'abord ce que tu dois retirer, puis divise par la DV01 d'un contrat.", "First work out how much to remove, then divide by the DV01 of one contract."),
    erreurs: [[a / c, L => L("Tu as couvert toute la DV01, alors que tu veux en garder une partie.", "You hedged the whole DV01, but you want to keep part of it.")]] };
});
g("convexite", "dv01", 3, null, r => {
  const d = r.ent(5, 12), x = r.choix([1, -1, 2, -2]), c = r.choix([40, 60, 80, 100, 150]), v = -d * x + 0.5 * c * x * x / 100;
  return { v, u: "%", dec: 2, q: L => L(`Obligation de duration modifiée ${d}, de convexité ${c}. Les taux ${x > 0 ? "montent" : "baissent"} de ${Math.abs(x) * 100} points de base. Quelle est la variation du prix, avec ½ devant la convexité ?`, `A bond has a modified duration of ${d} and a convexity of ${c}. Rates ${x > 0 ? "rise" : "fall"} by ${Math.abs(x) * 100} basis points. What is the price change, with ½ in front of convexity?`), calcul: L => `${L.s(-d * x)} ${L("et", "and")} ½ × ${c} × ${L.n((x / 100) ** 2, 4)} = ${L.s(0.5 * c * x * x / 100, 2)} ; ${L("total", "total")} ${L.s(v, 2)}`,
    astuce: L => L("Pour 100 points de base, à la hausse ou à la baisse, la convexité C ajoute C divisé par 200, en pour cent. Pour 200 points de base, quatre fois plus.", "For 100 basis points, up or down, convexity C adds C divided by 200, in per cent. For 200 basis points, four times as much."),
    erreurs: [[-d * x, L => L("Tu as oublié la convexité.", "You left out convexity.")], [-d * x + c * x * x / 100, L => L("Tu as oublié le facteur un demi.", "You left out the one-half factor.")], [-d * x - 0.5 * c * x * x / 100, L => L("La convexité s'ajoute, quel que soit le sens des taux.", "Convexity is added, whichever way rates move.")]] };
});

/* ---------- P&L ---------- */
g("pnl-actions", "pnl", 1, null, r => {
  const n = r.choix([200, 300, 400, 500, 800, 1200, 1500, 2000]), a = r.ent(18, 95); let d = r.ent(-9, 12); if (!d) d = 4;
  return { v: n * d, u: "€", dec: 0, q: L => L(`Tu achètes ${L.n(n)} actions à ${L.e(a)} et tu les revends à ${L.e(a + d)}. Quel est ton résultat, avec son signe ?`, `You buy ${L.n(n)} shares at ${L.e(a)} and sell them at ${L.e(a + d)}. What is your P&L, with its sign?`), calcul: L => `${L.n(d)} × ${L.n(n)} = ${L.n(n * d)}`,
    astuce: L => L("Calcule l'écart par action, puis multiplie. Ne calcule jamais les deux montants entiers.", "Work out the difference per share, then multiply. Never compute the two full amounts.") };
});
g("pnl-vente", "pnl", 2, null, r => {
  const n = r.choix([300, 400, 600, 800, 1500, 2500]), a = r.ent(25, 90); let d = r.ent(-9, 9); if (!d) d = -5;
  return { v: -n * d, u: "€", dec: 0, q: L => L(`Tu vends à découvert ${L.n(n)} actions à ${L.e(a)}, puis tu les rachètes à ${L.e(a + d)}. Quel est ton résultat, avec son signe ?`, `You short ${L.n(n)} shares at ${L.e(a)}, then buy them back at ${L.e(a + d)}. What is your P&L, with its sign?`), calcul: L => `(${a} − ${a + d}) × ${L.n(n)} = ${L.n(-n * d)}`,
    astuce: L => L("À découvert, tu gagnes quand le prix baisse : prix de vente moins prix de rachat.", "When you are short, you gain when the price falls: sale price minus buy-back price.") };
});
g("contribution", "pnl", 2, null, r => {
  const w = r.choix([1.5, 2, 2.5, 3, 4, 5, 6, 8]), x = r.choix([-30, -25, -20, -15, -12, -8, 6, 10, 12, 15, 20, 30]);
  return { v: w * x, u: "pb", dec: 1, q: L => L(`Une ligne pèse ${L.p(w, 1)} du fonds et ${x > 0 ? "gagne" : "perd"} ${L.p(Math.abs(x))}. Quelle est sa contribution, en points de base et avec son signe ?`, `A holding is ${L.p(w, 1)} of the fund and ${x > 0 ? "gains" : "loses"} ${L.p(Math.abs(x))}. What is its contribution, in basis points and with its sign?`), calcul: L => `${L.n(w, 1)} × ${x < 0 ? "(" : ""}${L.n(x)}${x < 0 ? ")" : ""} = ${L.n(w * x, 1)} ${L("pb", "bp")}`,
    astuce: L => L("Poids en pour cent fois rendement en pour cent donne directement des points de base.", "Weight in per cent times return in per cent gives basis points directly.") };
});
g("pnl-futures", "pnl", 2, null, r => {
  const n = r.ent(4, 45), m = r.choix([10, 25, 50]); let d = r.ent(-60, 60, 5); if (!d) d = 20; const long = r.choix([true, false]);
  return { v: (long ? 1 : -1) * n * m * d, u: "€", dec: 0, q: L => L(`Tu ${long ? "achètes" : "vends"} ${n} contrats à terme sur indice, valant ${L.e(m)} le point. Le contrat ${d > 0 ? "gagne" : "perd"} ${Math.abs(d)} points. Quel est ton résultat, avec son signe ?`, `You ${long ? "buy" : "sell"} ${n} index futures, each worth ${L.e(m)} a point. The contract ${d > 0 ? "rises" : "falls"} ${Math.abs(d)} points. What is your P&L, with its sign?`), calcul: L => `${m} × ${Math.abs(d)} = ${L.n(m * Math.abs(d))} ${L("par contrat", "per contract")} ; × ${n} = ${L.n(n * m * Math.abs(d))} ; ${L("signe", "sign")} ${(long ? 1 : -1) * d > 0 ? "+" : "−"}`,
    astuce: L => L("Résultat d'un contrat d'abord, nombre de contrats ensuite, signe en dernier.", "One contract first, number of contracts second, sign last.") };
});
g("levier", "pnl", 3, null, r => {
  const k = r.choix([2, 3, 4, 5]), a = r.choix([-6, -4, -3, 3, 4, 5, 6, 8, 10]), c = r.choix([1, 2, 3, 4]); const v = k * a - (k - 1) * c;
  return { v: v || k * a - (k - 1) * 5, u: "%", dec: 0, q: L => L(`Levier de ${k} : pour 1 € de fonds propres, tu détiens ${L.e(k)} d'actifs. Sur l'année, les actifs rapportent ${L.p(a)}, la dette coûte ${L.p(v ? c : 5)}. Quel est le rendement de tes fonds propres ?`, `Leverage of ${k}: for €1 of equity, you hold ${L.e(k)} of assets. Over the year, assets return ${L.p(a)} and debt costs ${L.p(v ? c : 5)}. What is the return on your equity?`), calcul: L => `${k} × ${a < 0 ? "(" : ""}${L.n(a)}${a < 0 ? ")" : ""} = ${L.n(k * a)} ; ${k - 1} × ${v ? c : 5} = ${(k - 1) * (v ? c : 5)} ; ${L.n(k * a)} − ${(k - 1) * (v ? c : 5)} = ${L.s(v || k * a - (k - 1) * 5)}`,
    astuce: L => L("Rendement des actifs fois le levier, moins le coût de la dette fois le levier moins un.", "Asset return times leverage, minus the cost of debt times leverage minus one."),
    erreurs: [[k * a, L => L("Tu as oublié le coût de la dette.", "You left out the cost of debt.")], [k * (a - (v ? c : 5)), L => L("Le coût ne porte que sur la dette, soit le levier moins un.", "The cost applies to the debt only, which is leverage minus one.")]] };
});

/* ---------- Change ---------- */
g("change-direct", "change", 1, null, r => {
  const s = r.choix([1.05, 1.08, 1.1, 1.12, 1.15, 1.2, 1.25]), m = r.choix([200, 300, 400, 500, 800, 1200, 2500]) * 100;
  return { v: Math.round(m * s), u: "$", dec: 0, q: L => L(`Un euro vaut ${L.f(s, 2)} dollar. Combien de dollars pour ${L.e(m)} ?`, `One euro is worth ${L.f(s, 2)} dollars. How many dollars for ${L.e(m)}?`), calcul: L => `${L.n(m)} + ${L.p((s - 1) * 100)} × ${L.n(m)} = ${L.n(m)} + ${L.n(m * (s - 1), 0)} = ${L.n(m * s, 0)}`,
    astuce: L => L("Garde le montant, puis ajoute la partie après la virgule comme un pourcentage.", "Keep the amount, then add the decimal part as a percentage."),
    erreurs: [[m / s, L => L("Tu as divisé. L'euro vaut plus qu'un dollar, donc on obtient plus de dollars que d'euros.", "You divided. One euro is worth more than one dollar, so you get more dollars than euros.")]] };
});
g("change-inverse", "change", 2, { max: 0.01 }, r => {
  const s = r.choix([1.05, 1.08, 1.1, 1.12, 1.15, 1.18, 1.2]), m = r.choix([100, 200, 300, 500, 700, 900]) * 100, d = (s - 1) * 100;
  return { v: m / s, u: "€", dec: 0, q: L => L(`Un euro vaut ${L.f(s, 2)} dollar. Combien d'euros pour ${L.d(m)} ?`, `One euro is worth ${L.f(s, 2)} dollars. How many euros for ${L.d(m)}?`), calcul: L => `1 ÷ ${L.n(s, 2)} ${L.a("n", 1 / s, 3)} ; × ${L.n(m)} ≈ ${L.n(m / s)}`,
    astuce: L => L(`Diviser par ${L.f(s, 2)}, c'est retirer ${L.p(d)}, puis rajouter ${L.p(d)} de ces ${L.p(d)}, soit ${L.p(d * d / 100, 2)}. L'erreur est inférieure à 1 %.`, `Dividing by ${L.f(s, 2)} means removing ${L.p(d)}, then adding back ${L.p(d)} of that ${L.p(d)}, or ${L.p(d * d / 100, 2)}. This is within 1%.`),
    erreurs: [[m * (1 - d / 100), L => L(`Tu as retiré ${L.p(d)} : c'est un peu trop. Diviser n'est pas soustraire le pourcentage.`, `You removed ${L.p(d)}: that is slightly too much. Dividing is not the same as subtracting the percentage.`)], [m * s, L => L("Tu as multiplié. On obtient moins d'euros que de dollars.", "You multiplied. You get fewer euros than dollars.")]] };
});
g("change-rendement", "change", 2, null, r => {
  let a, b, v; do { a = r.choix([-15, -10, -5, 5, 8, 10, 15, 20]); b = r.choix([-12, -10, -8, -5, 5, 8, 10]); v = a + b + a * b / 100; } while (Math.abs(v) < 2);
  return { v, u: "%", dec: 2, q: L => L(`Une action américaine ${a > 0 ? "gagne" : "perd"} ${L.p(Math.abs(a))} en dollars. Le dollar ${b > 0 ? "gagne" : "perd"} ${L.p(Math.abs(b))} face à l'euro. Quel est le rendement en euros ?`, `A US stock ${a > 0 ? "gains" : "loses"} ${L.p(Math.abs(a))} in dollars. The dollar ${b > 0 ? "gains" : "loses"} ${L.p(Math.abs(b))} against the euro. What is the return in euros?`), calcul: L => `${L.s(a)} ${L.s(b)} ${L("et", "and")} ${L.s(a * b / 100, 2)} (${L("produit", "product")}) = ${L.s(v, 2)}`,
    astuce: L => L("Additionne les deux variations, puis ajoute leur produit divisé par 100.", "Add the two changes, then add their product divided by 100."),
    erreurs: [[a + b, L => L("Tu as seulement additionné : il manque le produit des deux variations.", "You only added them: the product of the two changes is missing.")], [a - b, L => L("Tu as soustrait la variation du dollar. Quand il monte, l'actif en dollars vaut plus d'euros ; quand il baisse, il en vaut moins.", "You subtracted the dollar's move. When the dollar rises, a dollar asset is worth more euros; when it falls, fewer.")]] };
});
g("change-croise", "change", 3, null, r => {
  const a = r.choix([1.05, 1.1, 1.15, 1.2]), b = r.ent(78, 96, 2) / 100, v = a * b;
  return { v, u: "CHF", dec: 3, q: L => L(`Cours fictifs : un euro vaut ${L.f(a, 2)} dollar, un dollar vaut ${L.f(b, 2)} franc suisse. Combien de francs suisses pour un euro ?`, `Fictitious rates: one euro is worth ${L.f(a, 2)} dollars, one dollar is worth ${L.f(b, 2)} Swiss francs. How many Swiss francs for one euro?`), calcul: L => `${L.n(b, 2)} + ${L.p((a - 1) * 100)} × ${L.n(b, 2)} = ${L.n(v, 3)}`,
    astuce: L => L("Suis la monnaie intermédiaire : euro vers dollar, dollar vers franc. Les deux cours se multiplient.", "Follow the middle currency: euro to dollar, dollar to franc. The two rates multiply."),
    erreurs: [[a / b, L => L("Tu as divisé. Le dollar est au milieu : les deux cours se multiplient.", "You divided. The dollar is in the middle: the two rates multiply.")], [b / a, L => L("Tu as divisé. Le dollar est au milieu : les deux cours se multiplient.", "You divided. The dollar is in the middle: the two rates multiply.")]] };
});
g("change-terme", "change", 3, 0.06, r => {
  const e = r.choix([1, 1.5, 2, 2.5, 3]), d = e + r.choix([-0.5, 0.5, 1, 1.5, 2, 2.5]), v = ((1 + d / 100) / (1 + e / 100) - 1) * 100;
  return { v, u: "%", dec: 2, q: L => L(`Taux à un an : ${L.p(d, 1)} sur le dollar, ${L.p(e, 1)} sur l'euro. Selon la parité couverte des taux, quel est l'écart entre le cours à terme à un an de l'euro contre dollar et le comptant, en pourcentage et avec son signe ?`, `One-year rates: ${L.p(d, 1)} on the dollar, ${L.p(e, 1)} on the euro. By what percentage is the one-year EUR/USD forward above (+) or below (−) spot, under covered interest parity?`), calcul: L => `${L.n(d, 1)} − ${L.n(e, 1)} = ${L.n(d - e, 1)} ; ÷ ${L.n(1 + e / 100, 3)} ${L.a("s", v, 2)}`,
    astuce: L => L("L'écart entre terme et comptant vaut presque l'écart de taux. La monnaie au taux le plus bas vaut plus cher à terme.", "The forward premium is almost the interest rate differential. The currency with the lower rate is worth more forward.") };
});

/* ---------- Rendement annualisé ---------- */
g("ann-simple", "annualise", 1, null, r => {
  const [mois, k] = r.choix([[1, 12], [2, 6], [3, 4], [4, 3], [6, 2]]), x = r.ent(2, 16) / 4;
  return { v: x * k, u: "%", dec: 2, q: L => L(`${L.p(x, 2)} en ${mois} mois. Quel est le rendement annualisé, sans composer ?`, `${L.p(x, 2)} in ${mois} month${mois > 1 ? "s" : ""}. What is the simple annualised return, without compounding?`), calcul: L => `12 ÷ ${mois} = ${k} ; ${L.n(x, 2)} × ${k} = ${L.p(x * k, 2)}`,
    astuce: L => L("Compte combien de fois la période tient dans une année, puis multiplie.", "Count how many times the period fits in a year, then multiply.") };
});
g("ann-deux-ans", "annualise", 2, null, r => {
  const i = r.choix([-20, -10, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30]), t = ((100 + i) ** 2 - 10000) / 100;
  return { v: i, u: "%", dec: 0, q: L => L(`${L.s(t, 2)} en deux ans. Quel est le rendement annualisé, en composant ?`, `${L.s(t, 2)} over two years. What is the annualised return, with compounding?`), calcul: L => `√${L.n(1 + t / 100, 4)} = ${L.n(1 + i / 100, 2)} ; ${L("soit", "that is")} ${L.s(i)}`,
    astuce: L => L("Partage par deux, puis retire un peu : la moitié du carré du résultat. Vérifie en mettant au carré.", "Halve it, then take off a little: half of the square of the answer. Check by squaring."),
    erreurs: [[t / 2, L => L("Tu as divisé par deux sans composer.", "You divided by two without compounding.")]] };
});
g("ann-trimestre", "annualise", 2, { max: 0.01 }, r => {
  const x = r.choix([-3, -2, 1, 1.5, 2, 2.5, 3, 4, 5]), v = ((1 + x / 100) ** 4 - 1) * 100;
  return { v, u: "%", dec: 1, q: L => L(`${L.s(x, 1)} en un trimestre. Quel est le rendement annualisé, en composant ?`, `${L.s(x, 1)} in one quarter. What is the annualised return, with compounding?`), calcul: L => `4 × ${x < 0 ? "(" : ""}${L.n(x, 1)}${x < 0 ? ")" : ""} = ${L.n(4 * x, 1)} ; 6 × ${L.n(x * x, 2)} ÷ 100 ${L.a("n", 6 * x * x / 100, 2)} ; ${L("total", "total")} ${L.a("s", v, 1)}`,
    astuce: L => L("Quatre fois le taux, plus six fois son carré divisé par 100.", "Four times the rate, plus six times its square divided by 100."),
    erreurs: [[4 * x, L => L("Tu as multiplié par quatre sans composer.", "You multiplied by four without compounding.")]] };
});
g("ann-multiple", "annualise", 3, 0.05, r => {
  const quadruple = r.choix([true, false]), n = quadruple ? r.ent(12, 24, 2) : r.ent(6, 20), k = quadruple ? 4 : 2, t = quadruple ? n / 2 : n, v = (k ** (1 / n) - 1) * 100;
  return { v, u: "%", dec: 1, q: L => L(`Un capital est multiplié par ${k} en ${n} ans. Quel est le rendement annualisé, en composant ?`, `A sum of money is multiplied by ${k} in ${n} years. What is the annualised return, with compounding?`), calcul: L => `${quadruple ? L(`il double tous les ${t} ans ; `, `it doubles every ${t} years ; `) : ""}72 ÷ ${t} ${L.a("n", 72 / t, 1)} ; ${L("valeur exacte", "exact value")} ≈ ${L.p(v, 2)}`,
    astuce: L => L("Compte le temps de doublement, puis divise 72 par ce temps.", "Find the doubling time, then divide 72 by it."),
    erreurs: [[(k - 1) * 100 / n, L => L("Tu as divisé le gain total par le nombre d'années, sans composer.", "You divided the total gain by the number of years, without compounding.")]] };
});

/* ---------- Ordres de grandeur ---------- */
g("part-milliards", "ordres", 1, null, r => {
  const p = r.choix([0.1, 0.2, 0.5, 1, 2, 3, 5]), m = r.choix([2, 3, 4, 6, 8, 12, 15, 20, 40]);
  return { v: p * m * 10, u: "M€", dec: 0, q: L => L(`${L.p(p, 1)} de ${m} milliards d'euros, en millions`, `${L.p(p, 1)} of €${m}bn, in millions`), calcul: L => `${L.p(1)} = ${L.m(m * 10)} ; × ${L.n(p, 1)} = ${L.m(p * m * 10)}`,
    astuce: L => L("1 % d'un milliard fait 10 millions. Pars de là.", "1% of a billion is 10 million. Start from there.") };
});
g("par-action", "ordres", 1, null, r => {
  const n = r.choix([20, 40, 50, 200, 250, 400, 500]), x = r.choix([4, 6, 8, 12, 15, 20, 30, 40, 60, 80]), m = n * x;
  return { v: x, u: "€", dec: 0, q: L => L(`Une société vaut ${m >= 1000 ? `${L.n(m / 1000, 1)} milliard${m >= 2000 ? "s" : ""} d'euros` : `${m} millions d'euros`} et compte ${n} millions d'actions. Combien vaut une action ?`, `A company is worth ${m >= 1000 ? `€${L.n(m / 1000, 1)}bn` : `€${m}m`} and has ${n} million shares. What is one share worth?`), calcul: L => `${L.n(m)} ${L("millions", "million")} ÷ ${n} ${L("millions", "million")} = ${x}`,
    astuce: L => L("Mets les deux nombres en millions : les zéros disparaissent.", "Put both numbers in millions: the zeros cancel out.") };
});
g("poids", "ordres", 2, 0.05, r => {
  const a = r.ent(12, 95) / 10, b = r.ent(110, 640, 10);
  return { v: a / b * 100, u: "%", dec: 2, q: L => L(`Une ligne de ${L.m(a, 1)} dans un fonds de ${L.m(b)}. Quel est son poids ?`, `A ${L.m(a, 1)} holding in a ${L.m(b)} fund. What is its weight?`), calcul: L => `${L.p(1)} = ${L.m(b / 100, 1)} ; ${L.n(a, 1)} ÷ ${L.n(b / 100, 1)} ${L.a("p", a / b * 100, 2)}`,
    astuce: L => L("Trouve 1 % du total, puis compte combien de fois il tient dans la ligne.", "Find 1% of the total, then count how many times it fits in the holding.") };
});
g("capitalisation", "ordres", 2, 0.05, r => {
  const n = r.ent(120, 980, 10), p = r.ent(18, 96), v = n * p / 1000;
  return { v, u: "Md€", dec: 1, q: L => L(`${n} millions d'actions à ${L.e(p)}. Quelle est la capitalisation boursière, en milliards ?`, `${n} million shares at ${L.e(p)}. What is the market capitalisation, in billions?`), calcul: L => `${n} × ${p} = ${L.n(n * p)} ${L("millions", "million")} ${L.a("n", v, 1)} ${L("milliards", "billion")}`,
    astuce: L => L("Des millions fois des dizaines d'euros : divise le résultat par 1 000 pour passer aux milliards. Pour multiplier vite, arrondis un nombre vers le haut et l'autre vers le bas.", "Millions times tens of euros: divide the result by 1,000 to get billions. To multiply quickly, round one number up and the other down.") };
});
g("per", "ordres", 2, 0.05, r => {
  const c = r.ent(4, 60), k = r.ent(9, 28), b = Math.round(c * 1000 / k / 10) * 10;
  return { v: c * 1000 / b, u: "x", dec: 1, q: L => L(`Capitalisation de ${c} milliards d'euros, bénéfice net de ${L.m(b)}. Quel est le ratio cours sur bénéfices (PER) ?`, `Market capitalisation of €${c}bn, net profit of ${L.m(b)}. What is the price-to-earnings ratio (P/E)?`), calcul: L => `${L.n(c * 1000)} ÷ ${L.n(b)} ${L.a("n", c * 1000 / b, 1)}`,
    astuce: L => L("Mets les deux montants en millions, puis simplifie les zéros avant de diviser.", "Put both amounts in millions, then cancel the zeros before dividing."),
    erreurs: [[b / c / 10, L => L("C'est l'inverse : le rendement bénéficiaire, en pour cent.", "That is the inverse: the earnings yield, in per cent.")]] };
});
g("liquidite", "ordres", 3, 0.1, r => {
  let q, a, k, v; do { q = r.ent(3, 40) * 50000; a = r.ent(2, 14) * 50000; k = r.choix([10, 20, 25]); v = q / (a * k / 100); } while (v < 2 || v > 30);
  return { v, u: "j", dec: 1, q: L => L(`Tu détiens ${L.n(q)} actions. Il s'en échange ${L.n(a)} par jour en moyenne, et tu ne veux pas dépasser ${L.p(k)} de ce volume. Combien de jours pour tout vendre, au dixième ?`, `You hold ${L.n(q)} shares. Average daily volume is ${L.n(a)} shares, and you do not want to exceed ${L.p(k)} of it. How many days to sell everything, to one decimal place?`), calcul: L => `${L.p(k)} × ${L.n(a)} = ${L.n(a * k / 100)} ${L("par jour", "a day")} ; ${L.n(q)} ÷ ${L.n(a * k / 100)} ${L.a("n", v, 1)}`,
    astuce: L => L("Calcule d'abord ce que tu peux vendre en un jour, puis divise ta position par ce nombre.", "First work out how much you can sell in a day, then divide your position by that number."),
    erreurs: [[q / a, L => L("Tu as pris tout le volume du jour, sans ta limite.", "You used the whole daily volume, without your limit.")]] };
});

export const GABARITS = G;
