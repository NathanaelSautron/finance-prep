"""Étape 4 : ce que coûtent les ordres et les ventes à découvert."""
from dataclasses import dataclass

import numpy as np
import pandas as pd


@dataclass(frozen=True)
class Hypotheses:
    encours: float = 100.0            # M€, supposé constant
    multiplicateur: float = 1.0       # 0 : sans coûts ; 2 : coûts doublés
    impact_y: float = 1.0             # constante de la loi en racine carrée
    emprunt_courant: float = 0.004    # par an
    emprunt_difficile: float = 0.04   # par an, pour les 10 % de titres les plus petits


def demi_fourchette(capi):
    """Demi-fourchette en fraction du prix : 8 points de base pour 1 Md€, plus pour les petites."""
    return np.clip(0.0008 * (np.asarray(capi, dtype=float) / 1000) ** -0.35, 0.00015, 0.006)


def poids_derives(poids, rendements):
    """Poids en fin de mois, avant tout ordre, quand les cours ont bougé."""
    return poids * (1 + rendements) / (1 + np.sum(poids * rendements))


def cout_ordres(ordres, encours, demi_spread, vol_jour, volume_jour, y=1.0):
    """Coût en fraction du capital : (fourchette, impact). `ordres` : variations de poids."""
    taille = np.abs(ordres)
    fourchette = np.sum(taille * demi_spread)
    participation = taille * encours / volume_jour
    impact_moyen = 2 / 3 * y * vol_jour * np.sqrt(participation)
    return fourchette, np.sum(taille * impact_moyen)


def cout_emprunt(poids, capi, hyp):
    """Coût mensuel d'emprunt des titres vendus à découvert."""
    seuil = np.nanpercentile(capi, 10)
    taux = np.where(capi <= seuil, hyp.emprunt_difficile, hyp.emprunt_courant)
    return np.sum(np.maximum(-poids, 0) * taux) / 12


def backtest(poids, marche, hyp=Hypotheses()):
    """Rendements mensuels bruts et nets. Les poids fixés fin t gagnent le rendement de t + 1.

    `volume` : somme des ordres, en fraction du capital. `part_du_volume` : le plus gros ordre du mois,
    rapporté au volume quotidien du titre (2 = deux jours entiers d'échanges).
    """
    r = marche.rendements
    toutes = r.index
    vol = marche.vol_jour.to_numpy()
    precedent = np.zeros(r.shape[1])
    lignes, index = [], []
    for d in poids.index:
        t = toutes.get_loc(d)
        if t + 1 >= len(toutes):
            break
        w = poids.loc[d].to_numpy()
        capi = marche.capitalisation.loc[d].to_numpy()
        volume = marche.volume_jour.loc[d].to_numpy()
        ordres = w - precedent
        actif = ordres != 0
        spread, impact = cout_ordres(ordres[actif], hyp.encours, demi_fourchette(capi[actif]),
                                     vol[actif], volume[actif], hyp.impact_y)
        emprunt = cout_emprunt(w, capi, hyp)
        suivant = r.iloc[t + 1].to_numpy()
        if np.isnan(suivant[w != 0]).any():
            # Le compter pour 0 effacerait la perte d'une faillite sans dernier cours.
            raise ValueError(f"rendement manquant sur un titre détenu, après le {d.date()}")
        suivant = np.nan_to_num(suivant)
        brut = np.sum(w * suivant)
        m = hyp.multiplicateur
        lignes.append((brut, m * spread, m * impact, m * emprunt, np.abs(ordres).sum(),
                       np.max(np.abs(ordres[actif]) * hyp.encours / volume[actif], initial=0)))
        index.append(toutes[t + 1])
        # Un titre sorti de la cote est soldé en espèces : plus de position, pas d'ordre.
        encore_cote = marche.capitalisation.iloc[t + 1].notna().to_numpy()
        precedent = np.where(encore_cote, poids_derives(w, suivant), 0)
    res = pd.DataFrame(lignes, index=index, columns=["brut", "fourchette", "impact", "emprunt", "volume", "part_du_volume"])
    res["net"] = res["brut"] - res["fourchette"] - res["impact"] - res["emprunt"]
    return res
