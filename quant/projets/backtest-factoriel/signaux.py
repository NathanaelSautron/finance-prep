"""Étape 2 : trois signaux, calculés avec ce qui était connu à chaque date."""
import numpy as np


def derniere_publication(comptes, dates, colonne):
    """Dernière valeur publiée de `colonne`, pour chaque date et chaque titre."""
    tableau = comptes.pivot(index="publication", columns="titre", values=colonne)
    return tableau.ffill().reindex(dates, method="ffill")


def momentum(rendements):
    """Rendement cumulé sur 11 mois, du mois t - 11 au mois t - 1 : le mois t est exclu."""
    cumul = np.log1p(rendements).rolling(11).sum().shift(1)
    return np.expm1(cumul)


def standardiser(signal, univers):
    """Écrête aux centiles 2,5 et 97,5, puis centre et réduit, date par date, dans l'univers."""
    s = signal.where(univers)
    bas, haut = s.quantile(0.025, axis=1), s.quantile(0.975, axis=1)
    s = s.clip(bas, haut, axis=0)
    return s.sub(s.mean(axis=1), axis=0).div(s.std(axis=1), axis=0)


def calculer_signaux(marche, date_connue="publication"):
    """Renvoie {nom: tableau date x titre}. `date_connue="trimestre"` triche volontairement."""
    r, capi = marche.rendements, marche.capitalisation
    comptes = marche.comptes
    if date_connue == "trimestre":
        comptes = comptes.assign(publication=comptes["trimestre"]).drop_duplicates(["titre", "publication"])
    univers = capi.notna()

    def connue(colonne):
        return derniere_publication(comptes, r.index, colonne).reindex(columns=r.columns)

    bruts = {
        "value": np.log(connue("fonds_propres") / capi),
        "momentum": momentum(r),
        "qualite": connue("rentabilite"),
    }
    return {nom: standardiser(s, univers) for nom, s in bruts.items()}


def score(signaux, noms=("value", "momentum", "qualite")):
    """Moyenne des signaux choisis. Signal manquant : 0, la note d'un titre moyen."""
    univers = sum(s.notna() for s in signaux.values()) > 0
    return sum(signaux[n].fillna(0) for n in noms).div(len(noms)).where(univers)
