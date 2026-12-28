// Les différences finies : l'équation de Black-Scholes sur une grille de temps et de log-cours.
#pragma once

#include <algorithm>
#include <cmath>
#include <vector>

#include "contrats.hpp"


/// Résout bas·x[i-1] + diag·x[i] + haut·x[i+1] = d[i] (algorithme de Thomas). Les bouts n'ont qu'un voisin.
inline std::vector<double> resoudre_tridiagonal(double bas, double diag, double haut, std::vector<double> d) {
    int n = static_cast<int>(d.size());
    std::vector<double> c(n);
    double pivot = diag;
    d[0] /= pivot;
    for (int i = 1; i < n; i++) {
        c[i - 1] = haut / pivot;
        pivot = diag - bas * c[i - 1];
        d[i] = (d[i] - bas * d[i - 1]) / pivot;
    }
    for (int i = n - 2; i >= 0; i--) d[i] -= c[i] * d[i + 1];
    return d;
}


/// Un pas de temps. L'équation s'écrit dv/dt = a·v[i-1] + b·v[i] + c·v[i+1], t étant le temps restant.
/// theta = 1 : schéma implicite ; theta = 0,5 : Crank-Nicolson. `bords` : valeurs aux deux bouts après le pas.
inline void avancer(std::vector<double>& v, double a, double b, double c, double dt, double theta, const double (&bords)[2]) {
    int n = static_cast<int>(v.size());
    double explicite = (1 - theta) * dt;
    double implicite = theta * dt;
    std::vector<double> droite(n - 2);
    for (int i = 1; i < n - 1; i++) droite[i - 1] = v[i] + explicite * (a * v[i - 1] + b * v[i] + c * v[i + 1]);
    droite.front() += implicite * a * bords[0];
    droite.back() += implicite * c * bords[1];
    std::vector<double> x = resoudre_tridiagonal(-implicite * a, 1 - implicite * b, -implicite * c, droite);
    std::copy(x.begin(), x.end(), v.begin() + 1);
    v.front() = bords[0];
    v.back() = bords[1];
}


/// Prix sur une grille de `mailles` intervalles et `pas` pas de temps.
/// barriere > 0 : l'option meurt si le cours descend jusqu'à elle, surveillée en continu.
inline double prix_differences(const Option& o, const Marche<>& m, int mailles, int pas, bool americaine = false, double barriere = 0) {
    controler(o, m);
    exiger(mailles >= 50 && pas >= 4, "grille trop petite");
    exiger(barriere >= 0, "la barrière doit être positive, ou nulle s'il n'y en a pas");
    if (barriere > 0 && m.spot <= barriere) return 0;

    // La barrière et le cours du jour tombent chacun sur un nœud.
    double largeur = 6 * m.vol * std::sqrt(o.maturite) + std::fabs(std::log(m.spot / o.strike));
    double x0 = std::log(m.spot);
    double bas = barriere > 0 ? std::log(barriere) : x0 - largeur;
    double dx = (x0 + largeur - bas) / mailles;
    exiger(x0 - bas >= dx, "barrière à moins d'une maille du cours : augmente le nombre de mailles");
    int j = static_cast<int>(std::lround((x0 - bas) / dx));
    dx = (x0 - bas) / j;

    double diffusion = m.vol * m.vol / (dx * dx);
    double derive = (m.taux - m.dividende - 0.5 * m.vol * m.vol) / (2 * dx);
    double a = 0.5 * diffusion - derive;
    double b = -diffusion - m.taux;
    double c = 0.5 * diffusion + derive;

    std::vector<double> gain(mailles + 1);
    for (int i = 0; i <= mailles; i++) gain[i] = gain_vanille(o, std::exp(bas + i * dx));
    if (barriere > 0) gain[0] = 0;
    std::vector<double> v = gain;

    auto bord = [&](int i, double t) {
        if (i == 0 && barriere > 0) return 0.0;
        double action = std::exp(bas + i * dx - m.dividende * t);
        double strike = o.strike * std::exp(-m.taux * t);
        double europeen = std::max(0.0, o.sens == Sens::Call ? action - strike : strike - action);
        return americaine ? std::max(europeen, gain[i]) : europeen;
    };

    double dt = o.maturite / pas;
    double t = 0;
    auto un_pas = [&](double duree, double theta) {
        t += duree;
        avancer(v, a, b, c, duree, theta, {bord(0, t), bord(mailles, t)});
        if (americaine) for (int i = 0; i <= mailles; i++) v[i] = std::max(v[i], gain[i]);
    };
    // Quatre demi-pas implicites au départ : ils lissent le coin du gain, que Crank-Nicolson ferait osciller.
    for (int k = 0; k < 4; k++) un_pas(dt / 2, 1.0);
    for (int k = 2; k < pas; k++) un_pas(dt, 0.5);
    return v[j];
}
