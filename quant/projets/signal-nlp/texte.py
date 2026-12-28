"""Étape 2 : du texte aux nombres, avec un vocabulaire appris sur le passé seulement."""
import re
import unicodedata
from collections import Counter

import numpy as np
from scipy import sparse

from donnees import DEFAVORABLES, FAVORABLES

MOTS_VIDES = set("des les une dans par pour sur avec projet direction".split())


def nettoyer(texte):
    """Minuscules, sans accents, sans chiffres ni mots vides : renvoie la liste des mots."""
    sans_accents = unicodedata.normalize("NFKD", texte.lower()).encode("ascii", "ignore").decode()
    sans_codes = re.sub(r"\b\w*\d\w*\b", " ", sans_accents)       # T042 identifie le titre, pas la nouvelle
    return [m for m in re.findall(r"[a-z]+", sans_codes) if len(m) > 2 and m not in MOTS_VIDES]


def apprendre_vocabulaire(textes, min_textes=2):
    """Mots gardés (colonne de chacun) et poids idf, tirés des seuls textes reçus."""
    presence = Counter(m for mots in textes for m in set(mots))
    gardes = sorted(m for m, n in presence.items() if n >= min_textes)
    colonne = {m: j for j, m in enumerate(gardes)}
    df = np.array([presence[m] for m in gardes], dtype=float)
    return colonne, np.log((1 + len(textes)) / (1 + df)) + 1


def vectoriser(textes, vocabulaire):
    """TF-IDF : une ligne par texte, de longueur 1. Un mot inconnu est ignoré."""
    colonne, idf = vocabulaire
    lignes, colonnes = [], []
    for i, mots in enumerate(textes):
        connus = [colonne[m] for m in mots if m in colonne]
        lignes += [i] * len(connus)
        colonnes += connus
    comptes = sparse.csr_matrix((np.ones(len(lignes)), (lignes, colonnes)), shape=(len(textes), len(colonne)))
    x = comptes @ sparse.diags(idf)
    norme = np.sqrt(np.asarray(x.multiply(x).sum(axis=1)).ravel())
    return sparse.csr_matrix(sparse.diags(1 / np.where(norme > 0, norme, 1)) @ x)


_POSITIFS = {m for mot in FAVORABLES for m in nettoyer(mot)}
_NEGATIFS = {m for mot in DEFAVORABLES for m in nettoyer(mot)}


def ton(mots):
    """Ton d'un texte par dictionnaire : (P - N) / (P + N), et 0 sans mot connu."""
    p = sum(m in _POSITIFS for m in mots)
    n = sum(m in _NEGATIFS for m in mots)
    return (p - n) / (p + n) if p + n else 0.0
