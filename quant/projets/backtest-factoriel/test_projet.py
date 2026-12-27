"""Tests du projet : `python -m pytest -q`. Chaque test vise une erreur classique."""
import dataclasses
import math
from statistics import NormalDist

import numpy as np
import pandas as pd
import pytest

import couts
import donnees
import performance as perf
import portefeuille
import rapport
import robustesse
import signaux as sig
from strategie import poids_strategie


@pytest.fixture(scope="module")
def marche():
    return donnees.simuler_marche(rapport.GRAINE)


@pytest.fixture(scope="module")
def poids(marche):
    return poids_strategie(marche)


# --- Données ---

def test_meme_graine_memes_donnees(marche):
    autre = donnees.simuler_marche(rapport.GRAINE)
    pd.testing.assert_frame_equal(marche.rendements, autre.rendements)


def test_univers_complet_a_chaque_date(marche):
    assert (marche.capitalisation.notna().sum(axis=1) == 300).all()


def test_capitalisation_suit_les_rendements(marche):
    c, r = marche.capitalisation, marche.rendements
    ratio = (c / c.shift(1) - 1).to_numpy()
    connu = np.isfinite(ratio)
    np.testing.assert_allclose(ratio[connu], r.to_numpy()[connu], atol=1e-12)


def test_controles_detectent_les_anomalies(marche):
    assert donnees.controler(marche) == []
    c = marche.comptes
    double = dataclasses.replace(marche, comptes=pd.concat([c, c.iloc[[0]]]))
    assert donnees.controler(double) == ["deux publications du même titre à la même date"]


# --- Signaux ---

def test_comptes_invisibles_avant_publication():
    dates = pd.date_range("2020-01-31", periods=6, freq="ME")
    comptes = pd.DataFrame({"titre": ["A", "A"], "trimestre": dates[[0, 2]], "publication": dates[[1, 4]],
                            "rentabilite": [0.1, 0.9]})
    vu = sig.derniere_publication(comptes, dates, "rentabilite")["A"]
    assert np.isnan(vu.iloc[0])
    assert vu.iloc[1:].tolist() == [0.1, 0.1, 0.1, 0.9, 0.9]


def test_publication_en_cours_de_mois():
    """Un chiffre publié le 15 est connu à la fin du mois, pas avant."""
    dates = pd.date_range("2020-01-31", periods=3, freq="ME")
    comptes = pd.DataFrame({"titre": ["A"], "publication": [pd.Timestamp("2020-02-15")], "rentabilite": [0.4]})
    vu = sig.derniere_publication(comptes, dates, "rentabilite")["A"]
    assert np.isnan(vu.iloc[0]) and vu.iloc[1:].tolist() == [0.4, 0.4]


def test_sens_des_signaux(marche):
    """Une bonne note de value va aux titres peu chers, une bonne note de momentum à ceux qui ont monté."""
    s = sig.calculer_signaux(marche)
    d = marche.rendements.index[100]
    fonds = sig.derniere_publication(marche.comptes, marche.rendements.index, "fonds_propres").loc[d]
    passe = marche.rendements.iloc[89:100].sum(min_count=11)
    assert s["value"].loc[d].corr(fonds / marche.capitalisation.loc[d], method="spearman") > 0.99
    assert s["momentum"].loc[d].corr(passe, method="spearman") > 0.9


def test_valeur_aberrante_ecretee():
    x = pd.DataFrame([list(range(100)) + [1e6]])
    assert sig.standardiser(x, x.notna()).iloc[0].max() < 2


def test_momentum_exclut_le_dernier_mois():
    r = pd.DataFrame({"A": [0.01] * 11 + [0.5]})
    assert sig.momentum(r)["A"].iloc[11] == pytest.approx(1.01**11 - 1)


def test_changer_le_futur_ne_change_pas_les_signaux(marche):
    t = 100
    r, capi, c = marche.rendements.copy(), marche.capitalisation.copy(), marche.comptes.copy()
    r.iloc[t + 1:] *= -1
    capi.iloc[t + 1:] *= 3
    futur = c["publication"] > r.index[t]
    c.loc[futur, ["fonds_propres", "rentabilite"]] *= 2
    modifie = dataclasses.replace(marche, rendements=r, capitalisation=capi, comptes=c)
    avant, apres = sig.calculer_signaux(marche), sig.calculer_signaux(modifie)
    for nom in avant:
        pd.testing.assert_frame_equal(avant[nom].iloc[:t + 1], apres[nom].iloc[:t + 1])


def test_signaux_centres_reduits(marche):
    for s in sig.calculer_signaux(marche).values():
        s = s.iloc[23:]
        assert s.mean(axis=1).abs().max() < 1e-12
        np.testing.assert_allclose(s.std(axis=1), 1)


# --- Portefeuille ---

def test_plafonner():
    np.testing.assert_allclose(portefeuille.plafonner([50, 30, 10, 10], 0.4), [0.4, 0.36, 0.12, 0.12])
    # L'excédent peut faire dépasser le plafond à un autre titre.
    np.testing.assert_allclose(portefeuille.plafonner([70, 20, 5, 5], 0.3), [0.3, 0.3, 0.2, 0.2])
    with pytest.raises(ValueError):
        portefeuille.plafonner([1, 1], 0.4)


def test_poids_de_la_strategie(poids, marche):
    assert poids.sum(axis=1).abs().max() < 1e-12
    np.testing.assert_allclose(poids.abs().sum(axis=1), 2)
    assert poids.abs().max().max() <= 0.04 + 1e-12
    assert ((poids != 0) & marche.capitalisation.loc[poids.index].isna()).sum().sum() == 0
    assert ((poids > 0).sum(axis=1) == 60).all() and ((poids < 0).sum(axis=1) == 60).all()


def test_tampon_garde_les_titres_deja_detenus():
    rang = np.arange(1.0, 11)  # dix titres, du meilleur au pire
    deja = np.array([False, False, True, False, True] + [False] * 5)
    gardes = portefeuille.choisir(rang, 0.2, 0.1, deja)
    assert np.flatnonzero(gardes).tolist() == [0, 1, 2]  # le 3e reste, le 5e sort


def test_tampon_des_deux_cotes(marche):
    w = poids_strategie(marche, tampon=0.10).iloc[1:]
    assert (w > 0).sum(axis=1).mean() > 65 and (w < 0).sum(axis=1).mean() > 65


def test_tampon_reduit_la_rotation(poids, marche):
    avec = couts.backtest(poids_strategie(marche, tampon=0.10), marche)
    assert avec["volume"].mean() < couts.backtest(poids, marche)["volume"].mean()


# --- Coûts ---

def test_backtest_sur_deux_titres_a_la_main():
    """Le même calcul que sur la page : chaque chiffre se refait à la calculatrice."""
    dates = pd.date_range("2020-01-31", periods=3, freq="ME")
    noms = ["A", "B"]
    r = pd.DataFrame([[np.nan, np.nan], [0.10, -0.05], [0.0, 0.0]], index=dates, columns=noms)
    marche = donnees.Marche(rendements=r, capitalisation=pd.DataFrame(1000.0, index=dates, columns=noms),
                            volume_jour=pd.DataFrame(100.0, index=dates, columns=noms),
                            vol_jour=pd.Series(0.02, index=noms), comptes=None, sorties=None, facteurs=None,
                            prime_attendue=None)
    w = pd.DataFrame([[1.0, -1.0], [1.0, -1.0]], index=dates[:2], columns=noms)
    res = couts.backtest(w, marche, couts.Hypotheses(encours=25, emprunt_courant=0.0, emprunt_difficile=0.012))
    un, deux = res.iloc[0], res.iloc[1]
    assert un["brut"] == pytest.approx(0.15)
    assert un["fourchette"] == pytest.approx(2 * 0.0008)
    assert un["impact"] == pytest.approx(2 * 2 / 3 * 0.02 * 0.5)
    assert un["emprunt"] == pytest.approx(0.001)
    # Après le mois : 1,10 / 1,15 et -0,95 / 1,15 ; il faut revenir à +1 et -1.
    assert deux["volume"] == pytest.approx((1 - 1.10 / 1.15) + (1 - 0.95 / 1.15))


def test_emprunt_sur_les_ventes_seulement():
    """Dix titres : la vente du plus petit coûte 4 % par an, celle d'un grand 0,4 %."""
    capi = np.arange(1.0, 11) * 1000
    w = np.zeros(10)
    w[0], w[8], w[9] = -0.25, -0.75, 1.0
    assert couts.cout_emprunt(w, capi, couts.Hypotheses()) == pytest.approx((0.25 * 0.04 + 0.75 * 0.004) / 12)


def test_demi_fourchette():
    h = couts.demi_fourchette([100, 1000, 10000])
    assert h[1] == pytest.approx(0.0008) and h[0] > h[1] > h[2]


def test_net_egal_brut_moins_couts(poids, marche):
    res = couts.backtest(poids, marche)
    assert res.notna().all().all()  # des titres détenus sortent de la cote : aucun NaN ne doit rester
    np.testing.assert_allclose(res["net"], res["brut"] - res["fourchette"] - res["impact"] - res["emprunt"])
    assert (res[["fourchette", "impact", "emprunt"]] > 0).all().all()
    gratuit = couts.backtest(poids, marche, couts.Hypotheses(multiplicateur=0))
    np.testing.assert_allclose(gratuit["net"], gratuit["brut"])


def test_couts_sans_information_future(poids, marche):
    t = 100
    capi, volume = marche.capitalisation.copy(), marche.volume_jour.copy()
    capi.iloc[t + 1:] *= 5
    volume.iloc[t + 1:] /= 5
    modifie = dataclasses.replace(marche, capitalisation=capi, volume_jour=volume)
    jusque = marche.rendements.index[t + 1]
    pd.testing.assert_frame_equal(couts.backtest(poids, marche).loc[:jusque], couts.backtest(poids, modifie).loc[:jusque])


def test_rendement_manquant_refuse(poids, marche):
    r = marche.rendements.copy()
    d = poids.index[50]
    titre = poids.columns[poids.loc[d] != 0][0]
    r.iloc[r.index.get_loc(d) + 1, r.columns.get_loc(titre)] = np.nan
    with pytest.raises(ValueError, match="rendement manquant"):
        couts.backtest(poids, dataclasses.replace(marche, rendements=r))


def test_couts_croissants_et_convexes(poids, marche):
    petit = couts.backtest(poids, marche, couts.Hypotheses(encours=100))
    grand = couts.backtest(poids, marche, couts.Hypotheses(encours=400))
    np.testing.assert_allclose(grand["impact"], 2 * petit["impact"])
    np.testing.assert_allclose(grand["fourchette"], petit["fourchette"])


def test_le_backtest_retrouve_la_prime_vraie():
    """Sur 40 marchés, l'écart moyen entre gain mesuré et espérance vraie doit être proche de zéro."""
    ecarts = [rapport.autre_marche(g)["ecart"] for g in range(1, 41)]
    assert abs(np.mean(ecarts)) < 3 * np.std(ecarts, ddof=1) / np.sqrt(len(ecarts))


# --- Performance et robustesse ---

def test_sharpe_et_erreur_type_a_la_main():
    r = [0.02, -0.01, 0.03, 0.00]  # moyenne 1 % ; somme des carrés des écarts : 0,0010
    s = 0.01 / math.sqrt(0.0010 / 3)
    assert perf.sharpe(r) == pytest.approx(s * math.sqrt(12))
    assert perf.erreur_type_sharpe(r) == pytest.approx(math.sqrt((1 + s**2 / 2) / 4) * math.sqrt(12))


def test_psr_a_la_main():
    r = np.array([0.02, -0.01, 0.03, 0.00])
    s = 0.01 / math.sqrt(0.0010 / 3)
    kurtosis = np.mean((r - 0.01) ** 4) / 0.00025**2  # asymétrie nulle, variance 0,00025
    z = (s - 0.1) * math.sqrt(3) / math.sqrt(1 + (kurtosis - 1) / 4 * s**2)
    assert robustesse.psr(r, 0.1) == pytest.approx(NormalDist().cdf(z))


def test_dsr_utilise_un_seuil_mensuel():
    dates = pd.date_range("2020-01-31", periods=60, freq="ME")
    v = pd.DataFrame(np.random.default_rng(4).normal(0.002, 0.02, (60, 5)), index=dates)
    b = robustesse.choisir_puis_tester(v, "2023-12-31")
    avant = v.loc[:"2023-12-31"]
    seuil = robustesse.sharpe_du_hasard((avant.mean() / avant.std()).std(), 5)
    assert b["dsr"] == pytest.approx(robustesse.psr(avant[b["gagnante"]], seuil))


def test_perte_maximale():
    assert perf.perte_maximale([0.10, -0.20, 0.05]) == pytest.approx(-0.20)
    assert perf.perte_maximale([-0.10, 0.50]) == pytest.approx(-0.10)  # perte dès le premier mois


def test_regression_retrouve_les_coefficients():
    rng = np.random.default_rng(0)
    x = rng.normal(size=5000)
    coef, se = perf.regression(0.5 + 2 * x + rng.normal(size=5000), x)
    np.testing.assert_allclose(coef, [0.5, 2], atol=0.06)
    np.testing.assert_allclose(se, 1 / np.sqrt(5000), rtol=0.15)


def test_newey_west_identique_a_statsmodels():
    sm = pytest.importorskip("statsmodels.api")
    rng = np.random.default_rng(1)
    X = rng.normal(size=(200, 2))
    y = X @ [1, -1] + np.convolve(rng.normal(size=203), np.ones(4), "valid")
    coef, se = perf.regression(y, X, retards=6)
    ref = sm.OLS(y, sm.add_constant(X)).fit(cov_type="HAC", cov_kwds={"maxlags": 6})
    np.testing.assert_allclose(coef, ref.params)
    np.testing.assert_allclose(se, ref.bse)


def test_sharpe_du_hasard_proche_de_la_simulation():
    tirages = np.random.default_rng(0).normal(size=(20000, 42)).max(axis=1).mean()
    assert robustesse.sharpe_du_hasard(1.0, 42) == pytest.approx(tirages, abs=0.03)


def test_choix_fait_sans_regarder_la_suite():
    dates = pd.date_range("2020-01-31", periods=48, freq="ME")
    rng = np.random.default_rng(3)
    v = pd.DataFrame(rng.normal(0, 0.02, (48, 3)), index=dates, columns=list("abc"))
    v.loc[:"2021-12-31", "a"] += 0.02
    v.loc["2022-01-01":, "b"] += 0.10
    assert robustesse.choisir_puis_tester(v, "2021-12-31")["gagnante"] == "a"
