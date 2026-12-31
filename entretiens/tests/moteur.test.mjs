// finance-prep · entretiens/tests/moteur.test.mjs : node --test entretiens/tests/moteur.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { moyenne, verdict, filtrer, tirer, bilanSerie, ageJours } from "../moteur/bilan.js";

const n = (justesse, structure, clarte, relance) => ({ justesse, structure, clarte, relance });

test("moyenne : ignore une relance passée", () => {
  assert.equal(moyenne(n(3, 2, 1, null)), 2);
  assert.equal(moyenne({}), null);
});
test("verdict : une réponse fausse est à reprendre, même bien présentée", () => {
  assert.equal(verdict(n(1, 3, 3, 3)), "reprendre");
  assert.equal(verdict(n(2, 1, 2, 2)), "reprendre");
  assert.equal(verdict(n(2, 2, 2, 2)), "correct");
  assert.equal(verdict(n(3, 3, 2, 2)), "solide");
  assert.equal(verdict({}), null);
});
const qs = [
  { id: "a", metiers: ["x"], theme: "t", difficulte: 1, certifs: ["cfa"], tronc: true },
  { id: "b", metiers: ["x", "y"], theme: "t", difficulte: 2, certifs: [] },
  { id: "c", metiers: ["y"], theme: "u", difficulte: 2, certifs: ["amf"], genre: "cas" }
];
test("filtrer : critères cumulés, un critère vide ne filtre pas", () => {
  assert.deepEqual(filtrer(qs, { metier: "x", niveau: "2" }).map(q => q.id), ["b"]);
  assert.equal(filtrer(qs, { metier: "", theme: "" }).length, 3);
  assert.deepEqual(filtrer(qs, { certif: "amf" }).map(q => q.id), ["c"]);
  assert.deepEqual(["tronc", "metier", "cas", "motivation"].map(nature => filtrer(qs, { nature }).map(q => q.id).join()), ["a", "b", "c", ""]);
});
test("tirer : à reprendre, puis jamais vues, puis acquises", () => {
  const evals = { a: [{ n: n(3, 3, 3, 3) }], c: [{ n: n(3, 3, 3, 3) }, { n: n(1, 2, 2, 2) }] };
  assert.deepEqual(tirer(qs, evals, 3).map(q => q.id), ["c", "b", "a"]);
  assert.equal(tirer(qs, evals, 2).length, 2);
});
test("bilanSerie : moyenne par critère", () => {
  const b = bilanSerie([{ n: n(1, 2, 3, null) }, { n: n(3, 2, 3, null) }]);
  assert.deepEqual(b.map(x => x.moyenne), [2, 2, 3, null]);
});
test("ageJours", () => assert.equal(ageJours("2026-12-01", "2026-12-31"), 30));
