#!/usr/bin/env node
// Force des tests du projet P2 : glisse une faute à la fois dans le moteur et vérifie que tests.cpp la refuse.
// Rien n'est écrit dans le dépôt. Compte quelques minutes : node scripts/fautes-pricing.mjs

import path from "node:path";
import { fileURLToPath } from "node:url";
import { runProjectProgram } from "./projet-cpp.mjs";

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../quant/projets/moteur-pricing");

// [fichier, code juste, code faux] ; seule la première occurrence est remplacée.
const FAULTS = [
  ["contrats.hpp", "Sens::Call ? s - T(o.strike)", "Sens::Put ? s - T(o.strike)"],
  ["contrats.hpp", "ecart > 0 ? T(1) : T(0)", "ecart < 0 ? T(1) : T(0)"],
  ["contrats.hpp", "valeur(ecart) > 0 ? ecart : T(0)", "ecart"],
  ["formules.hpp", "T(0.5) * m.vol * m.vol) * T(duree)) / ecart_type;\n    T d2 = d1", "T(0.5) * m.vol) * T(duree)) / ecart_type;\n    T d2 = d1"],
  ["formules.hpp", "T d2 = d1 - ecart_type;", "T d2 = d1 + ecart_type;"],
  ["formules.hpp", "T action = m.spot * exp(T(0) - m.dividende * T(duree));", "T action = m.spot;"],
  ["formules.hpp", "(m.taux - m.dividende + T(0.5)", "(m.taux + T(0.5)"],
  ["formules.hpp", "T ecart_type = m.vol * T(std::sqrt(duree));\n    T d1", "T ecart_type = m.vol * T(duree);\n    T d1"],
  ["formules.hpp", "(m.taux - m.dividende - T(0.5) * m.vol * m.vol) * T(duree)) / ecart_type;\n    T act", "(m.taux - m.dividende + T(0.5) * m.vol * m.vol) * T(duree)) / ecart_type;\n    T act"],
  ["formules.hpp", "1 - 2 * (m.taux - m.dividende)", "1 + 2 * (m.taux - m.dividende)"],
  ["formules.hpp", "(2 * n + 1) / (6 * n * n)", "(2 * n + 1) / (3 * n * n)"],
  ["formules.hpp", "(n + 1) / (2 * n)", "(n - 1) / (2 * n)"],
  ["arbre.hpp", "(m.taux - m.dividende) * dt", "m.taux * dt"],
  ["arbre.hpp", "p * v[i + 1] + (1 - p) * v[i]", "p * v[i] + (1 - p) * v[i + 1]"],
  ["arbre.hpp", "std::exp(-m.taux * dt)", "std::exp(-m.taux * o.maturite)"],
  ["arbre.hpp", "if (americaine) v[i]", "if (!americaine) v[i]"],
  ["arbre.hpp", "s = m.spot * std::pow(d, k);", "s = m.spot * std::pow(d, k + 1);"],
  ["arbre.hpp", "if (americaine) v[i]", "if (americaine && k == 0) v[i]"],
  ["differences.hpp", "pivot = diag - bas * c[i - 1]", "pivot = diag"],
  ["differences.hpp", "double explicite = (1 - theta) * dt", "double explicite = theta * dt * 0"],
  ["differences.hpp", "diffusion - derive;", "diffusion + derive;"],
  ["differences.hpp", "double b = -diffusion - m.taux", "double b = -diffusion"],
  ["differences.hpp", "if (i == 0 && barriere > 0) return 0.0;", ""],
  ["differences.hpp", "un_pas(dt / 2, 1.0)", "un_pas(dt, 1.0)"],
  ["differences.hpp", "un_pas(dt, 0.5)", "un_pas(dt, 1.0)"],
  ["differences.hpp", "v[i] = std::max(v[i], gain[i]);", "v[i] = v[i];"],
  ["differences.hpp", "- 0.5 * m.vol * m.vol) / (2 * dx)", ") / (2 * dx)"],
  ["monte_carlo.hpp", "std::sqrt(-2 *", "std::sqrt(-1 *"],
  ["monte_carlo.hpp", "carres / (n - 1) / n", "carres / (n - 1)"],
  ["monte_carlo.hpp", "carres / (n - 1) / n", "carres / n / n"],
  ["monte_carlo.hpp", "m.dividende - 0.5 * m.vol * m.vol) * dt", "m.dividende) * dt"],
  ["monte_carlo.hpp", "m.vol * std::sqrt(dt)", "m.vol * dt"],
  ["monte_carlo.hpp", "xi = actualisation * gain", "xi = gain"],
  ["asiatique.hpp", "? covariance / variance", "? variance / covariance"],
  ["asiatique.hpp", "y[i] - esperance_y", "y[i] - my"],
  ["asiatique.hpp", "(y[i] - esperance_y)", "(esperance_y - y[i])"],
  ["asiatique.hpp", "somme_log / dates", "somme_log"],
  ["asiatique.hpp", "arithmetique[i] = actualisation * gain_vanille(o, somme / dates)", "arithmetique[i] = actualisation * gain_vanille(o, cours.back())"],
  ["dual.hpp", "a.pente * b.valeur + a.valeur * b.pente};", "a.pente * b.pente};"],
  ["dual.hpp", "(a.pente * b.valeur - a.valeur * b.pente)", "(a.pente * b.valeur + a.valeur * b.pente)"],
  ["dual.hpp", "std::exp(x.valeur) * x.pente", "std::exp(x.valeur)"],
  ["dual.hpp", "x.pente / x.valeur}", "x.pente}"],
  ["dual.hpp", "densite * x.pente", "densite"],
  ["dual.hpp", "x.pente / (2 * std::sqrt", "x.pente / (std::sqrt"],
  ["grecques.hpp", "/ (2 * h);\n}\n\n\nstruct", "/ h;\n}\n\n\nstruct"],
  ["grecques.hpp", "- (m.taux - m.dividende) * m.spot", "- m.taux * m.spot"],
  ["grecques.hpp", "* z / (m.spot * m.vol * std::sqrt(duree))", "* z / (m.spot * m.vol)"],
  ["grecques.hpp", "signe * s / m.spot", "signe"],
  ["couverture.hpp", "- actions * s;\n    for", "+ actions * s;\n    for"],
  ["couverture.hpp", "caisse * std::exp(m.taux * dt)", "caisse"],
  ["couverture.hpp", " + actions * s * (std::exp(m.dividende * dt) - 1)", ""],
  ["couverture.hpp", "caisse -= (cible", "caisse += (cible"],
  ["couverture.hpp", "o.maturite - k * dt", "o.maturite"],
  ["couverture.hpp", "- gain_vanille(o, s));", "- gain_vanille(o, m.spot));"]
];

let caught = 0;
for (const [file, right, wrong] of FAULTS) {
  let applied = false;
  const edit = (f, text) => {
    if (f !== file || !text.includes(right)) return text;
    applied = true;
    return text.replace(right, () => wrong);
  };
  const { ok, compiled } = await runProjectProgram(DIR, "tests.cpp", edit);
  if (!applied || !compiled) console.log(`✗ faute à récrire (${applied ? "ne compile pas" : "code introuvable"}) : ${file} : ${right}`);
  else if (ok) console.log(`✗ faute acceptée : ${file} : ${right} → ${wrong}`);
  else caught++;
}
console.log(`${caught} fautes refusées sur ${FAULTS.length}`);
process.exit(caught === FAULTS.length ? 0 : 1);
