// Monte-Carlo : des trajectoires au hasard, une moyenne, et toujours sa marge d'erreur.
#pragma once

#include <cmath>
#include <cstdint>
#include <random>
#include <vector>

#include "contrats.hpp"


/// Tirages normaux par Box-Muller. std::normal_distribution donnerait d'autres nombres selon le compilateur.
class Normale {
public:
    explicit Normale(std::uint64_t graine) : hasard(graine) {}

    double operator()() {
        if (en_reserve) {
            en_reserve = false;
            return reserve;
        }
        double rayon = std::sqrt(-2 * std::log(uniforme()));
        double angle = 2 * 3.141592653589793 * uniforme();
        reserve = rayon * std::sin(angle);
        en_reserve = true;
        return rayon * std::cos(angle);
    }

private:
    double uniforme() { return (static_cast<double>(hasard() >> 11) + 0.5) / 9007199254740992.0; } // 2^53

    std::mt19937_64 hasard;
    double reserve = 0;
    bool en_reserve = false;
};


struct Estimation {
    double valeur;
    double erreur_type;
};


/// Moyenne d'un échantillon et erreur-type de cette moyenne.
inline Estimation moyenne(const std::vector<double>& x) {
    exiger(x.size() > 1, "il faut au moins deux tirages");
    double n = static_cast<double>(x.size());
    double somme = 0;
    for (double xi : x) somme += xi;
    double centre = somme / n;
    double carres = 0;
    for (double xi : x) carres += (xi - centre) * (xi - centre);
    return {centre, std::sqrt(carres / (n - 1) / n)};
}


/// Cours aux `dates` observations régulières d'une trajectoire, la dernière à l'échéance.
inline void trajectoire(const Marche<>& m, double duree, Normale& z, std::vector<double>& cours) {
    double dt = duree / static_cast<double>(cours.size());
    double derive = (m.taux - m.dividende - 0.5 * m.vol * m.vol) * dt;
    double ecart_type = m.vol * std::sqrt(dt);
    double x = std::log(m.spot);
    for (double& s : cours) {
        x += derive + ecart_type * z();
        s = std::exp(x);
    }
}


/// Prix d'une option quelconque : gain(cours) lit toute la trajectoire.
template <class Gain>
Estimation prix_monte_carlo(const Marche<>& m, double duree, int dates, int tirages, std::uint64_t graine, Gain gain) {
    controler_marche(m, duree);
    exiger(dates > 0 && tirages > 1, "il faut au moins une date et deux tirages");
    Normale z(graine);
    std::vector<double> cours(dates);
    std::vector<double> x(tirages);
    double actualisation = std::exp(-m.taux * duree);
    for (double& xi : x) {
        trajectoire(m, duree, z, cours);
        xi = actualisation * gain(cours);
    }
    return moyenne(x);
}
