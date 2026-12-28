// Les nombres duaux : un prix et sa dérivée, calculés en même temps.
#pragma once

#include <cmath>

#include "formules.hpp"


/// Une valeur et sa pente par rapport à l'entrée choisie. Une constante a une pente nulle.
struct Dual {
    double valeur;
    double pente;
    Dual(double v = 0, double p = 0) : valeur(v), pente(p) {}
};


inline double valeur(Dual x) { return x.valeur; }


inline Dual operator+(Dual a, Dual b) { return {a.valeur + b.valeur, a.pente + b.pente}; }


inline Dual operator-(Dual a, Dual b) { return {a.valeur - b.valeur, a.pente - b.pente}; }


inline Dual operator*(Dual a, Dual b) { return {a.valeur * b.valeur, a.pente * b.valeur + a.valeur * b.pente}; }


inline Dual operator/(Dual a, Dual b) { return {a.valeur / b.valeur, (a.pente * b.valeur - a.valeur * b.pente) / (b.valeur * b.valeur)}; }


inline Dual exp(Dual x) { return {std::exp(x.valeur), std::exp(x.valeur) * x.pente}; }


inline Dual log(Dual x) { return {std::log(x.valeur), x.pente / x.valeur}; }


inline Dual sqrt(Dual x) { return {std::sqrt(x.valeur), x.pente / (2 * std::sqrt(x.valeur))}; }


inline Dual repartition(Dual x) {
    double densite = std::exp(-0.5 * x.valeur * x.valeur) / std::sqrt(2 * 3.141592653589793);
    return {repartition(x.valeur), densite * x.pente};
}
