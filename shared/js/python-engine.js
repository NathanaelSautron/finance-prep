/* ============================================================
   finance-prep · shared/js/python-engine.js
   Exercices Python à trous exécutés dans le navigateur (Pyodide).
   Pyodide (≈ 10 Mo, plus les paquets) n'est téléchargé qu'au premier
   clic sur « Exécuter ». Aucun serveur, aucune donnée envoyée.
   ============================================================ */

import { $, $$, esc } from "./utils.js";
import { richText } from "./course-engine.js";

export const PYODIDE_VERSION = "314.0.8";
const PYODIDE_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

let pyodidePromise = null;
function loadPyodideOnce(onStatus) {
  if (!pyodidePromise) {
    onStatus("Téléchargement de Python (Pyodide) : première exécution seulement…");
    pyodidePromise = import(`${PYODIDE_BASE}pyodide.mjs`)
      .then(mod => mod.loadPyodide({ indexURL: PYODIDE_BASE }))
      .catch(err => { pyodidePromise = null; throw err; });
  }
  return pyodidePromise;
}

async function runPython(code, tests, packages, onStatus) {
  const py = await loadPyodideOnce(onStatus);
  if (packages && packages.length) {
    onStatus(`Chargement des paquets : ${packages.join(", ")}…`);
    await py.loadPackage(packages);
  }
  let out = "";
  py.setStdout({ batched: s => { out += s + "\n"; } });
  py.setStderr({ batched: s => { out += s + "\n"; } });
  onStatus("Exécution…");
  // Espace de noms neuf à chaque exécution : pas d'état caché entre deux essais.
  const ns = py.globals.get("dict")();
  try {
    await py.runPythonAsync(code, { globals: ns });
  } catch (err) {
    ns.destroy();
    return { out, ok: false, error: String(err.message || err).split("\n").slice(-4).join("\n"), phase: "code" };
  }
  try {
    await py.runPythonAsync(tests, { globals: ns });
    return { out, ok: true };
  } catch (err) {
    return { out, ok: false, error: String(err.message || err).split("\n").slice(-3).join("\n"), phase: "tests" };
  } finally {
    ns.destroy();
  }
}

export function createPythonEngine({ store, onProgressChange }) {
  const drafts = new Map();

  function render(containerEl, mod) {
    const list = mod.python || [];
    const state = store.get();
    containerEl.innerHTML = `
      <div class="fp-card fp-card-sm fp-card-tinted fp-xs">Le code tourne dans ton navigateur grâce à Pyodide. Le premier « Exécuter » télécharge Python (une dizaine de Mo, plus les paquets) ; les suivants sont immédiats. Remplace chaque <code>___</code>, puis exécute : des tests vérifient ta réponse.</div>
      ${list.map(ex => `
        <article class="fp-card fp-stack-sm" data-ex="${esc(ex.id)}">
          <div class="fp-row-between fp-wrap">
            <h2 class="fp-h3">${esc(ex.title)}</h2>
            ${state.pyDone && state.pyDone[ex.id] ? '<span class="fp-badge fp-badge-success">✓ Réussi</span>' : ""}
          </div>
          <div class="fp-sm qt-rich">${richText(ex.context)}</div>
          <p class="fp-xs"><span class="fp-badge fp-badge-warning">Données simulées</span> ${esc(ex.dataNote)}</p>
          <label class="fp-xs" for="py-${esc(ex.id)}" style="font-weight:700">Ton code (${(ex.packages || []).length ? `paquets : ${esc(ex.packages.join(", "))}` : "Python standard"})</label>
          <textarea id="py-${esc(ex.id)}" class="qt-code" spellcheck="false" autocapitalize="off" autocomplete="off" rows="${Math.min(28, ex.starter.split("\n").length + 1)}">${esc(drafts.get(ex.id) ?? ex.starter)}</textarea>
          <div class="fp-row fp-wrap" style="gap:8px">
            <button type="button" class="py-run fp-btn fp-btn-primary fp-btn-sm">▶ Exécuter</button>
            <button type="button" class="py-hint fp-btn fp-btn-sm" data-n="0">Indice (0/${ex.hints.length})</button>
            <button type="button" class="py-sol fp-btn fp-btn-sm">Voir la solution</button>
            <button type="button" class="py-reset fp-btn fp-btn-sm fp-btn-subtle">Réinitialiser</button>
          </div>
          <div class="py-hints fp-stack-sm"></div>
          <div class="py-status fp-xs fp-muted" aria-live="polite"></div>
          <pre class="qt-console" hidden></pre>
          <details class="py-sol-box qt-proof" hidden><summary>Solution commentée</summary><pre class="qt-console">${esc(ex.solution)}</pre>${ex.explain ? `<div class="fp-sm qt-rich">${richText(ex.explain)}</div>` : ""}</details>
        </article>`).join("")}`;

    $$("article[data-ex]", containerEl).forEach(card => {
      const ex = list.find(e => e.id === card.dataset.ex);
      const ta = $("textarea", card);
      const status = $(".py-status", card);
      const consoleEl = card.querySelector("pre.qt-console");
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
        try {
          const res = await runPython(ta.value, ex.tests, ex.packages || [], msg => { status.textContent = msg; });
          consoleEl.textContent = res.out + (res.ok ? "" : `\n${res.error}`);
          if (res.ok) {
            status.innerHTML = '<strong style="color:var(--success)">✓ Tous les tests passent.</strong>';
            const st = store.get();
            st.pyDone = st.pyDone || {};
            st.pyDone[ex.id] = true;
            store.save();
            if (onProgressChange) onProgressChange();
          } else {
            status.innerHTML = `<strong style="color:var(--error)">✗ ${res.phase === "tests" ? "Le code s'exécute, mais un test échoue." : "Erreur à l'exécution."}</strong> Lis le message ci-dessous, puis demande un indice si besoin.`;
          }
        } catch (err) {
          status.textContent = `Impossible de charger Pyodide (connexion requise) : ${err.message || err}`;
        } finally {
          btn.disabled = false;
        }
      });
    });
  }

  return { render };
}
