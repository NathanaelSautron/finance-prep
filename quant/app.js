/* ============================================================
   finance-prep · quant/app.js
   Section Finance quantitative branchée sur shared/
   Programme (modules, 3 parcours) + espace module à 9 onglets.
   ============================================================ */

import { QUANT_CONFIG } from "./config.js";
import { moduleGlyph } from "./glyphs.js";
import { mountFan } from "./hero.js";
import { initTheme } from "../shared/js/theme.js";
import { createStore } from "../shared/js/storage.js";
import { mountAppShell } from "../shared/js/app-shell.js";
import { createFlashcardEngine } from "../shared/js/flashcard-engine.js";
import { createQuizEngine } from "../shared/js/quiz-engine.js";
import { createFormulaEngine } from "../shared/js/formula-engine.js";
import { createCalcEngine } from "../shared/js/calc-engine.js";
import { createCourseEngine } from "../shared/js/course-engine.js";
import { renderLabs } from "../shared/js/lab-engine.js";
import { createPythonEngine } from "../shared/js/python-engine.js";
import { createProjectEngine } from "../shared/js/project-engine.js";
import { $, $$, esc, norm, shuffle, buildSearchIndexFromModules, displayOrder, loadModuleJsonFiles } from "../shared/js/utils.js";

initTheme("quant");

const store = createStore(QUANT_CONFIG.storageKey, () => ({
  mapMastered: {},
  fcRating: {},
  qcmSeen: {},
  qcmMissed: {},
  qcmByMod: {},
  calcDone: {},
  stepChecks: {},
  pyDone: {},
  manualRates: [],
  mockExams: {},
  quizHistory: [],
  notes: {}
}));

const TABS = ["course", "lab", "python", "calc", "formulas", "flashcards", "qcm", "interview", "reading"];

async function bootstrap() {
  const rootEl = document.getElementById("app");
  rootEl.innerHTML = `<div style="padding:48px;text-align:center" class="fp-sm fp-muted">Chargement du programme de finance quantitative…</div>`;

  let programme;
  let modules = [];
  let projects = [];
  try {
    programme = await fetch(`${QUANT_CONFIG.dataBasePath}/${QUANT_CONFIG.programmeFile}`).then(r => {
      if (!r.ok) throw new Error(`programme.json (HTTP ${r.status})`);
      return r.json();
    });
    const available = programme.modules.filter(m => m.file);
    modules = await loadModuleJsonFiles(QUANT_CONFIG.dataBasePath, available.map(m => m.file));
    projects = await loadModuleJsonFiles(QUANT_CONFIG.dataBasePath, programme.projects.filter(p => p.file).map(p => p.file));
  } catch (err) {
    rootEl.innerHTML = `
      <div style="max-width:560px;margin:48px auto;padding:24px" class="fp-card fp-stack-sm">
        <h1 class="fp-h2">Chargement impossible</h1>
        <p class="fp-sm fp-muted">${esc(err.message)}</p>
        <p class="fp-xs fp-muted">Ouvre le site via GitHub Pages ou un serveur HTTP local (<code>python3 -m http.server</code>).</p>
      </div>`;
    return;
  }

  const progById = Object.fromEntries(programme.modules.map(m => [m.id, m]));
  const allFlashcards = [];
  const allQcm = [];
  // L'index d'un module sert de clé dans la progression enregistrée (qcmByMod) : tout nouveau module,
  // M0 compris, se range à la fin de programme.json. L'affichage suit la difficulté : programme.order, puis displayOrder.
  const ordered = displayOrder(programme.modules, programme.order).map(x => x.m);
  modules.forEach((mod, mIdx) => {
    mod.index = mIdx;
    mod.rank = ordered.findIndex(m => m.id === mod.id);
    (mod.flashcards || []).forEach(fc => allFlashcards.push({ ...fc, m: mIdx, modName: `${mod.shortCode} · ${mod.name}`, badge: mod.level }));
    (mod.qcm || []).forEach(q => allQcm.push({ ...q, m: mIdx, i: 0, topicSub: q.topicSub || mod.name }));
  });
  const totalFormulas = modules.reduce((acc, m) => acc + (m.formulas || []).length, 0);

  let activeModIdx = 0;
  let activeTab = "course";
  let trackFilter = "all";
  let shell;

  function moduleProgress(mod) {
    const st = store.get();
    const parts = [
      [(mod.steps || []).filter(s => st.stepChecks && st.stepChecks[s.id]).length, (mod.steps || []).length],
      [(mod.python || []).filter(p => st.pyDone && st.pyDone[p.id]).length, (mod.python || []).length],
      [(mod.calculations || []).filter(c => st.calcDone[c.id]).length, (mod.calculations || []).length],
      [(mod.flashcards || []).filter(c => st.fcRating[c.id] === 3).length, (mod.flashcards || []).length],
      [(mod.qcm || []).filter(q => st.qcmSeen[q.id]).length, (mod.qcm || []).length]
    ];
    const done = parts.reduce((a, p) => a + p[0], 0);
    const tot = parts.reduce((a, p) => a + p[1], 0);
    return tot ? Math.round((100 * done) / tot) : 0;
  }

  function updateChrome() {
    const pct = modules.length ? Math.round(modules.reduce((a, m) => a + moduleProgress(m), 0) / programme.modules.length) : 0;
    const st = store.get();
    const qSeen = allQcm.filter(q => st.qcmSeen[q.id]).length;
    shell.updateProgress(pct, `${pct} %`, `${modules.length}/${programme.modules.length} modules publiés · ${qSeen}/${allQcm.length} QCM`);
    const set = (id, v) => { const el = $(`#${id}`); if (el) el.textContent = v; };
    set("badge-mod", `${programme.modules.length}`);
    set("badge-pj", `${projects.length}`);
    set("badge-fm", `${totalFormulas}`);
    set("badge-fc", `${allFlashcards.length}`);
    set("badge-qz", `${allQcm.length}`);
  }

  const trackName = id => (programme.tracks.find(t => t.id === id) || {}).name || id;
  const nameOf = id => (progById[id] ? `M${progById[id].number} ${progById[id].name}` : id);

  function renderOverview(el) {
    const track = programme.tracks.find(t => t.id === trackFilter);
    const shown = track
      ? track.order.map(n => programme.modules.find(m => m.number === n))
      : ordered;
    el.innerHTML = `
      <div class="fp-page-head qt-hero qt-hero-fan">
        <div>
          <div class="fp-kicker">Guide académique · ${programme.modules.length} modules · 3 parcours</div>
          <h1 class="fp-h1" style="margin-top:3px">Finance quantitative</h1>
          <p class="fp-sub">Comprendre, coder et savoir expliquer : programmation, économétrie, séries temporelles, portefeuille, taux, dérivés, méthodes numériques, risques, modélisation et machine learning. Chaque module suit la même structure : cours par étapes, labo, code, calculs, formules, flashcards, QCM, question d'entretien.</p>
        </div>
        <div class="qt-fan"></div>
      </div>

      <div class="fp-card fp-card-sm fp-stack-sm">
        <div class="fp-xs" style="font-weight:700">Choisis un parcours</div>
        <div class="fp-row fp-wrap" style="gap:6px" role="group" aria-label="Parcours">
          <button type="button" class="qt-track fp-btn fp-btn-sm ${trackFilter === "all" ? "fp-btn-primary" : ""}" data-t="all" aria-pressed="${trackFilter === "all"}">Programme complet</button>
          ${programme.tracks.map(t => `<button type="button" class="qt-track fp-btn fp-btn-sm ${trackFilter === t.id ? "fp-btn-primary" : ""}" data-t="${esc(t.id)}" aria-pressed="${trackFilter === t.id}">${esc(t.name)}</button>`).join("")}
        </div>
        ${track ? `<p class="fp-xs fp-muted">Ordre conseillé : ${track.order.map(n => `M${n}`).join(" → ")}</p>` : `<p class="fp-xs fp-muted">Modules classés du plus accessible au plus difficile : socle, intermédiaire, avancé. Chaque module vient après ses prérequis, indiqués sur sa carte. Le numéro M sert seulement de repère.</p>`}
      </div>

      <ol class="fp-grid fp-grid-3 qt-mod-grid" style="list-style:none;padding:0;margin:0">
        ${shown.map((pm, rank) => {
          const loadedIdx = modules.findIndex(m => m.id === pm.id);
          const isOpen = loadedIdx >= 0;
          const pct = isOpen ? moduleProgress(modules[loadedIdx]) : 0;
          return `
          <li class="fp-card fp-card-sm qt-mod-card ${isOpen ? "" : "is-soon"}">
            <div class="qt-plate">${moduleGlyph(pm.id)}</div>
            <div class="fp-row-between">
              <span class="fp-mono fp-xs qt-mod-num">${rank + 1}. M${pm.number}</span>
              <span class="fp-badge ${QUANT_CONFIG.levelBadge[pm.level] || "fp-badge-muted"}">${esc(pm.level)}</span>
            </div>
            <h2 class="fp-h3">${esc(pm.name)}</h2>
            <p class="fp-xs fp-muted">${esc(pm.summary)}</p>
            <div class="fp-xs"><strong>Prérequis :</strong> ${pm.prerequisites.length ? pm.prerequisites.map(nameOf).map(esc).join(", ") : "aucun"}</div>
            <div class="fp-xs fp-muted"><strong>Parcours :</strong> ${pm.tracks.map(trackName).map(esc).join(" · ")}</div>
            ${pm.cfa ? `<div class="fp-xs fp-muted"><strong>Lien CFA :</strong> ${esc(pm.cfa)} (non répété ici)</div>` : ""}
            <div class="fp-row-between fp-xs" style="padding-top:8px;border-top:1px solid var(--border);margin-top:auto">
              ${isOpen
                ? `<span class="tabular-nums fp-muted">${pct} % fait</span><button type="button" class="qt-open fp-btn fp-btn-sm fp-btn-primary" data-m="${loadedIdx}">${pm.status === "pilote" ? "Ouvrir le pilote" : "Étudier"} →</button>`
                : `<span class="fp-badge fp-badge-muted">À venir</span><span></span>`}
            </div>
          </li>`;
        }).join("")}
      </ol>`;

    mountFan($(".qt-fan", el));
    $$(".qt-track", el).forEach(b => b.addEventListener("click", () => { trackFilter = b.dataset.t; renderOverview(el); }));
    $$(".qt-open", el).forEach(b => b.addEventListener("click", () => shell.setView("modules", { m: Number(b.dataset.m) })));
  }

  // Un module qui mélange plusieurs langages appelle son onglet « Code ».
  const tabLabel = (t, mod) => (t === "python" && (mod.python || []).some(ex => ex.language && ex.language !== "python") ? "Code" : QUANT_CONFIG.tabLabels[t]);

  function renderModule(el, opts = {}) {
    if (!modules.length) {
      el.innerHTML = `<div class="fp-card fp-sm fp-muted">Aucun module publié pour l'instant.</div>`;
      return;
    }
    if (typeof opts.m === "number") activeModIdx = opts.m;
    if (opts.tab && TABS.includes(opts.tab)) activeTab = opts.tab;
    const mod = modules[activeModIdx] || modules[0];
    el.innerHTML = `
      <div class="fp-page-head qt-hero qt-hero-mod">
        ${moduleGlyph(mod.id)}
        <div class="fp-stack-sm">
          <div class="fp-row fp-wrap" style="gap:8px">
            <span class="fp-badge ${QUANT_CONFIG.levelBadge[mod.level] || ""}">${esc(mod.level)}</span>
            <span class="fp-badge fp-badge-muted">Durée : ${esc(mod.duration)}</span>
            ${mod.tracks.map(t => `<span class="fp-badge fp-badge-muted">${esc(trackName(t))}</span>`).join("")}
          </div>
          <h1 class="fp-h1">${esc(mod.shortCode)} · ${esc(mod.name)}</h1>
          <p class="fp-sub"><strong>Objectif :</strong> ${esc(mod.objective)}</p>
          <p class="fp-xs fp-muted"><strong>Prérequis :</strong> ${mod.prerequisites.map(nameOf).map(esc).join(", ") || "aucun"}</p>
        </div>
        ${modules.length > 1 ? `<select id="qt-mod-sel" class="fp-select" aria-label="Changer de module">${displayOrder(modules).map(({ m, idx: i }) => `<option value="${i}" ${i === activeModIdx ? "selected" : ""}>${esc(m.shortCode)} · ${esc(m.name)}</option>`).join("")}</select>` : ""}
      </div>
      <div class="fp-tabs qt-tabs" role="tablist" aria-label="Sections du module">
        ${TABS.map(t => `<button type="button" role="tab" id="tab-${t}" aria-controls="qt-panel" aria-selected="${t === activeTab}" tabindex="${t === activeTab ? 0 : -1}" class="qt-tab-btn fp-tab ${t === activeTab ? "is-active" : ""}" data-tab="${t}">${esc(tabLabel(t, mod))}</button>`).join("")}
      </div>
      <div id="qt-panel" role="tabpanel" aria-labelledby="tab-${activeTab}" class="fp-stack" tabindex="0"></div>`;

    const sel = $("#qt-mod-sel", el);
    if (sel) sel.addEventListener("change", e => renderModule(el, { m: Number(e.target.value), tab: "course" }));
    const tabBtns = $$(".qt-tab-btn", el);
    tabBtns.forEach((b, i) => {
      b.addEventListener("click", () => renderModule(el, { tab: b.dataset.tab }));
      b.addEventListener("keydown", e => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        e.stopPropagation();
        const next = tabBtns[(i + (e.key === "ArrowRight" ? 1 : tabBtns.length - 1)) % tabBtns.length];
        renderModule(el, { tab: next.dataset.tab });
        const nb = $(`#tab-${next.dataset.tab}`, el);
        if (nb) nb.focus();
      });
    });

    const panel = $("#qt-panel", el);
    if (activeTab === "course") courseEngine.renderCourse(panel, mod);
    else if (activeTab === "lab") renderLabs(panel, mod);
    else if (activeTab === "python") pythonEngine.render(panel, mod);
    else if (activeTab === "calc") calcEngine.renderCalculations(panel, mod);
    else if (activeTab === "formulas") formulaEngine.renderModuleTab(panel, activeModIdx);
    else if (activeTab === "flashcards") flashcardEngine.render(panel, { deck: "mod", modIdx: activeModIdx, embedded: true });
    else if (activeTab === "qcm") {
      panel.innerHTML = `
        <div class="fp-card fp-row-between fp-wrap" style="gap:14px">
          <div class="fp-stack-sm">
            <h2 class="fp-h3">QCM · ${esc(mod.shortCode)} ${esc(mod.name)}</h2>
            <p class="fp-xs fp-muted">${(mod.qcm || []).length} questions. Chaque mauvaise réponse a son explication.</p>
          </div>
          <button type="button" id="qt-start-qcm" class="fp-btn fp-btn-primary">Lancer les QCM du module →</button>
        </div>`;
      $("#qt-start-qcm", panel).addEventListener("click", () => shell.setView("quiz", { autoMode: "mod", modIdx: activeModIdx, limit: "all" }));
    } else if (activeTab === "interview") courseEngine.renderInterview(panel, mod);
    else if (activeTab === "reading") courseEngine.renderReading(panel, mod);
  }

  const courseEngine = createCourseEngine({ store, onProgressChange: updateChrome });
  const pythonEngine = createPythonEngine({ store, onProgressChange: updateChrome });
  const projectEngine = createProjectEngine({
    entries: programme.projects, projects, store, courseEngine, pythonEngine, trackName, moduleName: nameOf,
    onOpenModule: id => shell.setView("modules", { m: modules.findIndex(m => m.id === id), tab: "course" })
  });
  const calcEngine = createCalcEngine({ store, onProgressChange: updateChrome });
  const formulaEngine = createFormulaEngine({
    modules,
    platformTitle: "Finance quantitative",
    onLaunchLinkedQuiz: (ids, label) => shell.setView("quiz", { autoMode: "ids", ids, label })
  });
  const flashcardEngine = createFlashcardEngine({
    modules,
    cards: allFlashcards,
    store,
    defaultDeck: "all",
    decks: [
      { id: "review", label: "À revoir", filter: (cs, { state }) => cs.filter(c => state.fcRating[c.id] === 1) },
      { id: "nums", label: "Formules & chiffres", filter: cs => cs.filter(c => c.hasNum) },
      { id: "mod", label: "Par module", filter: (cs, { modIdx }) => cs.filter(c => c.m === modIdx) },
      { id: "all", label: "Toutes", filter: cs => cs }
    ],
    onProgressChange: updateChrome,
    onOpenContext: card => shell.setView("modules", { m: card.m })
  });
  const quizEngine = createQuizEngine({
    modules,
    qcmBank: allQcm,
    store,
    heroExam: {
      badge: "Entraînement",
      meta: `${allQcm.length} QCM · corrigés détaillés`,
      title: "QCM de finance quantitative",
      descHtml: "Questions originales, rattachées aux formules. Chaque mauvaise réponse est expliquée : lis l'explication avant de passer à la suite.",
      buttons: [
        { mode: "mix20", label: "Série de 20 questions", primary: true },
        { mode: "nums", label: "Questions de calcul" }
      ]
    },
    cardsConfig: ({ qcmBank }) => [{
      badge: "Calculs", badgeClass: "fp-badge-warning", countText: `${qcmBank.filter(q => q.num).length} QCM`,
      title: "Questions de calcul", desc: "Statistiques de test, biais, erreurs-types : les questions où il faut poser le calcul.",
      buttons: [{ mode: "nums", label: "Lancer", primary: true, flex: true }]
    }],
    buildPool: (mode, { allIdx, qcmBank, prioritizeIndices }) => {
      if (mode === "nums") {
        const p = prioritizeIndices(allIdx.filter(i => qcmBank[i].num));
        return { indices: p.slice(0, 20), label: "Questions de calcul", timerMinutes: null };
      }
      const p = shuffle(prioritizeIndices(allIdx)).slice(0, 20);
      return { indices: p, label: "Série de 20 questions", timerMinutes: null };
    },
    evaluateResult: ({ pct }) => ({
      pass: pct >= 70,
      headline: pct >= 70 ? "Bonne maîtrise : passe aux labos et à Python pour ancrer." : "Relis les étapes du cours liées à tes erreurs, puis recommence.",
      badges: []
    }),
    onOpenContext: q => shell.setView("modules", { m: q.m, tab: "course" }),
    onProgressChange: updateChrome
  });

  shell = mountAppShell({
    rootEl,
    brand: {
      ...QUANT_CONFIG.brand,
      emblemHtml: `<svg viewBox="0 0 36 36" width="24" height="24" fill="none" aria-hidden="true"><path d="M5 27 L13 17 L20 22 L31 8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="31" cy="8" r="2.2" fill="currentColor"/></svg>`
    },
    navItems: [
      { id: "overview", label: "Programme", shortLabel: "Programme", badgeId: "badge-mod" },
      { id: "modules", label: "Module en cours", shortLabel: "Module" },
      { id: "projects", label: "Projets", shortLabel: "Projets", badgeId: "badge-pj" },
      { id: "formulas", label: "Formules", shortLabel: "Formules", badgeId: "badge-fm" },
      { id: "flashcards", label: "Flashcards", shortLabel: "Flashcards", badgeId: "badge-fc" },
      { id: "quiz", label: "QCM", shortLabel: "QCM", badgeId: "badge-qz" }
    ],
    views: ["overview", "modules", "projects", "formulas", "flashcards", "quiz"],
    shareConfig: {
      title: "Finance quantitative · finance-prep",
      text: "Guide gratuit de finance quantitative : cours par étapes, labos interactifs, Python dans le navigateur, formules et QCM corrigés.",
      url: QUANT_CONFIG.canonicalUrl
    },
    searchSuggestions: QUANT_CONFIG.searchSuggestions,
    disclaimerHtml: "Contenu pédagogique original. Les données des exemples, labos et exercices sont fictives ou simulées. Ce guide ne constitue pas un conseil en investissement.",
    onViewChange: (viewId, opts) => {
      if (viewId === "overview") renderOverview($("#view-overview"));
      else if (viewId === "modules") renderModule($("#view-modules"), opts);
      else if (viewId === "projects") projectEngine.render($("#view-projects"), opts);
      else if (viewId === "formulas") formulaEngine.renderGlobalSheet($("#view-formulas"), opts);
      else if (viewId === "flashcards") flashcardEngine.render($("#view-flashcards"), opts);
      else if (viewId === "quiz") quizEngine.render($("#view-quiz"), opts);
    },
    onSearchSelect: hit => {
      if (hit.kind === "formula") shell.setView("formulas", { formulaId: hit.formulaId });
      else if (hit.kind === "project") shell.setView("projects", { id: hit.id, step: hit.step });
      else if (hit.kind === "calc") shell.setView("modules", { m: hit.m, tab: "calc" });
      else shell.setView("modules", { m: hit.m, tab: "course" });
    },
    onGlobalKeydown: (e, activeView) => {
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return;
      if (activeView === "flashcards") flashcardEngine.handleKeydown(e);
      else if (activeView === "quiz") quizEngine.handleKeydown(e);
    }
  });

  const projectHits = projects.flatMap(p => p.steps.map((s, i) => ({
    kind: "project", id: p.id, step: i, modName: `${p.shortCode} · ${p.name}`, mapTitle: s.title, text: s.title,
    normText: norm(`${s.title} ${s.exercise.title} ${p.name} projet`), path: ["Projets", `Étape ${i + 1}`], badge: "Projet"
  })));
  shell.setSearchIndex([...buildSearchIndexFromModules(modules), ...projectHits]);
  updateChrome();
  // Lien direct vers le cours d'un module : quant/#module/<id>, ou une autre section : quant/#module/<id>/interview.
  const openFromHash = () => {
    const [, id, tab] = window.location.hash.match(/^#module\/([\w-]+)(?:\/(\w+))?$/) || [];
    const m = id ? modules.findIndex(x => x.id === id) : -1;
    if (m >= 0) shell.setView("modules", { m, tab: TABS.includes(tab) ? tab : "course" });
    return m >= 0;
  };
  window.addEventListener("hashchange", openFromHash);
  if (!openFromHash()) shell.setView("overview");
}

bootstrap();
