/* Page « Résultats » du projet : tuiles et graphiques, tirés de resultats.json (produit par rapport.py). */

const nb = (x, n = 2) => x.toFixed(n).replace("-", "−").replace(".", ",");
/* Graduation : 1 décimale si elle suffit, 2 sinon (0,25). */
const grad = v => nb(v, Math.abs(v * 10 - Math.round(v * 10)) < 1e-9 ? 1 : 2);
const pct = (x, n = 1) => `${nb(100 * x, n)} %`;
const nomVariante = s => s.replace("qualite", "qualité").replaceAll("+", " + ").replaceAll(" | ", ", ").replace("%", " %");

function valeurs(mois) {
  let v = 100;
  return [100, ...mois.map(r => (v *= 1 + r))];
}

function histogramme(xs, pas) {
  const debut = Math.floor(Math.min(...xs) / pas + 1e-9);
  const fin = Math.floor(Math.max(...xs) / pas + 1e-9);
  return Array.from({ length: fin - debut + 1 }, (_, i) => {
    const k = debut + i;
    return { de: k * pas, a: (k + 1) * pas, n: xs.filter(x => Math.floor(x / pas + 1e-9) === k).length };
  });
}

export function rapport(r) {
  const annee0 = Number(r.mois.debut.slice(0, 4));
  const serie = mois => valeurs(mois).map((v, i) => [annee0 + i / 12, v]);
  const total = r.couts.fourchette + r.couts.impact + r.couts.emprunt;
  const net = r.marches.map(m => m.net);
  const classes = histogramme(net, 0.1);
  const negatifs = net.filter(x => x < 0).length;
  const postes = [["Impact", r.couts.impact], ["Fourchette", r.couts.fourchette], ["Emprunt", r.couts.emprunt]];
  const choix = r.variantes.find(v => v.nom === r.choix.gagnante);

  return {
    tiles: [
      { label: "Sharpe avant coûts", value: nb(r.brut.sharpe), sub: `erreur-type ${nb(r.brut.erreur_type_sharpe)}` },
      { label: "Sharpe après coûts", value: nb(r.net.sharpe), sub: `erreur-type ${nb(r.net.erreur_type_sharpe)}` },
      { label: "Rendement net", value: pct(r.net.rendement), sub: `${pct(r.brut.rendement)} avant coûts, par an` },
      { label: "Perte maximale", value: pct(r.net.perte_maximale, 0), sub: "après coûts" }
    ],
    charts: [
      {
        type: "lines", title: "Les coûts mangent plus de la moitié du gain",
        note: `Valeur de 100 investis au départ. Les coûts prennent ${pct(total)} par an. Rendements en excès du taux sans risque.`,
        legend: [{ name: "Avant coûts", color: "--chart-1" }, { name: "Après coûts", color: "--chart-2" }],
        x: { label: "Année fictive", format: v => String(Math.round(v)), long: v => `${Math.floor(v + 1e-6)}, après ${Math.round((v - annee0) * 12)} mois`, ticks: [0, 5, 10, 15, 20].map(k => annee0 + k) },
        y: { format: v => nb(v, 0) },
        series: [{ name: "Avant coûts", color: "--chart-1", points: serie(r.mois.brut) }, { name: "Après coûts", color: "--chart-2", points: serie(r.mois.net) }],
        table: { head: ["Année", "Avant coûts", "Après coûts"], rows: r.par_an.map(a => [a.annee, pct(a.brut), pct(a.net)]) }
      },
      {
        type: "bars", title: "L'impact de marché pèse le plus lourd", showValues: true,
        note: `Coût annuel par poste, pour ${nb(r.encours, 0)} M€ gérés et une rotation de ${nb(r.rotation, 1)} fois le capital.`,
        x: { label: "" }, y: { format: v => pct(v, 1) },
        bars: postes.map(([label, value]) => ({ label, value })),
        table: { head: ["Poste", "Coût annuel"], rows: [...postes, ["Total", total]].map(([a, b]) => [a, pct(b, 2)]) }
      },
      {
        type: "lines", dots: true, includeZero: true, title: "Trop d'argent tue la stratégie",
        note: `Sharpe net selon l'encours. Les signaux sont les mêmes : seule la taille des ordres change. À 1 000 M€, le plus gros ordre dépasse ${Math.floor(r.encours_testes.at(-1).plus_gros_ordre)} jours de volume : c'est une extrapolation.`,
        x: { log: true, label: "Encours (M€, échelle logarithmique)", format: v => nb(v, 0), long: v => `${nb(v, 0)} M€`, ticks: r.encours_testes.map(e => e.encours) },
        y: { format: grad },
        series: [{ name: "Sharpe net", color: "--chart-1", points: r.encours_testes.map(e => [e.encours, e.sharpe]) }],
        table: { head: ["Encours (M€)", "Rendement net", "Sharpe net", "Plus gros ordre (jours de volume)"], rows: r.encours_testes.map(e => [e.encours, pct(e.rendement), nb(e.sharpe), nb(e.plus_gros_ordre)]) }
      },
      {
        type: "scatter", title: "Le champion de la première période déçoit ensuite",
        note: `Sharpe net de ${r.variantes.length} variantes, avant et après fin ${r.coupure.slice(0, 4)}. Sous la diagonale, la variante fait moins bien dans la seconde période.`,
        legend: [{ name: "Variante choisie", color: "--chart-2" }, { name: "Autres variantes", color: "--chart-1" }],
        x: { label: "Sharpe net avant", short: "Avant", format: grad },
        y: { label: "Sharpe net après", short: "Après", format: grad },
        points: r.variantes.map(v => ({ x: v.avant, y: v.apres, name: nomVariante(v.nom), main: v === choix })),
        table: { head: ["Variante", "Avant", "Après"], rows: [...r.variantes].sort((a, b) => b.avant - a.avant).map(v => [nomVariante(v.nom), nb(v.avant), nb(v.apres)]) }
      },
      {
        type: "bars", title: "La même stratégie, sur 100 autres marchés", labelEvery: 2,
        note: `Nombre de marchés simulés par tranche de Sharpe net sur 20 ans. Les vraies primes sont identiques partout : seule la chance change. Le Sharpe est négatif dans ${negatifs} cas sur ${net.length}.`,
        x: { label: "Sharpe net (début de la tranche)" }, y: { format: v => nb(v, 0) },
        bars: classes.map(c => ({ label: nb(c.de, 1), name: `Sharpe de ${nb(c.de, 1)} à ${nb(c.a, 1)}`, value: c.n })),
        table: { head: ["Sharpe net", "Nombre de marchés"], rows: classes.map(c => [`${nb(c.de, 1)} à ${nb(c.a, 1)}`, c.n]) }
      }
    ]
  };
}
