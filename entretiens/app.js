/* ============================================================
   finance-prep · entretiens/app.js
   Onglet Entretiens : adresses (#oral, #calcul, #metier/…, #question/…), état enregistré, écrans.
   Enregistré dans fp_entretiens_v1 : la langue, les auto-évaluations et les essais de calcul mental. Rien d'autre.
   ============================================================ */

import { ENTRETIENS_CONFIG as CONFIG } from "./config.js";
import { initTheme } from "../shared/js/theme.js";
import { createStore } from "../shared/js/storage.js";
import { mountAppShell } from "../shared/js/app-shell.js";
import { setFxEnabled } from "../shared/js/fx.js";
import { $, $$, esc, norm } from "../shared/js/utils.js";
import * as pages from "./ecrans/pages.js";
import { creerOral } from "./ecrans/oral.js";
import { creerCalcul } from "./ecrans/calcul.js";
import { ajouterEssai } from "./moteur/calcul.js";

initTheme("entretiens");
const store = createStore(CONFIG.storageKey, () => ({ version: 1, langue: "fr", evals: {} }));
const lire = async f => { const r = await fetch(`./data/${f}`); if (!r.ok) throw new Error(`${f} : erreur ${r.status}`); return r.json(); };

async function demarrer() {
  let metiers, themes, questions, quant = [];
  try {
    const [m, ...q] = await Promise.all([lire("metiers.json"), ...CONFIG.questionFiles.map(f => lire(`questions/${f}`))]);
    ({ metiers, themes } = m);
    questions = q.flat();
    // Les questions des modules Quant restent dans leur module : ici, seulement des liens.
    quant = await fetch("../quant/data/programme.json").then(r => r.json()).then(p => p.modules.filter(x => x.status !== "a-venir" && x.file)).catch(() => []);
  } catch (err) {
    $("#app").innerHTML = `<div class="fp-card fp-stack" style="max-width:560px;margin:48px auto"><h1 class="fp-h2">Les questions ne se chargent pas</h1><p>${esc(err.message)}</p><p class="fp-sm fp-muted">Vérifie ta connexion, puis recharge la page. En local, lance <code>npm run serve</code>.</p></div>`;
    return;
  }

  const VUES = ["accueil", "metiers", "questions", "oral", "calcul"];
  const vide = () => ({ metier: "", theme: "", niveau: "", certif: "", nature: "" });
  let filtres = vide();
  let route = ["accueil"], ouvert = false;
  const contexte = () => { const state = store.get(); return { questions, quant, metiers, themes, state, langue: state.langue === "en" ? "en" : "fr", filtres, ouvert }; };
  const va = h => { if (location.hash === `#${h}`) afficher(); else location.hash = h; };

  const shell = mountAppShell({
    rootEl: $("#app"),
    brand: { ...CONFIG.brand, emblemHtml: `<svg viewBox="0 0 36 36" width="24" height="24" fill="none"><path d="M5 7h26v17H17l-7 6v-6H5z" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M11 13h14M11 18h8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>` },
    navItems: [{ id: "accueil", label: "Accueil" }, { id: "metiers", label: "Métiers" }, { id: "questions", label: "Questions" }, { id: "oral", label: "Mode oral" }, { id: "calcul", label: "Calcul mental" }],
    views: VUES,
    shareConfig: { title: "Entretiens de finance · finance-prep", text: "Questions d'entretien en finance, à répondre à voix haute.", url: CONFIG.canonicalUrl },
    searchSuggestions: CONFIG.searchSuggestions,
    disclaimerHtml: "Outil pédagogique indépendant, sans conseil en investissement. Les sociétés, les fonds et les chiffres des exercices sont fictifs.",
    onViewChange: (vue, o) => { if (!o.routed) va(vue); },
    onSearchSelect: h => va(`question/${h.id}`),
    onGlobalKeydown: (e, vue) => { if (vue === "oral") oral.touche(e); }
  });
  setFxEnabled(false, false);
  shell.setSearchIndex(questions.flatMap(q => ["fr", "en"].map(l => ({ id: q.id, text: q[l].titre, normText: norm(`${q[l].titre} ${q[l].enonce} ${q[l].reponse30} ${q[l].donnees.join(" ")}`), mapTitle: "", modName: themes[q.theme], path: [`Niveau ${q.difficulte}`], badge: l === "fr" ? "FR" : "EN" }))));

  const oral = creerOral({
    el: $("#view-oral"), contexte, va,
    enregistrer(id, e) { const s = store.get(); (s.evals[id] ||= []).push(e); store.save(); progression(); }
  });

  const essais = () => (store.get().calcul ||= { essais: {}, sprints: [] });
  const calcul = creerCalcul({
    el: $("#view-calcul"), contexte,
    enregistrer(theme, essai) { ajouterEssai(essais().essais, theme, essai); store.save(); },
    enregistrerSprint(x) { const c = essais(); c.sprints = [...c.sprints, x].slice(-30); store.save(); }
  });

  function progression() {
    const vues = questions.filter(q => store.get().evals[q.id]?.length).length;
    shell.updateProgress(Math.round(vues / questions.length * 100), `${vues}/${questions.length}`, "Notées au moins une fois en mode oral");
  }

  function afficher(focus = false) {
    let [nom, id] = route;
    let html = null;
    if (nom === "metier") html = pages.metier(contexte(), id);
    else if (nom === "question") html = pages.question(contexte(), id);
    else if (nom !== "oral" && nom !== "calcul") html = pages[VUES.includes(nom) ? nom : "accueil"](contexte());
    if (html === null && nom !== "oral" && nom !== "calcul") { nom = "accueil"; html = pages.accueil(contexte()); }
    const vue = { metier: "metiers", question: "questions" }[nom] || (VUES.includes(nom) ? nom : "accueil");
    if (vue !== "oral") oral.suspendre();
    if (vue !== "calcul") calcul.suspendre();
    shell.setView(vue, { routed: true });
    const onglet = $(".fp-mobile-tab.is-active"), barre = onglet?.parentElement;
    if (barre) barre.scrollLeft = onglet.offsetLeft - barre.offsetLeft - 60;
    if (vue === "oral") oral.afficher(); else if (vue === "calcul") calcul.afficher(); else $(`#view-${vue}`).innerHTML = html;
    if (focus) { const h = $("h1", $(`#view-${vue}`)); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  }

  /** Redessine sans remonter en haut de page, et rend la main au même contrôle. */
  function rafraichir(selecteur) {
    const y = window.scrollY;
    afficher();
    window.scrollTo({ top: y, behavior: "instant" });
    $$(selecteur).find(x => x.offsetParent)?.focus({ preventScroll: true });
  }

  $("#fp-main").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.va) va(d.va);
    else if (d.langue) { store.get().langue = d.langue; store.save(); rafraichir(`[data-langue="${d.langue}"]`); }
    else if ("corrige" in d) { ouvert = !ouvert; rafraichir("[data-corrige]"); }
    else if ("efface" in d) { filtres = vide(); rafraichir("[data-filtre]"); }
    else if (d.oral) { filtres = { ...vide(), metier: d.oral }; va("oral"); }
    else if (d.oralQuestion) { oral.lancerUne(questions.find(q => q.id === d.oralQuestion)); va("oral"); }
  });
  $("#fp-main").addEventListener("change", e => {
    const f = e.target.dataset?.filtre;
    if (!f) return;
    filtres[f] = e.target.value;
    rafraichir(`[data-filtre="${f}"]`);
  });

  function lireAdresse(focus) {
    const r = location.hash.slice(1).split("/");
    if (r.join("/") !== route.join("/")) ouvert = false;
    route = r[0] ? r : ["accueil"];
    afficher(focus);
  }
  window.addEventListener("hashchange", () => lireAdresse(true));
  progression();
  lireAdresse(false);
}

demarrer();
