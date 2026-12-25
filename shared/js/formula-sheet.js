/* ============================================================
   finance-prep · shared/js/formula-sheet.js
   Formulaire CFA : filtres par topic et par chapitre, recherche,
   fiches repliables et version compacte à imprimer.
   Même interface que formula-engine.js (AMF et Quant le gardent).
   ============================================================ */

import { $, $$, esc, norm, highlightFigures } from "./utils.js";
import { renderLatexToHtml } from "./formula-engine.js";

const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;
const codeOf = mod => mod.shortCode || `M${mod.number}`;

// Une formule composée (« … \\qquad … ») occupe une ligne par partie : elle tient sur téléphone et à l'impression.
const splitTex = tex => String(tex).split(/\s*(?:;\s*)?\\qquad(?:\s*;)?(?:\s*\\qquad)*\s*/).filter(Boolean);
const eqHtml = tex => `<div class="fs-eq">${splitTex(tex).map(t => renderLatexToHtml(t, true)).join("")}</div>`;

// Réduit (jusqu'à 72 %) les formules plus larges que leur fiche ; au-delà, elles défilent.
function fitEquations(root) {
  const boxes = $$(".fs-eq", root);
  boxes.forEach(b => { b.style.fontSize = ""; });
  const ratios = boxes.map(b => (b.clientWidth ? b.clientWidth / b.scrollWidth : 1));
  boxes.forEach((b, i) => { if (ratios[i] < 0.995) b.style.fontSize = `${Math.max(0.72, ratios[i] * 0.98)}em`; });
}

export function createFormulaSheet({ modules, platformTitle, onLaunchLinkedQuiz }) {
  // Une seule fois : chaque fiche avec son topic, son chapitre et son texte de recherche.
  // Un chapitre est une synthèse ou, tant qu'elle n'est pas écrite, un titre de `formulaChapters`.
  const chapterLists = modules.map(mod => {
    const list = (mod.syntheses || []).filter(s => s.id).map(s => ({ id: s.id, title: s.title, synthesis: true }));
    (mod.formulaChapters || []).forEach(c => { if (!list.some(x => x.id === c.id)) list.push(c); });
    return list;
  });
  const entries = modules.flatMap((mod, m) => (mod.formulas || []).map(fm => {
    const chapter = chapterLists[m].find(c => c.id === fm.group) || null;
    return {
      fm, mod, m, chapter,
      text: norm([
        fm.name, fm.tag, fm.summary, mod.name, chapter && chapter.title,
        ...(fm.vars || []).map(v => v.desc),
        ...(fm.variants || []).map(v => v.label)
      ].filter(Boolean).join(" "))
    };
  }));
  const byId = new Map(entries.map(e => [e.fm.id, e]));
  const topics = modules.map((mod, m) => ({ mod, m, count: entries.filter(e => e.m === m).length })).filter(t => t.count);
  const chaptersOf = m => chapterLists[m]
    .map(c => ({ ...c, count: entries.filter(e => e.chapter === c).length }))
    .filter(c => c.count);

  const ui = { topic: "all", chapter: "", query: "" };

  const select = topic => entries.filter(e => {
    if (topic !== "all" && e.m !== topic) return false;
    if (topic !== "all" && ui.chapter && e.fm.group !== ui.chapter) return false;
    return norm(ui.query).split(/\s+/).filter(Boolean).every(w => e.text.includes(w));
  });

  /* ---------- Fiche ---------- */
  function detailsHtml(fm) {
    const block = (title, body) => `<div class="fs-block"><div class="fs-label">${title}</div>${body}</div>`;
    const ex = fm.example;
    return [
      ex ? block("Exemple chiffré", `
        <div>${highlightFigures(ex.given)}</div>
        ${ex.calcLatex ? splitTex(ex.calcLatex).map(t => `<div class="fs-scroll">${renderLatexToHtml(t, false)}</div>`).join("") : ""}
        <div class="fs-result">Résultat : ${highlightFigures(ex.result)}</div>`) : "",
      (fm.assumptions || []).length ? block("Conditions d'usage", `<ul>${fm.assumptions.map(h => `<li>${highlightFigures(h)}</li>`).join("")}</ul>`) : "",
      fm.pitfall ? `<div class="fs-block is-pitfall"><div class="fs-label">Erreur fréquente</div><div>${highlightFigures(fm.pitfall)}</div></div>` : ""
    ].join("");
  }

  function detailsLabel(fm) {
    const parts = [fm.example && "exemple", (fm.assumptions || []).length && "conditions", fm.pitfall && "piège"].filter(Boolean);
    const s = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} et ${parts[parts.length - 1]}` : parts[0] || "";
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function cardHtml({ fm }, level) {
    const label = detailsLabel(fm);
    const quiz = (fm.qcmIds || []).length;
    return `
      <article class="fp-card fs-card" id="fm-${esc(fm.id)}">
        <h${level} class="fs-name">${esc(fm.name)}</h${level}>
        ${fm.summary ? `<p class="fs-summary">${esc(fm.summary)}</p>` : ""}
        ${eqHtml(fm.latex)}
        ${(fm.variants || []).map(v => `
          <div class="fs-variant">
            <div class="fs-variant-label">${esc(v.label)}</div>
            ${eqHtml(v.latex)}
          </div>`).join("")}
        ${(fm.vars || []).length ? `<dl class="fs-vars">${fm.vars.map(v => `<div><dt>${renderLatexToHtml(v.sym, false)}</dt><dd>${esc(v.desc)}</dd></div>`).join("")}</dl>` : ""}
        ${label ? `<details class="fs-more no-print" data-fmid="${esc(fm.id)}"><summary>${label}</summary><div class="fs-more-body"></div></details>` : ""}
        ${quiz ? `<div class="no-print"><button type="button" class="fs-quiz fp-btn fp-btn-sm" data-fmid="${esc(fm.id)}">${plural(quiz, "QCM associé")}</button></div>` : ""}
      </article>`;
  }

  /* ---------- Liste, regroupée par topic puis par chapitre ---------- */
  function listHtml(list, { showTopic }) {
    if (!list.length) {
      return `
        <div class="fp-card fs-empty">
          <div class="fp-h3">Aucune formule trouvée</div>
          <p class="fp-sub">Essaie un autre mot, en français ou en anglais, ou élargis le filtre.</p>
          <button type="button" class="fs-reset fp-btn">Effacer la recherche et le chapitre</button>
        </div>`;
    }
    const head = showTopic ? 3 : 2;
    let html = "";
    let topic = null;
    let chapter;
    let open = false;
    list.forEach(e => {
      if (e.m !== topic || e.chapter !== chapter) {
        if (open) html += "</div>";
        if (e.m !== topic && showTopic) html += `<h2 class="fs-topic">${esc(codeOf(e.mod))} · ${esc(e.mod.name)}</h2>`;
        if (e.chapter) {
          html += `<div class="fs-chapter"><h${head}>${esc(e.chapter.title)}</h${head}>${e.chapter.synthesis ? `<a class="no-print" href="#synthese/${esc(e.mod.id)}/${esc(e.chapter.id)}">Lire la synthèse</a>` : ""}</div>`;
        }
        html += `<div class="fs-grid">`;
        open = true;
        topic = e.m;
        chapter = e.chapter;
      }
      html += cardHtml(e, e.chapter ? head + 1 : head);
    });
    return `${html}</div>`;
  }

  function paint(root, topic) {
    const list = select(topic);
    const shownTopics = new Set(list.map(e => e.m)).size;
    $(".fs-count", root).textContent = plural(list.length, "formule");
    const chap = topic !== "all" && chaptersOf(topic).find(c => c.id === ui.chapter);
    $(".fs-print-title", root).textContent = topic === "all"
      ? `Formulaire · ${platformTitle}`
      : `Formulaire · ${codeOf(modules[topic])} ${modules[topic].name}${chap ? ` · ${chap.title}` : ""}`;
    const box = $(".fs-list", root);
    box.innerHTML = listHtml(list, { showTopic: topic === "all" && shownTopics > 0 });
    fitEquations(box);
    // Le détail n'est calculé qu'à l'ouverture : la page reste rapide avec des centaines de fiches.
    $$(".fs-more", box).forEach(d => d.addEventListener("toggle", () => {
      const body = $(".fs-more-body", d);
      if (d.open && !body.innerHTML) body.innerHTML = detailsHtml(byId.get(d.dataset.fmid).fm);
    }));
    $$(".fs-quiz", box).forEach(b => b.addEventListener("click", () => {
      const { fm } = byId.get(b.dataset.fmid);
      if (onLaunchLinkedQuiz) onLaunchLinkedQuiz(fm.qcmIds, `QCM · ${fm.name}`);
    }));
    const reset = $(".fs-reset", box);
    if (reset) reset.addEventListener("click", () => {
      ui.query = "";
      ui.chapter = "";
      $(".fs-search", root).value = "";
      const sel = $(".fs-chapter-sel", root);
      if (sel) sel.value = "";
      paint(root, topic);
      $(".fs-search", root).focus();
    });
  }

  /* ---------- Barre de filtres ---------- */
  function mount(root, { topic, fixed }) {
    const chapters = topic === "all" ? [] : chaptersOf(topic);
    if (!chapters.some(c => c.id === ui.chapter)) ui.chapter = "";
    root.innerHTML = `
      <div class="fs-print-title"></div>
      <div class="fs-bar no-print">
        ${fixed ? "" : `
          <select class="fs-topic-sel fp-select" aria-label="Topic">
            <option value="all">Tous les topics (${entries.length})</option>
            ${topics.map(t => `<option value="${t.m}" ${t.m === topic ? "selected" : ""}>${esc(codeOf(t.mod))} · ${esc(t.mod.name)} (${t.count})</option>`).join("")}
          </select>`}
        ${chapters.length > 1 ? `
          <select class="fs-chapter-sel fp-select" aria-label="Chapitre">
            <option value="">Tous les chapitres</option>
            ${chapters.map(c => `<option value="${esc(c.id)}" ${c.id === ui.chapter ? "selected" : ""}>${esc(c.title)} (${c.count})</option>`).join("")}
          </select>` : ""}
        <input type="search" class="fs-search fp-input" placeholder="Chercher une formule" aria-label="Chercher une formule" value="${esc(ui.query)}" autocomplete="off" />
        <span class="fs-count fp-xs fp-muted tabular-nums" role="status"></span>
        <button type="button" class="fs-print fp-btn fp-btn-sm">Imprimer</button>
      </div>
      <div class="fs-list"></div>`;

    const topicSel = $(".fs-topic-sel", root);
    if (topicSel) topicSel.addEventListener("change", () => {
      ui.topic = topicSel.value === "all" ? "all" : Number(topicSel.value);
      ui.chapter = "";
      mount(root, { topic: ui.topic, fixed });
      $(".fs-topic-sel", root).focus();
    });
    const chapterSel = $(".fs-chapter-sel", root);
    if (chapterSel) chapterSel.addEventListener("change", () => { ui.chapter = chapterSel.value; paint(root, topic); });
    let timer;
    const search = $(".fs-search", root);
    search.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => { ui.query = search.value; if (search.isConnected) paint(root, topic); }, 150);
    });
    $(".fs-print", root).addEventListener("click", () => window.print());
    paint(root, topic);
  }

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => $$(".fs-list").forEach(fitEquations), 150);
  });

  function renderModuleTab(containerEl, m) {
    if (!topics.some(t => t.m === m)) {
      containerEl.innerHTML = `<div class="fp-card"><p class="fp-sm fp-muted">Ce topic n'a pas de formule à retenir.</p></div>`;
      return;
    }
    ui.query = "";
    ui.chapter = "";
    containerEl.innerHTML = `<div class="fs-root"></div>`;
    mount($(".fs-root", containerEl), { topic: m, fixed: true });
  }

  function renderGlobalSheet(containerEl, opts = {}) {
    const target = opts.formulaId && byId.get(opts.formulaId);
    if (opts.modIdx !== undefined) ui.topic = Number(opts.modIdx);
    if (target) {
      ui.topic = target.m;
      ui.chapter = "";
      ui.query = "";
    }
    if (ui.topic !== "all" && !topics.some(t => t.m === ui.topic)) ui.topic = "all";
    containerEl.innerHTML = `
      <div class="fp-page-head no-print">
        <div>
          <h1 class="fp-h1">Formules</h1>
          <p class="fp-sub">Choisis un topic, puis un chapitre. L'exemple, les conditions et le piège s'ouvrent sous chaque formule.</p>
        </div>
      </div>
      <div class="fs-root"></div>`;
    mount($(".fs-root", containerEl), { topic: ui.topic, fixed: false });

    if (target) {
      const card = document.getElementById(`fm-${target.fm.id}`);
      const more = $(".fs-more", card);
      if (more) more.open = true;
      card.classList.add("is-target");
      card.scrollIntoView({ block: "center" });
    }
  }

  return { renderModuleTab, renderGlobalSheet };
}
