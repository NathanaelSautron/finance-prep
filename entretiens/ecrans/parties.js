/* ============================================================
   finance-prep · entretiens/ecrans/parties.js
   Morceaux communs aux écrans : langue, filtres, énoncé, corrigé.
   L'interface reste en français ; seuls les textes de la question changent de langue.
   ============================================================ */

import { esc, todayISO, formatDateFr } from "../../shared/js/utils.js";
import { richText } from "../../shared/js/course-engine.js";
import { ageJours, derniere, verdict } from "../moteur/bilan.js";

export const NIVEAUX = { 1: "Niveau 1 : bases", 2: "Niveau 2 : confirmé", 3: "Niveau 3 : exigeant" };
export const CERTIFS = { amf: "AMF", cfa: "CFA", quant: "Finance quantitative" };
export const NATURES = { tronc: "Tronc commun", metier: "Propre au métier", cas: "Cas pratique", motivation: "Motivation" };
const VERDICTS = { reprendre: ["À reprendre", "error"], correct: ["Correct", "muted"], solide: ["Solide", "success"] };

export const riche = s => richText(s);
const enLigne = s => richText(s).replace(/^<p>|<\/p>$/g, "");
export const duree = s => (s >= 60 ? `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, "0")} s` : `${Math.floor(s)} s`);

export const choixLangue = langue => `<div class="en-field"><span id="en-lang-l">Langue des questions</span><div class="en-seg" role="group" aria-labelledby="en-lang-l">
  <button type="button" data-langue="fr" aria-pressed="${langue === "fr"}">Français</button><button type="button" data-langue="en" lang="en" aria-pressed="${langue === "en"}">English</button></div></div>`;

export const liste = (id, titre, options, valeur, tous) => `<label class="en-field">${titre}<select class="fp-select" data-filtre="${id}">
  ${tous ? `<option value="">${tous}</option>` : ""}${options.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(valeur) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;

/** Dernière note d'une question, ou rien si elle n'a pas été travaillée. */
export function etat(evals) {
  const e = derniere(evals);
  if (!e) return `<span class="fp-badge fp-badge-muted">À découvrir</span>`;
  const [nom, ton] = VERDICTS[verdict(e.n)];
  return `<span class="fp-badge fp-badge-${ton}">${nom}, ${formatDateFr(e.d)}</span>`;
}

const puces = l => `<ul>${l.map(x => `<li>${enLigne(x)}</li>`).join("")}</ul>`;

export function enonce(q, l, themes, niveau = "h1") {
  const t = q[l];
  return `<div class="fp-stack">
    <p class="fp-kicker">${esc(themes[q.theme])} · ${q.genre ? `${NATURES[q.genre]} · ` : ""}${NIVEAUX[q.difficulte]}</p>
    <${niveau} class="en-q" lang="${l}" tabindex="-1">${enLigne(t.enonce)}</${niveau}>
    ${t.donnees.length ? `<div class="en-prose" lang="${l}">${puces(t.donnees)}</div>` : ""}
  </div>`;
}

export const relances = (liste, l) => liste.map(r => `<div class="en-relance en-prose"><strong lang="${l}">${esc(r.q)}</strong><div lang="${l}" style="margin-top:4px">${riche(r.r)}</div></div>`).join("");

export function corrige(q, l) {
  const t = q[l];
  const age = q.verifieLe ? ageJours(q.verifieLe, todayISO()) : 0;
  const bloc = (titre, html, cls = "") => `<section class="${cls}"><h2 class="en-h">${titre}</h2>${html}</section>`;
  const prose = html => `<div class="en-prose" lang="${l}">${html}</div>`;
  return `<div class="fp-stack" style="gap:26px">
    ${age > 30 ? `<p class="fp-card fp-card-sm surf-warning" role="note"><strong>Chiffres vérifiés il y a ${age} jours.</strong> Contrôle-les à la <a href="${esc(q.sourceOfficielle)}">source officielle</a> avant ton entretien.</p>` : ""}
    ${q.aVerifier ? `<p class="fp-card fp-card-sm surf-warning" role="note"><strong>Point à vérifier :</strong> ${esc(q.aVerifier)}</p>` : ""}
    ${bloc("Réponse courte, 30 secondes", prose(riche(t.reponse30)))}
    ${bloc("Réponse complète, 90 secondes", prose(riche(t.reponse90)))}
    ${t.etapes.length ? bloc(q.calculs.length ? "Le calcul, étape par étape" : "Le raisonnement, étape par étape", prose(`<ol>${t.etapes.map(x => `<li>${enLigne(x)}</li>`).join("")}</ol>`)) : ""}
    ${bloc("Le piège", prose(riche(t.piege)), "en-trap")}
    ${bloc("Les relances", relances(t.relances, l))}
    <p class="fp-sm fp-muted">${q.revoir.length ? `À revoir : ${q.revoir.map(r => `<a href="../${r.section}/${r.section === "cfa" || r.section === "frm" ? `#synthese/${esc(r.cible)}` : r.section === "quant" ? `#module/${esc(r.cible)}` : ""}">${esc(r.libelle)}</a>`).join(" ; ")}.<br>` : ""}${esc(q.source)}${q.verifieLe ? ` Vérifié le ${formatDateFr(q.verifieLe)}.` : ""}</p>
  </div>`;
}
