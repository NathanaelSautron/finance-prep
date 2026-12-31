/* ============================================================
   finance-prep · entretiens/ecrans/calcul.js
   Calcul mental : réglages et statistiques, puis série (libre, 20 questions, sprint de 2 minutes), puis bilan.
   Une réponse juste enchaîne aussitôt ; une erreur arrête le chronomètre et montre le calcul et l'astuce.
   ============================================================ */

import { $, $$, esc, todayISO } from "../../shared/js/utils.js";
import { THEMES, TOLERANCES, UNITES, LANGUES, choisir, creerTirage, lireReponse, juste, diagnostic, erreurType, statistiques, faibles, resume, exercice, GABARITS } from "../moteur/calcul.js";
import { choixLangue, liste } from "./parties.js";

const MODES = { libre: "Libre", serie: "Série de 20", sprint: "Sprint de 2 minutes" };
const SPRINT = 120, LONGUEUR = 20;
const pct = x => `${Math.round(x * 100)}\u00a0%`;
const sec = x => `${x.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}\u00a0s`;
const nomTheme = id => THEMES.find(t => t.id === id).nom;
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

export function creerCalcul({ el, contexte, enregistrer, enregistrerSprint }) {
  const reglages = { mode: "libre", theme: "", niveau: "", tolerance: 0.02 };
  let s = null; // { mode, langue, suivant, ex, faits: [{ ex, ok, t }], corrige }
  let debut = 0, cumul = 0, enPause = true, restant = SPRINT, minuterie = null;

  /* ---------- Chronomètre : arrêté pendant un corrigé ou hors de l'écran ---------- */
  const ecoule = () => cumul + (enPause ? 0 : (performance.now() - debut) / 1000);
  function marche() { if (enPause) { debut = performance.now(); enPause = false; } clearInterval(minuterie); minuterie = setInterval(tic, 200); tic(); }
  function arret() { if (!enPause) { cumul = ecoule(); enPause = true; } clearInterval(minuterie); minuterie = null; }
  function tic() {
    if (!s) return;
    const h = $(".en-clock", el);
    if (s.mode === "sprint") {
      const r = Math.max(0, restant - ecoule());
      if (h) { h.textContent = `${Math.floor(Math.ceil(r) / 60)}:${String(Math.ceil(r) % 60).padStart(2, "0")}`; $(".en-fill", el).style.transform = `scaleX(${r / SPRINT})`; }
      if (r <= 0) finir();
    }
  }

  /* ---------- Réglages ---------- */
  function accueil() {
    const c = contexte(), essais = c.state.calcul?.essais || {}, f = faibles(essais), stats = statistiques(essais), total = resume(Object.values(essais).flat());
    if (reglages.theme === "faibles" && !f.length) reglages.theme = "";
    const dispo = choisir(reglages, essais).length, sprints = c.state.calcul?.sprints || [];
    const themes = [...(f.length ? [["faibles", "Mes thèmes faibles"]] : []), ...THEMES.map(t => [t.id, t.nom])];
    el.innerHTML = `
      <header><h1 class="fp-h1" tabindex="-1">Calcul mental</h1><p class="fp-sub" style="max-width:62ch">Des exercices tirés au hasard, sans papier ni calculatrice. Après une erreur, tu vois le calcul et l'astuce qui va avec.</p></header>
      <div class="en-field cm-mode"><span id="cm-mode">Mode</span><div class="en-seg en-seg-large" role="group" aria-labelledby="cm-mode">${Object.entries(MODES).map(([id, nom]) => `<button type="button" data-mode="${id}" aria-pressed="${reglages.mode === id}">${nom}</button>`).join("")}</div></div>
      <div class="en-tools">
        ${liste("theme", "Thème", themes, reglages.theme, "Tous").replace("data-filtre", "data-cm")}
        ${liste("niveau", "Niveau", [[1, "1, bases"], [2, "2, confirmé"], [3, "3, exigeant"]], reglages.niveau, "Tous").replace("data-filtre", "data-cm")}
        ${liste("tolerance", "Marge d'approximation", TOLERANCES.map(t => [t, `± ${pct(t)}`]), reglages.tolerance).replace("data-filtre", "data-cm")}
        ${choixLangue(c.langue)}
      </div>
      <div class="en-actions">${dispo ? `<button type="button" class="fp-btn fp-btn-primary en-big" data-lancer>Commencer</button><span class="fp-sm fp-muted">La marge ne vaut que pour les questions marquées «\u00a0environ\u00a0». Les autres attendent la valeur exacte.</span>` : `<span>Aucun exercice de ce niveau dans tes thèmes faibles.</span>`}</div>
      <section><h2 class="fp-h2" style="margin-bottom:10px">Tes résultats</h2>${total.n ? `
        <p class="en-prose">${pct(total.precision)} de réussite, ${sec(total.temps)} de temps médian sur tes ${total.n === 1 ? "dernier essai" : `${total.n} derniers essais`}.${sprints.length ? ` Meilleur sprint : ${pluriel(Math.max(...sprints.map(x => x[1])), "bonne réponse").replace("bonne réponses", "bonnes réponses")}.` : ""}</p>
        <p class="en-prose" style="margin:6px 0 14px">${f.length ? `À renforcer : ${f.slice(0, 3).map(t => t.nom.toLowerCase().replace("dv01", "DV01").replace("p&l", "P&amp;L")).join(", ")}.` : "Aucun thème sous 80 % de réussite pour l'instant. Il faut cinq essais pour juger un thème."}</p>
        ${tableau(stats.filter(t => t.n))}` : `<p class="en-prose">Tes résultats par thème s'afficheront ici après ta première série.</p>`}</section>
      <section><h2 class="fp-h2" style="margin-bottom:10px">Les astuces</h2>${THEMES.map(t => `<details class="cm-astuces"><summary>${esc(t.nom)}</summary><ul class="en-prose">${GABARITS.filter(g => g.theme === t.id).map(g => { const x = exercice(g, 11); return `<li lang="${c.langue}"><strong>${esc(x.q[c.langue])}</strong><br>${esc(x.astuce[c.langue])}<br><span class="fp-muted">${esc(x.calcul[c.langue])}</span></li>`; }).join("")}</ul></details>`).join("")}</section>`;
    $$("[data-mode]", el).forEach(b => b.addEventListener("click", () => { reglages.mode = b.dataset.mode; redessiner(`[data-mode="${b.dataset.mode}"]`); }));
    $$("[data-cm]", el).forEach(x => x.addEventListener("change", () => { const k = x.dataset.cm; reglages[k] = k === "tolerance" ? Number(x.value) : x.value; redessiner(`[data-cm="${k}"]`); }));
    $("[data-lancer]", el)?.addEventListener("click", lancer);
  }
  function redessiner(selecteur) { const y = window.scrollY; accueil(); window.scrollTo({ top: y, behavior: "instant" }); $(selecteur, el).focus({ preventScroll: true }); }
  const tableau = stats => `<div class="fp-table-wrap"><table class="fp-table" style="max-width:620px;font-size:15px"><thead><tr><th scope="col">Thème</th><th scope="col">Essais</th><th scope="col">Réussite</th><th scope="col">Temps médian</th></tr></thead><tbody>${stats.map(t => `<tr><td>${esc(t.nom)}</td><td class="en-num">${t.n}</td><td class="en-num">${pct(t.precision)}</td><td class="en-num">${sec(t.temps)}</td></tr>`).join("")}</tbody></table></div>`;

  /* ---------- Série ---------- */
  function lancer() {
    const c = contexte(), gab = choisir(reglages, c.state.calcul?.essais || {});
    if (!gab.length) return;
    s = { mode: reglages.mode, langue: c.langue, suivant: creerTirage(gab, Math.floor(Math.random() * 4294967296), reglages.tolerance), faits: [], corrige: null };
    s.ex = s.suivant(); restant = SPRINT; cumul = 0; enPause = true;
    cadre(); poser(); marche();
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  /** Le champ reste le même d'une question à l'autre : le clavier du téléphone ne se referme pas. */
  function cadre() {
    el.innerHTML = `
      <div class="fp-row-between fp-wrap"><p class="fp-sm fp-muted en-num" data-rang></p><button type="button" class="fp-btn" data-finir>${s.mode === "libre" ? "Terminer" : "Arrêter la série"}</button></div>
      ${s.mode === "sprint" ? `<div class="en-ruler"><div class="en-clock" role="timer" aria-label="Temps restant">2:00</div><div class="en-track cm-track" aria-hidden="true"><div class="en-fill"></div></div></div>` : ""}
      <form class="cm-form" novalidate autocomplete="off">
        <p class="fp-kicker" data-theme-nom></p>
        <h1 class="en-q cm-q" id="cm-q" lang="${s.langue}"></h1>
        <p class="fp-sm fp-muted" id="cm-marge"></p>
        <div class="cm-saisie"><button type="button" class="fp-btn cm-signe" data-signe aria-label="Changer le signe">±</button><input id="cm-rep" class="cm-input en-num" inputmode="decimal" enterkeyhint="done" aria-labelledby="cm-q" aria-describedby="cm-marge cm-msg"><span class="cm-unite"></span></div>
        <div class="en-actions" data-actions><button type="submit" class="fp-btn fp-btn-primary en-big">Valider</button><button type="button" class="fp-btn en-big" data-passer>Je ne sais pas</button><span class="en-kbd">Entrée : valider.</span></div>
      </form>
      <p id="cm-msg" class="cm-msg" role="status"></p>
      <div data-correction></div>`;
    $("form", el).addEventListener("submit", e => { e.preventDefault(); if (!s.corrige) valider(); });
    $("[data-signe]", el).addEventListener("click", () => { const i = $("#cm-rep", el); i.value = /^[-−]/.test(i.value) ? i.value.slice(1) : `−${i.value}`; i.focus(); });
    $("[data-passer]", el).addEventListener("click", () => noter(null));
    $("[data-finir]", el).addEventListener("click", finir);
  }
  function rang() {
    const n = s.faits.length;
    $("[data-rang]", el).textContent = s.mode === "serie" ? `Question ${Math.min(LONGUEUR, n + (s.corrige ? 0 : 1))} sur ${LONGUEUR}` : n ? `${pluriel(s.faits.filter(f => f.ok).length, "juste")} sur ${n}` : "";
  }
  function poser() {
    const { ex, langue } = s, i = $("#cm-rep", el);
    rang();
    $("[data-theme-nom]", el).textContent = `${nomTheme(ex.theme)} · Niveau ${ex.niveau}`;
    $("#cm-q", el).textContent = ex.q[langue];
    $("#cm-marge", el).textContent = ex.tol ? `Environ, à ${LANGUES.fr.p(ex.tol * 100, 1).replace(" ", "\u00a0")} près` : "Valeur exacte";
    $(".cm-unite", el).textContent = UNITES[ex.u][langue === "fr" ? 0 : 1];
    $("[data-correction]", el).innerHTML = "";
    $("form", el).classList.remove("cm-fige");
    i.readOnly = false; i.value = ""; i.focus({ preventScroll: true });
  }
  function valider() {
    const x = lireReponse($("#cm-rep", el).value, s.ex, s.langue);
    if (x === null) { $("#cm-msg", el).textContent = "Écris un nombre, par exemple 12,5."; return; }
    noter(x);
  }
  function noter(x) {
    if (s.corrige) return;
    arret();
    const { ex, langue } = s, t = Math.round((cumul - (s.depart || 0)) * 10) / 10, ok = x !== null && juste(ex, x);
    const fait = { ex, ok, t };
    s.faits.push(fait);
    enregistrer(ex.theme, [todayISO(), ok ? 1 : 0, t]);
    if (ok) {
      const proche = erreurType(ex, x);
      $("#cm-msg", el).textContent = `Juste : ${ex.reponse[langue]}, en ${sec(t)}.${proche ? ` Dans la marge, mais attention : ${proche[langue]}` : ""}`;
      $("#cm-msg", el).className = "cm-msg cm-ok";
      return suivante();
    }
    s.corrige = fait;
    rang();
    $("#cm-msg", el).textContent = ""; $("#cm-msg", el).className = "cm-msg";
    $("#cm-rep", el).readOnly = true; $("form", el).classList.add("cm-fige");
    const d = x === null ? null : diagnostic(ex, x), dernier = s.mode === "serie" && s.faits.length >= LONGUEUR;
    $("[data-correction]", el).innerHTML = `<section class="fp-card fp-stack cm-correction" aria-labelledby="cm-c"><h2 class="fp-h2" id="cm-c" tabindex="-1">La réponse : <span lang="${langue}">${esc(ex.reponse[langue])}</span></h2>
      <div class="en-prose" lang="${langue}">${d ? `<p><strong>${esc(d[langue])}</strong></p>` : ""}<p class="en-num cm-calcul">${esc(ex.calcul[langue])}</p></div>
      <div class="en-trap"><h3 class="en-h">L'astuce</h3><p class="en-prose" lang="${langue}">${esc(ex.astuce[langue])}</p></div>
      <div class="en-actions"><button type="button" class="fp-btn fp-btn-primary en-big" data-continuer>${dernier ? "Voir le bilan" : "Continuer"}</button><span class="en-kbd">Entrée : continuer.${s.mode === "sprint" ? " Le chronomètre attend." : ""}</span></div></section>`;
    const b = $("[data-continuer]", el);
    b.addEventListener("click", () => { s.corrige = null; suivante(); });
    b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" });
  }
  function suivante() {
    if (s.mode === "serie" && s.faits.length >= LONGUEUR) return finir();
    s.ex = s.suivant(); s.depart = cumul;
    poser(); marche();
  }

  /* ---------- Bilan ---------- */
  function finir() {
    arret();
    const { faits, mode, langue } = s, r = resume(faits.map(f => ["", f.ok ? 1 : 0, f.t])), rates = faits.filter(f => !f.ok);
    s = null;
    if (!faits.length) { accueil(); $("h1", el).focus({ preventScroll: true }); return; }
    const justes = faits.length - rates.length, avant = Math.max(0, ...(contexte().state.calcul?.sprints || []).map(x => x[1]));
    if (mode === "sprint" && cumul >= SPRINT - 0.5) enregistrerSprint([todayISO(), justes, faits.length]);
    const parTheme = {};
    faits.forEach(f => (parTheme[f.ex.theme] ||= []).push(["", f.ok ? 1 : 0, f.t]));
    el.innerHTML = `
      <header class="fp-stack"><h1 class="fp-h1" tabindex="-1">${justes} sur ${faits.length}</h1><p class="en-prose">${pct(r.precision)} de réussite, ${sec(r.temps)} de temps médian.${mode === "sprint" && avant ? (justes > avant ? ` Ton meilleur sprint, contre ${avant} jusqu'ici.` : ` Ton meilleur sprint reste à ${avant}.`) : ""}</p></header>
      <div class="en-actions"><button type="button" class="fp-btn fp-btn-primary en-big" data-encore>Recommencer</button><button type="button" class="fp-btn en-big" data-reglages>Changer les réglages</button></div>
      ${rates.length ? `<section><h2 class="fp-h2" style="margin-bottom:10px">À revoir</h2><ul class="cm-rates">${rates.map(f => `<li lang="${langue}"><strong>${esc(f.ex.q[langue])}</strong><span class="en-num">${esc(f.ex.calcul[langue])}</span><span>${esc(f.ex.astuce[langue])}</span></li>`).join("")}</ul></section>` : `<p class="en-prose">Aucune erreur. Essaie le niveau au-dessus, ou une marge plus serrée.</p>`}
      <section><h2 class="fp-h2" style="margin-bottom:10px">Par thème</h2>${tableau(THEMES.filter(t => parTheme[t.id]).map(t => ({ ...t, ...resume(parTheme[t.id]) })))}</section>`;
    $("[data-encore]", el).addEventListener("click", lancer);
    $("[data-reglages]", el).addEventListener("click", () => { accueil(); window.scrollTo({ top: 0, behavior: "instant" }); $("h1", el).focus({ preventScroll: true }); });
    window.scrollTo({ top: 0, behavior: "instant" });
    $("h1", el).focus({ preventScroll: true });
  }

  return {
    afficher() { if (!s) return accueil(); if (!s.corrige) { marche(); $("#cm-rep", el).focus({ preventScroll: true }); } },
    /** Changement de langue : seulement hors série, car le choix est dans les réglages. */
    suspendre: arret
  };
}
