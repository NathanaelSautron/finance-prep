// Lance toutes les méthodes et écrit resultats.json (les chiffres du site) et rapport.md.
#include <cmath>
#include <cstdarg>
#include <cstdio>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>

#include "arbre.hpp"
#include "asiatique.hpp"
#include "couverture.hpp"
#include "differences.hpp"
#include "grecques.hpp"

namespace {

const Marche<> marche = {100, 0.03, 0.02, 0.20};
const Option call = {Sens::Call, 100, 1};
const Option put = {Sens::Put, 100, 1};
const double BARRIERE = 90;
const int DATES = 12;
const int TIRAGES = 400000;
const std::uint64_t GRAINE = 2028;

std::string texte(const char* format, ...) {
    char tampon[512];
    va_list args;
    va_start(args, format);
    std::vsnprintf(tampon, sizeof tampon, format, args);
    va_end(args);
    return tampon;
}

/// Nombre à la française, pour le rapport.
std::string nb(double x, int decimales) {
    std::string s = texte("%.*f", decimales, x);
    if (s.find_first_not_of("-0.") == std::string::npos && s[0] == '-') s.erase(0, 1);
    if (std::size_t i = s.find('.'); i != std::string::npos) s[i] = ',';
    if (s[0] == '-') s.replace(0, 1, "−");
    return s;
}

/// Objet JSON sur une ligne : nom, valeur, nom, valeur…
struct Ligne {
    std::string contenu;
    Ligne& mettre(const char* nom, const std::string& brut) {
        contenu += (contenu.empty() ? "" : ", ") + ("\"" + std::string(nom) + "\": " + brut);
        return *this;
    }
    Ligne& nombre(const char* nom, double x) { return mettre(nom, texte("%.10g", x)); }
    Ligne& mot(const char* nom, const char* s) { return mettre(nom, "\"" + std::string(s) + "\""); }
    std::string json() const { return "{" + contenu + "}"; }
};

std::string liste(const std::vector<std::string>& lignes) {
    std::string s = "[";
    for (std::size_t i = 0; i < lignes.size(); i++) s += (i ? ",\n    " : "\n    ") + lignes[i];
    return s + "\n  ]";
}

struct Sorties {
    std::vector<std::string> champs;
    std::string md;
    void champ(const char* nom, const std::string& brut) { champs.push_back("  \"" + std::string(nom) + "\": " + brut); }
    std::string json() const {
        std::string s = "{\n";
        for (std::size_t i = 0; i < champs.size(); i++) s += champs[i] + (i + 1 < champs.size() ? ",\n" : "\n");
        return s + "}\n";
    }
};

double gain_barriere(const std::vector<double>& cours) {
    for (double s : cours) if (s <= BARRIERE) return 0;
    return gain_vanille(call, cours.back());
}

/// Le même contrat par toutes les méthodes. Une référence nulle veut dire : pas de formule exacte.
void comparer_methodes(Sorties& r) {
    std::vector<std::string> lignes;
    r.md += "## Le même prix par plusieurs méthodes\n\n| Contrat | Méthode | Prix | Erreur-type | Écart avec la formule |\n|---|---|---:|---:|---:|\n";
    auto ajouter = [&](const char* contrat, const char* methode, double prix, double erreur_type, double exact) {
        Ligne l;
        l.mot("contrat", contrat).mot("methode", methode).nombre("prix", prix).nombre("erreur_type", erreur_type).nombre("exact", exact);
        lignes.push_back(l.json());
        r.md += std::string("| ") + contrat + " | " + methode + " | " + nb(prix, 4) + " | " + (erreur_type > 0 ? nb(erreur_type, 4) : "") + " | " + (exact > 0 ? nb(prix - exact, 4) : "pas de formule") + " |\n";
    };
    double exact = black_scholes(put, marche);
    ajouter("Put européen", "Formule", exact, 0, exact);
    ajouter("Put européen", "Arbre, 2000 pas", prix_arbre(put, marche, 2000, false), 0, exact);
    ajouter("Put européen", "Différences finies", prix_differences(put, marche, 800, 200), 0, exact);
    Estimation mc = prix_monte_carlo(marche, 1, 1, TIRAGES, GRAINE, [](const std::vector<double>& s) { return gain_vanille(put, s.back()); });
    ajouter("Put européen", "Monte-Carlo", mc.valeur, mc.erreur_type, exact);
    ajouter("Put américain", "Arbre, 2000 pas", prix_arbre(put, marche, 2000, true), 0, 0);
    ajouter("Put américain", "Différences finies", prix_differences(put, marche, 1600, 1600, true), 0, 0);
    double barriere = call_barriere_basse(call, marche, BARRIERE);
    ajouter("Call à barrière 90", "Formule", barriere, 0, barriere);
    ajouter("Call à barrière 90", "Différences finies", prix_differences(call, marche, 800, 200, false, BARRIERE), 0, barriere);
    auto [arithmetique, geometrique] = gains_asiatiques(call, marche, DATES, TIRAGES, GRAINE);
    Estimation sans = moyenne(arithmetique);
    Estimation avec = avec_controle(arithmetique, geometrique, call_asiatique_geometrique(call, marche, DATES));
    ajouter("Call asiatique", "Monte-Carlo", sans.valeur, sans.erreur_type, 0);
    ajouter("Call asiatique", "Monte-Carlo avec contrôle", avec.valeur, avec.erreur_type, 0);
    r.champ("methodes", liste(lignes));
    double gain = std::pow(sans.erreur_type / avec.erreur_type, 2);
    r.champ("gain_controle", texte("%.10g", gain));
    r.md += "\nLa variable de contrôle divise l'erreur-type du call asiatique par " + nb(sans.erreur_type / avec.erreur_type, 0) + ". Sans elle, il faudrait environ " + nb(100 * std::round(gain / 100), 0) + " fois plus de tirages.\n";
}

void suivre_arbre(Sorties& r) {
    std::vector<std::string> lignes;
    for (int pas = 10; pas <= 60; pas++) {
        Ligne l;
        l.nombre("pas", pas).nombre("europeen", prix_arbre(put, marche, pas, false)).nombre("americain", prix_arbre(put, marche, pas, true));
        lignes.push_back(l.json());
    }
    r.champ("arbre", liste(lignes));
}

/// Surveiller la barrière moins souvent laisse passer des franchissements : l'option vaut plus.
void surveiller_barriere(Sorties& r) {
    std::vector<std::string> lignes;
    r.md += "\n## Barrière à 90 : la fréquence de surveillance\n\n| Observations par an | Prix | Erreur-type |\n|---:|---:|---:|\n";
    for (int dates : {4, 12, 52, 252}) {
        Estimation e = prix_monte_carlo(marche, 1, dates, TIRAGES / 4, GRAINE, gain_barriere);
        Ligne l;
        l.nombre("dates", dates).nombre("prix", e.valeur).nombre("erreur_type", e.erreur_type);
        lignes.push_back(l.json());
        r.md += texte("| %d | ", dates) + nb(e.valeur, 3) + " | " + nb(e.erreur_type, 3) + " |\n";
    }
    r.md += "| en continu (formule) | " + nb(call_barriere_basse(call, marche, BARRIERE), 3) + " | |\n";
    r.champ("surveillance", liste(lignes));
}

void comparer_grecques(Sorties& r) {
    Grecques g = grecques(call, marche);
    Ligne l;
    l.nombre("prix", g.prix).nombre("delta", g.delta).nombre("gamma", g.gamma).nombre("vega", g.vega).nombre("theta", g.theta).nombre("rho", g.rho);
    r.champ("grecques", l.json());
    r.md += "\n## Grecques du call\n\n| Prix | Delta | Gamma | Vega (pour 1 point) | Thêta (par jour civil) | Rho (pour 1 point) |\n|---:|---:|---:|---:|---:|---:|\n| " + nb(g.prix, 4) + " | " + nb(g.delta, 4) + " | " + nb(g.gamma, 4) + " | " + nb(g.vega / 100, 4) + " | " + nb(g.theta / 365, 4) + " | " + nb(g.rho / 100, 4) + " |\n";

    // Erreur du delta par décalage, appliqué à la formule : trop grand il déforme, trop petit il noie le prix dans les arrondis.
    std::vector<std::string> pas;
    for (int k = 1; k >= -12; k--) {
        double h = std::pow(10.0, k);
        double delta = difference_centree([](double s) { return black_scholes(call, Marche<>{s, marche.taux, marche.dividende, marche.vol}); }, marche.spot, h);
        Ligne d;
        d.nombre("h", h).nombre("erreur", std::fabs(delta - g.delta));
        pas.push_back(d.json());
    }
    r.champ("decalages", liste(pas));

    std::vector<std::string> lignes;
    r.md += "\n## Delta par simulation\n\n| Contrat | Méthode | Delta | Erreur-type | Valeur exacte |\n|---|---|---:|---:|---:|\n";
    auto ajouter = [&](const char* contrat, const char* methode, Estimation e, double exact) {
        Ligne d;
        d.mot("contrat", contrat).mot("methode", methode).nombre("delta", e.valeur).nombre("erreur_type", e.erreur_type).nombre("exact", exact);
        lignes.push_back(d.json());
        r.md += std::string("| ") + contrat + " | " + methode + " | " + nb(e.valeur, 5) + " | " + nb(e.erreur_type, 5) + " | " + nb(exact, 5) + " |\n";
    };
    auto comparer = [&](const char* contrat, double exact, auto gain) {
        ajouter(contrat, "Décalage de 1 €", delta_decalage(marche, 1, TIRAGES, GRAINE, 1, gain), exact);
        ajouter(contrat, "Décalage de 0,01 €", delta_decalage(marche, 1, TIRAGES, GRAINE, 0.01, gain), exact);
        ajouter(contrat, "Dérivée des trajectoires", delta_automatique(marche, 1, TIRAGES, GRAINE, gain), exact);
        ajouter(contrat, "Vraisemblance", delta_vraisemblance(marche, 1, TIRAGES, GRAINE, gain), exact);
    };
    comparer("Call", g.delta, [](auto s) { return gain_vanille(call, s); });
    comparer("Digitale", prix_digitale(call, Marche<Dual>{{marche.spot, 1}, marche.taux, marche.dividende, marche.vol}).pente, [](auto s) { return gain_digitale(call, s); });
    r.champ("deltas", liste(lignes));
}

void couvrir(Sorties& r) {
    const int trajectoires = 60000;
    double prime = black_scholes(call, marche);
    std::vector<std::string> lignes;
    r.md += "\n## Vendre le call et le couvrir en delta\n\nPrime encaissée : " + nb(prime, 2) + " €.\n\n| Réajustements par an | Volatilité réelle | Résultat moyen | Écart-type |\n|---:|---:|---:|---:|\n";
    auto lancer = [&](int reajustements, double vol) {
        Estimation e = moyenne(resultats_couverture(call, marche, vol, reajustements, trajectoires, GRAINE));
        double ecart_type = e.erreur_type * std::sqrt(static_cast<double>(trajectoires));
        double theorie = prime - black_scholes(call, Marche<>{marche.spot, marche.taux, marche.dividende, vol});
        Ligne l;
        l.nombre("reajustements", reajustements).nombre("vol", vol).nombre("moyenne", e.valeur).nombre("erreur_type", e.erreur_type).nombre("ecart_type", ecart_type).nombre("theorie", theorie);
        r.md += texte("| %d | ", reajustements) + nb(100 * vol, 0) + " % | " + nb(e.valeur, 2) + " | " + nb(ecart_type, 2) + " |\n";
        return l.json();
    };
    for (int reajustements : {4, 12, 52, 252}) lignes.push_back(lancer(reajustements, marche.vol));
    r.champ("couverture", liste(lignes));
    lignes.clear();
    for (double vol : {0.10, 0.15, 0.20, 0.25, 0.30}) lignes.push_back(lancer(252, vol));
    r.champ("volatilites", liste(lignes));
}

/// Écrit le fichier, ou l'affiche si le dossier n'accepte pas d'écriture (dans un navigateur, par exemple).
void ecrire(const char* nom, const std::string& contenu) {
    std::ofstream f(nom, std::ios::binary);
    if (f << contenu) {
        std::cout << nom << " écrit\n";
        return;
    }
    std::cout << "=== " << nom << " ===\n" << contenu;
}

} // namespace

int main() {
    Sorties r;
    Ligne m;
    m.nombre("spot", marche.spot).nombre("strike", call.strike).nombre("maturite", call.maturite).nombre("taux", marche.taux).nombre("dividende", marche.dividende).nombre("vol", marche.vol).nombre("barriere", BARRIERE).nombre("dates", DATES).nombre("tirages", TIRAGES);
    r.champ("marche", m.json());
    r.md = "# Rapport du moteur de pricing\n\nParamètres **fictifs** : cours 100 €, strike 100 €, un an, taux 3 %, dividende 2 %, volatilité 20 %. Modèle de Black-Scholes, tirages de graine 2028. Fichier produit par le programme `rapport`.\n\n";
    comparer_methodes(r);
    suivre_arbre(r);
    surveiller_barriere(r);
    comparer_grecques(r);
    couvrir(r);
    ecrire("resultats.json", r.json());
    ecrire("rapport.md", r.md);
}
