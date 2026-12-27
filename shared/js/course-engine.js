/* ============================================================
   finance-prep · shared/js/course-engine.js
   Cours par étapes (intuition, exemple chiffré, énoncé, preuve
   dépliable, limites, question de vérification), question
   d'entretien et « Pour aller plus loin ».
   Texte riche : $…$ (maths en ligne), $$…$$ (maths centrées),
   **gras**, `code`, bloc de code entre deux lignes ```, paragraphes
   séparés par une ligne vide ; un paragraphe de lignes « - » est
   une liste.
   ============================================================ */

import { $$, esc, shuffle } from "./utils.js";
import { renderLatexToHtml } from "./formula-engine.js";

function inlineMarkup(escapedText) {
  return escapedText
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^\w*])\*([^*\s][^*]*?)\*(?=[^\w*]|$)/g, "$1<em>$2</em>");
}

/** Convertit un texte riche (avec $…$, $$…$$ et du code) en HTML sûr. */
export function richText(src) {
  // Les blocs de code sont isolés d'abord : ils peuvent contenir des lignes vides, des $ et des *.
  return String(src ?? "")
    .split(/^```[a-z+]*\n([\s\S]*?)\n```$/m)
    .map((part, i) => (i % 2 ? `<pre class="qt-snippet"><code>${esc(part)}</code></pre>` : part.trim() ? richProse(part.trim()) : ""))
    .join("");
}

function richProse(src) {
  const re = /`([^`\n]+)`|\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  const textPart = t => inlineMarkup(esc(t)).replace(/\n/g, "<br>");
  return src
    .split(/\n{2,}/)
    .map(para => {
      // Un paragraphe dont chaque ligne commence par « - » est une liste.
      const lines = para.split("\n");
      if (lines.every(l => l.startsWith("- "))) return `<ul>${lines.map(l => `<li>${richProse(l.slice(2)).replace(/^<p>|<\/p>$/g, "")}</li>`).join("")}</ul>`;
      const out = [];
      let last = 0;
      let onlyBlock = true;
      let m;
      re.lastIndex = 0;
      while ((m = re.exec(para)) !== null) {
        const before = para.slice(last, m.index);
        if (before.trim()) onlyBlock = false;
        out.push(textPart(before));
        if (m[1] !== undefined) { onlyBlock = false; out.push(`<code class="qt-inline">${esc(m[1])}</code>`); }
        else if (m[2] !== undefined) out.push(`<div class="qt-math-block">${renderLatexToHtml(m[2], true)}</div>`);
        else { onlyBlock = false; out.push(renderLatexToHtml(m[3], false)); }
        last = re.lastIndex;
      }
      const tail = para.slice(last);
      if (tail.trim()) onlyBlock = false;
      out.push(textPart(tail));
      const html = out.join("");
      return onlyBlock && out.length > 1 ? html : `<p>${html}</p>`;
    })
    .join("");
}

function renderCheck(step, state) {
  const c = step.check;
  if (!c) return "";
  const done = state.stepChecks && state.stepChecks[step.id];
  return `
    <div class="qt-check fp-card fp-card-sm fp-stack-sm" data-step="${esc(step.id)}">
      <div class="fp-xs" style="font-weight:700;color:var(--accent-2)">Vérifie ta compréhension ${done ? '<span class="fp-badge fp-badge-success">✓ réussi</span>' : ""}</div>
      <div class="fp-sm qt-rich">${richText(c.q)}</div>
      <div class="fp-stack-sm" role="group" aria-label="Propositions">
        ${shuffle(c.o.map((opt, i) => ({ opt, i }))).map(({ opt, i }) => `<button type="button" class="qt-check-opt fp-btn fp-btn-block" style="justify-content:flex-start;text-align:left" data-i="${i}">${richText(opt).replace(/^<p>|<\/p>$/g, "")}</button>`).join("")}
      </div>
      <div class="qt-check-fb fp-xs" aria-live="polite"></div>
    </div>`;
}

/** Une étape du cours : intuition, exemple, énoncé, preuve, limites, question. */
function stepArticle(s, i, n, state) {
  return `
    <article class="fp-card fp-stack-sm qt-step" id="step-${esc(s.id)}">
      <div class="fp-row fp-wrap" style="gap:8px">
        <span class="fp-badge fp-badge-primary">Étape ${i + 1}/${n}</span>
      </div>
      <h2 class="fp-h3">${esc(s.title)}</h2>
      <section class="qt-block"><h3 class="qt-block-title">Intuition</h3><div class="fp-sm qt-rich">${richText(s.intuition)}</div></section>
      ${s.example ? `<section class="qt-block qt-block-example"><h3 class="qt-block-title">Exemple chiffré</h3><div class="fp-sm qt-rich">${richText(s.example)}</div></section>` : ""}
      <section class="qt-block qt-block-statement"><h3 class="qt-block-title">Énoncé</h3><div class="fp-sm qt-rich">${richText(s.statement)}</div>
        ${s.assumptions && s.assumptions.length ? `<div class="fp-xs" style="font-weight:700;margin-top:8px">Hypothèses</div><ul class="fp-sm qt-rich">${s.assumptions.map(h => `<li>${richText(h).replace(/^<p>|<\/p>$/g, "")}</li>`).join("")}</ul>` : ""}
      </section>
      ${s.proof ? `<details class="qt-proof"><summary>Démonstration</summary><div class="fp-sm qt-rich">${richText(s.proof)}</div></details>` : ""}
      ${s.limits ? `<section class="qt-block qt-block-limits"><h3 class="qt-block-title">Limites</h3><div class="fp-sm qt-rich">${richText(s.limits)}</div></section>` : ""}
      ${renderCheck(s, state)}
    </article>`;
}

export function createCourseEngine({ store, onProgressChange }) {
  function renderCourse(containerEl, mod) {
    const state = store.get();
    const steps = mod.steps || [];
    containerEl.innerHTML = `
      <div class="fp-stack">
        <div class="fp-card fp-stack-sm qt-why">
          <div class="fp-kicker">Pourquoi c'est utile</div>
          <h2 class="fp-h3">${esc(mod.why.question)}</h2>
          <div class="fp-sm qt-rich">${richText(mod.why.text)}</div>
        </div>
        ${mod.cfaLink ? `<div class="fp-card fp-card-sm fp-card-tinted fp-xs">${richText(mod.cfaLink.text)} <a href="${esc(mod.cfaLink.href)}">${esc(mod.cfaLink.label)} →</a></div>` : ""}
        <nav class="fp-card fp-card-sm" aria-label="Étapes du cours">
          <ol class="qt-toc fp-xs">${steps.map((s, i) => `<li><a href="#step-${esc(s.id)}">${i + 1}. ${esc(s.title)}</a>${state.stepChecks && state.stepChecks[s.id] ? " ✓" : ""}</li>`).join("")}</ol>
        </nav>
        ${steps.map((s, i) => stepArticle(s, i, steps.length, state)).join("")}
      </div>`;

    bindChecks(containerEl, steps);
  }

  /** Une seule étape, pour les pages qui les montrent une par une (projets). */
  function renderStep(containerEl, steps, i) {
    containerEl.innerHTML = stepArticle(steps[i], i, steps.length, store.get());
    bindChecks(containerEl, steps);
  }

  function bindChecks(containerEl, steps) {
    $$(".qt-check", containerEl).forEach(box => {
      const step = steps.find(s => s.id === box.dataset.step);
      const c = step.check;
      const fb = box.querySelector(".qt-check-fb");
      box.querySelectorAll(".qt-check-opt").forEach(btn => btn.addEventListener("click", () => {
        const i = Number(btn.dataset.i);
        const ok = i === c.a;
        box.querySelectorAll(".qt-check-opt").forEach(b => b.classList.remove("is-right", "is-wrong"));
        btn.classList.add(ok ? "is-right" : "is-wrong");
        const why = !ok && c.oe && c.oe[i] ? `<div><strong>Pourquoi c'est faux :</strong> ${richText(c.oe[i]).replace(/^<p>|<\/p>$/g, "")}</div>` : "";
        fb.innerHTML = `<div class="fp-card fp-card-sm ${ok ? "surf-success" : "surf-error"} fp-stack-sm">
          <strong style="color:${ok ? "var(--success)" : "var(--error)"}">${ok ? "✓ Exact" : "✗ Pas tout à fait"}</strong>${why}
          <div class="qt-rich">${richText(c.e)}</div></div>`;
        if (ok) {
          const st = store.get();
          st.stepChecks = st.stepChecks || {};
          st.stepChecks[step.id] = true;
          store.save();
          if (onProgressChange) onProgressChange();
        }
      }));
    });
  }

  function renderInterview(containerEl, mod) {
    const list = mod.interview || [];
    containerEl.innerHTML = `<div class="fp-stack">${list.map((iq, n) => `
      <article class="fp-card fp-stack-sm">
        <span class="fp-badge fp-badge-accent">Question d'entretien ${n + 1}</span>
        <h3 class="fp-h3">${esc(iq.question)}</h3>
        <p class="fp-xs fp-muted">Prépare ta réponse à voix haute (2 minutes), puis compare.</p>
        <details class="qt-proof"><summary>Éléments attendus</summary><ul class="fp-sm qt-rich">${iq.expected.map(x => `<li>${richText(x).replace(/^<p>|<\/p>$/g, "")}</li>`).join("")}</ul></details>
        <details class="qt-proof"><summary>Relances possibles du recruteur</summary><ul class="fp-sm qt-rich">${iq.followups.map(x => `<li>${richText(x).replace(/^<p>|<\/p>$/g, "")}</li>`).join("")}</ul></details>
      </article>`).join("")}</div>`;
  }

  function renderReading(containerEl, mod) {
    const list = mod.furtherReading || [];
    containerEl.innerHTML = `
      <div class="fp-card fp-stack-sm">
        <h2 class="fp-h3">Pour aller plus loin</h2>
        ${mod.sourcesNote ? `<p class="fp-xs fp-muted">${esc(mod.sourcesNote)}</p>` : ""}
        <ul class="fp-sm qt-reading">${list.map(r => `
          <li><strong>${esc(r.author)}</strong>, <em>${esc(r.title)}</em>${r.edition ? `, ${esc(r.edition)}` : ""}${r.chapter ? ` · ${esc(r.chapter)}` : ""}${r.note ? `<div class="fp-xs fp-muted">${esc(r.note)}</div>` : ""}</li>`).join("")}</ul>
      </div>`;
  }

  return { renderCourse, renderStep, renderInterview, renderReading };
}
