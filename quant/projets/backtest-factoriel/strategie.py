"""La stratégie complète, qui assemble les étapes 2 et 3, et deux points de comparaison."""
import donnees
import portefeuille
import signaux as sig


def poids_strategie(marche, date_connue="publication", noms=("value", "momentum", "qualite"), **reglages):
    """Poids de la stratégie, à chaque fin de mois après 24 mois de mise en route."""
    s = sig.calculer_signaux(marche, date_connue)
    dates = marche.rendements.index[23:-1]
    return portefeuille.construire(sig.score(s, noms), marche.capitalisation, dates, **reglages)


def prime_vraie(poids, marche):
    """Espérance annuelle exacte du portefeuille : connue seulement parce que le marché est simulé."""
    return float((poids * marche.prime_attendue.loc[poids.index]).sum(axis=1).mean() * 12)


def survivants(marche):
    """La même base, amputée des sociétés disparues : l'erreur classique."""
    restants = [c for c in marche.rendements.columns if c not in set(marche.sorties["titre"])]
    champs = {k: getattr(marche, k)[restants] for k in
              ("rendements", "capitalisation", "volume_jour", "vol_jour", "prime_attendue")}
    comptes = marche.comptes[marche.comptes["titre"].isin(restants)]
    return donnees.Marche(**champs, comptes=comptes, sorties=marche.sorties.iloc[:0],
                          facteurs=marche.facteurs, parametres=marche.parametres)


def moyenne_univers(marche, dates):
    """Rendement annuel moyen de tous les titres cotés, à poids égaux."""
    return float(marche.rendements.loc[dates].mean(axis=1).mean() * 12)
