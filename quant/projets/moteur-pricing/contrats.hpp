// Les contrats et le marché : les mots communs à toutes les méthodes.
#pragma once

#include <cstdio>
#include <cstdlib>


enum class Sens { Call, Put };


/// Option sur une action. Maturité en années.
struct Option {
    Sens sens;
    double strike;
    double maturite;
};


/// Marché de Black-Scholes : taux et dividende continus, volatilité annuelle, tous constants.
/// T vaut double pour un prix, Dual (dual.hpp) pour un prix et sa dérivée.
template <class T = double>
struct Marche {
    T spot;
    T taux;
    T dividende;
    T vol;
};


inline double valeur(double x) { return x; }


/// Arrête le programme si une entrée n'a pas de sens : mieux vaut pas de prix qu'un prix faux.
/// Écrit !(x > 0) plutôt que x <= 0 : un NaN est refusé aussi.
inline void exiger(bool condition, const char* message) {
    if (condition) return;
    std::fprintf(stderr, "Entrée refusée : %s\n", message);
    std::exit(2);
}


template <class T>
void controler_marche(const Marche<T>& m, double duree) {
    exiger(duree > 0, "la maturité doit être positive");
    exiger(valeur(m.spot) > 0, "le cours doit être positif");
    exiger(valeur(m.vol) > 0 && valeur(m.vol) < 5, "la volatilité s'écrit 0.20 pour 20 %");
    exiger(valeur(m.taux) > -1 && valeur(m.taux) < 1, "le taux s'écrit 0.03 pour 3 %");
    exiger(valeur(m.dividende) > -1 && valeur(m.dividende) < 1, "le dividende s'écrit 0.02 pour 2 %");
}


template <class T>
void controler(const Option& o, const Marche<T>& m) {
    exiger(o.strike > 0, "le strike doit être positif");
    controler_marche(m, o.maturite);
}


/// Gain à l'échéance d'un call ou d'un put, pour un cours final s.
template <class T>
T gain_vanille(const Option& o, T s) {
    T ecart = o.sens == Sens::Call ? s - T(o.strike) : T(o.strike) - s;
    return valeur(ecart) > 0 ? ecart : T(0);
}


/// Gain d'une digitale : 1 € si l'option finit dans la monnaie, rien sinon.
template <class T>
T gain_digitale(const Option& o, T s) {
    double ecart = o.sens == Sens::Call ? valeur(s) - o.strike : o.strike - valeur(s);
    return ecart > 0 ? T(1) : T(0);
}
