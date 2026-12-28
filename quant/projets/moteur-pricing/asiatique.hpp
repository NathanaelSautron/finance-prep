// L'option asiatique et sa variable de contrôle : même prix, marge d'erreur bien plus petite.
#pragma once

#include <cmath>
#include <cstdint>
#include <utility>
#include <vector>

#include "formules.hpp"
#include "monte_carlo.hpp"


/// Moyenne de x corrigée par y, dont l'espérance exacte est connue.
inline Estimation avec_controle(std::vector<double> x, const std::vector<double>& y, double esperance_y) {
    exiger(x.size() == y.size(), "les deux échantillons doivent avoir la même taille");
    double mx = moyenne(x).valeur;
    double my = moyenne(y).valeur;
    double covariance = 0;
    double variance = 0;
    for (std::size_t i = 0; i < x.size(); i++) {
        covariance += (x[i] - mx) * (y[i] - my);
        variance += (y[i] - my) * (y[i] - my);
    }
    double beta = variance > 0 ? covariance / variance : 0; // contrôle constant : rien à corriger
    for (std::size_t i = 0; i < x.size(); i++) x[i] -= beta * (y[i] - esperance_y);
    return moyenne(x);
}


/// Gains actualisés d'un call asiatique : moyenne arithmétique, puis géométrique, sur les mêmes trajectoires.
inline std::pair<std::vector<double>, std::vector<double>> gains_asiatiques(const Option& o, const Marche<>& m, int dates, int tirages, std::uint64_t graine) {
    controler(o, m);
    exiger(dates > 0 && tirages > 1, "il faut au moins une date et deux tirages");
    Normale z(graine);
    std::vector<double> cours(dates);
    std::vector<double> arithmetique(tirages);
    std::vector<double> geometrique(tirages);
    double actualisation = std::exp(-m.taux * o.maturite);
    for (int i = 0; i < tirages; i++) {
        trajectoire(m, o.maturite, z, cours);
        double somme = 0;
        double somme_log = 0;
        for (double s : cours) {
            somme += s;
            somme_log += std::log(s);
        }
        arithmetique[i] = actualisation * gain_vanille(o, somme / dates);
        geometrique[i] = actualisation * gain_vanille(o, std::exp(somme_log / dates));
    }
    return {arithmetique, geometrique};
}


/// Call asiatique arithmétique, avec le call géométrique comme variable de contrôle.
inline Estimation call_asiatique(const Option& o, const Marche<>& m, int dates, int tirages, std::uint64_t graine) {
    auto [arithmetique, geometrique] = gains_asiatiques(o, m, dates, tirages, graine);
    return avec_controle(arithmetique, geometrique, call_asiatique_geometrique(o, m, dates));
}
