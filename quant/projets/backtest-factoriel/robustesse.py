"""Étape 6 : essayer de casser son propre résultat."""
import math
from itertools import product
from statistics import NormalDist

import numpy as np
import pandas as pd

import couts
import portefeuille
import signaux as sig
from performance import sharpe

COMBINAISONS = [("value",), ("momentum",), ("qualite",), ("value", "momentum"), ("value", "qualite"),
                ("momentum", "qualite"), ("value", "momentum", "qualite")]


def essayer_variantes(marche, signaux, dates, hyp):
    """Rendements nets de 42 variantes : 7 combinaisons, 3 largeurs, avec ou sans tampon."""
    series = {}
    for noms, part, tampon in product(COMBINAISONS, (0.10, 0.20, 0.30), (0.0, 0.10)):
        # Avec 10 % des titres (30 lignes), un plafond de 4 % serait trop serré.
        plafond = 0.05 if part == 0.10 else 0.04
        poids = portefeuille.construire(sig.score(signaux, noms), marche.capitalisation, dates,
                                        part=part, plafond=plafond, tampon=tampon)
        nom = f"{'+'.join(noms)} | {part:.0%} | {'tampon' if tampon else 'sans tampon'}"
        series[nom] = couts.backtest(poids, marche, hyp)["net"]
    return pd.DataFrame(series)


def psr(r, reference=0.0):
    """Degré de confiance que le vrai Sharpe dépasse `reference` (Sharpe mensuel, non annualisé)."""
    r = np.asarray(r)
    s = np.mean(r) / np.std(r, ddof=1)
    e = (r - r.mean()) / r.std()
    asymetrie, kurtosis = np.mean(e**3), np.mean(e**4)
    z = (s - reference) * math.sqrt(len(r) - 1) / math.sqrt(1 - asymetrie * s + (kurtosis - 1) / 4 * s**2)
    return NormalDist().cdf(z)


def sharpe_du_hasard(ecart_type, essais):
    """Meilleur Sharpe attendu parmi `essais` stratégies sans aucune valeur."""
    q = NormalDist().inv_cdf
    g = 0.5772156649
    return ecart_type * ((1 - g) * q(1 - 1 / essais) + g * q(1 - 1 / (essais * math.e)))


def choisir_puis_tester(variantes, coupure):
    """Choisit la meilleure variante avant la coupure, puis regarde ce qu'elle fait après."""
    avant, apres = variantes[variantes.index <= coupure], variantes[variantes.index > coupure]
    s_avant = avant.apply(sharpe)
    gagnante = s_avant.idxmax()
    mensuels = s_avant / np.sqrt(12)
    seuil = sharpe_du_hasard(mensuels.std(), len(mensuels))
    return {"gagnante": gagnante, "sharpe_avant": float(s_avant[gagnante]),
            "sharpe_apres": sharpe(apres[gagnante]), "seuil_du_hasard": float(seuil * np.sqrt(12)),
            "psr": psr(avant[gagnante]), "dsr": psr(avant[gagnante], seuil)}
