/* ============================================================
   finance-prep · entretiens/moteur/bilan.js
   Calculs purs de l'entraînement (sans DOM) : tirage, notes, bilan.
   Une évaluation : { d: "2026-12-31", l: "fr", t: secondes, r: secondes de relance ou null, n: { justesse, structure, clarte, relance } }.
   Notes de 1 à 3. La relance peut manquer (null) si on l'a passée.
   ============================================================ */

export const CRITERES = [
  { id: "justesse", nom: "Justesse", aide: "Les chiffres et le raisonnement sont exacts." },
  { id: "structure", nom: "Structure", aide: "Réponse d'abord, puis raisons, puis conclusion." },
  { id: "clarte", nom: "Clarté", aide: "Phrases courtes, sans hésitation ni jargon inutile." },
  { id: "relance", nom: "Relance", aide: "Tu as tenu face à la question suivante." }
];
export const NOTES = [{ v: 1, nom: "À reprendre" }, { v: 2, nom: "Correct" }, { v: 3, nom: "Solide" }];

/** Moyenne des critères notés, ou null. */
export function moyenne(notes) {
  const l = Object.values(notes || {}).filter(v => typeof v === "number");
  return l.length ? l.reduce((a, b) => a + b, 0) / l.length : null;
}

/** Une réponse fausse est à reprendre, même bien présentée. */
export function verdict(notes) {
  const m = moyenne(notes);
  if (m === null) return null;
  if (notes.justesse === 1 || m < 2) return "reprendre";
  return m >= 2.5 ? "solide" : "correct";
}

export const derniere = liste => (liste && liste.length ? liste[liste.length - 1] : null);

/** Nature d'une question : motivation, cas pratique, tronc commun ou propre à un métier. */
export const natureDe = q => q.genre || (q.tronc ? "tronc" : "metier");

/** Filtre commun à la liste et au mode oral ; un critère vide ne filtre pas. */
export function filtrer(questions, { metier, theme, niveau, certif, nature, id } = {}) {
  return questions.filter(q => (!id || q.id === id) && (!metier || q.metiers.includes(metier)) && (!theme || q.theme === theme) && (!niveau || q.difficulte === Number(niveau)) && (!certif || q.certifs.includes(certif)) && (!nature || natureDe(q) === nature));
}

/** Tirage : questions à reprendre, puis jamais vues, puis les autres ; au hasard dans chaque groupe. */
export function tirer(questions, evals, n, hasard = Math.random) {
  const rang = q => { const e = derniere(evals[q.id]); return !e ? 1 : verdict(e.n) === "reprendre" ? 0 : 2; };
  return questions.map(q => ({ q, rang: rang(q), h: hasard() })).sort((a, b) => a.rang - b.rang || a.h - b.h).slice(0, n).map(x => x.q);
}

/** Moyenne par critère d'une série, dans l'ordre de CRITERES ; null si le critère n'a jamais été noté. */
export function bilanSerie(evaluations) {
  return CRITERES.map(c => {
    const l = evaluations.map(e => e.n[c.id]).filter(v => typeof v === "number");
    return { ...c, moyenne: l.length ? l.reduce((a, b) => a + b, 0) / l.length : null };
  });
}

/** Âge en jours d'une date de vérification ; au-delà de 30 jours, la question affiche une alerte. */
export function ageJours(iso, aujourdhui) {
  return Math.round((Date.parse(aujourdhui) - Date.parse(iso)) / 86400000);
}
