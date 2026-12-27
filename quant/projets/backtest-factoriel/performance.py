"""Étape 5 : mesurer la performance, et son incertitude."""
import math

import numpy as np


def sharpe(r):
    """Ratio de Sharpe annualisé de rendements mensuels en excès du taux sans risque."""
    return float(np.mean(r) / np.std(r, ddof=1) * np.sqrt(12))


def erreur_type_sharpe(r):
    """Erreur-type annualisée, pour des rendements normaux et indépendants."""
    s = np.mean(r) / np.std(r, ddof=1)
    return float(np.sqrt((1 + s**2 / 2) / len(r)) * np.sqrt(12))


def perte_maximale(r):
    """Pire baisse depuis un sommet (nombre négatif), en comptant le capital de départ."""
    valeur = np.concatenate([[1.0], np.cumprod(1 + np.asarray(r))])
    return float(np.min(valeur / np.maximum.accumulate(valeur) - 1))


def regression(y, X, retards=6):
    """MCO avec constante et erreurs-types de Newey-West. Renvoie (coefficients, erreurs-types)."""
    y = np.asarray(y, dtype=float)
    X = np.column_stack([np.ones(len(y)), np.asarray(X, dtype=float)])
    inverse = np.linalg.inv(X.T @ X)
    coef = inverse @ X.T @ y
    u = (y - X @ coef)[:, None] * X
    centre = u.T @ u
    for l in range(1, retards + 1):
        g = u[l:].T @ u[:-l]
        centre += (1 - l / (retards + 1)) * (g + g.T)
    return coef, np.sqrt(np.diag(inverse @ centre @ inverse))


def bilan(r):
    """Les chiffres d'un rapport de performance."""
    r = np.asarray(r)
    return {"rendement": float(np.mean(r) * 12), "volatilite": float(np.std(r, ddof=1) * np.sqrt(12)),
            "sharpe": sharpe(r), "erreur_type_sharpe": erreur_type_sharpe(r),
            "perte_maximale": perte_maximale(r), "mois_positifs": float(np.mean(r > 0)),
            "t_moyenne": float(np.mean(r) / np.std(r, ddof=1) * math.sqrt(len(r)))}
