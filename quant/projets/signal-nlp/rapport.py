"""Lance tout le projet : `python rapport.py`.

Écrit `resultats.json` (les chiffres affichés sur le site) et `rapport.md`,
puis quatre graphiques dans `figures/` si matplotlib est installé.
`python rapport.py --verifier` recalcule tout et compare aux fichiers fournis, sans rien écrire.
"""
import os

for _v in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ.setdefault(_v, "1")          # les calculs sont déjà répartis entre processus

import json
import sys
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from pathlib import Path

import numpy as np

import decoupage as dec
import donnees
import performance as perf
import portefeuille as ptf
from modele import correlation, prevoir
from robustesse import melanger_titres, valeur_p
from texte import nettoyer, ton

ICI = Path(__file__).resolve().parent
GRAINE = 2027
DEBUT, SCELLE, FIN = 504, 1512, 2016       # apprentissage seul, puis choix, puis période scellée
PENALITES = (1, 3, 10, 30, 100, 300)
MIN_TEXTES = (2, 20)
DEMI_VIES = (2, 5, 10)
VITESSES = (1.0, 0.5, 0.25)
N_MELANGES = 200
N_UNIVERS = 40


class Etude:
    """Un univers et tout ce que les découpages réutilisent."""

    def __init__(self, univers):
        self.univers = univers
        d = self.univers.depeches
        self.r, self.titres, self.u = self.univers.rendements, d["titre"].to_numpy(), d["utilisable"].to_numpy()
        self.mots = [nettoyer(t) for t in d["texte"]]
        self.y = dec.cible(self.r, self.u, self.titres)
        self.ton = np.array([ton(m) for m in self.mots])
        # Dépêches dont la cible est entièrement connue avant la période scellée.
        self.n_choix = int((self.u < SCELLE - donnees.HORIZON).sum())
        self.u_choix = self.u[:self.n_choix]

    def valider(self, genre, penalite, min_textes, y=None, **options):
        """Prévisions sur la période de choix, selon le découpage demandé."""
        y = self.y[:self.n_choix] if y is None else y
        coupe = {"hasard": lambda: dec.au_hasard(self.u_choix, **options),
                 "blocs": lambda: dec.par_blocs(self.u_choix, **options),
                 "marche_avant": lambda: dec.marche_avant(self.u_choix, DEBUT, SCELLE)}[genre]()
        return prevoir(self.mots[:self.n_choix], y, coupe, penalite, min_textes)

    def noter(self, prevision, y=None):
        """Corrélation sur les années 3 à 6 : les mêmes dépêches pour tous les découpages."""
        y = self.y if y is None else y
        m = self.u_choix >= DEBUT
        return correlation(prevision[:self.n_choix][m], y[:self.n_choix][m])

    def backtest(self, prevision, debut, fin, demi_vie, vitesse=1.0, utilisable=None, **options):
        u = self.u if utilisable is None else utilisable
        s = ptf.signal(prevision, u, self.titres, self.r, demi_vie)
        return ptf.backtest(s, self.r, debut, fin, vitesse, **options)


@lru_cache(maxsize=1)
def etude_principale():
    return Etude(donnees.simuler_univers(GRAINE))


def meilleur_reglage(reglages, genre):
    """Le réglage que choisirait quelqu'un qui ne croit que cette validation."""
    return max((x for x in reglages if x["genre"] == genre), key=lambda x: x["correlation"])


def essayer_portefeuilles(e, sources):
    """Sharpe net de chaque portefeuille, sur la période de choix seulement."""
    return [{"source": n, "demi_vie": h, "vitesse": v,
             "sharpe_net": perf.sharpe(e.backtest(p, DEBUT, SCELLE, h, v)["net"])}
            for n, p in sources.items() for h in DEMI_VIES for v in VITESSES]


def meilleur_portefeuille(essais):
    """L'essai qui a le meilleur Sharpe net."""
    return max(essais, key=lambda x: x["sharpe_net"])


def _reglage(args):
    e = etude_principale()
    genre, penalite, min_textes, options = args
    return e.noter(e.valider(genre, penalite, min_textes, **options))


def _melange(args):
    """Corrélations obtenues avec des cours rendus à d'autres titres."""
    e = etude_principale()
    genre, penalite, min_textes, graine, n = args
    y = melanger_titres(e.r, e.u_choix, e.titres[:e.n_choix], n, graine)
    p = e.valider(genre, penalite, min_textes, y)
    return [e.noter(p[:, k], y[:, k]) for k in range(n)]


def _autre_univers(args):
    """Le même protocole, réglages compris, sur un autre univers."""
    graine, derive, choix = args
    e = Etude(donnees.simuler_univers(graine, donnees.Parametres(derive=derive)))
    h, m = choix["hasard"], choix["marche_avant"]
    p = prevoir(e.mots, e.y, dec.marche_avant(e.u, DEBUT, FIN), m["penalite"], m["min_textes"])
    sortie = {"hasard": e.noter(e.valider("hasard", h["penalite"], h["min_textes"])), "marche_avant": e.noter(p),
              "dictionnaire": e.noter(e.ton), "verite": e.noter(e.univers.verite["force"].to_numpy())}
    for nom, prevision in (("sharpe_ridge", p), ("sharpe_dictionnaire", e.ton)):
        b = e.backtest(prevision, DEBUT, FIN, choix["demi_vie"], choix["vitesse"])
        sortie[nom] = perf.sharpe(b["net"])
    return sortie


def calculer():
    e = etude_principale()
    anomalies = donnees.controler(e.univers)
    if anomalies:
        raise SystemExit("Données refusées : " + " ; ".join(anomalies))
    verite = e.univers.verite

    with ProcessPoolExecutor() as groupe:
        # 1. Choix du modèle : mêmes réglages, deux façons de les juger.
        grille = [(g, p, m, {}) for g in ("hasard", "marche_avant") for m in MIN_TEXTES for p in PENALITES]
        reglages = [{"genre": g, "penalite": p, "min_textes": m, "correlation": c}
                    for (g, p, m, _), c in zip(grille, groupe.map(_reglage, grille))]
        meilleur = {g: meilleur_reglage(reglages, g) for g in ("hasard", "marche_avant")}
        tricheur = (meilleur["hasard"]["penalite"], meilleur["hasard"]["min_textes"])
        honnete = (meilleur["marche_avant"]["penalite"], meilleur["marche_avant"]["min_textes"])

        # 2. Purge : le modèle qui mémorise le plus, avec des blocs de plus en plus courts.
        cas = [(n, purge) for n in (5, 15, 45) for purge in (0, donnees.HORIZON)]
        notes = groupe.map(_reglage, [("blocs", *tricheur, {"n_blocs": n, "purge": q}) for n, q in cas])
        purge = [{"blocs": n, "purge": q, "correlation": c} for (n, q), c in zip(cas, notes)]

        # 3. Cours rendus à d'autres titres : il n'y a plus rien à trouver.
        taches = [(g, *r, 100 + k, N_MELANGES // 8) for g, r in (("hasard", tricheur), ("marche_avant", honnete)) for k in range(8)]
        lots = list(groupe.map(_melange, taches))
        placebo = {"hasard": sum(lots[:8], []), "marche_avant": sum(lots[8:], [])}
        melanges = melanger_titres(e.r, e.u_choix, e.titres[:e.n_choix], N_MELANGES, 200)
        placebo["dictionnaire"] = [e.noter(e.ton, melanges[:, k]) for k in range(N_MELANGES)]

        # 4. Prévisions faites pas à pas, puis choix du portefeuille sur la période de choix.
        prevision = prevoir(e.mots, e.y, dec.marche_avant(e.u, DEBUT, FIN), *honnete)
        sources = {"ridge": prevision, "dictionnaire": e.ton}
        essais = essayer_portefeuilles(e, sources)
        gagnant = meilleur_portefeuille(essais)
        retenu = (sources[gagnant["source"]], gagnant["demi_vie"], gagnant["vitesse"])

        def essayer(**options):
            return perf.sharpe(e.backtest(retenu[0], DEBUT, SCELLE, *retenu[1:], **options)["net"])

        sans_heure = donnees.seance_utilisable(e.univers.depeches["publication"], e.r.index, 24)
        delais = [{"delai": k, "sharpe_net": essayer(delai=k)} for k in (0, 1, 2, 3, 5)]
        couts = [{"cout": c, "sharpe_net": essayer(cout=c)} for c in (0, 0.00025, 0.0005, 0.001, 0.0015, 0.002)]

        # 5. Ouverture de la période scellée : tous les choix sont faits. Le perdant est mesuré pour information.
        choix_periode, scelle = (e.backtest(retenu[0], a, b, *retenu[1:]) for a, b in ((DEBUT, SCELLE), (SCELLE, FIN)))
        autre = "ridge" if gagnant["source"] == "dictionnaire" else "dictionnaire"
        # Le perdant garde ses propres meilleurs réglages.
        dauphin = meilleur_portefeuille([x for x in essais if x["source"] == autre])
        scelle_dauphin = e.backtest(sources[autre], SCELLE, FIN, dauphin["demi_vie"], dauphin["vitesse"])
        connu = e.u < FIN - donnees.HORIZON

        # 6. Le même protocole ailleurs, avec puis sans rien à prévoir.
        choix = {"hasard": meilleur["hasard"], "marche_avant": meilleur["marche_avant"],
                 "demi_vie": gagnant["demi_vie"], "vitesse": gagnant["vitesse"]}
        derive = e.univers.parametres.derive
        autres = list(groupe.map(_autre_univers, [(g, derive, choix) for g in range(1, N_UNIVERS + 1)]))
        sans_signal = list(groupe.map(_autre_univers, [(g, 0.0, choix) for g in range(101, 101 + N_UNIVERS // 2)]))

    def mesurer(p, debut, fin):
        return perf.correlation_par_mois(p[connu], e.y[connu], e.u[connu], debut, fin)

    observe = {g: x["correlation"] for g, x in meilleur.items()} | {"dictionnaire": e.noter(e.ton)}
    nette = {n: e.noter(p) for n, p in sources.items()}
    return {
        "graine": GRAINE,
        "donnees": {"depeches": len(e.u), "nouvelles": int(verite["nouvelle"].nunique()), "reprises": float(verite["reprise"].mean()),
                    "titres": e.r.shape[1], "seances": e.r.shape[0], "choix": int((e.u_choix >= DEBUT).sum()),
                    "du_soir": float((e.univers.depeches["publication"].dt.hour >= donnees.HEURE_LIMITE).mean())},
        "reglages": reglages, "meilleur": meilleur, "purge": purge,
        "correlations": dict(nette, verite=e.noter(verite["force"].to_numpy())),
        "correlations_mois": {n: {"choix": mesurer(p, DEBUT, SCELLE), "scelle": mesurer(p, SCELLE, FIN)} for n, p in sources.items()},
        "placebo": {g: {"moyenne": float(np.mean(v)), "maximum": float(np.max(v)), "essais": len(v),
                        "valeur_p": valeur_p(observe[g], v), "valeurs": v} for g, v in placebo.items()},
        "essais": essais, "gagnant": gagnant, "dauphin": dauphin,
        "choix": perf.bilan(choix_periode), "scelle": perf.bilan(scelle), "scelle_dauphin": perf.bilan(scelle_dauphin),
        "delais": delais, "couts": couts,
        "heure_ignoree": perf.sharpe(e.backtest(retenu[0], DEBUT, SCELLE, *retenu[1:], utilisable=sans_heure)["net"]),
        "autres_univers": autres, "sans_signal": sans_signal,
        # Une valeur par semaine : assez pour tracer la courbe.
        "valeur": {n: [float(x) for x in np.cumprod(1 + np.concatenate([choix_periode[n], scelle[n]]))[4::5]] for n in ("brut", "net")},
        "valeur_scelle": (SCELLE - DEBUT) / 252,
    }


def arrondir(x):
    if isinstance(x, float):
        return round(x, 6)
    if isinstance(x, dict):
        return {k: arrondir(v) for k, v in x.items()}
    return [arrondir(v) for v in x] if isinstance(x, list) else x


def ecarts(a, b, chemin=""):
    """Différences entre deux résultats, à 0,00001 près."""
    if isinstance(a, dict) and isinstance(b, dict) and a.keys() == b.keys():
        return [e for k in a for e in ecarts(a[k], b[k], f"{chemin}/{k}")]
    if isinstance(a, list) and isinstance(b, list) and len(a) == len(b):
        return [e for i in range(len(a)) for e in ecarts(a[i], b[i], f"{chemin}/{i}")]
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return [] if abs(a - b) <= 1e-5 else [f"{chemin} : {a} au lieu de {b}"]
    return [] if a == b else [f"{chemin} : {a} au lieu de {b}"]


NOMS = {"ridge": "régression ridge", "dictionnaire": "dictionnaire"}


def texte(r):
    """Le rapport, en Markdown."""
    def nb(x, n=2):
        return f"{x:.{n}f}".replace(".", ",").replace("-", "−")

    def pct(x, n=1):
        return nb(100 * x, n) + " %"

    def moyenne(liste, cle):
        return float(np.mean([x[cle] for x in liste]))

    h, m, g = r["meilleur"]["hasard"], r["meilleur"]["marche_avant"], r["gagnant"]
    c, s, d = r["choix"], r["scelle"], r["donnees"]
    cm = r["correlations_mois"]
    a, v = r["autres_univers"], r["sans_signal"]
    lignes = [
        "# Rapport : un signal tiré de dépêches, validé dans le temps", "",
        f"Univers **simulé** (graine {r['graine']}), calendrier fictif : {d['titres']} titres, {d['seances']} séances, {d['depeches']} dépêches. "
        "Fichier produit par `python rapport.py`. Ces chiffres ne disent rien d'un vrai marché.", "",
        "## Le même type de modèle, jugé de deux façons", "",
        "Corrélation de rangs entre prévision et rendement des cinq séances suivantes, années 3 à 6.", "",
        "| Méthode | Corrélation |", "|---|---:|",
        f"| Validation au hasard, meilleur réglage (pénalité {h['penalite']}, mots vus {h['min_textes']} fois) | {nb(h['correlation'], 3)} |",
        f"| Validation dans le temps, meilleur réglage (pénalité {m['penalite']}, mots vus {m['min_textes']} fois) | {nb(m['correlation'], 3)} |",
        f"| Dictionnaire, sans apprentissage | {nb(r['correlations']['dictionnaire'], 3)} |",
        f"| Force réelle de la nouvelle, inconnue en pratique | {nb(r['correlations']['verite'], 3)} |", "",
        "## Portefeuille", "",
        f"Retenu sur les années 3 à 6 parmi {len(r['essais'])} essais : {NOMS[g['source']]}, demi-vie de {g['demi_vie']} séances, "
        f"{pct(g['vitesse'], 0)} de l'écart à la cible comblé chaque jour.", "",
        "| Mesure | Années 3 à 6 (choix) | Années 7 et 8 (scellées) |", "|---|---:|---:|",
        f"| Sharpe avant coûts | {nb(c['sharpe_brut'])} | {nb(s['sharpe_brut'])} |",
        f"| Sharpe après coûts | {nb(c['sharpe_net'])} | {nb(s['sharpe_net'])} |",
        f"| Erreur-type du Sharpe | {nb(c['erreur_type'])} | {nb(s['erreur_type'])} |",
        f"| Rendement annuel net | {pct(c['rendement_net'])} | {pct(s['rendement_net'])} |",
        f"| Coûts annuels | {pct(c['frais'])} | {pct(s['frais'])} |",
        f"| Volatilité annuelle | {pct(c['volatilite'])} | {pct(s['volatilite'])} |",
        f"| Perte maximale | {pct(c['perte_maximale'])} | {pct(s['perte_maximale'])} |", "",
        f"Pour comparer, {NOMS[r['dauphin']['source']]} : Sharpe net de {nb(r['dauphin']['sharpe_net'])}, puis {nb(r['scelle_dauphin']['sharpe_net'])}.", "",
        "| Corrélation mensuelle moyenne (statistique t) | Années 3 à 6 | Années 7 et 8 |", "|---|---:|---:|",
        *[f"| {NOMS[n].capitalize()} | {nb(cm[n]['choix']['moyenne'], 3)} ({nb(cm[n]['choix']['t'], 1)}) | {nb(cm[n]['scelle']['moyenne'], 3)} ({nb(cm[n]['scelle']['t'], 1)}) |" for n in NOMS], "",
        "## Robustesse", "",
        f"- Cours rendus à d'autres titres, {r['placebo']['hasard']['essais']} mélanges : la validation au hasard trouve encore {nb(r['placebo']['hasard']['moyenne'], 3)} en moyenne, "
        f"la validation dans le temps {nb(r['placebo']['marche_avant']['moyenne'], 3)}. Valeur p : {nb(r['placebo']['marche_avant']['valeur_p'], 3)} pour la ridge dans le temps, {nb(r['placebo']['dictionnaire']['valeur_p'], 3)} pour le dictionnaire.",
        f"- {len(v)} univers sans rien à prévoir : {nb(moyenne(v, 'hasard'), 3)} au hasard, {nb(moyenne(v, 'marche_avant'), 3)} dans le temps.",
        f"- {len(a)} autres univers avec signal : {nb(moyenne(a, 'hasard'), 3)} au hasard, {nb(moyenne(a, 'marche_avant'), 3)} dans le temps, {nb(moyenne(a, 'dictionnaire'), 3)} pour le dictionnaire.",
        f"- Dans ces univers, Sharpe net moyen sur six ans : {nb(moyenne(a, 'sharpe_ridge'))} pour la ridge, {nb(moyenne(a, 'sharpe_dictionnaire'))} pour le dictionnaire. Les deux y utilisent la demi-vie et la vitesse retenues ci-dessus.",
        f"- Un ordre passé une séance plus tard : Sharpe net de {nb(r['delais'][1]['sharpe_net'])} au lieu de {nb(r['delais'][0]['sharpe_net'])}.",
        f"- Si l'on ignore l'heure de publication, le Sharpe net affiché monte à {nb(r['heure_ignoree'])}. C'est une tricherie.", "",
        "## Limites", "",
        "- Le signal existe parce que la simulation l'a créé. Sur un vrai marché, rien ne le garantit.",
        "- Le dictionnaire et les dépêches utilisent les mêmes mots de ton : le dictionnaire part donc avantagé.",
        "- Les dépêches sont courtes et régulières. De vrais textes sont plus variés, avec des négations et de l'ironie.",
        "- Le coût est le même pour tous les titres et ne dépend pas de la taille des ordres. Le taux d'emprunt aussi est supposé.",
        "- Une reprise compte comme une nouvelle dépêche dans le signal.", ""]
    return "\n".join(lignes)


def dessiner(r):
    """Quatre graphiques, seulement si matplotlib est installé."""
    try:
        import matplotlib
    except ImportError:
        print("matplotlib absent : pas de graphiques (pip install matplotlib).")
        return
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    dossier = ICI / "figures"
    dossier.mkdir(exist_ok=True)

    def figure(titre, x, y):
        fig, ax = plt.subplots(figsize=(8, 4.5), layout="constrained")
        ax.set(title=titre, xlabel=x, ylabel=y)
        return fig, ax

    fig, ax = figure("Le même modèle, jugé de deux façons", "Pénalité (échelle log)", "Corrélation de rangs")
    for g, nom in (("hasard", "Au hasard"), ("marche_avant", "Dans le temps")):
        pts = [x for x in r["reglages"] if x["genre"] == g and x["min_textes"] == 2]
        ax.semilogx([x["penalite"] for x in pts], [x["correlation"] for x in pts], "o-", label=nom)
    ax.axhline(r["correlations"]["verite"], ls="--", color="gray", label="Force réelle de la nouvelle")
    ax.legend()
    fig.savefig(dossier / "validation.png", dpi=150)
    fig, ax = figure("Cours rendus à d'autres titres", "Corrélation de rangs", "Nombre de mélanges")
    for g, nom in (("hasard", "Au hasard"), ("marche_avant", "Dans le temps")):
        ax.hist(r["placebo"][g]["valeurs"], bins=20, alpha=0.7, label=nom)
    ax.legend()
    fig.savefig(dossier / "placebo.png", dpi=150)
    fig, ax = figure("Valeur de 100 investis (univers simulé)", "Années depuis le début du portefeuille", "Valeur")
    for n, nom in (("brut", "Avant coûts"), ("net", "Après coûts")):
        ax.plot(np.arange(len(r["valeur"][n]) + 1) * 5 / 252, 100 * np.array([1, *r["valeur"][n]]), label=nom)
    ax.axvline(r["valeur_scelle"], ls="--", color="gray")
    ax.legend()
    fig.savefig(dossier / "valeur.png", dpi=150)
    fig, ax = figure("Le coût décide", "Coût par euro échangé (points de base)", "Sharpe net")
    ax.plot([1e4 * c["cout"] for c in r["couts"]], [c["sharpe_net"] for c in r["couts"]], "o-")
    fig.savefig(dossier / "couts.png", dpi=150)


def main():
    resultats = arrondir(calculer())
    if "--verifier" in sys.argv:
        fournis = json.loads((ICI / "resultats.json").read_text(encoding="utf-8"))
        problemes = ecarts(resultats, fournis)
        if texte(fournis) != (ICI / "rapport.md").read_text(encoding="utf-8"):
            problemes.append("rapport.md ne correspond pas à resultats.json")
        if problemes:
            raise SystemExit("Résultats différents :\n" + "\n".join(problemes[:10]))
        print("Résultats identiques aux fichiers fournis.")
        return
    (ICI / "resultats.json").write_text(json.dumps(resultats, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    (ICI / "rapport.md").write_text(texte(resultats), encoding="utf-8", newline="\n")
    dessiner(resultats)
    print(texte(resultats))


if __name__ == "__main__":
    main()
