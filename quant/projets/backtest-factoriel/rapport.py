"""Lance tout le projet : `python rapport.py`.

Écrit `resultats.json` (les chiffres affichés sur le site) et `rapport.md`,
puis quatre graphiques dans `figures/` si matplotlib est installé.
`python rapport.py --verifier` recalcule tout et compare aux fichiers fournis, sans rien écrire.
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

import couts
import donnees
import performance as perf
import robustesse
import signaux as sig
from strategie import moyenne_univers, poids_strategie, prime_vraie, survivants

ICI = Path(__file__).resolve().parent
GRAINE = 2027
COUPURE = "2017-12-31"
N_MARCHES = 100


def autre_marche(graine):
    """La même stratégie sur un autre marché, tiré avec les mêmes primes."""
    m = donnees.simuler_marche(graine)
    w = poids_strategie(m)
    b = couts.backtest(w, m)
    return {"brut": perf.sharpe(b["brut"]), "net": perf.sharpe(b["net"]),
            "ecart": float(b["brut"].mean() * 12) - prime_vraie(w, m)}


def calculer():
    marche = donnees.simuler_marche(GRAINE)
    anomalies = donnees.controler(marche)
    if anomalies:
        raise SystemExit("Données refusées : " + " ; ".join(anomalies))
    hyp = couts.Hypotheses()
    poids = poids_strategie(marche)
    res = couts.backtest(poids, marche, hyp)
    fac = marche.facteurs.loc[res.index]
    annuel = res.mean() * 12

    def reg(X):
        coef, se = perf.regression(res["net"], X)
        noms = ["alpha", *X.columns]
        return {n: {"coef": c * (12 if n == "alpha" else 1), "t": c / e} for n, c, e in zip(noms, coef, se)}

    def variante(m, w, colonne="brut", h=hyp):
        b = couts.backtest(w, m, h)
        return {"rendement": float(b[colonne].mean() * 12), "sharpe": perf.sharpe(b[colonne])}

    vivants = survivants(marche)
    anticipe = variante(marche, poids_strategie(marche, "trimestre"))
    avec_tampon = couts.backtest(poids_strategie(marche, tampon=0.10), marche, hyp)
    signaux = sig.calculer_signaux(marche)
    essais = robustesse.essayer_variantes(marche, signaux, poids.index, hyp)
    choix = robustesse.choisir_puis_tester(essais, COUPURE)
    avant, apres = essais[essais.index <= COUPURE], essais[essais.index > COUPURE]

    with ProcessPoolExecutor() as groupe:
        marches = list(groupe.map(autre_marche, range(1, N_MARCHES + 1), chunksize=5))

    par_an = res.groupby(res.index.year)[["brut", "net"]].apply(lambda x: (1 + x).prod() - 1)
    def selon_encours(encours):
        b = couts.backtest(poids, marche, couts.Hypotheses(encours=encours))
        return {"encours": encours, "rendement": float(b["net"].mean() * 12), "sharpe": perf.sharpe(b["net"]),
                "plus_gros_ordre": float(b["part_du_volume"].max())}

    return {
        "graine": GRAINE, "coupure": COUPURE, "encours": hyp.encours,
        "univers": {"titres_total": int(marche.rendements.shape[1]), "titres_par_date": marche.parametres.n_titres,
                    "faillites": int((marche.sorties["motif"] == "faillite").sum()),
                    "rachats": int((marche.sorties["motif"] == "rachat").sum())},
        "brut": perf.bilan(res["brut"]), "net": perf.bilan(res["net"]),
        "prime_vraie": prime_vraie(poids, marche),
        "couts": {k: float(annuel[k]) for k in ("fourchette", "impact", "emprunt")},
        "rotation": float(annuel["volume"] / 2),
        "regression_marche": reg(fac[["marche"]]), "regression_facteurs": reg(fac),
        "biais": {
            "anticipation": {"honnete": perf.sharpe(res["brut"]), "triche": anticipe["sharpe"],
                             "rendement_honnete": float(annuel["brut"]), "rendement_triche": anticipe["rendement"]},
            # Titres équipondérés : ce que rapporte l'univers, sans aucune stratégie.
            "survivants": {"univers_complet": moyenne_univers(marche, res.index), "survivants": moyenne_univers(vivants, res.index),
                           # Il reste trop peu de titres au début pour un plafond de 4 % : 8 % des deux côtés.
                           "strategie_complet": variante(marche, poids_strategie(marche, plafond=0.08))["rendement"],
                           "strategie_survivants": variante(vivants, poids_strategie(vivants, plafond=0.08))["rendement"]}},
        "tampon": {"rotation": float(avec_tampon["volume"].mean() * 6), "brut": perf.sharpe(avec_tampon["brut"]),
                   "net": perf.sharpe(avec_tampon["net"]), "rendement_net": float(avec_tampon["net"].mean() * 12)},
        "encours_testes": [selon_encours(e) for e in (10, 30, 100, 300, 1000)],
        "multiplicateurs": [dict(variante(marche, poids, "net", couts.Hypotheses(multiplicateur=k)), multiplicateur=k)
                            for k in (0, 0.5, 1, 1.5, 2)],
        "variantes": [{"nom": n, "avant": perf.sharpe(avant[n]), "apres": perf.sharpe(apres[n])} for n in essais],
        "choix": choix,
        "marches": marches,
        "par_an": [{"annee": int(a), "brut": float(l["brut"]), "net": float(l["net"])} for a, l in par_an.iterrows()],
        "mois": {"debut": str(res.index[0].date()), "brut": list(map(float, res["brut"])), "net": list(map(float, res["net"]))},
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


def texte(r):
    """Le rapport de performance, en Markdown."""
    def nb(x, n=2):
        return f"{x:.{n}f}".replace(".", ",").replace("-", "−")

    def pct(x, n=1):
        return nb(100 * x, n) + " %"

    b, n, c, choix = r["brut"], r["net"], r["couts"], r["choix"]
    net_marches = np.array([m["net"] for m in r["marches"]])
    brut_marches = np.array([m["brut"] for m in r["marches"]])
    lignes = [
        "# Rapport de performance : stratégie factorielle avec coûts", "",
        f"Marché **simulé** (graine {r['graine']}), calendrier fictif, 240 mois. Fichier produit par `python rapport.py`. "
        "Ces chiffres ne disent rien d'un vrai marché.", "",
        "## Résultat", "",
        "| Mesure | Avant coûts | Après coûts |", "|---|---:|---:|",
        f"| Rendement annuel moyen | {pct(b['rendement'])} | {pct(n['rendement'])} |",
        f"| Volatilité annuelle | {pct(b['volatilite'])} | {pct(n['volatilite'])} |",
        f"| Ratio de Sharpe | {nb(b['sharpe'])} | {nb(n['sharpe'])} |",
        f"| Erreur-type du Sharpe | {nb(b['erreur_type_sharpe'])} | {nb(n['erreur_type_sharpe'])} |",
        f"| Perte maximale | {pct(b['perte_maximale'])} | {pct(n['perte_maximale'])} |",
        f"| Mois positifs | {pct(b['mois_positifs'], 0)} | {pct(n['mois_positifs'], 0)} |", "",
        f"Espérance vraie avant coûts, connue car le marché est simulé : {pct(r['prime_vraie'])} par an.", "",
        "## Coûts annuels", "",
        "| Poste | Coût |", "|---|---:|",
        f"| Fourchette | {pct(c['fourchette'], 2)} |", f"| Impact de marché | {pct(c['impact'], 2)} |",
        f"| Emprunt de titres | {pct(c['emprunt'], 2)} |", f"| **Total** | **{pct(sum(c.values()), 2)}** |", "",
        f"Encours : {r['encours']:.0f} M€. Rotation : {nb(r['rotation'], 1)} fois le capital par an.", "",
        "| Encours (M€) | Sharpe net | Plus gros ordre, en jours de volume |", "|---:|---:|---:|",
        *[f"| {e['encours']} | {nb(e['sharpe'])} | {nb(e['plus_gros_ordre'])} |" for e in r["encours_testes"]], "",
        "## Robustesse", "",
        f"- Meilleure des {len(r['variantes'])} variantes jusqu'à fin {r['coupure'][:4]} : {choix['gagnante'].replace('qualite', 'qualité')}. "
        f"Sharpe net {nb(choix['sharpe_avant'])} avant, {nb(choix['sharpe_apres'])} après.",
        f"- Meilleur Sharpe attendu du seul hasard : {nb(choix['seuil_du_hasard'])}. PSR : {pct(choix['psr'])}. DSR : {pct(choix['dsr'])}.",
        f"- Sur {len(net_marches)} autres marchés simulés avec les mêmes primes : Sharpe brut moyen {nb(brut_marches.mean())}, "
        f"Sharpe net moyen {nb(net_marches.mean())}, net négatif dans {pct((net_marches < 0).mean(), 0)} des cas.", "",
        "## Limites", "",
        "- Les signaux fonctionnent parce que la simulation les récompense. Sur un vrai marché, rien ne le garantit.",
        "- Les ordres passent au cours de clôture qui sert à calculer les signaux : c'est un peu optimiste.",
        "- L'encours, les fourchettes et la loi d'impact sont des hypothèses, pas des mesures. La taille des ordres n'est pas limitée : à partir de 300 M€, le calcul extrapole.",
        "- Ni impôts, ni dividendes, ni frais de gestion, ni appels de marge.", ""]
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

    def figure(nom, titre, x, y):
        fig, ax = plt.subplots(figsize=(8, 4.5), layout="constrained")
        ax.set(title=titre, xlabel=x, ylabel=y)
        return fig, ax, dossier / f"{nom}.png"

    brut, net = np.array(r["mois"]["brut"]), np.array(r["mois"]["net"])
    annees = int(r["mois"]["debut"][:4]) + np.arange(len(brut) + 1) / 12
    fig, ax, f = figure("valeur", "Valeur de 100 investis (marché simulé)", "Année fictive", "Valeur")
    for serie, nom in ((brut, "Avant coûts"), (net, "Après coûts")):
        ax.plot(annees, 100 * np.concatenate([[1], np.cumprod(1 + serie)]), label=nom)
    ax.legend()
    fig.savefig(f, dpi=150)
    fig, ax, f = figure("encours", "Le Sharpe net baisse avec l'encours", "Encours (M€, échelle log)", "Sharpe net")
    ax.semilogx([e["encours"] for e in r["encours_testes"]], [e["sharpe"] for e in r["encours_testes"]], "o-")
    fig.savefig(f, dpi=150)
    fig, ax, f = figure("variantes", "42 variantes, avant et après la coupure", "Sharpe net avant", "Sharpe net après")
    ax.scatter([v["avant"] for v in r["variantes"]], [v["apres"] for v in r["variantes"]])
    fig.savefig(f, dpi=150)
    fig, ax, f = figure("marches", "Même stratégie, 100 marchés simulés", "Sharpe net sur 20 ans", "Nombre de marchés")
    ax.hist([m["net"] for m in r["marches"]], bins=15)
    fig.savefig(f, dpi=150)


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
