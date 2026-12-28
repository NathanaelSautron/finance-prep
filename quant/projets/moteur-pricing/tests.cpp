// Les tests du moteur : ce qui doit être vrai quelle que soit la méthode.
// Compiler puis lancer : voir README.md. Le programme renvoie 1 si un test échoue.
#include <cmath>
#include <cstdio>
#include <vector>

#include "arbre.hpp"
#include "asiatique.hpp"
#include "couverture.hpp"
#include "differences.hpp"
#include "grecques.hpp"

namespace {

int reussis = 0;
int rates = 0;

void verifier(bool condition, const char* nom) {
    if (condition) {
        reussis++;
        return;
    }
    rates++;
    std::printf("ÉCHEC : %s\n", nom);
}

void proche(double obtenu, double attendu, double tolerance, const char* nom) {
    bool ok = std::fabs(obtenu - attendu) <= tolerance; // faux aussi pour un NaN
    if (!ok) std::printf("  obtenu %.8f, attendu %.8f, tolérance %.1e\n", obtenu, attendu, tolerance);
    verifier(ok, nom);
}

/// Une simulation tombe à moins de 4 erreurs-types de la vraie valeur, sauf malchance extrême.
void compatible(Estimation e, double attendu, const char* nom) {
    verifier(e.erreur_type > 0, nom);
    proche(e.valeur, attendu, 4 * e.erreur_type, nom);
}

const Marche<> marche = {100, 0.03, 0.02, 0.20};
const Option call = {Sens::Call, 100, 1};
const Option put = {Sens::Put, 100, 1};
const int TIRAGES = 40000;

/// Des contrats variés : une erreur cachée à la monnaie ou quand r = q ressort ailleurs.
struct Cas {
    double strike, maturite, taux, dividende, vol;
};
const std::vector<Cas> CAS = {
    {100, 1.0, 0.03, 0.02, 0.20}, {80, 0.5, 0.05, 0.00, 0.35}, {130, 2.0, 0.01, 0.04, 0.25}, {95, 0.1, -0.01, 0.00, 0.15}, {110, 3.0, 0.04, 0.04, 0.40}};

void tester_gains() {
    proche(gain_vanille(call, 112.0), 12, 0, "gain du call dans la monnaie");
    proche(gain_vanille(call, 88.0), 0, 0, "gain du call hors de la monnaie");
    proche(gain_vanille(put, 88.0), 12, 0, "gain du put dans la monnaie");
    proche(gain_digitale(call, 100.01), 1, 0, "la digitale verse 1");
    proche(gain_digitale(call, 99.99), 0, 0, "la digitale ne verse rien");
    proche(gain_digitale(put, 99.99), 1, 0, "digitale de vente");
}

void tester_formules() {
    // d1 = 0,15 et d2 = -0,05 : valeurs de la loi normale lues dans une table.
    proche(black_scholes(call, marche), 100 * std::exp(-0.02) * 0.5596177 - 100 * std::exp(-0.03) * 0.4800612, 1e-4, "call calculé à la main");
    for (const Cas& k : CAS) {
        Marche<> m = {100, k.taux, k.dividende, k.vol};
        Option c = {Sens::Call, k.strike, k.maturite};
        Option p = {Sens::Put, k.strike, k.maturite};
        double action = 100 * std::exp(-k.dividende * k.maturite);
        double strike = k.strike * std::exp(-k.taux * k.maturite);
        double prix = black_scholes(c, m);
        proche(prix - black_scholes(p, m), action - strike, 1e-10, "parité call-put");
        verifier(prix >= std::max(0.0, action - strike) && prix <= action, "bornes du call");
        double pente = difference_centree([&](double x) { return black_scholes({Sens::Call, x, k.maturite}, m); }, k.strike, 1e-3);
        proche(prix_digitale(c, m), -pente, 1e-6, "la digitale est l'opposé de la pente du call en strike");
        proche(prix_digitale(c, m) + prix_digitale(p, m), std::exp(-k.taux * k.maturite), 1e-12, "deux digitales valent un zéro-coupon");
    }
    proche(call_barriere_basse(call, marche, 1e-3), black_scholes(call, marche), 1e-9, "une barrière très basse ne compte pas");
    proche(call_barriere_basse(call, marche, 99.9999), 0, 1e-3, "une barrière collée au cours tue l'option");
    proche(call_asiatique_geometrique(call, marche, 1), black_scholes(call, marche), 1e-10, "une seule date : un call ordinaire");
}

void tester_arbre() {
    // Un pas, à la main : u = 1,1052, d = 0,9048, p = 0,5126 avec r = 3 %, sans dividende, vol = 10 %.
    Marche<> m = {100, 0.03, 0, 0.10};
    double u = std::exp(0.10);
    double p = (std::exp(0.03) - 1 / u) / (u - 1 / u);
    proche(prix_arbre(call, m, 1, false), std::exp(-0.03) * p * 100 * (u - 1), 1e-10, "arbre à un pas");
    for (const Cas& k : CAS) {
        Marche<> mk = {100, k.taux, k.dividende, k.vol};
        for (Sens sens : {Sens::Call, Sens::Put}) {
            Option o = {sens, k.strike, k.maturite};
            proche(prix_arbre(o, mk, 1000, false), black_scholes(o, mk), 0.02, "l'arbre converge vers la formule");
            double americain = prix_arbre(o, mk, 1000, true);
            verifier(americain >= prix_arbre(o, mk, 1000, false) - 1e-12, "l'américaine vaut au moins l'européenne");
            verifier(americain >= gain_vanille(o, 100.0), "l'américaine vaut au moins son exercice immédiat");
        }
    }
    Marche<> sans_dividende = {100, 0.03, 0, 0.20};
    proche(prix_arbre(call, sans_dividende, 500, true), prix_arbre(call, sans_dividende, 500, false), 1e-10, "sans dividende et à taux positif, le call ne s'exerce pas avant");
    verifier(prix_arbre(put, marche, 500, true) > prix_arbre(put, marche, 500, false) + 0.05, "le put américain vaut plus que l'européen");
}

void tester_differences() {
    // Système 2x + y = 4, x + 2y + z = 8, y + 2z = 8 : solution 1, 2, 3.
    std::vector<double> x = resoudre_tridiagonal(1, 2, 1, {4, 8, 8});
    proche(x[0], 1, 1e-12, "système, première inconnue");
    proche(x[1], 2, 1e-12, "système, deuxième inconnue");
    proche(x[2], 3, 1e-12, "système, troisième inconnue");
    for (const Cas& k : CAS) {
        Marche<> m = {100, k.taux, k.dividende, k.vol};
        for (Sens sens : {Sens::Call, Sens::Put}) {
            Option o = {sens, k.strike, k.maturite};
            proche(prix_differences(o, m, 800, 200), black_scholes(o, m), 0.002, "la grille converge vers la formule");
            proche(prix_differences(o, m, 800, 800, true), prix_arbre(o, m, 1000, true), 0.02, "grille et arbre : même prix américain");
        }
    }
    double exact = black_scholes(call, marche);
    double grossier = std::fabs(prix_differences(call, marche, 200, 50) - exact);
    double fin = std::fabs(prix_differences(call, marche, 400, 100) - exact);
    // Le strike tombe sur un nœud des deux grilles : sans cela, l'erreur baisse par à-coups.
    verifier(fin < grossier / 3, "deux fois plus de points : erreur divisée par 3 au moins");
    proche(prix_differences(call, marche, 800, 200, false, 90), call_barriere_basse(call, marche, 90), 0.002, "barrière : grille et formule");
    proche(prix_differences(call, marche, 800, 200, false, 100), 0, 0, "barrière déjà touchée");
    proche(prix_differences(call, marche, 800, 200, false, 99.8), call_barriere_basse(call, marche, 99.8), 0.002, "barrière toute proche du cours");
    // Un put à barrière : le bord compte, car le gain y serait grand. Simulation observée 252 fois,
    // contre grille en continu dont la barrière est éloignée (correction de Broadie, Glasserman et Kou).
    Estimation observee = prix_monte_carlo(marche, 1, 252, 20000, 14, [](const std::vector<double>& cours) {
        for (double s : cours) if (s <= 90) return 0.0;
        return gain_vanille(put, cours.back());
    });
    compatible(observee, prix_differences(put, marche, 800, 200, false, 90 * std::exp(-0.5826 * 0.20 / std::sqrt(252.0))), "put à barrière : grille et simulation");
}

void tester_monte_carlo() {
    Normale z(1);
    std::vector<double> x(TIRAGES);
    for (double& xi : x) xi = z();
    compatible(moyenne(x), 0, "les tirages ont une moyenne nulle");
    for (double& xi : x) xi *= xi;
    compatible(moyenne(x), 1, "les tirages ont une variance de 1");
    Estimation petite = moyenne({1, 2, 3, 4});
    proche(petite.valeur, 2.5, 1e-12, "moyenne de quatre nombres");
    proche(petite.erreur_type, std::sqrt(5.0 / 3 / 4), 1e-12, "erreur-type de quatre nombres");

    for (const Cas& k : CAS) {
        Marche<> m = {100, k.taux, k.dividende, k.vol};
        Option o = {Sens::Put, k.strike, k.maturite};
        compatible(prix_monte_carlo(m, k.maturite, 3, TIRAGES, 11, [&](const std::vector<double>& s) { return gain_vanille(o, s.back()); }), black_scholes(o, m), "Monte-Carlo et formule");
        // Une action, dividendes compris, vaut son cours : la propriété de martingale.
        compatible(prix_monte_carlo(m, k.maturite, 2, TIRAGES, 12, [](const std::vector<double>& s) { return s.back(); }), 100 * std::exp(-k.dividende * k.maturite), "l'action actualisée vaut son cours");
    }

    auto [arithmetique, geometrique] = gains_asiatiques(call, marche, 12, TIRAGES, 13);
    double exact = call_asiatique_geometrique(call, marche, 12);
    compatible(moyenne(geometrique), exact, "asiatique géométrique : simulation et formule");
    bool ordre = true;
    for (int i = 0; i < TIRAGES; i++) ordre = ordre && arithmetique[i] >= geometrique[i] - 1e-9;
    verifier(ordre, "la moyenne arithmétique dépasse la géométrique sur chaque trajectoire");
    Estimation sans = moyenne(arithmetique);
    Estimation avec = call_asiatique(call, marche, 12, TIRAGES, 13);
    verifier(avec.erreur_type < sans.erreur_type / 20, "la variable de contrôle réduit l'erreur plus de 20 fois");
    proche(avec.valeur, sans.valeur, 4 * sans.erreur_type, "la variable de contrôle ne déplace pas le prix");
    proche(avec_controle({1, 2, 4}, {1, 2, 4}, 5).valeur, 5, 1e-12, "contrôle parfait : on retrouve l'espérance connue");
    proche(call_asiatique({Sens::Call, 1000, 1}, marche, 12, 1000, 15).valeur, 0, 0, "aucun gain simulé : zéro, et pas une division par zéro");
}

void tester_grecques() {
    // f(x) = x·exp(x)/racine(x) + ln(x) : sa pente se calcule à la main.
    Dual x(2, 1);
    Dual f = x * exp(x) / sqrt(x) + log(x) - Dual(3);
    proche(f.valeur, std::sqrt(2.0) * std::exp(2.0) + std::log(2.0) - 3, 1e-12, "valeur d'une fonction composée");
    proche(f.pente, std::exp(2.0) * (std::sqrt(2.0) + 0.5 / std::sqrt(2.0)) + 0.5, 1e-12, "pente d'une fonction composée");
    for (const Cas& k : CAS) {
        Marche<> m = {100, k.taux, k.dividende, k.vol};
        for (Sens sens : {Sens::Call, Sens::Put}) {
            Option o = {sens, k.strike, k.maturite};
            Grecques g = grecques(o, m);
            auto prix = [&](double Marche<>::* champ) {
                return [&, champ](double v) { Marche<> autre = m; autre.*champ = v; return black_scholes(o, autre); };
            };
            proche(g.delta, difference_centree(prix(&Marche<>::spot), m.spot, 1e-3), 1e-7, "delta automatique et par décalage");
            proche(g.vega, difference_centree(prix(&Marche<>::vol), m.vol, 1e-5), 1e-5, "vega automatique et par décalage");
            proche(g.rho, difference_centree(prix(&Marche<>::taux), m.taux, 1e-5), 1e-5, "rho automatique et par décalage");
            double h = 1e-5; // thêta : le temps passe, donc la maturité baisse
            proche(g.theta, -difference_centree([&](double t) { return black_scholes({sens, k.strike, t}, m); }, k.maturite, h), 1e-4, "thêta et décalage de maturité");
            double d1 = (std::log(100 / k.strike) + (k.taux - k.dividende + 0.5 * k.vol * k.vol) * k.maturite) / (k.vol * std::sqrt(k.maturite));
            double gamma = std::exp(-k.dividende * k.maturite - 0.5 * d1 * d1) / std::sqrt(2 * 3.141592653589793) / (100 * k.vol * std::sqrt(k.maturite));
            proche(g.gamma, gamma, 1e-7, "gamma et sa formule");
        }
    }

    for (const Cas& k : CAS) {
        Marche<> m = {100, k.taux, k.dividende, k.vol};
        Option o = {Sens::Put, k.strike, k.maturite};
        double exact = grecques(o, m).delta;
        auto gain = [&](auto s) { return gain_vanille(o, s); };
        compatible(delta_decalage(m, k.maturite, TIRAGES, 21, 0.5, gain), exact, "delta simulé par décalage");
        Estimation main = delta_trajectoires(o, m, TIRAGES, 21);
        compatible(main, exact, "delta simulé le long des trajectoires");
        proche(delta_automatique(m, k.maturite, TIRAGES, 21, gain).valeur, main.valeur, 1e-12, "la dérivée automatique refait la dérivée à la main");
        compatible(delta_vraisemblance(m, k.maturite, TIRAGES, 21, gain), exact, "delta simulé par vraisemblance");
    }
    auto saut = [](auto s) { return gain_digitale(call, s); };
    double exact = prix_digitale(call, Marche<Dual>{{100, 1}, 0.03, 0.02, 0.20}).pente;
    verifier(exact > 0.01, "la digitale a bien un delta");
    proche(delta_automatique(marche, 1, TIRAGES, 22, saut).valeur, 0, 0, "panne connue : dériver un saut donne zéro");
    compatible(delta_vraisemblance(marche, 1, TIRAGES, 22, saut), exact, "la vraisemblance répare le delta de la digitale");
}

void tester_couverture() {
    for (Sens sens : {Sens::Call, Sens::Put}) {
        Option o = {sens, 100, 1};
        Estimation mois = moyenne(resultats_couverture(o, marche, 0.20, 12, 4000, 31));
        Estimation jour = moyenne(resultats_couverture(o, marche, 0.20, 192, 4000, 31));
        compatible(mois, 0, "à la bonne volatilité, le résultat moyen est nul");
        double rapport = mois.erreur_type / jour.erreur_type;
        verifier(rapport > 3.4 && rapport < 4.6, "16 fois plus de réajustements : dispersion divisée par 4 environ"); // dans la couverture, seule la dispersion contrôle le delta
        double ecart = black_scholes(o, marche) - black_scholes(o, Marche<>{100, 0.03, 0.02, 0.30});
        compatible(moyenne(resultats_couverture(o, marche, 0.30, 192, 4000, 32)), ecart, "vendre trop bon marché coûte l'écart de prix");
    }
}

} // namespace

int main() {
    tester_gains();
    tester_formules();
    tester_arbre();
    tester_differences();
    tester_monte_carlo();
    tester_grecques();
    tester_couverture();
    std::printf("%d contrôles réussis, %d échoués\n", reussis, rates);
    return rates ? 1 : 0;
}
