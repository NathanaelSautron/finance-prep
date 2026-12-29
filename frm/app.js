/* ============================================================
   finance-prep · frm/app.js
   Section FRM® Part I, branchée sur les moteurs de shared/
   ============================================================ */

import { FRM_CONFIG } from "./config.js";
import { initTheme } from "../shared/js/theme.js";
import { createStore } from "../shared/js/storage.js";
import { mountAppShell } from "../shared/js/app-shell.js";
import { createMindMapEngine } from "../shared/js/mindmap-engine.js";
import { createFlashcardEngine } from "../shared/js/flashcard-engine.js";
import { createQuizEngine } from "../shared/js/quiz-engine.js";
import { createFormulaSheet } from "../shared/js/formula-sheet.js";
import { createCalcEngine } from "../shared/js/calc-engine.js";
import { createSynthesisEngine, parseSynthesisHash, synthesisHash } from "../shared/js/synthesis-engine.js";
import { $, $$, esc, norm, shuffle, buildSearchIndexFromModules, displayOrder, loadModuleJsonFiles } from "../shared/js/utils.js";

initTheme("frm");

const store = createStore(FRM_CONFIG.storageKey, () => ({
  mapMastered: {}, fcRating: {}, qcmSeen: {}, qcmMissed: {}, qcmByMod: {}, calcDone: {}, synthRead: {}, quizHistory: []
}));

async function bootstrap() {
  const rootEl = document.getElementById("app");
  rootEl.innerHTML = `<div style="padding:48px;text-align:center" class="fp-sm fp-muted">Chargement de la section FRM®…</div>`;

  let modules;
  try {
    modules = await loadModuleJsonFiles(FRM_CONFIG.dataBasePath, FRM_CONFIG.moduleFiles);
  } catch (err) {
    rootEl.innerHTML = `
      <div style="max-width:560px;margin:48px auto;padding:24px" class="fp-card fp-stack-sm">
        <h1 class="fp-h2">Chargement de la section FRM® impossible</h1>
        <p class="fp-sm fp-muted">${esc(err.message)}</p>
        <p class="fp-xs fp-muted">Ouvre le site en ligne ou avec un serveur HTTP local (<code>npm run serve</code>).</p>
      </div>`;
    return;
  }

  const ordered = displayOrder(modules, modules.map(m => m.number).sort((a, b) => a - b));
  const flashcards = modules.flatMap((mod, m) => mod.flashcards.map(c => ({ ...c, m, modName: mod.name, badge: mod.shortCode })));
  const qcm = modules.flatMap((mod, m) => mod.qcm.map(q => ({ ...q, m, i: 0 })));
  const total = key => modules.reduce((n, mod) => n + mod[key].length, 0);
  const totals = { syntheses: total("syntheses"), formulas: total("formulas"), calculations: total("calculations") };

  let shell;
  let active = { m: ordered[0].idx, tab: "synthesis" };
  let synthesisOpen = null;
  const openTab = (m, tab, opts = {}) => shell.setView("topics", { m, tab, ...opts });

  function updateChrome() {
    const st = store.get();
    const fc = flashcards.filter(c => st.fcRating[c.id] === 3).length;
    const seen = qcm.filter(q => st.qcmSeen[q.id]).length;
    const calc = Object.values(st.calcDone).filter(Boolean).length;
    const pct = Math.round(((fc + seen + calc) / (flashcards.length + qcm.length + totals.calculations)) * 100);
    shell.updateProgress(pct, `${pct} %`, `${fc}/${flashcards.length} FC · ${seen}/${qcm.length} QCM`);
  }

  const calcEngine = createCalcEngine({ store, onProgressChange: updateChrome });
  const mindMapEngine = createMindMapEngine({
    modules, store, onProgressChange: updateChrome,
    onLaunchQuiz: m => shell.setView("quiz", { autoMode: "mod", modIdx: m, limit: "all" })
  });
  const flashcardEngine = createFlashcardEngine({
    modules, cards: flashcards, store, defaultDeck: "all", reviewFallback: false,
    decks: [
      { id: "review", label: "À revoir", filter: (cs, { state }) => cs.filter(c => state.fcRating[c.id] === 1) },
      { id: "nums", label: "Chiffres & formules", filter: cs => cs.filter(c => c.hasNum) },
      { id: "mod", label: "Par domaine", menu: true, filter: (cs, { modIdx }) => cs.filter(c => c.m === modIdx) },
      { id: "all", label: "Toutes", filter: cs => cs }
    ],
    onProgressChange: updateChrome,
    onOpenContext: card => openTab(card.m, "synthesis")
  });
  const formulaEngine = createFormulaSheet({
    modules, platformTitle: "FRM® Part I",
    onLaunchLinkedQuiz: (ids, label) => shell.setView("quiz", { autoMode: "ids", ids, label })
  });
  const synthesisEngine = createSynthesisEngine({
    modules, store, onOpenTab: openTab,
    qcmLabel: n => `${n} QCM`,
    countQcm: (m, sub) => qcm.filter(q => q.m === m && q.topicSub === sub).length,
    onLaunchQcm: (m, s) => shell.setView("quiz", {
      autoMode: "ids", ids: qcm.filter(q => q.m === m && q.topicSub === s.qcmSub).map(q => q.id), label: `${modules[m].shortCode} · ${s.title}`
    })
  });
  const quizEngine = createQuizEngine({
    modules, qcmBank: qcm, store,
    heroExam: {
      badge: "Entraînement",
      meta: `${qcm.length} QCM originaux · corrigés détaillés`,
      title: "QCM en anglais, comme à l'examen",
      descHtml: "Quatre propositions, une seule bonne réponse. Chaque mauvaise réponse est expliquée. À l'examen, 100 questions en 4 heures : 2 min 24 s par question.",
      buttons: [
        { mode: "timed", label: "20 Q chronométrées (48 min)", primary: true },
        { mode: "mix", label: "20 Q sans chrono" }
      ]
    },
    cardsConfig: ({ qcmBank }) => [{
      badge: "Calculs", badgeClass: "fp-badge-warning", countText: `${qcmBank.filter(q => q.num).length} QCM`,
      title: "Questions de calcul", desc: "VaR, volatilité, perte attendue, DV01, options : les questions où il faut poser le calcul.",
      buttons: [{ mode: "nums", label: "Lancer", primary: true, flex: true }]
    }],
    buildPool: (mode, { allIdx, qcmBank, prioritizeIndices }) => {
      const pool = mode === "nums" ? allIdx.filter(i => qcmBank[i].num) : allIdx;
      const indices = shuffle(prioritizeIndices(pool).slice(0, 20));
      return {
        indices,
        label: { nums: "Questions de calcul", timed: `Série chronométrée (${indices.length} Q)` }[mode] || `Série mixte (${indices.length} Q)`,
        timerMinutes: mode === "timed" ? Math.round(indices.length * 2.4) : null
      };
    },
    evaluateResult: ({ pct }) => ({
      pass: pct >= 70,
      headline: pct >= 70
        ? "Bonne maîtrise. GARP ne publie pas de seuil de réussite : 70 % est seulement un repère de travail."
        : "Relis les synthèses liées à tes erreurs, puis recommence. 70 % est un repère de travail, pas un seuil officiel.",
      badges: []
    }),
    onOpenContext: q => openTab(q.m, "synthesis"),
    onProgressChange: updateChrome
  });

  function renderOverview(el) {
    const st = store.get();
    const stat = (label, value) => `<div class="fp-card fp-card-sm"><div class="fp-xs fp-muted">${label}</div><div class="fp-h2 tabular-nums" style="margin-top:4px">${value}</div></div>`;
    el.innerHTML = `
      <div class="fp-page-head">
        <div>
          <div class="fp-kicker">Part I · 100 questions · 4 heures</div>
          <h1 class="fp-h1" style="margin-top:3px">FRM® Part I</h1>
          <p class="fp-sm fp-muted" style="margin:6px 0 0;max-width:68ch;line-height:1.6">Mesurer un risque, en connaître les limites, puis décider. Cette section s'ouvre avec le domaine Valuation and Risk Models.</p>
        </div>
        <div class="fp-row fp-wrap" style="gap:8px">
          <button type="button" class="ov-quiz fp-btn fp-btn-primary fp-btn-sm">20 Q chronométrées</button>
          <button type="button" class="ov-formulas fp-btn fp-btn-sm">Formules</button>
        </div>
      </div>
      <div class="fp-grid fp-grid-4">
        ${stat("Synthèses", totals.syntheses)}${stat("Flashcards", flashcards.length)}${stat("Calculs guidés", totals.calculations)}${stat("QCM originaux", qcm.length)}
      </div>
      ${ordered.map(({ m: mod, idx }) => {
        const read = mod.syntheses.filter(s => st.synthRead[`${mod.id}/${s.id}`]).length;
        const next = mod.syntheses.findIndex(s => !st.synthRead[`${mod.id}/${s.id}`]);
        const go = Math.max(0, next);
        return `
          <section class="fp-stack" aria-label="${esc(mod.name)}">
            <div class="fp-card fp-stack-sm">
              <div class="fp-row-between fp-wrap" style="gap:12px">
                <div class="fp-stack-sm">
                  <div class="fp-row fp-wrap" style="gap:8px"><span class="fp-badge fp-badge-primary">${esc(mod.shortCode)} · ${esc(mod.weightLabel)}</span><span class="fp-xs fp-muted tabular-nums">Synthèses lues : ${read} sur ${mod.syntheses.length}</span></div>
                  <h2 class="fp-h2">${esc(mod.name)}</h2>
                  <p class="fp-sm fp-muted" style="margin:0;max-width:68ch;line-height:1.6">${esc(mod.summary)}</p>
                </div>
                <a class="fp-btn fp-btn-primary" style="text-decoration:none" href="${esc(synthesisHash(mod, mod.syntheses[go], go))}">${read ? "Continuer" : "Commencer"} →</a>
              </div>
            </div>
            <div class="ov-list" data-m="${idx}"></div>
          </section>`;
      }).join("")}`;
    $(".ov-quiz", el).addEventListener("click", () => shell.setView("quiz", { autoMode: "timed" }));
    $(".ov-formulas", el).addEventListener("click", () => shell.setView("formulas"));
    $$(".ov-list", el).forEach(x => { x.classList.add("fp-stack"); synthesisEngine.renderList(x, Number(x.dataset.m)); });
  }

  function renderDomain(el, opts = {}) {
    if (typeof opts.m === "number") active.m = opts.m;
    if (opts.tab) active.tab = opts.tab;
    const mod = modules[active.m];
    el.innerHTML = `
      <div class="fp-page-head">
        <div>
          <span class="fp-badge fp-badge-accent">Poids : ${esc(mod.weightLabel)}</span>
          <h1 class="fp-h1" style="margin-top:4px">${esc(mod.name)}</h1>
        </div>
        ${modules.length > 1 ? `<select class="frm-domain-sel fp-select" aria-label="Domaine">${ordered.map(({ m, idx }) => `<option value="${idx}" ${idx === active.m ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select>` : ""}
      </div>
      <div class="fp-tabs" role="tablist" aria-label="Onglets du domaine">
        ${Object.entries(FRM_CONFIG.tabLabels).map(([t, label]) => `<button type="button" role="tab" aria-selected="${t === active.tab}" class="frm-tab-btn fp-tab ${t === active.tab ? "is-active" : ""}" data-tab="${t}">${esc(label)}</button>`).join("")}
      </div>
      <div id="frm-tab-panel" class="fp-stack"></div>`;
    const sel = $(".frm-domain-sel", el);
    if (sel) sel.addEventListener("change", e => renderDomain(el, { m: Number(e.target.value) }));
    $$(".frm-tab-btn", el).forEach(b => b.addEventListener("click", () => renderDomain(el, { tab: b.dataset.tab })));

    const panel = $("#frm-tab-panel", el);
    if (active.tab === "synthesis") synthesisEngine.renderList(panel, active.m);
    else if (active.tab === "map") mindMapEngine.render(panel, { m: active.m, i: opts.i || 0, highlightId: opts.highlightId || null, embedded: true });
    else if (active.tab === "calc") calcEngine.renderCalculations(panel, mod, opts.group);
    else if (active.tab === "formulas") formulaEngine.renderModuleTab(panel, active.m);
    else if (active.tab === "flashcards") flashcardEngine.render(panel, { deck: "mod", modIdx: active.m, group: opts.group || "", embedded: true });
    else {
      panel.innerHTML = `
        <div class="fp-card fp-row-between fp-wrap" style="gap:14px">
          <div class="fp-stack-sm">
            <h2 class="fp-h3">QCM · ${esc(mod.name)}</h2>
            <p class="fp-xs fp-muted">${mod.qcm.length} questions originales en anglais, quatre propositions</p>
          </div>
          <div class="fp-row fp-wrap" style="gap:8px">
            <button type="button" class="fp-btn fp-btn-primary" data-limit="20">Série de 20 →</button>
            <button type="button" class="fp-btn" data-limit="all">Tout (${mod.qcm.length})</button>
          </div>
        </div>`;
      $$("[data-limit]", panel).forEach(b => b.addEventListener("click", () => shell.setView("quiz", {
        autoMode: "mod", modIdx: active.m, limit: b.dataset.limit === "all" ? "all" : Number(b.dataset.limit)
      })));
    }
  }

  shell = mountAppShell({
    rootEl,
    brand: {
      ...FRM_CONFIG.brand,
      emblemHtml: `<svg viewBox="0 0 36 36" width="24" height="24" fill="none" aria-hidden="true"><path d="M3 29 C12 29 13 7 20 7 S28 29 33 29" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M11 5 V31" stroke="currentColor" stroke-width="2.4"/><path d="M4 33 H11" stroke="currentColor" stroke-width="2.4"/></svg>`
    },
    navItems: [
      { id: "overview", label: "Vue d'ensemble", shortLabel: "Accueil" },
      { id: "topics", label: "Étudier", shortLabel: "Étudier" },
      { id: "flashcards", label: "Flashcards", shortLabel: "Flashcards", badgeId: "badge-fc", badgeInit: String(flashcards.length) },
      { id: "quiz", label: "QCM", shortLabel: "QCM", badgeId: "badge-qz", badgeInit: String(qcm.length) },
      { id: "formulas", label: "Formules", shortLabel: "Formules", badgeId: "badge-fm", badgeInit: String(totals.formulas) }
    ],
    views: ["overview", "topics", "flashcards", "quiz", "formulas"],
    shareConfig: {
      title: "FRM® Part I · finance-prep",
      text: "Révision gratuite du FRM® Part I en français : synthèses, calculs guidés, formules, flashcards et QCM originaux en anglais.",
      url: FRM_CONFIG.canonicalUrl
    },
    searchSuggestions: FRM_CONFIG.searchSuggestions,
    disclaimerHtml: "FRM® et GARP® sont des marques de Global Association of Risk Professionals. Ce projet pédagogique est indépendant : il n'est ni affilié à GARP, ni sponsorisé ou approuvé par GARP. Les exemples et les données sont fictifs.",
    onViewChange: (viewId, opts) => {
      const syn = viewId === "topics" && typeof opts.syn === "number";
      // On quitte une page de synthèse : l'adresse redevient celle de la section.
      if (!syn && window.location.hash.startsWith("#synthese/")) history.pushState(null, "", window.location.pathname + window.location.search);
      synthesisOpen = syn ? { m: opts.m, s: opts.syn } : null;
      if (syn) {
        active = { m: opts.m, tab: "synthesis" };
        synthesisEngine.renderPage($("#view-topics"), opts.m, opts.syn);
      } else if (viewId === "overview") renderOverview($("#view-overview"));
      else if (viewId === "topics") renderDomain($("#view-topics"), opts);
      else if (viewId === "flashcards") flashcardEngine.render($("#view-flashcards"), opts);
      else if (viewId === "quiz") quizEngine.render($("#view-quiz"), opts);
      else if (viewId === "formulas") formulaEngine.renderGlobalSheet($("#view-formulas"), opts);
    },
    onSearchSelect: hit => {
      if (hit.kind === "formula") shell.setView("formulas", { formulaId: hit.formulaId });
      else if (hit.kind === "synthesis") window.location.hash = hit.hash;
      else if (hit.kind === "calc") openTab(hit.m, "calc", { group: modules[hit.m].calculations[hit.i].group });
      else openTab(hit.m, "map", { i: hit.i, highlightId: hit.nodeId });
    },
    onGlobalKeydown: (e, activeView) => {
      if (activeView === "flashcards") flashcardEngine.handleKeydown(e);
      else if (activeView === "quiz") quizEngine.handleKeydown(e);
    }
  });

  shell.setSearchIndex([
    ...modules.flatMap((mod, m) => mod.syntheses.flatMap((s, i) => {
      const hit = { kind: "synthesis", m, i, hash: synthesisHash(mod, s, i), modName: mod.name, mapTitle: s.title, badge: "Synthèse" };
      return [
        { ...hit, text: s.title, normText: norm(`${s.title} ${s.titleEn} ${s.summary}`), path: ["Synthèses"] },
        ...s.sections.map(x => ({ ...hit, text: x.title, normText: norm(x.title), path: [s.title] }))
      ];
    })),
    ...buildSearchIndexFromModules(modules)
  ]);
  updateChrome();

  // Chaque synthèse a son adresse : lien partageable, boutons Précédent / Suivant du navigateur.
  const openFromHash = () => {
    const t = parseSynthesisHash(window.location.hash, modules);
    if (t) {
      if (!synthesisOpen || synthesisOpen.m !== t.m || synthesisOpen.s !== t.s) shell.setView("topics", { m: t.m, syn: t.s });
      return true;
    }
    if (synthesisOpen) openTab(synthesisOpen.m, "synthesis");
    return false;
  };
  window.addEventListener("hashchange", openFromHash);
  if (!openFromHash()) shell.setView("overview");
}

bootstrap();
