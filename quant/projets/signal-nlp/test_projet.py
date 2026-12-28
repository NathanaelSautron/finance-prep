"""Tests du projet : `python -m pytest -q`. Chaque test vise une erreur classique."""
import dataclasses

import numpy as np
import pandas as pd
import pytest

import decoupage as dec
import donnees
import modele
import performance as perf
import portefeuille as ptf
import rapport
import robustesse
import texte

PETIT = donnees.Parametres(n_titres=30, n_seances=500, frequence=0.03)


@pytest.fixture(scope="module")
def univers():
    return donnees.simuler_univers(3, PETIT)


def cours(valeurs, noms="AB"):
    return pd.DataFrame(valeurs, index=pd.bdate_range("2020-01-06", periods=len(valeurs)), columns=list(noms), dtype=float)


# --- Données ---

def test_meme_graine_memes_donnees(univers):
    autre = donnees.simuler_univers(3, PETIT)
    pd.testing.assert_frame_equal(univers.depeches, autre.depeches)
    pd.testing.assert_frame_equal(univers.rendements, autre.rendements)


def test_heure_limite():
    seances = pd.bdate_range("2020-01-06", periods=6)        # lundi 6 janvier 2020
    t = pd.to_datetime(["2020-01-06 16:59", "2020-01-06 17:00", "2020-01-10 18:30", "2020-01-11 09:00"])
    assert donnees.seance_utilisable(t, seances).tolist() == [0, 1, 5, 5]


def test_saut_avant_le_signal_et_derive_apres():
    calme = donnees.Parametres(n_titres=20, n_seances=300, frequence=0.004, reprises=0, vol_marche=1e-9, vol_titre=1e-9)
    e = donnees.simuler_univers(5, calme)
    r, u = e.rendements.to_numpy(), e.depeches["utilisable"].to_numpy()
    j = e.rendements.columns.get_indexer(e.depeches["titre"])
    f = e.verite["force"].to_numpy()
    seul = np.array([((j == j[k]) & (abs(u - u[k]) <= 12)).sum() == 1 for k in range(len(u))])
    assert seul.sum() > 5
    for k in np.flatnonzero(seul):
        assert r[u[k], j[k]] == pytest.approx(calme.saut * f[k] + 0.0002, abs=2e-4)
        assert r[u[k] + 1:u[k] + 6, j[k]] == pytest.approx(calme.derive * f[k] / 5 + 0.0002, abs=2e-4)
        assert abs(r[u[k] + 6, j[k]]) < 4e-4


def test_controles_detectent_les_anomalies(univers):
    assert donnees.controler(univers) == []
    d = univers.depeches
    en_avance = dataclasses.replace(univers, depeches=d.assign(utilisable=(d["utilisable"] - 1).clip(lower=0)))
    assert "dépêche utilisée avant sa publication" in donnees.controler(en_avance)
    pile = d.assign(publication=univers.rendements.index[d["utilisable"]] + pd.Timedelta(hours=17)).sort_values("publication")
    assert "dépêche utilisée avant sa publication" in donnees.controler(dataclasses.replace(univers, depeches=pile))
    double = dataclasses.replace(univers, depeches=pd.concat([d.iloc[[0]], d], ignore_index=True))
    assert donnees.controler(double) == ["dépêche en double"]
    assert "dépêches en désordre" in donnees.controler(dataclasses.replace(univers, depeches=d.iloc[::-1]))
    assert donnees.controler(dataclasses.replace(univers, depeches=d.assign(titre="X"))) == ["titre sans cours"]
    assert "texte vide" in donnees.controler(dataclasses.replace(univers, depeches=d.assign(texte=" ")))
    troue = univers.rendements.copy()
    troue.iloc[0, 0] = np.nan
    assert donnees.controler(dataclasses.replace(univers, rendements=troue)) == ["rendement manquant ou impossible"]


# --- Texte ---

def test_nettoyage():
    assert texte.nettoyer("T042, projet Kelmor. Énergie : PÉNURIE à Lyon, 12 %.") == ["kelmor", "energie", "penurie", "lyon"]


def test_vocabulaire_du_passe_seulement():
    voc = texte.apprendre_vocabulaire([["recul", "marge"], ["recul", "usine"]], min_textes=2)
    assert list(voc[0]) == ["recul"]
    assert texte.apprendre_vocabulaire([["a", "a"], ["b"], ["b"]])[1] == pytest.approx([np.log(4 / 3) + 1])
    x = texte.vectoriser([["recul", "nouveau"], ["nouveau"]], voc).toarray()
    assert x.tolist() == [[1.0], [0.0]]


def test_tfidf_a_la_main():
    textes = [["gain", "usine"], ["gain"], ["gain"], ["gain", "usine", "usine"]]
    x = texte.vectoriser([["gain", "usine", "usine"]], texte.apprendre_vocabulaire(textes)).toarray()[0]
    rare = 2 * (np.log(5 / 3) + 1)                            # « usine » : 2 textes sur 4 ; « gain » : idf = 1
    assert x == pytest.approx(np.array([1, rare]) / np.hypot(1, rare))


def test_ton():
    assert texte.ton(["recul", "gain", "perte", "usine"]) == pytest.approx(-1 / 3)
    assert texte.ton(["usine"]) == 0
    assert texte.ton(texte.nettoyer("Usine : pénurie")) == -1


# --- Cible et découpage ---

def test_cible_a_la_main():
    r = cours([[0.5, 0.5], [0.01, 0.03], [0.02, 0.00], [0.9, 0.1]])
    # Séances 1 et 2 : écart de A à la moyenne = -0,01 puis +0,01 ; B, l'inverse.
    assert dec.cible(r, [0, 0, 1], ["A", "B", "A"], horizon=2) == pytest.approx([0.0, 0.0, 0.41])
    assert dec.cible(r, [0], ["B"], horizon=1) == pytest.approx([0.01])


def test_au_hasard_teste_chaque_depeche_une_fois():
    vus = np.concatenate([t for _, t in dec.au_hasard(np.arange(23))])
    assert sorted(vus) == list(range(23))
    assert all(not set(a) & set(t) and len(a) + len(t) == 23 for a, t in dec.au_hasard(np.arange(23)))


def test_blocs_sans_cible_commune():
    u = np.repeat(np.arange(100), 2)
    plus_proche_avant, plus_proche_apres = [], []
    for app, test in dec.par_blocs(u, 5, purge=5, embargo=3):
        a, b = u[test].min(), u[test].max()
        assert not ((u[app] >= a - 5) & (u[app] <= b + 5)).any()
        if (u[app] < a).any():
            plus_proche_avant.append(a - u[app][u[app] < a].max())
        if (u[app] > b).any():
            plus_proche_apres.append(u[app][u[app] > b].min() - b)
    assert set(plus_proche_avant) == {6} and set(plus_proche_apres) == {9}
    assert sum(len(t) for _, t in dec.par_blocs(u, 5)) == 200


def test_marche_avant_n_utilise_que_des_cibles_connues():
    u = np.arange(400)
    tests = []
    for app, test in dec.marche_avant(u, 100, 400, pas=126):
        assert u[app].max() + donnees.HORIZON == u[test].min() - 1    # dernière cible close la veille
        tests.append(test)
    assert np.concatenate(tests).tolist() == list(range(100, 400))


# --- Modèle ---

def test_ridge():
    rng = np.random.default_rng(0)
    from scipy import sparse
    X = rng.normal(size=(50, 4))
    y = rng.normal(size=50) + 3
    b = modele.ridge(sparse.csr_matrix(X), y, 2.0)
    gradient = -2 * X.T @ (y - y.mean() - X @ b) + 2 * 2.0 * b
    assert gradient == pytest.approx(np.zeros(4), abs=1e-9)


def test_correlation_de_rangs():
    assert modele.correlation(np.array([1.0, 2, 3, np.nan]), np.array([1.0, 10, 100, -5])) == pytest.approx(1)
    assert modele.rangs(np.array([5.0, 1, 5, 9])).tolist() == [1.5, 0, 1.5, 3]


def test_plusieurs_cibles_d_un_coup(univers):
    d = univers.depeches
    mots = [texte.nettoyer(t) for t in d["texte"]]
    y = robustesse.melanger_titres(univers.rendements, d["utilisable"], d["titre"], 2)
    coupe = lambda: dec.marche_avant(d["utilisable"], 252, 480)
    ensemble = modele.prevoir(mots, y, coupe())
    np.testing.assert_allclose(ensemble[:, 1], modele.prevoir(mots, y[:, 1], coupe()), atol=1e-12)


def test_changer_le_futur_ne_change_pas_la_prevision(univers):
    d = univers.depeches
    u = d["utilisable"].to_numpy()
    mots = [texte.nettoyer(t) for t in d["texte"]]
    y = dec.cible(univers.rendements, u, d["titre"])
    avant = modele.prevoir(mots, y, dec.marche_avant(u, 252, 378))
    futur = univers.rendements.copy()
    futur.iloc[252:] = np.random.default_rng(1).normal(0, 0.05, futur.iloc[252:].shape)
    textes = [m if s < 378 else ["autre"] for m, s in zip(mots, u)]
    apres = modele.prevoir(textes, dec.cible(futur, u, d["titre"]), dec.marche_avant(u, 252, 378))
    np.testing.assert_array_equal(avant, apres)


# --- Portefeuille et performance ---

def test_signal_et_demi_vie():
    r = cours(np.zeros((14, 2)))
    s = ptf.signal([1.0, 0.5, np.nan], [1, 3, 0], ["A", "A", "B"], r, demi_vie=2)
    assert s[0, 0] == 0 and s[1, 0] == 1
    assert s[3, 0] == pytest.approx(0.5 + 0.5)
    assert s[10, 0] == pytest.approx(0.5 ** 4.5 + 0.5 * 0.5 ** 3.5) and s[11, 0] == pytest.approx(0.5 * 0.5 ** 4)
    assert (s[13] == 0).all() and (s[:, 1] == 0).all()


def test_poids_cibles():
    assert ptf.poids_cibles(np.array([3.0, 1, 0, -2])) == pytest.approx([0.75, 0.25, 0, -1])
    assert (ptf.poids_cibles(np.array([3.0, 1, 0])) == 0).all()


def test_backtest_a_la_main():
    r = cours([[9, 9], [0.10, 0.00], [0.00, 0.05]])
    s = np.array([[1.0, -1], [-1, 1], [5, -5]])
    b = ptf.backtest(s, r, 0, 3, cout=0.01, emprunt=0.0)
    # Séance 1 : +100 % A, -100 % B. Séance 2 : poids dérivés 1,1/1,1 et -1/1,1, puis inversion.
    assert b["brut"].tolist() == pytest.approx([0.10, 0.05])
    assert b["echange"].tolist() == pytest.approx([2.0, (1 + 1) + (1 + 1 / 1.1)])
    assert b["net"].iloc[0] == pytest.approx(0.10 - 0.02)
    lent = ptf.backtest(s, r, 0, 3, vitesse=0.5, cout=0.01, emprunt=0.0)
    assert lent["brut"].iloc[0] == pytest.approx(0.05) and lent["echange"].iloc[0] == pytest.approx(1)
    preteur = ptf.backtest(s, r, 0, 3, cout=0.0, emprunt=0.252)
    assert (preteur["brut"] - preteur["net"]).tolist() == pytest.approx([0.001, 0.001])


def test_delai():
    r = cours(np.zeros((6, 2)))
    s = np.zeros((6, 2))
    s[2] = [1, -1]
    e = ptf.backtest(s, r, 1, 6, delai=1)["echange"].tolist()
    assert e == pytest.approx([0, 0, 2, 2])                  # signal de la séance 2, ordre à la séance 3


def test_mesures():
    r = np.array([0.02, -0.01, 0.03, 0.00])
    assert perf.sharpe(r) == pytest.approx(r.mean() / r.std(ddof=1) * np.sqrt(252))
    s = r.mean() / r.std(ddof=1)
    assert perf.erreur_type_sharpe(r) == pytest.approx(np.sqrt((1 + s**2 / 2) / 4 * 252))
    assert perf.perte_maximale([-0.1, 0.5, -0.2]) == pytest.approx(-0.2)
    assert perf.perte_maximale([-0.3, 0.1]) == pytest.approx(-0.3)


def test_bilan():
    b = pd.DataFrame({"brut": [0.02, 0.00], "net": [0.01, -0.01], "echange": [1.0, 3.0], "frais": [0.01, 0.01]})
    m = perf.bilan(b)
    assert m["rendement_brut"] == pytest.approx(2.52) and m["rendement_net"] == pytest.approx(0)
    assert m["frais"] == pytest.approx(2.52) and m["echange_par_jour"] == 2
    assert m["volatilite"] == pytest.approx(np.sqrt(0.0002 * 252)) and m["sharpe_brut"] == pytest.approx(np.sqrt(126))


def test_correlation_par_mois():
    u = np.repeat(np.arange(63), 2)
    y = np.random.default_rng(0).normal(size=126)
    p = np.where(u < 42, y, -y)
    m = perf.correlation_par_mois(p, y, u, 0, 63)
    assert m["mois"] == 3 and m["moyenne"] == pytest.approx(1 / 3)
    assert m["t"] == pytest.approx((1 / 3) / np.std([1, 1, -1], ddof=1) * np.sqrt(3))


# --- Robustesse ---

def test_melange_garde_les_cibles_des_reprises(univers):
    d = univers.depeches
    y = robustesse.melanger_titres(univers.rendements, d["utilisable"], d["titre"], 3, graine=1)
    assert y.shape == (len(d), 3) and not np.allclose(y[:, 0], y[:, 1])
    vraie = dec.cible(univers.rendements, d["utilisable"], d["titre"])
    assert abs(np.corrcoef(y[:, 0], vraie)[0, 1]) < 0.3
    np.testing.assert_array_equal(y, robustesse.melanger_titres(univers.rendements, d["utilisable"], d["titre"], 3, graine=1))
    # Chaque titre a un remplaçant à lui : les cibles d'une séance sont les mêmes, dans un autre ordre.
    noms = univers.rendements.columns
    un_jour = robustesse.melanger_titres(univers.rendements, np.full(30, 50), noms, 1)[:, 0]
    assert np.sort(un_jour) == pytest.approx(np.sort(dec.cible(univers.rendements, np.full(30, 50), noms)))
    # Même titre, même séance : même cible, comme avant le mélange.
    for _, lignes in d.groupby(["titre", "utilisable"]).groups.items():
        assert np.ptp(y[lignes, 0]) == 0


def test_valeur_p():
    assert robustesse.valeur_p(0.5, [0.1, 0.6, 0.5, 0.2]) == pytest.approx(3 / 5)
    assert robustesse.valeur_p(9, [0.1] * 99) == pytest.approx(0.01)


def test_le_hasard_trouve_un_signal_qui_n_existe_pas():
    e = rapport.Etude(donnees.simuler_univers(11, donnees.Parametres(derive=0.0)))
    assert e.noter(e.valider("hasard", 1, 2)) > 0.2
    assert abs(e.noter(e.valider("marche_avant", 1, 2))) < 0.06


def changer_les_cours(univers, seance):
    r = univers.rendements.copy()
    r.iloc[seance:] = np.random.default_rng(1).normal(0, 0.05, r.iloc[seance:].shape)
    return dataclasses.replace(univers, rendements=r)


@pytest.fixture(scope="module")
def long():
    return donnees.simuler_univers(7, donnees.Parametres(n_titres=40))


def test_les_choix_ignorent_la_periode_scellee(long):
    vrai, faux = (rapport.Etude(u) for u in (long, changer_les_cours(long, rapport.SCELLE)))
    assert vrai.n_choix == faux.n_choix and vrai.u_choix.max() + donnees.HORIZON < rapport.SCELLE
    for genre in ("hasard", "marche_avant"):
        a, b = (e.valider(genre, 10, 2) for e in (vrai, faux))
        np.testing.assert_array_equal(a, b)
        assert vrai.noter(a) == faux.noter(b)
    a, b = (rapport.essayer_portefeuilles(e, {"dictionnaire": e.ton}) for e in (vrai, faux))
    assert a == b and len(a) == 9


def test_l_etude_purge_avant_chaque_bloc(long):
    dernier_bloc = rapport.SCELLE - 126
    vrai, faux = (rapport.Etude(u) for u in (long, changer_les_cours(long, dernier_bloc)))
    np.testing.assert_array_equal(vrai.valider("marche_avant", 10, 2), faux.valider("marche_avant", 10, 2))


def test_notes_sur_les_annees_de_choix_seulement(long):
    e = rapport.Etude(long)
    p = e.y.copy()
    p[e.u < rapport.DEBUT] *= -1
    p[e.n_choix:] *= -1
    assert e.noter(p) == pytest.approx(1)


def test_meilleur_reglage_selon_sa_propre_validation():
    notes = [{"genre": g, "penalite": k, "correlation": c} for g, k, c in
             (("hasard", 1, 0.3), ("hasard", 2, 0.1), ("marche_avant", 1, 0.01), ("marche_avant", 2, 0.05))]
    assert [rapport.meilleur_reglage(notes, g)["penalite"] for g in ("hasard", "marche_avant")] == [1, 2]
    assert rapport.meilleur_portefeuille([{"sharpe_net": x} for x in (0.2, 0.9, -1.5)]) == {"sharpe_net": 0.9}


def test_simulation_conforme_aux_parametres():
    p = donnees.Parametres(n_titres=20, n_seances=300, frequence=0.05, reprises=2.0)
    v = donnees.simuler_univers(1, p)
    d = v.depeches.assign(**v.verite)
    longueur = d["texte"].str.count(" : ")
    assert (longueur[~d["reprise"]] == 5).all() and longueur[d["reprise"]].mean() < 4.2
    tons = np.array([texte.ton(texte.nettoyer(t)) for t in d.loc[~d["reprise"], "texte"]])
    assert (abs(tons) == 1).mean() > 0.15                    # parts de mots favorables très variées
    # Des mots trompeurs : le ton et la force ne sont pas toujours d'accord.
    f = d.loc[~d["reprise"], "force"]
    sans = donnees.simuler_univers(1, dataclasses.replace(p, mots_trompeurs=0.0))
    f0 = sans.verite.loc[~sans.verite["reprise"], "force"]
    t0 = np.array([texte.ton(texte.nettoyer(t)) for t in sans.depeches.loc[~sans.verite["reprise"], "texte"]])
    assert np.corrcoef(tons, f)[0, 1] < np.corrcoef(t0, f0)[0, 1] - 0.05


def test_comparaison_des_resultats():
    assert rapport.ecarts({"a": [1.0, 2]}, {"a": [1.0 + 1e-7, 2]}) == []
    assert rapport.ecarts({"a": [1.0, 2]}, {"a": [1.1, 2]}) != []
