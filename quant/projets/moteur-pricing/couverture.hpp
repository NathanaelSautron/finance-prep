// La couverture en delta : l'épreuve qui réunit le prix et les grecques.
#pragma once

#include <cmath>
#include <vector>

#include "grecques.hpp"


/// Résultat actualisé d'un vendeur d'option qui se couvre `reajustements` fois, la vente comprise, sur une trajectoire.
/// Il encaisse le prix et calcule son delta avec m.vol ; z donne les chocs, de volatilité vol_reelle.
inline double resultat_couverture(const Option& o, const Marche<>& m, double vol_reelle, int reajustements, Normale& z) {
    double dt = o.maturite / reajustements;
    double s = m.spot;
    Dual prix = black_scholes(o, Marche<Dual>{{s, 1}, m.taux, m.dividende, m.vol});
    double actions = prix.pente;
    double caisse = prix.valeur - actions * s;
    for (int k = 1; k <= reajustements; k++) {
        s *= std::exp((m.taux - m.dividende - 0.5 * vol_reelle * vol_reelle) * dt + vol_reelle * std::sqrt(dt) * z());
        caisse = caisse * std::exp(m.taux * dt) + actions * s * (std::exp(m.dividende * dt) - 1);
        if (k == reajustements) break;
        Option reste = {o.sens, o.strike, o.maturite - k * dt};
        double cible = black_scholes(reste, Marche<Dual>{{s, 1}, m.taux, m.dividende, m.vol}).pente;
        caisse -= (cible - actions) * s;
        actions = cible;
    }
    return std::exp(-m.taux * o.maturite) * (caisse + actions * s - gain_vanille(o, s));
}


/// Le même calcul sur de nombreuses trajectoires.
inline std::vector<double> resultats_couverture(const Option& o, const Marche<>& m, double vol_reelle, int reajustements, int tirages, std::uint64_t graine) {
    controler(o, m);
    exiger(vol_reelle > 0 && reajustements > 0, "volatilité réelle et nombre de réajustements positifs");
    Normale z(graine);
    std::vector<double> x(tirages);
    for (double& xi : x) xi = resultat_couverture(o, m, vol_reelle, reajustements, z);
    return x;
}
