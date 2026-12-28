// L'arbre binomial : la méthode la plus simple pour l'exercice anticipé.
#pragma once

#include <algorithm>
#include <cmath>
#include <vector>

#include "contrats.hpp"


/// Prix dans l'arbre de Cox, Ross et Rubinstein, avec `pas` périodes.
inline double prix_arbre(const Option& o, const Marche<>& m, int pas, bool americaine) {
    controler(o, m);
    exiger(pas > 0, "il faut au moins un pas");
    double dt = o.maturite / pas;
    double u = std::exp(m.vol * std::sqrt(dt));
    double d = 1 / u;
    double p = (std::exp((m.taux - m.dividende) * dt) - d) / (u - d);
    double actualisation = std::exp(-m.taux * dt);
    exiger(p > 0 && p < 1, "probabilité hors de 0 à 1 : augmente le nombre de pas");

    std::vector<double> v(pas + 1);
    double s = m.spot * std::pow(d, pas);
    for (int i = 0; i <= pas; i++, s *= u * u) v[i] = gain_vanille(o, s);

    // On remonte le temps : v[i] est la valeur au nœud qui compte i hausses.
    for (int k = pas - 1; k >= 0; k--) {
        s = m.spot * std::pow(d, k);
        for (int i = 0; i <= k; i++, s *= u * u) {
            v[i] = actualisation * (p * v[i + 1] + (1 - p) * v[i]);
            if (americaine) v[i] = std::max(v[i], gain_vanille(o, s));
        }
    }
    return v[0];
}
