"""Étape 5 : mesurer un signal et un portefeuille, avec leur incertitude."""
import numpy as np

from modele import correlation


def correlation_par_mois(prevision, y, utilisable, debut, fin, mois=21):
    """Corrélation de rangs mois par mois : moyenne et statistique t."""
    u = np.asarray(utilisable)
    valeurs = []
    for a in range(debut, fin, mois):
        m = (u >= a) & (u < min(a + mois, fin)) & np.isfinite(prevision)
        if m.sum() >= 20:
            valeurs.append(correlation(prevision[m], y[m]))
    v = np.array(valeurs)
    return {"moyenne": float(v.mean()), "t": float(v.mean() / v.std(ddof=1) * np.sqrt(len(v))), "mois": len(v)}


def sharpe(r):
    """Ratio de Sharpe annualisé de rendements quotidiens d'un portefeuille autofinancé."""
    return float(np.mean(r) / np.std(r, ddof=1) * np.sqrt(252))


def erreur_type_sharpe(r):
    """Erreur-type annualisée, pour des rendements normaux et indépendants."""
    s = np.mean(r) / np.std(r, ddof=1)
    return float(np.sqrt((1 + s**2 / 2) / len(r)) * np.sqrt(252))


def perte_maximale(r):
    """Pire baisse depuis un sommet (nombre négatif), en comptant le capital de départ."""
    valeur = np.concatenate([[1.0], np.cumprod(1 + np.asarray(r))])
    return float(np.min(valeur / np.maximum.accumulate(valeur) - 1))


def bilan(b):
    """Les chiffres d'un backtest, avant et après coûts."""
    net = b["net"]
    return {"sharpe_brut": sharpe(b["brut"]), "sharpe_net": sharpe(net), "erreur_type": erreur_type_sharpe(net),
            "rendement_brut": float(b["brut"].mean() * 252), "rendement_net": float(net.mean() * 252),
            "volatilite": float(net.std() * np.sqrt(252)), "perte_maximale": perte_maximale(net),
            "echange_par_jour": float(b["echange"].mean()), "frais": float(b["frais"].mean() * 252)}
