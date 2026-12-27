/* ============================================================
   finance-prep · shared/js/python-engine.js
   Exercices de code à trous, exécutés dans le navigateur : Python
   par défaut, ou SQL, R, C et C++ (champ `language`). Les outils sont
   chargés par runtimes.js au premier clic sur « Exécuter ».
   ============================================================ */

import { $, $$, esc } from "./utils.js";
import { richText } from "./course-engine.js";
import { LANGUAGES } from "./runtimes.js";

const langOf = ex => LANGUAGES[ex.language || "python"];

const intro = list => {
  const langs = [...new Set(list.map(langOf))];
  const tools = langs.filter((l, i) => langs.findIndex(x => x.tool === l.tool) === i);
  const task = "Remplace chaque <code>___</code>, puis exécute : des tests vérifient ta réponse.";
  if (langs.length === 1 && langs[0] === LANGUAGES.python) return `Le code tourne dans ton navigateur grâce à Pyodide. Le premier « Exécuter » télécharge Python (une dizaine de Mo, plus les paquets) ; les suivants sont immédiats. ${task}`;
  return `Le code tourne dans ton navigateur. Le premier « Exécuter » télécharge l'outil du langage : ${tools.map(t => `${langs.filter(l => l.tool === t.tool).map(l => l.label).join(" et ")}, ${t.size}`).join(" ; ")}. Sur téléphone ou en connexion lente, compare plutôt ton code à la sortie attendue. ${task}`;
};

const cell = v => (v === null ? '<span class="fp-muted">NULL</span>' : esc(typeof v === "number" ? String(v).replace(".", ",") : v));

function dataTable(columns, rows, caption) {
  return `<div class="qt-table-wrap" tabindex="0" role="region" aria-label="${esc(caption)}"><table class="qt-table"><caption>${esc(caption)}</caption>
    <thead><tr>${columns.map(c => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(r => `<tr>${r.map(v => `<td${typeof v === "number" ? ' class="is-num"' : ""}>${cell(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

const sourceTables = ex => (ex.tables ? `
          <details class="qt-proof" open><summary>Tables disponibles</summary><div class="qt-tables">${ex.tables.map(t => dataTable(t.columns.map(c => c.split(" ")[0]), t.rows, t.name)).join("")}</div></details>` : "");

const setupLabel = ex => {
  if ((ex.packages || []).length) return `paquets : ${ex.packages.join(", ")}`;
  return ex.language === "sql" ? "SQL, version SQLite" : `${langOf(ex).label} standard`;
};

function showImages(box, images) {
  box.replaceChildren(...(images || []).map((img, i) => {
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    canvas.className = "qt-plot";
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", `Graphique ${i + 1} produit par ton code`);
    canvas.getContext("2d").drawImage(img, 0, 0);
    return canvas;
  }));
}

export function createPythonEngine({ store, onProgressChange }) {
  const drafts = new Map();

  /** `intro: false` : sans le rappel sur les outils à télécharger. */
  function render(containerEl, mod, { intro: withIntro = true } = {}) {
    const list = mod.python || [];
    const state = store.get();
    containerEl.innerHTML = `
      ${withIntro ? `<div class="fp-card fp-card-sm fp-card-tinted fp-xs">${intro(list)}</div>` : ""}
      ${list.map(ex => `
        <article class="fp-card fp-stack-sm" data-ex="${esc(ex.id)}">
          <div class="fp-row-between fp-wrap">
            <h2 class="fp-h3">${esc(ex.title)}</h2>
            ${ex.language ? `<span class="fp-badge fp-badge-primary">${esc(langOf(ex).label)}</span>` : ""}
            ${state.pyDone && state.pyDone[ex.id] ? '<span class="fp-badge fp-badge-success">✓ Réussi</span>' : ""}
          </div>
          <div class="fp-sm qt-rich">${richText(ex.context)}</div>
          <p class="fp-xs"><span class="fp-badge fp-badge-warning">Données simulées</span> ${esc(ex.dataNote)}</p>${sourceTables(ex)}
          <label class="fp-xs" for="py-${esc(ex.id)}" style="font-weight:700">${ex.language === "sql" ? "Ta requête" : "Ton code"} (${esc(setupLabel(ex))})</label>
          <textarea id="py-${esc(ex.id)}" class="qt-code" spellcheck="false" autocapitalize="off" autocomplete="off" rows="${Math.min(28, ex.starter.split("\n").length + 1)}">${esc(drafts.get(ex.id) ?? ex.starter)}</textarea>
          <div class="fp-row fp-wrap" style="gap:8px">
            <button type="button" class="py-run fp-btn fp-btn-primary fp-btn-sm">▶ Exécuter</button>
            <button type="button" class="py-hint fp-btn fp-btn-sm" data-n="0">Indice (0/${ex.hints.length})</button>
            <button type="button" class="py-sol fp-btn fp-btn-sm">Voir la solution</button>
            <button type="button" class="py-reset fp-btn fp-btn-sm fp-btn-subtle">Réinitialiser</button>
          </div>
          <div class="py-hints fp-stack-sm"></div>
          <div class="py-status fp-xs fp-muted" aria-live="polite"></div>
          <div class="py-table"></div>
          <pre class="qt-console" hidden></pre>
          <div class="py-plots"></div>
          ${ex.expected ? `<details class="qt-proof"><summary>Sortie attendue</summary><pre class="qt-console">${esc(ex.expected)}</pre></details>` : ""}
          <details class="py-sol-box qt-proof" hidden><summary>Solution commentée</summary><pre class="qt-console">${esc(ex.solution)}</pre>${ex.explain ? `<div class="fp-sm qt-rich">${richText(ex.explain)}</div>` : ""}</details>
        </article>`).join("")}`;

    $$("article[data-ex]", containerEl).forEach(card => {
      const ex = list.find(e => e.id === card.dataset.ex);
      const ta = $("textarea", card);
      const status = $(".py-status", card);
      const consoleEl = card.querySelector("pre.qt-console");
      const plots = $(".py-plots", card);
      const tableEl = $(".py-table", card);
      ta.addEventListener("input", () => drafts.set(ex.id, ta.value));
      ta.addEventListener("keydown", e => {
        if (e.key === "Tab" && !e.shiftKey) {
          e.preventDefault();
          const s = ta.selectionStart;
          ta.setRangeText("    ", s, ta.selectionEnd, "end");
          drafts.set(ex.id, ta.value);
        }
      });
      $(".py-hint", card).addEventListener("click", e => {
        const btn = e.currentTarget;
        const n = Math.min(ex.hints.length, Number(btn.dataset.n) + 1);
        btn.dataset.n = String(n);
        btn.textContent = `Indice (${n}/${ex.hints.length})`;
        $(".py-hints", card).innerHTML = ex.hints.slice(0, n).map((h, i) => `<div class="fp-card fp-card-sm fp-xs"><strong>Indice ${i + 1} :</strong> ${richText(h).replace(/^<p>|<\/p>$/g, "")}</div>`).join("");
      });
      $(".py-sol", card).addEventListener("click", () => {
        const box = $(".py-sol-box", card);
        box.hidden = false;
        box.open = true;
      });
      $(".py-reset", card).addEventListener("click", () => {
        drafts.delete(ex.id);
        ta.value = ex.starter;
      });
      $(".py-run", card).addEventListener("click", async e => {
        const btn = e.currentTarget;
        if (/(^|[^_])___([^_]|$)/.test(ta.value)) {
          status.textContent = "Il reste au moins un trou ___ à compléter.";
          return;
        }
        btn.disabled = true;
        consoleEl.hidden = false;
        consoleEl.textContent = "";
        plots.replaceChildren();
        tableEl.replaceChildren();
        try {
          const res = await langOf(ex).run(ta.value, ex.tests, ex.packages || [], msg => { status.textContent = msg; }, ex);
          if (res.table) tableEl.innerHTML = dataTable(res.table.columns, res.table.rows, `Résultat : ${res.table.rows.length} ligne${res.table.rows.length > 1 ? "s" : ""}`);
          // Le tableau remplace la sortie en texte ; la console ne garde que l'erreur éventuelle.
          consoleEl.textContent = [res.table ? "" : res.out, res.ok ? "" : res.error].filter(Boolean).join("\n");
          consoleEl.hidden = !consoleEl.textContent;
          showImages(plots, res.images);
          if (res.ok) {
            status.innerHTML = '<strong style="color:var(--success)">✓ Tous les tests passent.</strong>';
            const st = store.get();
            st.pyDone = st.pyDone || {};
            st.pyDone[ex.id] = true;
            store.save();
            if (onProgressChange) onProgressChange();
          } else {
            status.innerHTML = `<strong style="color:var(--error)">✗ ${res.phase === "tests" ? ex.language === "sql" ? "La requête s'exécute, mais un test échoue." : "Le code s'exécute, mais un test échoue." : "Erreur à l'exécution."}</strong> Lis le message ci-dessous, puis demande un indice si besoin.`;
          }
        } catch (err) {
          status.textContent = `Impossible de charger ${langOf(ex).tool} (connexion requise) : ${err.message || err}`;
        } finally {
          btn.disabled = false;
        }
      });
    });
  }

  return { render };
}
