/* ============================================================
   finance-prep · entretiens/moteur/calcul.js
   Calcul mental, sans DOM : tirage à graine, mise en forme FR et EN, lecture d'une réponse,
   correction, statistiques. Les exercices viennent de gabarits.js.
   Un essai enregistré : [date ISO, 1 ou 0, secondes].
   ============================================================ */

import { GABARITS, THEMES } from "./gabarits.js";
export { GABARITS, THEMES };

export const TOLERANCES = [0.01, 0.02, 0.05];
export const GARDES = 60; // essais gardés par thème
const SEUIL = 0.8;        // précision sous laquelle un thème est faible
const ASSEZ = 5;          // essais nécessaires pour juger un thème

/** Générateur à graine (mulberry32) : la même graine redonne le même exercice. */
export function hasard(graine) {
  let s = graine >>> 0;
  const u = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { u, ent: (a, b, pas = 1) => a + pas * Math.floor(u() * (Math.floor((b - a) / pas) + 1)), choix: l => l[Math.floor(u() * l.length)] };
}

/* ---------- Mise en forme ---------- */
const insecable = s => s.replace(/ ([%€$?!:;»])/g, "\u00a0$1").replace(/(\d) (M€|Md€|pb\b)/g, "$1\u00a0$2");
function format(langue) {
  const fr = langue === "fr";
  const L = (a, b) => (fr ? a : b);
  /** n(x, d) : au plus d décimales (0 par défaut). */
  L.n = (x, d = 0) => { const v = Number(x.toFixed(d)); return (Object.is(v, -0) ? 0 : v).toLocaleString(fr ? "fr-FR" : "en-GB", { maximumFractionDigits: d }).replace("-", "−"); };
  /** f(x, d) : exactement d décimales, pour un taux ou un prix. */
  L.f = (x, d = 2) => x.toLocaleString(fr ? "fr-FR" : "en-GB", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−");
  L.t = x => L.f(x, 2) + L(" %", "%");
  L.p = (x, d = 2) => L.n(x, d) + L(" %", "%");
  L.s = (x, d = 1) => (x > 0 ? "+" : "") + L.p(x, d);
  /** a("n", x, d) : le nombre précédé de « = » s'il est exact, de « ≈ » s'il est arrondi. */
  L.a = (f, x, d = 0) => `${Math.abs(Number(x.toFixed(d)) - x) < 1e-9 ? "=" : "≈"} ${L[f](x, d)}`;
  const montant = (x, d) => (d || Math.abs(x - Math.round(x)) < 1e-9 || Math.abs(x) >= 1000 ? L.n(x, d) : L.f(x, 2));
  const monnaie = (x, d, s, suffixe = "") => fr ? `${montant(x, d)} ${suffixe === "m" ? "M" : ""}${s}` : `${x < 0 ? "−" : ""}${s}${montant(Math.abs(x), d)}${suffixe}`;
  L.e = (x, d = 0) => monnaie(x, d, "€");
  L.d = (x, d = 0) => monnaie(x, d, "$");
  L.m = (x, d = 0) => monnaie(x, d, "€", "m");
  return L;
}
export const LANGUES = { fr: format("fr"), en: format("en") };
export const UNITES = {
  "%": ["%", "%"], "€": ["€", "€"], "$": ["$", "$"], "M€": ["M€", "€m"], "Md€": ["Md€", "€bn"], pb: ["pb", "bp"],
  CHF: ["CHF", "CHF"], ans: ["ans", "years"], j: ["jours", "days"], x: ["fois", "times"], "": ["", ""]
};

/* ---------- Exercice ---------- */
/** Construit l'exercice d'un gabarit. `tolerance` est celle choisie par l'utilisateur. */
export function exercice(gabarit, graine, tolerance = 0.02) {
  const e = gabarit.tire(hasard(graine));
  const tol = !gabarit.tol ? 0 : gabarit.tol === "libre" ? tolerance : gabarit.tol.max ? Math.min(gabarit.tol.max, tolerance) : Math.max(gabarit.tol, tolerance);
  const texte = f => ({ fr: insecable(f(LANGUES.fr)), en: f(LANGUES.en).replace(/ ; /g, "; ") });
  const reponse = L => { const i = L === LANGUES.fr ? 0 : 1, n = L.n(e.v, e.dec), u = UNITES[e.u][i]; return i && (u === "€" || u === "$") ? L[u === "€" ? "e" : "d"](Number(e.v.toFixed(e.dec)), e.dec) : i && u === "%" ? `${n}%` : i && u.startsWith("€") ? `€${n}${u.slice(1)}` : `${n} ${u}`.trim(); };
  const ex = { gabarit: gabarit.id, theme: gabarit.theme, niveau: gabarit.niveau, graine, v: e.v, u: e.u, dec: e.dec, tol, abs: !!e.abs, q: texte(e.q), calcul: texte(e.calcul), astuce: texte(e.astuce), reponse: texte(reponse) };
  // Une erreur type qui s'affiche comme la bonne réponse ne peut pas être diagnostiquée.
  ex.erreurs = (e.erreurs || []).filter(([v]) => Math.abs(v - e.v) > 10 ** -e.dec).map(([v, f]) => ({ v, texte: texte(f) }));
  return ex;
}

/** Lit un nombre écrit à la française ou à l'anglaise ; null si ce n'en est pas un. Accepte 3/8, 25 k et 2 M. */
export function lireNombre(saisie, langue = "fr") {
  let s = String(saisie).trim().replace(/[\s\u00a0\u202f'’]/g, "").replace(/[−–]/g, "-").replace(/^(-?)[€$]/, "$1").replace(/(%|€|\$|pb|bps?|chf)$/i, "");
  let k = 1;
  const suffixe = s.match(/(k|m|md|bn)$/i);
  if (suffixe) { k = { k: 1e3, m: 1e6, md: 1e9, bn: 1e9 }[suffixe[1].toLowerCase()]; s = s.slice(0, -suffixe[1].length); }
  if (langue === "en" && /^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
  s = s.replace(/,/g, ".");
  const f = s.match(/^([+-]?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
  if (f) return Number(f[2]) ? Number(f[1]) / Number(f[2]) * k : null;
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) * k : null;
}

/** Une réponse saisie « 25 M » quand l'unité est déjà le million, ou une fraction pour un pourcentage, se lit dans l'unité demandée. */
export function lireReponse(saisie, ex, langue) {
  const x = lireNombre(saisie, langue);
  if (x === null) return null;
  if (ex.u === "Md€" && /(md|bn)€?$/i.test(String(saisie).trim())) return x / 1e9;
  if (ex.u === "M€" && /m€?$/i.test(String(saisie).trim())) return x / 1e6;
  if (ex.u === "%" && String(saisie).includes("/") && !String(saisie).includes("%")) return x * 100;
  return x;
}

/** Juste si l'écart tient dans la tolérance, ou si c'est le résultat arrondi comme dans le corrigé. */
export function juste(ex, x) {
  if (ex.abs) x = Math.abs(x);
  const marge = ex.tol ? Math.max(ex.tol * Math.abs(ex.v), 0.5 * 10 ** -ex.dec) : 0;
  return Math.abs(x - ex.v) <= marge + 1e-9 * Math.max(1, Math.abs(ex.v));
}

/** L'erreur type la plus proche de la saisie, si celle-ci lui correspond une fois arrondie comme elle a été tapée ; null sinon. */
export function erreurType(ex, x) {
  const decimales = (String(x).split(".")[1] || "").length, ecart = e => Math.abs(x - e.v);
  const e = [...ex.erreurs].sort((a, b) => ecart(a) - ecart(b))[0];
  return e && ecart(e) < Math.abs(x - ex.v) && ecart(e) <= Math.max(0.5 * 10 ** -decimales, 0.002 * Math.abs(e.v)) + 1e-9 && ecart(e) <= 0.06 * Math.abs(e.v) ? e.texte : null;
}

/** Explique une réponse fausse : erreur type, signe inversé ou zéro de trop ; null si rien ne correspond. */
export function diagnostic(ex, x) {
  const e = erreurType(ex, x);
  if (e) return e;
  if (juste(ex, -x)) return { fr: "Le nombre est bon, mais le signe est inversé.", en: "The number is right, but the sign is reversed." };
  for (const k of [10, 100, 1000]) if (juste(ex, x * k) || juste(ex, x / k)) return { fr: `Le calcul est bon, à un facteur ${LANGUES.fr.n(k)} près : vérifie la virgule ou l'unité.`, en: `The working is right, but off by a factor of ${LANGUES.en.n(k)}: check the decimal point or the unit.` };
  return null;
}

/* ---------- Tirage d'une série ---------- */
/** Gabarits qui répondent aux critères ; « faibles » garde les thèmes à renforcer. */
export function choisir({ theme = "", niveau = "" } = {}, essais = {}) {
  const f = theme === "faibles" ? faibles(essais).map(t => t.id) : null;
  return GABARITS.filter(x => (!theme || (f ? f.includes(x.theme) : x.theme === theme)) && (!niveau || x.niveau === Number(niveau)));
}

/** Tire sans fin : tous les thèmes passent avant de revenir, et jamais deux fois le même énoncé dans la série. */
export function creerTirage(gabarits, graine, tolerance) {
  const r = hasard(graine), vus = new Set();
  let sac = [];
  const melange = l => l.map(x => [r.u(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return () => {
    for (let essai = 0; ; essai++) {
      if (!sac.length) sac = melange([...new Set(gabarits.map(x => x.theme))]);
      const theme = sac.pop();
      const ex = exercice(r.choix(gabarits.filter(x => x.theme === theme)), Math.floor(r.u() * 4294967296), tolerance);
      if (vus.has(ex.q.fr) && essai < 60) continue;
      vus.add(ex.q.fr);
      return ex;
    }
  };
}

/* ---------- Statistiques ---------- */
export function mediane(liste) {
  if (!liste.length) return null;
  const l = [...liste].sort((a, b) => a - b), m = l.length >> 1;
  return l.length % 2 ? l[m] : (l[m - 1] + l[m]) / 2;
}
export const resume = essais => ({ n: essais.length, precision: essais.length ? essais.filter(e => e[1]).length / essais.length : null, temps: mediane(essais.map(e => e[2])) });
export const statistiques = essais => THEMES.map(t => ({ ...t, ...resume(essais[t.id] || []) }));

/** Thèmes sous 80 % de réussite après cinq essais, du plus faible au moins faible. */
export const faibles = essais => statistiques(essais).filter(t => t.n >= ASSEZ && t.precision < SEUIL).sort((a, b) => a.precision - b.precision);

export function ajouterEssai(essais, theme, essai) { essais[theme] = [...(essais[theme] || []), essai].slice(-GARDES); return essais; }
