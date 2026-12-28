"""Étape 6 : essayer de casser son propre résultat."""
import numpy as np

from decoupage import cible


def melanger_titres(rendements, utilisable, titres, n_melanges, graine=0):
    """Cibles sans lien avec les textes : chaque titre reçoit les cours d'un titre tiré au sort.

    Les dates ne bougent pas : deux reprises d'une même nouvelle gardent des cibles qui se chevauchent."""
    rng = np.random.default_rng(graine)
    noms = rendements.columns.to_numpy()
    j = rendements.columns.get_indexer(titres)
    return np.column_stack([cible(rendements, utilisable, rng.permutation(noms)[j]) for _ in range(n_melanges)])


def valeur_p(observee, placebos):
    """Part des essais sans lien au moins aussi bons, en comptant l'essai observé."""
    placebos = np.asarray(placebos)
    return float((1 + (placebos >= observee).sum()) / (1 + len(placebos)))
