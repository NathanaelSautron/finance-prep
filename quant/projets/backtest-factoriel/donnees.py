"""Étape 1 : un marché d'actions simulé, avec ses pièges.

Tout est inventé : sociétés, dates, comptes et rendements. Les primes sont fixées
dans `Parametres`, donc on peut vérifier si le backtest les retrouve.
Tous les rendements sont mensuels, en excès du taux sans risque.
"""
from dataclasses import dataclass, field

import numpy as np
import pandas as pd


@dataclass(frozen=True)
class Parametres:
    n_titres: int = 300          # sociétés cotées à chaque date
    n_mois: int = 264            # 24 mois de mise en route, puis 20 ans de backtest
    debut: str = "2004-01-31"    # calendrier fictif
    # Primes mensuelles : gain moyen pour un signal supérieur de 1 écart-type.
    prime_marche: float = 0.0050
    prime_value: float = 0.0015
    prime_momentum: float = 0.0020
    prime_qualite: float = 0.0012
    # Volatilités mensuelles des facteurs : une prime n'est jamais garantie.
    vol_marche: float = 0.045
    vol_value: float = 0.010
    vol_momentum: float = 0.013
    vol_qualite: float = 0.008
    reaction_resultat: float = 0.02   # réaction du cours à une surprise de 1 écart-type
    risque_faillite: float = 0.0015   # probabilité mensuelle pour une société moyenne
    risque_rachat: float = 0.0015


@dataclass(frozen=True)
class Marche:
    rendements: pd.DataFrame      # date x titre ; NaN hors cotation ; dernier mois compris
    capitalisation: pd.DataFrame  # fin de mois, en M€
    volume_jour: pd.DataFrame     # volume quotidien moyen, en M€
    vol_jour: pd.Series           # volatilité quotidienne de chaque titre : ici connue, en réalité à estimer
    comptes: pd.DataFrame         # titre, trimestre, publication, fonds_propres, rentabilite
    sorties: pd.DataFrame         # titre, date, motif
    facteurs: pd.DataFrame        # chocs communs qui font bouger les titres : pas des portefeuilles achetables
    prime_attendue: pd.DataFrame  # espérance vraie du rendement du mois suivant (invisible en réalité)
    parametres: Parametres = field(default_factory=Parametres)


def _z(x):
    """Centre et réduit après écrêtage aux centiles 2,5 et 97,5 ; valeur manquante : 0."""
    if np.isfinite(x).sum() < 2:
        return np.zeros_like(x)
    bas, haut = np.nanpercentile(x, [2.5, 97.5])
    x = np.clip(x, bas, haut)
    return np.nan_to_num((x - np.nanmean(x)) / np.nanstd(x))


def simuler_marche(graine=2027, p=Parametres()):
    """Simule le marché mois par mois. Même graine, mêmes données."""
    rng = np.random.default_rng(graine)
    n, T = p.n_titres, p.n_mois
    dates = pd.date_range(p.debut, periods=T, freq="ME")

    # Une « place » de cotation accueille un titre ; s'il disparaît, un nouveau le remplace.
    occupant = np.arange(n)
    capi = 5000 * np.exp(rng.normal(0, 1.3, n))  # M€
    fonds = capi * np.exp(rng.normal(-0.7, 0.5, n))
    renta = rng.normal(0.30, 0.10, n)
    beta = rng.normal(1, 0.25, n)
    vol = rng.uniform(0.05, 0.12, n)
    liquidite = 0.003 * np.exp(rng.normal(0, 0.3, n))
    delai = rng.integers(1, 4, n)               # 1 à 3 mois entre clôture et publication
    entree = np.zeros(n, int)                   # mois d'arrivée en Bourse
    fonds_pub, renta_pub = fonds.copy(), renta.copy()
    surprise = np.zeros(n)
    passe = np.full((12, n), np.nan)            # log-rendements des 12 derniers mois

    def vol_quotidienne(beta, vol):
        return np.sqrt((beta * p.vol_marche) ** 2 + vol**2) / np.sqrt(21)

    vol_jour = list(vol_quotidienne(beta, vol))
    lignes = [(occupant.copy(), np.full(n, np.nan), capi.copy(), capi * liquidite)]
    comptes = [(occupant.copy(), np.zeros(n, int), np.zeros(n, int), fonds.copy(), renta.copy())]
    primes, facteurs, sorties = [], [np.full(4, np.nan)], []

    ecart_innovation = 0.10 * np.sqrt(1 - 0.9**2)
    for t in range(1, T):
        # Ce que les investisseurs savent à la fin du mois t - 1.
        z_value = _z(np.log(fonds_pub / capi))
        z_momentum = _z(np.expm1(passe[:11].sum(axis=0)))  # le mois le plus récent est exclu
        z_qualite = _z(renta_pub)
        faillite = p.risque_faillite * np.exp(-0.8 * z_qualite)
        attendu = (beta * p.prime_marche + p.prime_value * z_value + p.prime_momentum * z_momentum
                   + p.prime_qualite * z_qualite - 0.60 * faillite + 0.20 * p.risque_rachat)
        primes.append((occupant.copy(), attendu))

        # Rendements du mois t.
        f = rng.normal([p.prime_marche, p.prime_value, p.prime_momentum, p.prime_qualite],
                       [p.vol_marche, p.vol_value, p.vol_momentum, p.vol_qualite])
        publie = (t - delai) % 3 == 2            # trimestres clos en t = 2, 5, 8...
        publie &= t - delai >= 2
        r = beta * f[0] + z_value * f[1] + z_momentum * f[2] + z_qualite * f[3]
        r += np.where(publie, p.reaction_resultat * surprise, 0) + vol * rng.standard_normal(n)
        tirage = rng.random(n)
        en_faillite = tirage < faillite
        rachete = tirage > 1 - p.risque_rachat
        r += np.where(en_faillite, rng.uniform(-0.90, -0.30, n), 0) + np.where(rachete, 0.20, 0)
        r = np.maximum(r, -0.95)
        capi = capi * (1 + r)
        lignes.append((occupant.copy(), r, capi.copy(), capi * liquidite))
        facteurs.append(f)
        passe = np.vstack([passe[1:], np.log1p(r)])

        # Publication des comptes du dernier trimestre clos.
        fonds_pub = np.where(publie, fonds, fonds_pub)
        renta_pub = np.where(publie, renta, renta_pub)
        i = np.flatnonzero(publie & (t - delai >= entree))
        comptes.append((occupant[i], t - delai[i], np.full(i.size, t), fonds[i], renta[i]))

        # Clôture d'un trimestre : les chiffres existent, mais personne ne les connaît encore.
        # Le délai maximal est de 3 mois : la publication précédente vient d'avoir lieu.
        if t % 3 == 2:
            surprise = rng.standard_normal(n)
            renta = 0.30 + 0.9 * (renta - 0.30) + ecart_innovation * surprise
            fonds = fonds * np.exp(0.015 + 0.04 * (np.log(capi / fonds) - 0.7) + rng.normal(0, 0.02, n))

        # Sociétés disparues, remplacées par de nouvelles introductions en Bourse.
        partis = np.flatnonzero(en_faillite | rachete)
        for j in partis:
            sorties.append((occupant[j], t, "faillite" if en_faillite[j] else "rachat"))
        k = partis.size
        if k:
            occupant[partis] = np.arange(k) + len(vol_jour)
            entree[partis] = t
            capi[partis] = 3000 * np.exp(rng.normal(0, 1.0, k))
            fonds[partis] = capi[partis] * np.exp(rng.normal(-0.9, 0.5, k))
            renta[partis] = rng.normal(0.30, 0.10, k)
            beta[partis] = rng.normal(1, 0.25, k)
            vol[partis] = rng.uniform(0.05, 0.12, k)
            liquidite[partis] = 0.003 * np.exp(rng.normal(0, 0.3, k))
            fonds_pub[partis], renta_pub[partis], surprise[partis] = fonds[partis], renta[partis], 0
            passe[:, partis] = np.nan
            vol_jour += list(vol_quotidienne(beta[partis], vol[partis]))
            # Prospectus d'introduction : comptes connus le mois de l'arrivée.
            comptes.append((occupant[partis], np.full(k, t), np.full(k, t), fonds[partis], renta[partis]))
            lignes[-1] = tuple(np.concatenate([a, b]) for a, b in zip(
                lignes[-1], (occupant[partis], np.full(k, np.nan), capi[partis], capi[partis] * liquidite[partis])))

    total = len(vol_jour)
    noms = [f"S{i:03d}" for i in range(total)]

    def large(colonne):
        tableau = np.full((T, total), np.nan)
        for t, ligne in enumerate(lignes):
            tableau[t, ligne[0]] = ligne[colonne]
        return pd.DataFrame(tableau, index=dates, columns=noms)

    rendements, capitalisation, volume = large(1), large(2), large(3)
    # Un titre sorti n'est plus achetable à la fin de son dernier mois.
    for titre, t, _ in sorties:
        capitalisation.iat[t, titre] = volume.iat[t, titre] = np.nan
    attendue = np.full((T, total), np.nan)
    for t, (titres, valeurs) in enumerate(primes):
        attendue[t, titres] = valeurs

    c = [np.concatenate(x) for x in zip(*comptes)]
    table = pd.DataFrame({"titre": np.array(noms)[c[0]], "trimestre": dates[c[1]], "publication": dates[c[2]],
                          "fonds_propres": c[3], "rentabilite": c[4]})
    return Marche(
        rendements=rendements, capitalisation=capitalisation, volume_jour=volume,
        vol_jour=pd.Series(vol_jour, index=noms),
        comptes=table.sort_values(["titre", "publication", "trimestre"], ignore_index=True),
        sorties=pd.DataFrame([(noms[i], dates[t], m) for i, t, m in sorties], columns=["titre", "date", "motif"]),
        facteurs=pd.DataFrame(facteurs, index=dates, columns=["marche", "value", "momentum", "qualite"]),
        prime_attendue=pd.DataFrame(attendue, index=dates, columns=noms), parametres=p)


def controler(marche):
    """Liste les anomalies ; une liste vide veut dire que les données passent les contrôles."""
    anomalies = []
    r, capi, comptes = marche.rendements, marche.capitalisation, marche.comptes
    if not (r.index.is_monotonic_increasing and r.index.is_unique):
        anomalies.append("dates en désordre ou en double")
    if (r < -1).any().any():
        anomalies.append("rendement inférieur à -100 %")
    if (capi <= 0).any().any():
        anomalies.append("capitalisation négative ou nulle")
    if comptes.duplicated(["titre", "publication"]).any():
        anomalies.append("deux publications du même titre à la même date")
    if (comptes["publication"] < comptes["trimestre"]).any():
        anomalies.append("comptes publiés avant la clôture du trimestre")
    if len(marche.sorties) == 0:
        anomalies.append("aucune société disparue : biais du survivant probable")
    return anomalies
