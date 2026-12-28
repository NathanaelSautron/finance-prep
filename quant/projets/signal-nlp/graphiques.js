/* Page « Résultats » du projet : tuiles et graphiques, tirés de resultats.json (produit par rapport.py). */

const nb = (x, n = 2) => x.toFixed(n).replace("-", "−").replace(".", ",");
/* Graduation : 1 décimale si elle suffit, 2 sinon. */
const grad = v => nb(v, Math.abs(v * 10 - Math.round(v * 10)) < 1e-9 ? 1 : 2);
const pct = (x, n = 1) => `${nb(100 * x, n)} %`;
const moyenne = xs => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Effectifs par tranche de largeur `pas`, de `min` à `max` (en nombre de tranches). */
const compter = (xs, pas, min, max) => Array.from({ length: max - min + 1 }, (_, i) => xs.filter(x => Math.floor(x / pas + 1e-9) === min + i).length);

export function rapport(r) {
  const reglages = genre => r.reglages.filter(x => x.genre === genre && x.min_textes === 2);
  const hasard = reglages("hasard");
  const temps = reglages("marche_avant");
  const { hasard: ph, marche_avant: pt } = r.placebo;

  const pas = 0.02;
  const tranche = x => Math.floor(x / pas + 1e-9);
  // Le placebo du dictionnaire n'est pas dessiné : il ressemble à celui de la validation dans le temps.
  const tous = [...ph.valeurs, ...pt.valeurs];
  const [min, max] = [tranche(Math.min(...tous)), tranche(Math.max(...tous))];
  const nh = compter(ph.valeurs, pas, min, max);
  const nt = compter(pt.valeurs, pas, min, max);
  const classes = nh.map((n, i) => ({ de: (min + i) * pas, hasard: n, temps: nt[i] }));

  const semaine = v => [[0, 100], ...v.map((x, i) => [((i + 1) * 5) / 252, 100 * x])];
  const brut = semaine(r.valeur.brut);
  const net = semaine(r.valeur.net);
  const fins = [0, 1, 2, 3, 4, 5, 6].map(a => Math.min(brut.length - 1, Math.round((a * 252) / 5)));
  const univers = r.autres_univers;

  return {
    tiles: [
      { label: "Corrélation au hasard", value: nb(r.meilleur.hasard.correlation), sub: "trompeuse : le modèle a déjà lu les reprises" },
      { label: "Corrélation dans le temps", value: nb(r.meilleur.marche_avant.correlation), sub: `dictionnaire : ${nb(r.correlations.dictionnaire)}` },
      { label: "Sharpe net, choix", value: nb(r.choix.sharpe_net), sub: `années 3 à 6, erreur-type ${nb(r.choix.erreur_type)}` },
      { label: "Sharpe net, scellé", value: nb(r.scelle.sharpe_net), sub: `années 7 et 8, erreur-type ${nb(r.scelle.erreur_type)}` }
    ],
    charts: [
      {
        type: "lines", dots: true, includeZero: true, title: "Au hasard, la pénalité la plus faible paraît imbattable",
        note: "Corrélation de rangs entre prévision et rendement, selon la pénalité de la régression. Une pénalité faible laisse le modèle retenir les noms de projet. La force réelle de chaque nouvelle, inconnue en pratique, sert de repère.",
        legend: [{ name: "Au hasard", color: "--chart-2" }, { name: "Dans le temps", color: "--chart-1" }, { name: "Force réelle de la nouvelle", color: "--chart-3" }],
        x: { log: true, label: "Pénalité (échelle logarithmique)", format: v => nb(v, 0), long: v => `Pénalité ${nb(v, 0)}`, ticks: hasard.map(x => x.penalite) },
        y: { format: grad },
        series: [
          { name: "Au hasard", color: "--chart-2", points: hasard.map(x => [x.penalite, x.correlation]) },
          { name: "Dans le temps", color: "--chart-1", points: temps.map(x => [x.penalite, x.correlation]) },
          { name: "Force réelle", color: "--chart-3", points: hasard.map(x => [x.penalite, r.correlations.verite]) }
        ],
        table: { head: ["Pénalité", "Au hasard", "Dans le temps"], rows: hasard.map((x, i) => [x.penalite, nb(x.correlation, 3), nb(temps[i].correlation, 3)]) }
      },
      {
        type: "bars", title: "Sans rien à trouver, le hasard trouve encore", labelEvery: 4,
        note: `Chaque titre reçoit les cours d'un autre titre, ${ph.essais} fois : il n'y a plus de lien avec les textes. La validation au hasard annonce encore ${nb(ph.moyenne)} en moyenne ; la validation dans le temps reste autour de zéro.`,
        legend: [{ name: "Dans le temps", color: "--chart-1" }, { name: "Au hasard", color: "--chart-2" }],
        x: { label: "Corrélation de rangs (début de la tranche)" }, y: { format: v => nb(v, 0) },
        bars: classes.map(c => ({ label: nb(c.de), name: `De ${nb(c.de)} à ${nb(c.de + pas)}`, value: c.hasard + c.temps, color: c.hasard > c.temps ? "--chart-2" : "--chart-1" })),
        table: { head: ["Corrélation", "Dans le temps", "Au hasard"], rows: classes.map(c => [`${nb(c.de)} à ${nb(c.de + pas)}`, c.temps, c.hasard]) }
      },
      {
        type: "lines", title: "Le portefeuille, avant et après coûts",
        note: `Valeur de 100 investis au début de l'année 3. Les ${nb(r.valeur_scelle, 0)} premières années de la courbe ont servi à choisir les réglages, les deux dernières étaient scellées. Coûts : ${pct(r.choix.frais)} par an sur la première partie. Rendements en excès du taux sans risque.`,
        legend: [{ name: "Avant coûts", color: "--chart-1" }, { name: "Après coûts", color: "--chart-2" }],
        x: { label: "Années depuis le début du portefeuille", format: v => nb(v, 0), long: v => `Après ${nb(v, 1)} an${v >= 2 ? "s" : ""}`, ticks: [0, 1, 2, 3, 4, 5, 6] },
        y: { format: v => nb(v, 0) },
        series: [{ name: "Avant coûts", color: "--chart-1", points: brut }, { name: "Après coûts", color: "--chart-2", points: net }],
        table: { head: ["Fin de l'année", "Avant coûts", "Après coûts"], rows: fins.map((i, a) => [a, nb(brut[i][1], 0), nb(net[i][1], 0)]) }
      },
      {
        type: "lines", dots: true, includeZero: true, title: "Le coût décide de tout",
        note: "Sharpe net de la période de choix, selon le coût d'un euro échangé. Le portefeuille échange presque tout son capital chaque jour. L'hypothèse du projet est de 5 points de base (0,05 %).",
        x: { label: "Coût par euro échangé (points de base)", format: grad0, long: v => `${grad0(v)} points de base`, ticks: [0, 5, 10, 15, 20] },
        y: { format: grad },
        series: [{ name: "Sharpe net", color: "--chart-1", points: r.couts.map(c => [Math.round(c.cout * 1e5) / 10, c.sharpe_net]) }],
        table: { head: ["Coût (points de base)", "Sharpe net"], rows: r.couts.map(c => [grad0(Math.round(c.cout * 1e5) / 10), nb(c.sharpe_net)]) }
      },
      {
        type: "scatter", title: `Le même protocole, dans ${univers.length} autres univers`,
        note: `Sharpe net sur six ans, avec la demi-vie et la vitesse retenues dans l'univers principal. Sous la diagonale, le dictionnaire fait mieux que le modèle appris. En moyenne : ${nb(moyenne(univers.map(u => u.sharpe_dictionnaire)))} pour le dictionnaire, ${nb(moyenne(univers.map(u => u.sharpe_ridge)))} pour la régression.`,
        x: { label: "Sharpe net du dictionnaire", short: "Dictionnaire", format: grad },
        y: { label: "Sharpe net de la régression", short: "Régression", format: grad },
        points: univers.map((u, i) => ({ x: u.sharpe_dictionnaire, y: u.sharpe_ridge, name: `Univers ${i + 1}` })),
        table: { head: ["Univers", "Dictionnaire", "Régression"], rows: univers.map((u, i) => [i + 1, nb(u.sharpe_dictionnaire), nb(u.sharpe_ridge)]) }
      }
    ]
  };
}

function grad0(v) {
  return nb(v, Number.isInteger(v) ? 0 : 1);
}
