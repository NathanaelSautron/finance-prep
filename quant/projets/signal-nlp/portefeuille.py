"""Étape 5 : des prévisions aux positions, puis au gain après coûts."""
import numpy as np
import pandas as pd

AGE_MAX = 10     # séances : une dépêche plus ancienne est oubliée


def signal(prevision, utilisable, titres, rendements, demi_vie):
    """Tableau séance x titre : somme des prévisions, chacune divisée par deux à chaque demi-vie."""
    s = np.zeros(rendements.shape)
    j = rendements.columns.get_indexer(titres)
    for p, u, i in zip(prevision, utilisable, j):
        if np.isfinite(p):
            fin = min(u + AGE_MAX, len(s))
            s[u:fin, i] += p * 0.5 ** (np.arange(fin - u) / demi_vie)
    return s


def poids_cibles(s):
    """+100 % réparti sur les signaux positifs, -100 % sur les négatifs, au prorata."""
    hausse, baisse = np.clip(s, 0, None), np.clip(-s, 0, None)
    if hausse.sum() == 0 or baisse.sum() == 0:
        return np.zeros_like(s)                     # une seule jambe : on ne prend pas position
    return hausse / hausse.sum() - baisse / baisse.sum()


def backtest(s, rendements, debut, fin, vitesse=1.0, cout=0.0005, emprunt=0.01, delai=0):
    """Une ligne par séance gagnée. Ordres à la clôture de t, gain sur la séance t+1.

    `vitesse` : part de l'écart à la cible comblée chaque jour.
    `cout` : fraction payée sur chaque euro échangé. `emprunt` : taux annuel sur la vente.
    `delai` : nombre de séances entre le signal et l'ordre."""
    r = rendements.to_numpy()
    w = np.zeros(r.shape[1])
    lignes = []
    for t in range(debut, fin - 1):
        nouveau = w + vitesse * (poids_cibles(s[t - delai]) - w)
        echange = np.abs(nouveau - w).sum()
        brut = nouveau @ r[t + 1]
        frais = cout * echange + emprunt / 252 * np.clip(-nouveau, 0, None).sum()
        lignes.append((brut, brut - frais, echange, frais))
        w = nouveau * (1 + r[t + 1]) / (1 + brut)   # les poids dérivent ; gain compté avant frais
    return pd.DataFrame(lignes, index=rendements.index[debut + 1:fin], columns=["brut", "net", "echange", "frais"])
