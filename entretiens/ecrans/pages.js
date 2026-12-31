/* ============================================================
   finance-prep · entretiens/ecrans/pages.js
   Accueil, métiers, fiche d'un métier, liste des questions, page d'une question.
   Chaque fonction reçoit le contexte { questions, metiers, themes, state, langue, filtres }.
   ============================================================ */

import { esc } from "../../shared/js/utils.js";
import { filtrer, derniere, verdict } from "../moteur/bilan.js";
import { NIVEAUX, CERTIFS, choixLangue, liste, etat, enonce, corrige } from "./parties.js";

const n = (x, mot) => `${x} ${mot}${x > 1 ? "s" : ""}`;

export function accueil(c) {
  const vues = c.questions.filter(q => derniere(c.state.evals[q.id]));
  const reprendre = vues.filter(q => verdict(derniere(c.state.evals[q.id]).n) === "reprendre").length;
  return `
    <header class="fp-stack" style="max-width:44rem">
      <h1 class="fp-h1">Réponds à voix haute, pas dans ta tête.</h1>
      <p class="en-prose">Une question s'affiche, le chronomètre tourne, une relance arrive. Tu compares ensuite avec une réponse de 30 et de 90 secondes, en français ou en anglais.</p>
      <div class="en-actions"><a class="fp-btn fp-btn-primary en-big" href="#oral">Commencer un oral</a><a class="fp-btn en-big" href="#questions">Lire les questions</a></div>
      ${vues.length ? `<p class="fp-sm fp-muted">${n(vues.length, "question")} sur ${c.questions.length} déjà travaillée${vues.length > 1 ? "s" : ""}${reprendre ? `, dont ${reprendre} à reprendre` : ""}.</p>` : ""}
    </header>
    <section class="en-modules" aria-label="Les trois modules">
      <article class="fp-card fp-stack"><h2 class="fp-h3">Technique par métier</h2><p class="fp-sm">Un tronc commun et sept métiers. Asset management est ouvert, avec ${n(c.questions.length, "question")}.</p><a href="#metiers">Choisir un métier</a></article>
      <article class="fp-card fp-stack en-soon"><h2 class="fp-h3">Brain teasers</h2><p class="fp-sm">Logique, pesées, probabilités, estimation de marché, avec des indices gradués.</p><span class="fp-sm">En préparation</span></article>
      <article class="fp-card fp-stack en-soon"><h2 class="fp-h3">Calcul mental</h2><p class="fp-sm">Exercices tirés au hasard : pourcentages, points de base, change, ordres de grandeur.</p><span class="fp-sm">En préparation</span></article>
    </section>`;
}

export function metiers(c) {
  return `
    <header><h1 class="fp-h1">Métiers</h1><p class="fp-sub">Une fiche par métier, puis ses questions. Une question utile à plusieurs métiers n'existe qu'une fois.</p></header>
    <ul class="en-jobs">${c.metiers.map(m => {
      const total = filtrer(c.questions, { metier: m.id }).length;
      const texte = `<strong>${esc(m.nom)}</strong><span>${esc(m.resume)}</span>`;
      return m.statut === "ouvert"
        ? `<li><button type="button" class="en-job" data-va="metier/${m.id}">${texte}<span>${n(total, "question")}</span></button></li>`
        : `<li><div class="en-job">${texte}<span>En préparation</span></div></li>`;
    }).join("")}</ul>`;
}

export function metier(c, id) {
  const m = c.metiers.find(x => x.id === id && x.statut === "ouvert");
  if (!m) return null;
  const qs = filtrer(c.questions, { metier: id });
  const titre = t => `<h2 class="fp-h2" style="margin-bottom:10px">${t}</h2>`;
  return `
    <p><a href="#metiers">← Métiers</a></p>
    <header class="fp-stack"><h1 class="fp-h1">${esc(m.nom)}</h1><p class="en-prose">${esc(m.resume)}</p>
      <div class="en-actions"><button type="button" class="fp-btn fp-btn-primary en-big" data-oral="${m.id}">S'entraîner à l'oral</button></div></header>
    <div class="en-two">
      <section>${titre("Ce qu'on y fait")}<div class="en-prose"><ul>${m.missions.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div></section>
      <section>${titre("Une journée possible")}<dl class="en-day">${m.journee.map(([h, t]) => `<dt class="en-num">${esc(h)}</dt><dd>${esc(t)}</dd>`).join("")}</dl><p class="fp-sm fp-muted" style="margin-top:10px">Exemple : le rythme change selon la maison et la classe d'actifs.</p></section>
      <section>${titre("Ce que l'entretien teste")}<div class="en-prose"><ul>${m.competences.map(([a, b]) => `<li><strong>${esc(a)}.</strong> ${esc(b)}</li>`).join("")}</ul></div></section>
      <section>${titre("Les erreurs qui coûtent cher")}<div class="en-prose"><ul>${m.erreurs.map(x => `<li>${esc(x)}</li>`).join("")}</ul><p style="margin-top:1em">${esc(m.stagiaire)}</p></div></section>
    </div>
    <section>${titre("Le vocabulaire dans les deux langues")}<div class="fp-table-wrap"><table class="fp-table" style="max-width:640px;font-size:15px"><thead><tr><th scope="col">Français</th><th scope="col">Anglais</th></tr></thead><tbody>${m.vocabulaire.map(([a, b]) => `<tr><td>${esc(a)}</td><td lang="en">${esc(b)}</td></tr>`).join("")}</tbody></table></div></section>
    <section>${titre("Les questions")}${lignes(c, qs)}</section>`;
}

function lignes(c, qs) {
  return `<ul class="en-jobs">${[...qs].sort((a, b) => a.difficulte - b.difficulte).map(q => `<li><button type="button" class="en-job" data-va="question/${q.id}"><strong lang="${c.langue}">${esc(q[c.langue].titre)}</strong><span><span lang="${c.langue}" class="en-extrait">${esc(q[c.langue].enonce)}</span>${esc(c.themes[q.theme])}, niveau ${q.difficulte}</span><span>${etat(c.state.evals[q.id])}</span></button></li>`).join("")}</ul>`;
}

export function questions(c) {
  const qs = filtrer(c.questions, c.filtres);
  const themes = [...new Set(c.questions.map(q => q.theme))].map(t => [t, c.themes[t]]);
  const metiersAvec = c.metiers.filter(m => c.questions.some(q => q.metiers.includes(m.id))).map(m => [m.id, m.nom]);
  return `
    <header><h1 class="fp-h1" tabindex="-1">Questions</h1><p class="fp-sub" aria-live="polite">${n(qs.length, "question")}</p></header>
    <div class="en-tools">
      ${liste("metier", "Métier", metiersAvec, c.filtres.metier, "Tous")}
      ${liste("theme", "Thème", themes, c.filtres.theme, "Tous")}
      ${liste("niveau", "Niveau", [[1, "1, bases"], [2, "2, confirmé"], [3, "3, exigeant"]], c.filtres.niveau, "Tous")}
      ${liste("certif", "Aussi au programme", Object.entries(CERTIFS), c.filtres.certif, "Indifférent")}
      ${choixLangue(c.langue)}
    </div>
    ${qs.length ? lignes(c, qs) : `<p>Aucune question ne réunit ces critères. <button type="button" class="fp-btn" data-efface>Effacer les filtres</button></p>`}`;
}

export function question(c, id) {
  const q = c.questions.find(x => x.id === id);
  if (!q) return null;
  return `
    <p><a href="#questions">← Questions</a></p>
    ${enonce(q, c.langue, c.themes)}
    <div class="en-tools"><button type="button" class="fp-btn fp-btn-primary en-big" data-oral-question="${q.id}">Répondre à l'oral</button><button type="button" class="fp-btn en-big" data-corrige aria-expanded="${!!c.ouvert}">${c.ouvert ? "Masquer le corrigé" : "Lire le corrigé"}</button>${choixLangue(c.langue)}</div>
    ${c.ouvert ? corrige(q, c.langue) : ""}`;
}
