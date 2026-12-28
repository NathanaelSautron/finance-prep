// Les formules exactes : la référence à laquelle on compare tout le reste.
#pragma once

#include <cmath>

#include "contrats.hpp"


/// Probabilité qu'une loi normale centrée réduite soit inférieure à x.
inline double repartition(double x) { return 0.5 * std::erfc(-x / std::sqrt(2.0)); }


/// Prix d'un call ou d'un put européen (Black-Scholes-Merton).
template <class T>
T black_scholes(const Option& o, const Marche<T>& m) {
    using std::exp, std::log, std::sqrt;
    controler(o, m);
    double duree = o.maturite;
    T ecart_type = m.vol * T(std::sqrt(duree));
    T d1 = (log(m.spot / T(o.strike)) + (m.taux - m.dividende + T(0.5) * m.vol * m.vol) * T(duree)) / ecart_type;
    T d2 = d1 - ecart_type;
    T action = m.spot * exp(T(0) - m.dividende * T(duree));
    T strike = T(o.strike) * exp(T(0) - m.taux * T(duree));
    if (o.sens == Sens::Call) return action * repartition(d1) - strike * repartition(d2);
    return strike * repartition(T(0) - d2) - action * repartition(T(0) - d1);
}


/// Prix d'une digitale qui verse 1 € à l'échéance.
template <class T>
T prix_digitale(const Option& o, const Marche<T>& m) {
    using std::exp, std::log, std::sqrt;
    controler(o, m);
    double duree = o.maturite;
    T ecart_type = m.vol * T(std::sqrt(duree));
    T d2 = (log(m.spot / T(o.strike)) + (m.taux - m.dividende - T(0.5) * m.vol * m.vol) * T(duree)) / ecart_type;
    T actualisation = exp(T(0) - m.taux * T(duree));
    return actualisation * repartition(o.sens == Sens::Call ? d2 : T(0) - d2);
}


/// Call désactivé si le cours touche la barrière, surveillée en continu. Valable si barrière <= strike.
inline double call_barriere_basse(const Option& o, const Marche<>& m, double barriere) {
    controler(o, m);
    exiger(o.sens == Sens::Call && barriere > 0 && barriere <= o.strike, "formule réservée au call, barrière sous le strike");
    if (m.spot <= barriere) return 0;
    Marche<> reflet = m;
    reflet.spot = barriere * barriere / m.spot;
    double puissance = 1 - 2 * (m.taux - m.dividende) / (m.vol * m.vol);
    double prix = black_scholes(o, m) - std::pow(m.spot / barriere, puissance) * black_scholes(o, reflet);
    exiger(std::isfinite(prix), "volatilité trop faible pour cette formule");
    return prix;
}


/// Call asiatique sur la moyenne géométrique de `dates` cours régulièrement espacés, le dernier à l'échéance.
inline double call_asiatique_geometrique(const Option& o, const Marche<>& m, int dates) {
    controler(o, m);
    exiger(o.sens == Sens::Call && dates > 0, "formule réservée au call, avec au moins une date");
    double n = dates;
    double derive = (m.taux - m.dividende - 0.5 * m.vol * m.vol) * o.maturite * (n + 1) / (2 * n);
    double variance = m.vol * m.vol * o.maturite * (n + 1) * (2 * n + 1) / (6 * n * n);
    double d2 = (std::log(m.spot / o.strike) + derive) / std::sqrt(variance);
    double d1 = d2 + std::sqrt(variance);
    double moyenne = m.spot * std::exp(derive + variance / 2);
    return std::exp(-m.taux * o.maturite) * (moyenne * repartition(d1) - o.strike * repartition(d2));
}
