"""Étape 1 : un univers simulé, avec des dépêches datées à la minute et des cours.

Tout est inventé : titres, dates, textes et rendements. Une nouvelle fait bouger le cours
deux fois : un saut immédiat, puis une dérive lente sur cinq séances. Seule la dérive
peut se gagner, car le saut a déjà eu lieu quand la dépêche devient utilisable.
"""
from dataclasses import dataclass, field

import numpy as np
import pandas as pd

HORIZON = 5          # séances pendant lesquelles le cours finit de réagir
HEURE_LIMITE = 17    # une dépêche publiée à 17:00 ou plus tard attend la séance suivante

FAVORABLES = """progression succès record accélération gain rebond amélioration hausse essor victoire
percée accord signature redressement renforcement bond embellie avancée dynamisme expansion excédent
engouement partenariat homologation relèvement désendettement réussite consolidation montée reconquête""".split()
DEFAVORABLES = """recul litige retard perte baisse repli avertissement amende rappel départ ralentissement
chute dégradation enquête panne défaut abandon dépréciation surcoût pénurie grève résiliation rupture
contentieux faiblesse érosion suspension annulation déficit tension""".split()
SUJETS = """marge|commandes|volumes|production|trésorerie|exportations|abonnements|stocks|tarifs|livraisons
|brevets|effectifs|charges|ventes|logistique|usine|distribution|recherche|maintenance|filiale|concession
|licence|garantie|publicité|formation|sécurité|qualité|informatique|franchise|location|emballage|transport
|énergie|assurance|sous-traitance|catalogue|clientèle|conception|marque|réseau""".replace("\n", "").split("|")
LIEUX = """Lyon Lille Nantes Bordeaux Strasbourg Rennes Toulouse Grenoble Reims Dijon Marseille Nice Rouen
Metz Tours Angers Brest Limoges Nancy Caen""".split()
SERVICES = """juridique financière commerciale industrielle technique générale régionale numérique
internationale immobilière administrative stratégique""".split()
SUITES = """réunion conférence consultation audition présentation visite assemblée négociation publication
communication commission inspection concertation expertise révision mission""".split()
SYLLABES = "ba bel cor dan dor fal gam hel jor kel lan mor nav ol pra quin ral sor tal ur val wen xan yor zel".split()


@dataclass(frozen=True)
class Parametres:
    n_titres: int = 120
    n_seances: int = 2016          # huit années de 252 séances
    debut: str = "2010-01-04"      # calendrier fictif, sans jour férié
    frequence: float = 0.015       # probabilité d'une nouvelle, par titre et par séance
    reprises: float = 1.0          # nombre moyen de reprises d'une même nouvelle
    saut: float = 0.020            # réaction immédiate à une nouvelle de force 1
    derive: float = 0.006          # réaction lente, répartie sur les cinq séances suivantes
    mots_trompeurs: float = 0.20   # part des mots qui annoncent l'inverse de leur sens courant
    vol_marche: float = 0.010
    vol_titre: float = 0.018


@dataclass(frozen=True)
class Univers:
    depeches: pd.DataFrame     # publication, titre, texte, utilisable (séance), triées par publication
    rendements: pd.DataFrame   # séance x titre, de clôture à clôture, en excès du taux sans risque
    verite: pd.DataFrame       # nouvelle, force, reprise : invisible en réalité, alignée sur les dépêches
    parametres: Parametres = field(default_factory=Parametres)


def seance_utilisable(publication, seances, heure_limite=HEURE_LIMITE):
    """Numéro de la première séance dont l'heure limite tombe après la publication."""
    limites = seances + pd.Timedelta(hours=heure_limite)
    return np.searchsorted(limites.to_numpy(), pd.DatetimeIndex(publication).to_numpy(), side="right")


def _article(rng, titre, projet, mots, sujets, garder=1.0):
    """Un court texte. Une reprise ne garde qu'une partie des groupes de mots."""
    choisis = [k for k in range(len(mots)) if rng.random() < garder] or [0]
    faits = ". ".join(f"{sujets[k].capitalize()} : {mots[k]}" for k in choisis)
    lieu, service, suite = rng.choice(LIEUX), rng.choice(SERVICES), rng.choice(SUITES)
    return f"{titre}, projet {projet}. {faits}. {suite.capitalize()} à {lieu}, direction {service}."


def simuler_univers(graine=2027, p=Parametres()):
    """Simule nouvelles, dépêches et cours. Même graine, mêmes données."""
    rng = np.random.default_rng(graine)
    seances = pd.bdate_range(p.debut, periods=p.n_seances)
    titres = [f"T{i:03d}" for i in range(p.n_titres)]
    mots = np.array(FAVORABLES + DEFAVORABLES)
    n_fav = len(FAVORABLES)
    sens = np.where(np.arange(len(mots)) < n_fav, 1.0, -1.0)
    trompeurs = rng.random(len(mots)) < p.mots_trompeurs
    effet = np.where(trompeurs, -sens, sens) * rng.uniform(0.4, 1.6, len(mots))

    marche = rng.normal(0.0002, p.vol_marche, p.n_seances)
    beta = rng.normal(1, 0.2, p.n_titres)
    r = marche[:, None] * beta + rng.normal(0, p.vol_titre, (p.n_seances, p.n_titres))

    lignes = []
    derniere = p.n_seances - 2 * HORIZON - 2
    nouvelles = np.argwhere(rng.random((derniere, p.n_titres)) < p.frequence)
    for num, (jour, i) in enumerate(nouvelles):
        part = rng.beta(1.5, 1.5)                                   # part de mots favorables
        favorable = rng.random(5) < part
        k = np.where(favorable, rng.integers(0, n_fav, 5), rng.integers(n_fav, len(mots), 5))
        force = effet[k].sum() / np.sqrt(5)
        projet = "".join(rng.choice(SYLLABES, 4)).capitalize()
        sujets = rng.choice(SUJETS, 5)
        minutes = [int(rng.integers(7 * 60, 21 * 60))]              # de 7:00 à 20:59
        jours = [int(jour)]
        for _ in range(rng.poisson(p.reprises)):                    # reprises, une à trois séances plus tard
            jours.append(int(jour) + int(rng.integers(1, 4)))
            minutes.append(int(rng.integers(7 * 60, 21 * 60)))
        for j, (d, m) in enumerate(zip(jours, minutes)):
            texte = _article(rng, titres[i], projet, mots[k], sujets, 1.0 if j == 0 else 0.7)
            lignes.append((seances[d] + pd.Timedelta(minutes=m), titres[i], texte, num, force, j > 0))
        # Le saut tombe dans la séance où la nouvelle devient utilisable, avant sa clôture.
        u = int(jour) + (minutes[0] >= HEURE_LIMITE * 60)
        r[u, i] += p.saut * force
        r[u + 1:u + 1 + HORIZON, i] += p.derive * force / HORIZON

    t = pd.DataFrame(lignes, columns=["publication", "titre", "texte", "nouvelle", "force", "reprise"])
    t = t.sort_values(["publication", "titre"], kind="stable", ignore_index=True)
    t["utilisable"] = seance_utilisable(t["publication"], seances)
    return Univers(depeches=t[["publication", "titre", "texte", "utilisable"]],
                   rendements=pd.DataFrame(np.maximum(r, -0.95), index=seances, columns=titres),
                   verite=t[["nouvelle", "force", "reprise"]], parametres=p)


def controler(univers):
    """Liste les anomalies ; une liste vide veut dire que les données passent les contrôles."""
    anomalies = []
    d, r = univers.depeches, univers.rendements
    if not d["publication"].is_monotonic_increasing:
        anomalies.append("dépêches en désordre")
    if d["texte"].str.strip().eq("").any():
        anomalies.append("texte vide")
    if d.duplicated(["publication", "titre", "texte"]).any():
        anomalies.append("dépêche en double")
    if not d["titre"].isin(r.columns).all():
        anomalies.append("titre sans cours")
    limite = r.index[d["utilisable"]] + pd.Timedelta(hours=HEURE_LIMITE)
    if (d["publication"].to_numpy() >= limite.to_numpy()).any():
        anomalies.append("dépêche utilisée avant sa publication")
    if r.isna().any().any() or (r <= -1).any().any():
        anomalies.append("rendement manquant ou impossible")
    return anomalies
