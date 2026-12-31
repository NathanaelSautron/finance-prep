/* ============================================================
   finance-prep · entretiens/ecrans/oral.js
   Mode oral : énoncé chronométré, relance chronométrée, corrigé et auto-évaluation, puis bilan.
   La série en cours vit en mémoire ; seule l'évaluation de chaque question est enregistrée.
   ============================================================ */

import { $, $$, esc, todayISO } from "../../shared/js/utils.js";
import { CRITERES, NOTES, tirer, filtrer, bilanSerie, verdict } from "../moteur/bilan.js";
import { NATURES, choixLangue, liste, enonce, corrige, duree } from "./parties.js";

const ECHELLE = 120; // secondes représentées par la réglette

export function creerOral({ el, contexte, enregistrer, va }) {
  let serie = null; // { qs, i, etape: "question" | "relance" | "corrige", temps: {question, relance}, relance, notes, faites }
  let debut = 0, cumul = 0, enPause = false, minuterie = null;

  const ecoule = () => cumul + (enPause || !debut ? 0 : (performance.now() - debut) / 1000);
  function arreter() { clearInterval(minuterie); minuterie = null; }
  function chronometrer() {
    arreter(); cumul = 0; enPause = false; debut = performance.now();
    minuterie = setInterval(afficherTemps, 200);
    afficherTemps();
  }
  function afficherTemps() {
    const t = ecoule(), horloge = $(".en-clock", el);
    if (!horloge) return arreter();
    horloge.textContent = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
    $(".en-fill", el).style.transform = `scaleX(${Math.min(1, t / ECHELLE)})`;
  }
  function pause() {
    if (!serie || serie.etape === "corrige") return;
    if (enPause) debut = performance.now(); else cumul = ecoule();
    enPause = !enPause;
    $("[data-pause]", el).textContent = enPause ? "Reprendre" : "Pause";
  }

  const reglette = () => `<div class="en-ruler"><div class="en-clock" role="timer" aria-label="Temps de parole">0:00</div>
    <div class="en-track" aria-hidden="true"><div class="en-fill"></div></div>
    <div class="en-marks" aria-hidden="true"><span style="left:25%">30 s, court</span><span style="left:75%">90 s, complet</span></div></div>`;

  function reglages() {
    const c = contexte(), f = c.filtres;
    const metiers = c.metiers.filter(m => m.statut === "ouvert").map(m => [m.id, m.nom]);
    const dispo = filtrer(c.questions, { metier: f.metier, theme: f.theme, niveau: f.niveau, nature: f.nature }).length;
    const themes = Object.entries(c.themes).filter(([t]) => c.questions.some(q => q.theme === t));
    el.innerHTML = `
      <header><h1 class="fp-h1" tabindex="-1">Mode oral</h1><p class="fp-sub" style="max-width:62ch">Parle comme en entretien, à voix haute. Rien n'est enregistré par le micro : tu te notes toi-même à la fin de chaque question.</p></header>
      <div class="en-tools">
        ${liste("metier", "Métier", metiers, f.metier, "Tous")}${liste("theme", "Thème", themes, f.theme, "Tous")}
        ${liste("niveau", "Niveau", [[1, "1, bases"], [2, "2, confirmé"], [3, "3, exigeant"]], f.niveau, "Tous")}
        ${liste("nature", "Type", Object.entries(NATURES), f.nature, "Tous")}${liste("nombre", "Longueur", [[3, "3 questions"], [5, "5 questions"], [10, "10 questions"]], f.nombre || 3)}${choixLangue(c.langue)}
      </div>
      <div class="en-actions">${dispo ? `<button type="button" class="fp-btn fp-btn-primary en-big" data-lancer>Lancer la série</button><span class="fp-sm fp-muted">${dispo} question${dispo > 1 ? "s" : ""} possible${dispo > 1 ? "s" : ""}. Celles à reprendre passent en premier.</span>` : `<span>Aucune question ne réunit ces critères.</span> <button type="button" class="fp-btn" data-efface>Effacer les filtres</button>`}</div>`;
    $("[data-lancer]", el)?.addEventListener("click", () => lancer(tirer(filtrer(c.questions, { metier: f.metier, theme: f.theme, niveau: f.niveau, nature: f.nature }), c.state.evals, Number(f.nombre || 3))));
  }

  function lancer(qs) {
    serie = { qs, i: 0, faites: [] };
    ouvrir();
  }
  function ouvrir() {
    const q = serie.qs[serie.i];
    Object.assign(serie, { etape: "question", temps: { question: null, relance: null }, notes: {}, relance: Math.floor(Math.random() * q.fr.relances.length) });
    dessiner(); chronometrer();
  }

  function dessiner() {
    const c = contexte(), q = serie.qs[serie.i], l = c.langue;
    const tete = `<div class="fp-row-between fp-wrap"><p class="fp-sm fp-muted en-num">Question ${serie.i + 1} sur ${serie.qs.length}</p><button type="button" class="fp-btn" data-quitter>Quitter la série</button></div>`;
    if (serie.etape === "question") {
      el.innerHTML = `${tete}${enonce(q, l, c.themes)}${reglette()}
        <div class="en-actions"><button type="button" class="fp-btn fp-btn-primary en-big" data-suite>J'ai répondu</button><button type="button" class="fp-btn en-big" data-pause>Pause</button><span class="en-kbd">Espace : continuer. P : pause.</span></div>`;
    } else if (serie.etape === "relance") {
      el.innerHTML = `${tete}<div class="fp-stack"><p class="fp-kicker">Relance du recruteur</p><h1 class="en-q" lang="${l}" tabindex="-1">${esc(q[l].relances[serie.relance].q)}</h1></div>${reglette()}
        <div class="en-actions"><button type="button" class="fp-btn fp-btn-primary en-big" data-suite>Voir le corrigé</button><button type="button" class="fp-btn en-big" data-pause>Pause</button><button type="button" class="fp-btn en-big" data-passer>Passer la relance</button></div>`;
    } else {
      const t = serie.temps;
      el.innerHTML = `${tete}${enonce(q, l, c.themes)}
        <p class="en-num">Tu as parlé ${duree(t.question)}${t.relance === null ? "" : `, puis ${duree(t.relance)} sur la relance`}.</p>
        ${corrige(q, l)}
        <section class="fp-card" aria-labelledby="en-note"><h2 class="fp-h2" id="en-note" style="margin-bottom:14px">Comment était ta réponse ?</h2><div class="en-rate"></div>
        <div class="en-actions" style="margin-top:16px"><button type="button" class="fp-btn fp-btn-primary en-big" data-suivante>${serie.i + 1 < serie.qs.length ? "Question suivante" : "Voir le bilan"}</button><span class="en-kbd">Touches 1, 2, 3 : noter. Entrée : continuer.</span></div></section>`;
      noter();
      $("[data-suivante]", el).addEventListener("click", suivante);
    }
    $("[data-suite]", el)?.addEventListener("click", () => suite());
    $("[data-passer]", el)?.addEventListener("click", () => suite(true));
    $("[data-pause]", el)?.addEventListener("click", pause);
    $("[data-quitter]", el).addEventListener("click", quitter);
    $("h1", el).focus({ preventScroll: true });
  }

  const criteres = () => CRITERES.filter(k => k.id !== "relance" || serie.temps.relance !== null);
  function noter() {
    $(".en-rate", el).innerHTML = criteres().map(k => `<div class="en-rate-row"><div><h3 class="en-h" id="en-c-${k.id}" style="margin:0">${k.nom}</h3><p>${k.aide}</p></div>
      <div class="en-seg" role="group" aria-labelledby="en-c-${k.id}">${NOTES.map(o => `<button type="button" data-critere="${k.id}" data-note="${o.v}" aria-pressed="${serie.notes[k.id] === o.v}">${o.nom}</button>`).join("")}</div></div>`).join("");
    $$("[data-critere]", el).forEach(b => b.addEventListener("click", () => { mettre(b.dataset.critere, Number(b.dataset.note)); $(`[data-critere="${b.dataset.critere}"][data-note="${b.dataset.note}"]`, el).focus(); }));
    $("[data-suivante]", el).disabled = criteres().some(k => !serie.notes[k.id]);
  }
  function mettre(critere, note) { serie.notes[critere] = note; noter(); }

  function suite(passer = false) {
    const t = ecoule();
    if (serie.etape === "question") { serie.temps.question = t; serie.etape = "relance"; dessiner(); chronometrer(); }
    else { serie.temps.relance = passer ? null : t; serie.etape = "corrige"; arreter(); dessiner(); }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function suivante() {
    const q = serie.qs[serie.i], t = serie.temps;
    const e = { d: todayISO(), l: contexte().langue, t: Math.round(t.question), r: t.relance === null ? null : Math.round(t.relance), n: Object.fromEntries(CRITERES.map(k => [k.id, serie.notes[k.id] ?? null])) };
    enregistrer(q.id, e);
    serie.faites.push({ q, ...e });
    serie.i++;
    if (serie.i < serie.qs.length) ouvrir(); else bilan();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function bilan() {
    const { faites } = serie, l = contexte().langue;
    const reprendre = faites.filter(f => verdict(f.n) === "reprendre");
    const notes = bilanSerie(faites).filter(k => k.moyenne !== null);
    const min = Math.min(...notes.map(k => k.moyenne));
    const faible = notes.filter(k => k.moyenne === min);
    el.innerHTML = `
      <header class="fp-stack"><h1 class="fp-h1" tabindex="-1">Bilan de la série</h1><p class="en-prose">${min < 3 ? `À travailler en priorité : ${faible.map(k => k.nom.toLowerCase()).join(", ")}.` : "Tu t'es noté solide partout. Essaie le niveau au-dessus, ou l'autre langue."}</p></header>
      <div class="fp-table-wrap"><table class="fp-table" style="max-width:520px;font-size:15px"><thead><tr><th scope="col">Critère</th><th scope="col">Ta moyenne sur 3</th></tr></thead><tbody>${notes.map(k => `<tr><td>${k.nom}</td><td class="en-num">${k.moyenne.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</td></tr>`).join("")}</tbody></table></div>
      ${reprendre.length ? `<section><h2 class="fp-h2" style="margin-bottom:8px">À reprendre</h2><ul class="en-prose">${reprendre.map(f => `<li><a href="#question/${f.q.id}" lang="${l}">${esc(f.q[l].titre)}</a></li>`).join("")}</ul></section>` : ""}
      <div class="en-actions"><button type="button" class="fp-btn fp-btn-primary en-big" data-encore>Nouvelle série</button><a class="fp-btn en-big" href="#questions">Lire les questions</a></div>`;
    serie = null; arreter();
    $("[data-encore]", el).addEventListener("click", reglages);
    $("h1", el).focus({ preventScroll: true });
  }

  function quitter() { serie = null; arreter(); reglages(); $("h1", el).focus(); }

  return {
    afficher() { if (serie) dessinerSansPerdre(); else reglages(); },
    lancerUne(q) { lancer([q]); },
    /** Quitter l'écran met la série de côté : le chronomètre s'arrête. */
    suspendre() { if (serie && serie.etape !== "corrige" && !enPause) { cumul = ecoule(); enPause = true; } arreter(); },
    actif: () => !!serie,
    touche(e) {
      if (!serie) return;
      const bouton = e.target.closest?.("button, a, summary");
      if (serie.etape !== "corrige") {
        if (e.code === "Space" && !bouton) { e.preventDefault(); suite(); }
        else if (e.key.toLowerCase() === "p" && !e.ctrlKey && !e.metaKey) pause();
      } else if (["1", "2", "3"].includes(e.key)) {
        const k = criteres().find(x => !serie.notes[x.id]);
        if (k) { mettre(k.id, Number(e.key)); $("#en-note", el).scrollIntoView({ block: "center" }); }
      } else if (e.key === "Enter" && !bouton && !$("[data-suivante]", el).disabled) suivante();
    }
  };

  /** Redessine l'étape en cours (retour sur l'écran, changement de langue) sans remettre le temps à zéro. */
  function dessinerSansPerdre() {
    dessiner();
    if (serie.etape === "corrige") return;
    if (enPause) $("[data-pause]", el).textContent = "Reprendre";
    arreter(); minuterie = setInterval(afficherTemps, 200); afficherTemps();
  }
}
