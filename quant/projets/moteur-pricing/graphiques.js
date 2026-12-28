/* Page « Résultats » du projet : tuiles et graphiques, tirés de resultats.json (produit par rapport.cpp). */

const nb = (x, n = 2) => {
  const s = x.toFixed(n);
  return (Number(s) === 0 ? s.replace("-", "") : s).replace("-", "−").replace(".", ",");
};
const euros = (x, n = 2) => `${nb(x, n)} €`;
const EXPOSANTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const puissance = k => `10${k < 0 ? "⁻" : ""}${[...String(Math.abs(k))].map(c => EXPOSANTS[c]).join("")}`;
/* Pas de graduation à virgule sur une échelle logarithmique : seules les puissances entières sont tracées. */
const graduations = (min, max, pas) => Array.from({ length: Math.floor((max - min) / pas) + 1 }, (_, i) => min + i * pas);

export function rapport(r) {
  const prix = (contrat, methode) => r.methodes.find(m => m.contrat === contrat && m.methode.startsWith(methode));
  const put = prix("Put européen", "Formule").prix;
  const barriere = prix("Call à barrière 90", "Formule").prix;
  const digitale = r.deltas.filter(d => d.contrat === "Digitale");
  const controle = prix("Call asiatique", "Monte-Carlo avec contrôle");
  const quotidienne = r.couverture.at(-1);
  const ligne = (points, valeur) => points.map(x => [x, valeur]);

  return {
    tiles: [
      { label: "Call européen", value: euros(r.grecques.prix), sub: `delta ${nb(r.grecques.delta)}, gamma ${nb(r.grecques.gamma, 3)}` },
      { label: "Put américain", value: euros(prix("Put américain", "Arbre").prix), sub: `européen : ${euros(put)}` },
      { label: "Call asiatique", value: euros(controle.prix), sub: `erreur-type ${euros(controle.erreur_type, 4)}` },
      { label: "Couverture quotidienne", value: `± ${euros(quotidienne.ecart_type)}`, sub: `écart-type du résultat, pour ${euros(r.grecques.prix)} encaissés` }
    ],
    charts: [
      {
        type: "lines", title: "L'arbre avance en dents de scie vers le bon prix",
        note: "Prix du put européen selon le nombre de pas. L'arbre passe d'un côté à l'autre de la formule, car le strike tombe ou non sur un nœud. Le tableau compare toutes les méthodes.",
        legend: [{ name: "Arbre", color: "--chart-1" }, { name: "Formule", color: "--chart-2" }],
        x: { label: "Nombre de pas", format: v => nb(v, 0), long: v => `${nb(v, 0)} pas` },
        y: { format: v => nb(v, 2), label: "€" },
        series: [{ name: "Arbre", color: "--chart-1", points: r.arbre.map(a => [a.pas, a.europeen]) }, { name: "Formule", color: "--chart-2", points: ligne(r.arbre.map(a => a.pas), put) }],
        table: {
          head: ["Contrat et méthode", "Prix (€)", "Erreur-type", "Formule"],
          rows: r.methodes.map(m => [`${m.contrat}, ${m.methode.toLowerCase()}`, nb(m.prix, 4), m.erreur_type ? nb(m.erreur_type, 4) : "–", m.exact ? nb(m.exact, 4) : "–"])
        }
      },
      {
        type: "lines", dots: true, title: "Moins on surveille la barrière, plus l'option vaut cher",
        note: "Call désactivé sous 90 €. Entre deux observations, le cours peut passer sous la barrière sans être vu. Prix par simulation ; la ligne donne la surveillance continue.",
        legend: [{ name: "Simulation", color: "--chart-1" }, { name: "Surveillance continue", color: "--chart-2" }],
        x: { log: true, label: "Observations par an (échelle logarithmique)", format: v => nb(v, 0), long: v => `${nb(v, 0)} observations par an`, ticks: r.surveillance.map(s => s.dates) },
        y: { format: v => nb(v), label: "€" },
        series: [{ name: "Simulation", color: "--chart-1", points: r.surveillance.map(s => [s.dates, s.prix]) }, { name: "Surveillance continue", color: "--chart-2", points: ligne(r.surveillance.map(s => s.dates), barriere) }],
        table: { head: ["Observations par an", "Prix (€)", "Erreur-type"], rows: [...r.surveillance.map(s => [s.dates, nb(s.prix, 3), nb(s.erreur_type, 3)]), ["En continu (formule)", nb(barriere, 3), "–"]] }
      },
      {
        type: "lines", dots: true, title: "Un décalage trop petit est aussi mauvais qu'un trop grand",
        note: "Erreur du delta par décalage, appliqué à la formule du call. À droite, le décalage est trop grand et déforme la pente. À gauche, les arrondis de l'ordinateur dominent.",
        x: { label: "Décalage h en € (échelle logarithmique)", format: puissance, long: k => `h = ${puissance(k)} €`, ticks: graduations(-12, 1, 4) },
        y: { format: k => (Number.isInteger(k) ? puissance(k) : nb(k, 1)), label: "Erreur sur le delta (échelle logarithmique)", ticks: graduations(-10, -2, 2) },
        series: [{ name: "Erreur", color: "--chart-1", points: r.decalages.map(d => [Math.round(Math.log10(d.h)), Math.log10(d.erreur)]).reverse() }],
        table: { head: ["Décalage h (€)", "Erreur sur le delta"], rows: r.decalages.map(d => [puissance(Math.round(Math.log10(d.h))), d.erreur.toExponential(1).replace(".", ",").replace(/e([+-])(\d+)/, (_, s, k) => ` × ${puissance(Number(s + k))}`)]) }
      },
      {
        type: "bars", title: "Le delta d'une digitale : une méthode répond zéro", showValues: true,
        note: `Delta d'une digitale qui verse 1 €, avec ${nb(r.marche.tirages / 1000, 0)} 000 tirages. Le gain saute de 0 à 1 : sa pente est nulle partout où elle existe, donc la dérivée des trajectoires est fausse.`,
        x: { label: "Méthode (voir le tableau)" }, y: { format: v => nb(v, 3) },
        bars: [{ label: "Exact", value: digitale[0].exact, color: "--chart-2" }, ...digitale.map(d => ({ label: { "Décalage de 1 €": "1 €", "Décalage de 0,01 €": "0,01 €", "Dérivée des trajectoires": "Traject.", Vraisemblance: "Vrais." }[d.methode], name: d.methode, value: d.delta }))],
        table: { head: ["Contrat et méthode", "Delta", "Erreur-type", "Exact"], rows: r.deltas.map(d => [`${d.contrat}, ${d.methode.toLowerCase()}`, nb(d.delta, 5), nb(d.erreur_type, 5), nb(d.exact, 5)]) }
      },
      {
        type: "lines", dots: true, includeZero: true, title: "Se couvrir plus souvent réduit le risque, de moins en moins vite",
        note: `Écart-type du résultat d'un vendeur de call couvert en delta, sur 60 000 trajectoires. Prime encaissée : ${euros(r.grecques.prix)}. Aucun frais n'est compté.`,
        x: { log: true, label: "Réajustements par an (échelle logarithmique)", format: v => nb(v, 0), long: v => `${nb(v, 0)} réajustements par an`, ticks: r.couverture.map(c => c.reajustements) },
        y: { format: v => nb(v, 1), label: "€" },
        series: [{ name: "Écart-type", color: "--chart-1", points: r.couverture.map(c => [c.reajustements, c.ecart_type]) }],
        table: { head: ["Réajustements par an", "Résultat moyen (€)", "Écart-type (€)"], rows: r.couverture.map(c => [c.reajustements, nb(c.moyenne), nb(c.ecart_type)]) }
      },
      {
        type: "lines", dots: true, includeZero: true, title: "Aucune couverture ne rattrape une volatilité mal vendue",
        note: "Résultat moyen d'un call vendu à 20 % de volatilité et couvert chaque jour, selon la volatilité réelle. L'écart entre les deux prix de la formule se superpose à la simulation.",
        legend: [{ name: "Simulation", color: "--chart-1" }, { name: "Écart entre les deux prix", color: "--chart-2" }],
        x: { label: "Volatilité réelle", format: v => `${nb(100 * v, 0)} %`, ticks: r.volatilites.map(v => v.vol) },
        y: { format: v => nb(v, 0), label: "€" },
        series: [{ name: "Simulation", color: "--chart-1", points: r.volatilites.map(v => [v.vol, v.moyenne]) }, { name: "Écart entre les deux prix", color: "--chart-2", points: r.volatilites.map(v => [v.vol, v.theorie]) }],
        table: { head: ["Volatilité réelle", "Résultat moyen (€)", "Écart-type (€)", "Écart de prix (€)"], rows: r.volatilites.map(v => [`${nb(100 * v.vol, 0)} %`, nb(v.moyenne), nb(v.ecart_type), nb(v.theorie)]) }
      }
    ]
  };
}
