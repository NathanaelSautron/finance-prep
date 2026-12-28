"""Étape 3 : la cible à prévoir, et quatre façons de séparer apprentissage et test."""
import numpy as np

from donnees import HORIZON


def cible(rendements, utilisable, titres, horizon=HORIZON):
    """Rendement cumulé des séances u+1 à u+horizon, moins la moyenne de tous les titres."""
    r = rendements.to_numpy()
    relatif = r - r.mean(axis=1, keepdims=True)
    cumul = np.vstack([np.zeros(r.shape[1]), np.cumsum(relatif, axis=0)])   # cumul[t] : séances 0 à t-1
    u = np.asarray(utilisable)
    j = rendements.columns.get_indexer(titres)
    return cumul[u + horizon + 1, j] - cumul[u + 1, j]


def au_hasard(utilisable, n_blocs=5, graine=0):
    """Validation croisée classique : chaque dépêche va dans un bloc tiré au sort."""
    bloc = np.random.default_rng(graine).permutation(len(utilisable)) % n_blocs
    for b in range(n_blocs):
        yield np.flatnonzero(bloc != b), np.flatnonzero(bloc == b)


def par_blocs(utilisable, n_blocs=5, purge=0, embargo=0):
    """Blocs de temps. L'apprentissage est pris avant et après le bloc de test.

    `purge` : écart minimal, en séances, entre une dépêche d'apprentissage et le bloc de test.
    `embargo` : séances de plus à écarter après le bloc de test."""
    u = np.asarray(utilisable)
    bornes = np.linspace(u.min(), u.max() + 1, n_blocs + 1).astype(int)
    for a, b in zip(bornes[:-1], bornes[1:]):
        avant = u < a - purge
        apres = u >= b + purge + embargo
        yield np.flatnonzero(avant | apres), np.flatnonzero((u >= a) & (u < b))


def marche_avant(utilisable, debut, fin, pas=126, purge=HORIZON):
    """Apprend sur tout le passé, prévoit les `pas` séances suivantes, puis recommence."""
    u = np.asarray(utilisable)
    for a in range(debut, fin, pas):
        test = (u >= a) & (u < min(a + pas, fin))
        yield np.flatnonzero(u < a - purge), np.flatnonzero(test)
