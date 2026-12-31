// finance-prep · entretiens/tests/calcul.test.mjs : node --test entretiens/tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { erreurType, GABARITS, THEMES, LANGUES, exercice, lireNombre, lireReponse, juste, diagnostic, choisir, creerTirage, mediane, faibles, ajouterEssai, GARDES } from "../moteur/calcul.js";

const TIRAGES = 300;
const graines = Array.from({ length: TIRAGES }, (_, i) => i * 7919 + 1);

test("gabarits : identifiants uniques, chaque thème couvre les trois niveaux", () => {
  assert.equal(new Set(GABARITS.map(g => g.id)).size, GABARITS.length);
  for (const t of THEMES) assert.deepEqual([...new Set(GABARITS.filter(g => g.theme === t.id).map(g => g.niveau))].sort(), [1, 2, 3], t.id);
});
test("même graine, même exercice", () => { for (const g of GABARITS) assert.deepEqual(exercice(g, 42), exercice(g, 42)); });

for (const g of GABARITS) test(`${g.id} : ${TIRAGES} tirages`, () => {
  const enonces = new Set();
  for (const n of graines) {
    const ex = exercice(g, n), w = `${g.id} ${n} : ${ex.q.fr}`;
    enonces.add(ex.q.fr);
    assert.ok(Number.isFinite(ex.v) && ex.v !== 0, w);
    for (const c of [ex.q, ex.calcul, ex.astuce, ex.reponse, ...ex.erreurs.map(e => e.texte)]) for (const l of ["fr", "en"]) assert.ok(c[l] && !/NaN|undefined|null|Infinity|\d\.\d{5}/.test(c[l]), `${w} → ${c[l]}`);
    assert.ok(juste(ex, ex.v), w);
    // Une réponse exacte s'affiche sans arrondi, et celle du corrigé est toujours acceptée, dans les deux langues.
    if (!ex.tol) assert.ok(Math.abs(Number(ex.v.toFixed(ex.dec)) - ex.v) < 1e-9, `${w} : ${ex.v} arrondi à ${ex.dec} décimales`);
    for (const l of ["fr", "en"]) {
      const saisie = ex.reponse[l].replace(/\s(ans|jours|fois|years?|days?|times)$/i, "").replace(/\s?(M€|Md€|bn)$/, "");
      assert.ok(juste(ex, lireReponse(saisie, ex, l)), `${w} → ${saisie}`);
    }
    for (const e of ex.erreurs) assert.deepEqual(diagnostic(ex, e.v), e.texte, `${w} : erreur ${e.v}`);
  }
  assert.ok(enonces.size >= 9, `${g.id} : seulement ${enonces.size} énoncés`);
});

test("lireNombre : écritures française et anglaise", () => {
  const n = (s, l) => lireNombre(s, l);
  assert.equal(n("1 234,5"), 1234.5); assert.equal(n("1\u202f234,5"), 1234.5); assert.equal(n("−3,25 %"), -3.25);
  assert.equal(n("12.5"), 12.5); assert.equal(n(",5"), 0.5); assert.equal(n("3/8"), 0.375);
  assert.equal(n("1,234", "fr"), 1.234); assert.equal(n("1,234", "en"), 1234); assert.equal(n("€1,234,000.50", "en"), 1234000.5); assert.equal(n("-€500", "en"), -500);
  assert.equal(n("25 k"), 25000); assert.equal(n("1,5 M€"), 1500000); assert.equal(n("+75 pb"), 75);
  for (const s of ["", "abc", "1,2,3", "12-", "--3", "3/0", "%"]) assert.equal(n(s), null, s);
});
const ex = o => ({ v: 10, u: "", dec: 0, tol: 0, erreurs: [], ...o });
test("juste : valeur exacte, ou dans la marge", () => {
  assert.ok(juste(ex(), 10)); assert.ok(!juste(ex(), 10.01));
  assert.ok(juste(ex({ tol: 0.02 }), 10.2)); assert.ok(!juste(ex({ tol: 0.02, dec: 1 }), 10.21));
  assert.ok(juste(ex({ v: 2.387, dec: 2, tol: 0.001 }), 2.39), "l'arrondi du corrigé passe toujours");
});
test("lireReponse : une fraction vaut un pourcentage", () => { assert.equal(lireReponse("3/8", ex({ u: "%" }), "fr"), 37.5); assert.equal(lireReponse("54,7 Md€", ex({ u: "Md€" }), "fr"), 54.7); assert.equal(lireReponse("€40m", ex({ u: "M€" }), "en"), 40); });
test("diagnostic : signe, virgule, erreur inconnue", () => {
  assert.match(diagnostic(ex(), -10).fr, /signe/); assert.match(diagnostic(ex(), 1000).fr, /facteur 100/); assert.equal(diagnostic(ex(), 17), null);
});
test("erreurs types : la plus proche, même arrondie à la saisie, avant le facteur 10", () => {
  const a = { fr: "a" }, b = { fr: "b" };
  const e = ex({ v: 8064, erreurs: [{ v: 8100, texte: a }, { v: 8136, texte: b }] });
  assert.equal(diagnostic(e, 8136), b); assert.equal(diagnostic(e, 8100), a); assert.equal(diagnostic(e, 8118), null);
  assert.equal(diagnostic(ex({ v: 20, erreurs: [{ v: 16.667, texte: a }] }), 17), a);
  assert.equal(diagnostic(ex({ v: 11.54, dec: 1, tol: 0.05, erreurs: [{ v: 1.154, texte: a }] }), 1.2), a);
  assert.equal(erreurType(ex({ v: 927, tol: 0.05, erreurs: [{ v: 900, texte: a }] }), 900), a, "accepté dans la marge, mais signalé");
});
test("signe libre : une perte peut se saisir en négatif", () => assert.ok(juste(ex({ abs: true }), -10)));
test("tirage : tous les thèmes passent, sans doublon", () => {
  const t = creerTirage(GABARITS, 5, 0.02), l = Array.from({ length: 22 }, t);
  assert.equal(new Set(l.slice(0, 11).map(x => x.theme)).size, 11);
  assert.equal(new Set(l.map(x => x.q.fr)).size, 22);
});
test("tirage : un filtre très étroit ne bloque pas", () => { const t = creerTirage(GABARITS.filter(g => g.id === "inverse"), 5, 0.02); for (let i = 0; i < 40; i++) t(); });
test("statistiques : médiane, thèmes faibles, essais gardés", () => {
  assert.equal(mediane([3, 1, 2]), 2); assert.equal(mediane([4, 1, 2, 3]), 2.5); assert.equal(mediane([]), null);
  const e = { pb: [[, 1, 2], [, 0, 2], [, 0, 2], [, 1, 2], [, 0, 2]], change: [[, 0, 1]], dv01: Array(5).fill([, 1, 1]) };
  assert.deepEqual(faibles(e).map(t => t.id), ["pb"], "un seul essai ne suffit pas à juger");
  assert.ok(choisir({ theme: "faibles", niveau: "1" }, e).every(g => g.theme === "pb" && g.niveau === 1));
  const x = {}; for (let i = 0; i < GARDES + 5; i++) ajouterEssai(x, "pb", ["d", 1, i]);
  assert.equal(x.pb.length, GARDES); assert.equal(x.pb.at(-1)[2], GARDES + 4);
});
