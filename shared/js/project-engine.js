/* ============================================================
   finance-prep · shared/js/project-engine.js
   Projets de synthèse : liste, étapes une par une (cours puis
   exercice), résultats en graphiques, code à télécharger.
   Le code vit dans quant/projets/<dossier>/ : la page, l'archive .zip
   et les exercices lisent les mêmes fichiers.
   ============================================================ */

import { $, $$, esc } from "./utils.js";
import { richText } from "./course-engine.js";
import { mountChart } from "./report-charts.js";
import { makeZip } from "./zip.js";

/* Fichiers que l'exercice peut importer ou inclure, selon son langage. */
const IMPORTABLE = { python: ".py", cpp: ".hpp" };

const TABS = [["steps", "Étapes"], ["results", "Résultats"], ["code", "Code"], ["interview", "Entretien"], ["reading", "Pour aller plus loin"]];

export function createProjectEngine({ entries, projects, store, courseEngine, pythonEngine, trackName, moduleName, onOpenModule }) {
  let current = null; // projet ouvert, ou null pour la liste
  let tab = "steps";
  let step = 0;
  const sources = new Map(); // dossier -> promesse { nom: texte }

  function loadSources(p) {
    if (!sources.has(p.folder)) {
      const all = Promise.all(p.files.map(async f => {
        const res = await fetch(`./${p.folder}/${f}`);
        if (!res.ok) throw new Error(`${f} (HTTP ${res.status})`);
        return [f, await res.text()];
      })).then(Object.fromEntries);
      all.catch(() => sources.delete(p.folder)); // un échec de réseau ne bloque pas l'essai suivant
      sources.set(p.folder, all);
    }
    return sources.get(p.folder);
  }

  const doneParts = p => {
    const st = store.get();
    return p.steps.flatMap(s => [!!(st.stepChecks || {})[s.id], !!(st.pyDone || {})[s.exercise.id]]);
  };
  const progress = p => { const d = doneParts(p); return Math.round((100 * d.filter(Boolean).length) / d.length); };
  const stepDone = (p, i) => doneParts(p).slice(2 * i, 2 * i + 2).every(Boolean);

  function renderList(el) {
    el.innerHTML = `
      <div class="fp-page-head qt-hero"><div>
        <div class="fp-kicker">Un projet par parcours</div>
        <h1 class="fp-h1" style="margin-top:3px">Projets de synthèse</h1>
        <p class="fp-sub">Assemble ce que tu as appris dans un projet complet : le code, ses tests, un rapport, et de quoi le défendre en entretien.</p>
      </div></div>
      <ol class="fp-grid fp-grid-3 qt-mod-grid" style="list-style:none;padding:0;margin:0">
        ${entries.map(e => {
          const p = projects.find(x => x.id === e.id);
          return `
          <li class="fp-card fp-card-sm qt-mod-card ${p ? "" : "is-soon"}">
            <div class="fp-row-between"><span class="fp-mono fp-xs qt-mod-num">P${e.number}</span><span class="fp-badge fp-badge-muted">${esc(trackName(e.track))}</span></div>
            <h2 class="fp-h3">${esc(e.name)}</h2>
            <p class="fp-xs fp-muted">${esc(e.summary)}</p>
            <div class="fp-row-between fp-xs" style="padding-top:8px;border-top:1px solid var(--border);margin-top:auto">
              ${p ? `<span class="tabular-nums fp-muted">${progress(p)} % fait</span><button type="button" class="pj-open fp-btn fp-btn-sm fp-btn-primary" data-id="${esc(p.id)}">Ouvrir →</button>` : `<span class="fp-badge fp-badge-muted">À venir</span>`}
            </div>
          </li>`;
        }).join("")}
      </ol>`;
    $$(".pj-open", el).forEach(b => b.addEventListener("click", () => render(el, { id: b.dataset.id, tab: "steps", step: 0 })));
  }

  const moduleButtons = ids => ids.map(id => `<button type="button" class="pj-mod fp-btn fp-btn-sm" data-id="${esc(id)}">${esc(moduleName(id))}</button>`).join("");
  const bindModules = el => $$(".pj-mod", el).forEach(b => b.addEventListener("click", () => onOpenModule(b.dataset.id)));

  function failure(panel, err, retry) {
    panel.innerHTML = `<div class="fp-card fp-stack-sm"><p class="fp-sm">Fichiers du projet illisibles : ${esc(err.message)}.</p><div><button type="button" class="fp-btn fp-btn-sm">Réessayer</button></div></div>`;
    $("button", panel).addEventListener("click", retry);
  }

  /** Affiche un contenu qui a besoin des fichiers, sauf si l'utilisateur est déjà parti ailleurs. */
  async function withSources(p, panel, draw) {
    try {
      const files = await loadSources(p);
      if (panel.isConnected) await draw(files);
    } catch (err) {
      if (panel.isConnected) failure(panel, err, () => { panel.innerHTML = ""; withSources(p, panel, draw); });
    }
  }

  function renderSteps(el, panel, p) {
    const s = p.steps[step];
    panel.innerHTML = `
      ${step === 0 ? `<div class="fp-card fp-stack-sm qt-why"><div class="fp-kicker">Pourquoi c'est utile</div><h2 class="fp-h3">${esc(p.why.question)}</h2><div class="fp-sm qt-rich">${richText(p.why.text)}</div></div>` : ""}
      <nav class="pj-steps" aria-label="Étapes du projet"><ol>${p.steps.map((x, i) => `<li><button type="button" class="pj-step" data-i="${i}" ${i === step ? 'aria-current="step"' : ""}><span class="pj-num" aria-hidden="true">${stepDone(p, i) ? "✓" : i + 1}</span><span>${esc(x.title.split(" : ")[0])}</span>${stepDone(p, i) ? '<span class="sr-only"> (terminée)</span>' : ""}</button></li>`).join("")}</ol></nav>
      <div class="pj-course"></div>
      <div class="fp-row fp-wrap fp-xs" style="gap:6px"><strong>À revoir :</strong> ${moduleButtons(s.modules)}</div>
      <h2 class="fp-h3">À toi de coder</h2>
      <p class="fp-sm">Cette fonction vient du fichier <code class="qt-inline">${esc(s.exercise.module)}</code> du projet.</p>
      <div class="pj-exercise fp-stack"></div>
      <div class="fp-row-between fp-wrap" style="gap:8px">
        ${step ? `<button type="button" class="pj-go fp-btn" data-i="${step - 1}">← Étape précédente</button>` : "<span></span>"}
        ${step < p.steps.length - 1 ? `<button type="button" class="pj-go fp-btn fp-btn-primary" data-i="${step + 1}">Étape suivante →</button>` : `<button type="button" class="pj-results fp-btn fp-btn-primary">Voir les résultats →</button>`}
      </div>`;
    courseEngine.renderStep($(".pj-course", panel), p.steps, step);
    const box = $(".pj-exercise", panel);
    withSources(p, box, files => {
      const sources = Object.fromEntries(Object.entries(files).filter(([f]) => f.endsWith(IMPORTABLE[s.exercise.language || "python"])));
      pythonEngine.render(box, { python: [{ ...s.exercise, sources }] }, { intro: step === 0 });
    });
    $$(".pj-step, .pj-go", panel).forEach(b => b.addEventListener("click", () => {
      render(el, { step: Number(b.dataset.i) });
      window.scrollTo({ top: 0, behavior: "instant" });
      $('.pj-step[aria-current="step"]', el).focus({ preventScroll: true });
    }));
    const last = $(".pj-results", panel);
    if (last) last.addEventListener("click", () => { render(el, { tab: "results" }); window.scrollTo({ top: 0, behavior: "instant" }); });
    bindModules(panel);
  }

  function renderResults(panel, p) {
    withSources(p, panel, async files => {
      const { rapport } = await import(new URL(`./${p.folder}/graphiques.js`, document.baseURI).href);
      if (!panel.isConnected) return;
      const r = rapport(JSON.parse(files["resultats.json"]));
      panel.innerHTML = `
        <p class="fp-sm"><span class="fp-badge fp-badge-warning">Données simulées</span> Ces chiffres montrent une méthode. Ils ne disent rien d'un vrai marché.</p>
        <dl class="pj-tiles">${r.tiles.map(t => `<div class="fp-card fp-card-sm"><dt class="fp-xs">${esc(t.label)}</dt><dd><span class="pj-value">${esc(t.value)}</span><span class="fp-xs fp-muted">${esc(t.sub)}</span></dd></div>`).join("")}</dl>
        <div class="pj-charts">${r.charts.map(() => "<div></div>").join("")}</div>`;
      $$(".pj-charts > div", panel).forEach((d, i) => mountChart(d, r.charts[i]));
    });
  }

  function renderCode(panel, p) {
    withSources(p, panel, files => {
      const dir = p.folder.split("/").pop();
      const names = Object.keys(files);
      panel.innerHTML = `
        <div class="fp-card fp-stack-sm">
          <h2 class="fp-h3">Lance le projet chez toi</h2>
          <p class="fp-sm">Télécharge le dossier, décompresse-le, puis ouvre un terminal dedans.</p>
          <pre class="qt-snippet" tabindex="0"><code>${esc(p.run.commands)}</code></pre>
          <div class="fp-sm qt-rich">${richText(p.run.note)}</div>
          <div><button type="button" class="pj-zip fp-btn fp-btn-primary">Télécharger le code (.zip)</button></div>
        </div>
        ${names.filter(f => !f.endsWith(".json")).map(f => `<details class="qt-proof"><summary>${esc(f)}</summary><pre class="qt-snippet" tabindex="0"><code>${esc(files[f])}</code></pre></details>`).join("")}`;
      $(".pj-zip", panel).addEventListener("click", () => {
        const url = URL.createObjectURL(makeZip(Object.fromEntries(names.map(f => [`${dir}/${f}`, files[f]]))));
        const a = Object.assign(document.createElement("a"), { href: url, download: `${dir}.zip` });
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
    });
  }

  /** `opts` : { list } revient à la liste ; { id, tab, step } ouvre un projet. Sans option, garde la position. */
  function render(el, opts = {}) {
    if (opts.list) current = null;
    if (opts.id) current = projects.find(p => p.id === opts.id) || null;
    if (opts.tab) tab = opts.tab;
    if (typeof opts.step === "number") { step = opts.step; tab = "steps"; }
    if (!current) return renderList(el);
    const p = current;
    el.innerHTML = `
      <div class="fp-page-head"><div class="fp-stack-sm">
        <div><button type="button" class="pj-back fp-btn fp-btn-sm">← Tous les projets</button></div>
        <div class="fp-row fp-wrap" style="gap:8px"><span class="fp-badge fp-badge-accent">${esc(p.level)}</span><span class="fp-badge fp-badge-muted">Durée : ${esc(p.duration)}</span><span class="fp-badge fp-badge-muted">${esc(trackName(p.track))}</span></div>
        <h1 class="fp-h1">${esc(p.shortCode)} · ${esc(p.name)}</h1>
        <p class="fp-sub"><strong>Objectif :</strong> ${esc(p.objective)}</p>
      </div></div>
      <div class="fp-tabs qt-tabs" role="tablist" aria-label="Sections du projet">
        ${TABS.map(([id, label]) => `<button type="button" role="tab" id="pj-tab-${id}" aria-controls="pj-panel" aria-selected="${id === tab}" tabindex="${id === tab ? 0 : -1}" class="pj-tab fp-tab ${id === tab ? "is-active" : ""}" data-tab="${id}">${esc(label)}</button>`).join("")}
      </div>
      <div id="pj-panel" role="tabpanel" aria-labelledby="pj-tab-${tab}" class="fp-stack" tabindex="0"></div>`;
    $(".pj-back", el).addEventListener("click", () => render(el, { list: true }));
    const tabs = $$(".pj-tab", el);
    tabs.forEach((b, i) => {
      b.addEventListener("click", () => render(el, { tab: b.dataset.tab }));
      b.addEventListener("keydown", e => {
        const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!move) return;
        e.preventDefault();
        render(el, { tab: tabs[(i + move + tabs.length) % tabs.length].dataset.tab });
        $(`#pj-tab-${tab}`, el).focus();
      });
    });
    const panel = $("#pj-panel", el);
    if (tab === "steps") renderSteps(el, panel, p);
    else if (tab === "results") renderResults(panel, p);
    else if (tab === "code") renderCode(panel, p);
    else if (tab === "interview") courseEngine.renderInterview(panel, p);
    else courseEngine.renderReading(panel, p);
  }

  return { render };
}
