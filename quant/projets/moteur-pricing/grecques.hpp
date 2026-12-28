// Les grecques : quatre façons de dériver un prix, et leurs pannes.
#pragma once

#include <cmath>
#include <vector>

#include "dual.hpp"
#include "monte_carlo.hpp"


/// Pente de f en x par un petit décalage de part et d'autre.
template <class Fonction>
double difference_centree(Fonction f, double x, double h) {
    return (f(x + h) - f(x - h)) / (2 * h);
}


struct Grecques {
    double prix, delta, gamma, vega, theta, rho;
};


/// Prix et grecques d'une option européenne. Vega et rho pour 1,00 (100 points), thêta par an.
inline Grecques grecques(const Option& o, const Marche<>& m) {
    auto delta = [&](double s) { return black_scholes(o, Marche<Dual>{{s, 1}, m.taux, m.dividende, m.vol}); };
    Dual par_spot = delta(m.spot);
    double gamma = difference_centree([&](double s) { return delta(s).pente; }, m.spot, 1e-4 * m.spot);
    double vega = black_scholes(o, Marche<Dual>{m.spot, m.taux, m.dividende, {m.vol, 1}}).pente;
    double rho = black_scholes(o, Marche<Dual>{m.spot, {m.taux, 1}, m.dividende, m.vol}).pente;
    // Thêta se déduit de l'équation de Black-Scholes.
    double theta = m.taux * par_spot.valeur - (m.taux - m.dividende) * m.spot * par_spot.pente - 0.5 * m.vol * m.vol * m.spot * m.spot * gamma;
    return {par_spot.valeur, par_spot.pente, gamma, vega, theta, rho};
}


/// Cours final d'une trajectoire en un seul saut. T = Dual suit la dérivée par rapport au cours du jour.
template <class T>
T cours_final(T spot, const Marche<>& m, double duree, double z) {
    return spot * T(std::exp((m.taux - m.dividende - 0.5 * m.vol * m.vol) * duree + m.vol * std::sqrt(duree) * z));
}


/// Delta par décalage, avec les mêmes tirages des deux côtés.
template <class Gain>
Estimation delta_decalage(const Marche<>& m, double duree, int tirages, std::uint64_t graine, double h, Gain gain) {
    controler_marche(m, duree);
    exiger(h > 0 && h < m.spot, "le décalage doit être positif et plus petit que le cours");
    Normale normale(graine);
    std::vector<double> x(tirages);
    double actualisation = std::exp(-m.taux * duree);
    for (double& xi : x) {
        double z = normale();
        xi = actualisation * (gain(cours_final(m.spot + h, m, duree, z)) - gain(cours_final(m.spot - h, m, duree, z))) / (2 * h);
    }
    return moyenne(x);
}


/// Delta le long des trajectoires, écrit à la main pour un call ou un put : faux pour un gain qui saute.
inline Estimation delta_trajectoires(const Option& o, const Marche<>& m, int tirages, std::uint64_t graine) {
    controler(o, m);
    Normale normale(graine);
    std::vector<double> x(tirages);
    double actualisation = std::exp(-m.taux * o.maturite);
    double signe = o.sens == Sens::Call ? 1 : -1;
    for (double& xi : x) {
        double s = cours_final(m.spot, m, o.maturite, normale());
        xi = gain_vanille(o, s) > 0 ? actualisation * signe * s / m.spot : 0;
    }
    return moyenne(x);
}


/// Delta par nombres duaux, appliqués au gain simulé : la même dérivée, calculée toute seule. Même panne.
template <class Gain>
Estimation delta_automatique(const Marche<>& m, double duree, int tirages, std::uint64_t graine, Gain gain) {
    controler_marche(m, duree);
    Normale normale(graine);
    std::vector<double> x(tirages);
    double actualisation = std::exp(-m.taux * duree);
    for (double& xi : x) xi = actualisation * gain(cours_final(Dual(m.spot, 1), m, duree, normale())).pente;
    return moyenne(x);
}


/// Delta par rapport de vraisemblance : on dérive la densité du cours, jamais le gain.
template <class Gain>
Estimation delta_vraisemblance(const Marche<>& m, double duree, int tirages, std::uint64_t graine, Gain gain) {
    controler_marche(m, duree);
    Normale normale(graine);
    std::vector<double> x(tirages);
    double actualisation = std::exp(-m.taux * duree);
    for (double& xi : x) {
        double z = normale();
        xi = actualisation * gain(cours_final(m.spot, m, duree, z)) * z / (m.spot * m.vol * std::sqrt(duree));
    }
    return moyenne(x);
}
