"""Étape 4 : une régression ridge sur les mots, jugée par corrélation de rangs."""
import numpy as np

from texte import apprendre_vocabulaire, vectoriser


def ridge(X, y, penalite):
    """Coefficients qui minimisent ||y - moyenne - X b||² + penalite ||b||²."""
    A = (X.T @ X).toarray()
    A[np.diag_indices_from(A)] += penalite
    return np.linalg.solve(A, X.T @ (y - y.mean(axis=0)))


def prevoir(textes, y, decoupage, penalite=100.0, min_textes=2):
    """Prévisions hors apprentissage ; NaN pour une dépêche jamais testée.

    `y` peut avoir plusieurs colonnes : chacune est alors prévue à part."""
    prevision = np.full(y.shape, np.nan)
    for app, test in decoupage:
        if len(test) == 0:
            continue
        vocabulaire = apprendre_vocabulaire([textes[i] for i in app], min_textes)
        coef = ridge(vectoriser([textes[i] for i in app], vocabulaire), y[app], penalite)
        prevision[test] = vectoriser([textes[i] for i in test], vocabulaire) @ coef
    return prevision


def rangs(x):
    """Rangs de 0 à n-1 ; les ex aequo partagent leur rang moyen."""
    _, inverse, effectif = np.unique(x, return_inverse=True, return_counts=True)
    fin = np.cumsum(effectif)
    return (fin - (effectif + 1) / 2)[inverse]


def correlation(prevision, y):
    """Corrélation de rangs (Spearman), sur les dépêches qui ont une prévision."""
    ok = np.isfinite(prevision)
    return float(np.corrcoef(rangs(prevision[ok]), rangs(y[ok]))[0, 1])
