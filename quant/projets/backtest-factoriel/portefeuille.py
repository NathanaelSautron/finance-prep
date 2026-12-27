"""Étape 3 : du score aux poids. Acheter les mieux notés, vendre les moins bien notés."""
import numpy as np
import pandas as pd


def plafonner(poids, plafond):
    """Ramène chaque poids sous le plafond et répartit l'excédent sur les autres, au prorata."""
    w = np.asarray(poids, dtype=float) / np.sum(poids)
    if plafond * len(w) < 1:
        raise ValueError("plafond trop bas : les poids ne peuvent pas atteindre 100 %")
    bloque = np.zeros(len(w), dtype=bool)
    for _ in range(len(w)):  # chaque tour bloque au moins un titre : la boucle finit toujours
        if (w <= plafond + 1e-12).all():
            break
        bloque |= w > plafond
        w[bloque] = plafond
        libre = 1 - plafond * bloque.sum()
        if (~bloque).any():
            w[~bloque] *= libre / w[~bloque].sum()
    return w


def choisir(rang, part, tampon=0.0, deja=None):
    """Titres dont le rang (1 = meilleur) entre dans la part voulue des titres classés.

    Avec un tampon, un titre déjà détenu reste tant que son rang ne dépasse pas part + tampon :
    le portefeuille compte alors plus de titres.
    """
    n = np.isfinite(rang).sum()
    retenus = rang <= int(part * n + 1e-9)
    if deja is not None and tampon > 0:
        retenus = retenus | (deja & (rang <= int((part + tampon) * n + 1e-9)))
    return retenus


def construire(scores, capi, dates, part=0.20, plafond=0.04, tampon=0.0):
    """Poids à la fin de chaque date : +100 % à l'achat, -100 % à la vente, somme nulle."""
    lignes = []
    achats = ventes = None
    for d in dates:
        s = scores.loc[d].to_numpy()
        c = capi.loc[d].to_numpy()
        cote = np.isfinite(s) & np.isfinite(c)
        rang = np.full(len(s), np.nan)
        rang[cote] = pd.Series(-s[cote]).rank(method="first").to_numpy()
        achats = choisir(rang, part, tampon, achats)
        ventes = choisir(cote.sum() + 1 - rang, part, tampon, ventes)
        w = np.zeros(len(s))
        w[achats] = plafonner(c[achats], plafond)
        w[ventes] = -plafonner(c[ventes], plafond)
        lignes.append(w)
    return pd.DataFrame(lignes, index=dates, columns=scores.columns)
