/* ============================================================
   finance-prep · shared/js/synthesis-engine.js
   Synthèses : une liste de chapitres, puis UNE PAGE par chapitre,
   avec sa propre adresse (#synthese/<topic>/<chapitre>).
   Deux formats acceptés :
   - riche  : { id, title, summary, minutes, key[], sections[{ id, title, blocks[] }], qcmSub }
   - simple : { title, summary, points[], example } (topics pas encore refondus)
   Blocs : p, h, ul, table, box (ex | piege), fig, link.
   Version anglaise : même adresse suivie de /en ; textes chargés à la
   demande par loadEnglish(mod) et superposés à la synthèse française.
   ============================================================ */

import { $, $$, esc, highlightFigures } from "./utils.js";
import { richText } from "./course-engine.js";
import { renderLatexToHtml } from "./formula-engine.js";

const PREFIX = "#synthese/";
const COLORS = ["var(--syn-1)", "var(--syn-2)", "var(--syn-3)"];

/** Textes de la page dans les deux langues. */
const UI = {
  fr: {
    locale: "fr-FR", colon: " : ", ex: "Exemple", piege: "À ne pas confondre", table: "Tableau",
    data: "Voir les données", series: "Série", back: "← Synthèses", print: "Imprimer", read: "✓ Lue", markRead: "Marquer comme lue", open: "Lire →",
    position: (i, n) => `synthèse ${i} sur ${n}`, minutes: n => `${n} min de lecture`,
    count: (n, done) => `${n} synthèse${n > 1 ? "s" : ""}, une page chacune${done ? ` · <strong>${done}</strong> lue${done > 1 ? "s" : ""}` : ""}`,
    toc: "Sommaire", essentials: "L'essentiel", formulas: "Formules du chapitre", practice: "S'entraîner sur ce chapitre",
    qcm: n => `20 QCM (sur ${n})`, calc: "Calculs guidés", cases: "Études de cas", map: "Carte mentale", practiceNote: "",
    others: "Autres synthèses", prev: "← Précédente", next: "Suivante →", loading: "Chargement…",
    missing: "La version anglaise n'a pas pu être chargée. Voici la version française."
  },
  en: {
    locale: "en-US", colon: ": ", ex: "Example", piege: "Don't mix up", table: "Table",
    data: "View the data", series: "Series", back: "← Summaries", print: "Print", read: "✓ Read", markRead: "Mark as read", open: "Read →",
    position: (i, n) => `summary ${i} of ${n}`, minutes: n => `${n} min read`,
    count: (n, done) => `${n} ${n > 1 ? "summaries" : "summary"}, one page each${done ? ` · <strong>${done}</strong> read` : ""}`,
    toc: "Contents", essentials: "Key takeaways", formulas: "Chapter formulas", practice: "Practice this chapter",
    qcm: n => `20 questions (of ${n})`, calc: "Guided calculations", cases: "Case studies", map: "Mind map", practiceNote: "Flashcards, exercises and mind maps are in French.",
    others: "Other summaries", prev: "← Previous", next: "Next →", loading: "Loading…"
  }
};
let ui = UI.fr;

export const synthesisKey = (s, idx) => s.id || `s${String(idx + 1).padStart(2, "0")}`;
export const synthesisHash = (mod, s, idx, lang = "fr") => `${PREFIX}${mod.id}/${synthesisKey(s, idx)}${lang === "en" ? "/en" : ""}`;

/** Lit l'adresse courante ; renvoie { m, s, lang } ou null si ce n'est pas une synthèse. */
export function parseSynthesisHash(hash, modules) {
  if (!hash || !hash.startsWith(PREFIX)) return null;
  const [modId, key, lang] = hash.slice(PREFIX.length).split("/");
  const m = modules.findIndex(x => x.id === modId);
  if (m < 0) return null;
  const s = (modules[m].syntheses || []).findIndex((x, i) => synthesisKey(x, i) === key);
  return s < 0 ? null : { m, s, lang: lang === "en" ? "en" : "fr" };
}

const isNarrow = () => window.innerWidth < 640;
/** Sur téléphone, deux formules côte à côte (séparées par \qquad) passent l'une sous l'autre. */
const splitTex = tex => (isNarrow() ? tex.split(/(?:\\q?quad\s*)*\\qquad(?:\s*\\q?quad)*/).map(t => t.trim()).filter(t => t && t !== "\\Rightarrow") : [tex]);
const stackMath = src => src.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => splitTex(tex).map(t => "$$" + t + "$$").join("\n\n"));
const inline = src => richText(src).replace(/^<p>|<\/p>$/g, "");
const num = v => Number(v).toLocaleString(ui.locale, { maximumFractionDigits: 3 }).replace("-", "−");

/* ---------- Figures SVG ---------- */
// Largeur du repère : plus étroite sur téléphone, pour garder des textes lisibles.
const plotWidth = () => (isNarrow() ? 380 : 640);
const H = 320;
const PAD = { l: 50, r: 20, t: 26, b: 46 };

function scales(fig, W) {
  return {
    sx: v => PAD.l + ((v - fig.x.min) / (fig.x.max - fig.x.min)) * (W - PAD.l - PAD.r),
    sy: v => H - PAD.b - ((v - fig.y.min) / (fig.y.max - fig.y.min)) * (H - PAD.t - PAD.b)
  };
}

function markLabel(mk, sx, sy) {
  const x = sx(mk.x);
  const y = sy(mk.y);
  if (mk.pos === "l") return `<text class="lbl" x="${x - 10}" y="${y - 6}" text-anchor="end" font-size="13">${esc(mk.label)}</text>`;
  if (mk.pos === "bl") return `<text class="lbl" x="${x - 6}" y="${y + 20}" text-anchor="end" font-size="13">${esc(mk.label)}</text>`;
  if (mk.pos === "b") return `<text class="lbl" x="${x + 2}" y="${y + 22}" text-anchor="middle" font-size="13">${esc(mk.label)}</text>`;
  return `<text class="lbl" x="${x + 10}" y="${y - 8}" font-size="13">${esc(mk.label)}</text>`;
}

function renderFigure(fig) {
  const W = plotWidth();
  const { sx, sy } = scales(fig, W);
  const path = pts => pts.map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(1)} ${sy(p[1]).toFixed(1)}`).join("");
  const baseY = sy(Math.max(fig.y.min, 0));
  const drawOrder = fig.series.map((s, i) => ({ s, i })).sort((a, b) => (a.s.kind === "dots") - (b.s.kind === "dots"));
  const seriesSvg = drawOrder.map(({ s, i }) => {
    const c = COLORS[i % COLORS.length];
    const dots = pts => pts.map(p => `<circle cx="${sx(p[0]).toFixed(1)}" cy="${sy(p[1]).toFixed(1)}" r="4.5" fill="${c}" stroke="var(--card)" stroke-width="2"/>`).join("");
    if (s.kind === "dots") return dots(s.points);
    const area = s.kind === "area"
      ? `<path d="${path(s.points)}L${sx(s.points[s.points.length - 1][0]).toFixed(1)} ${baseY}L${sx(s.points[0][0]).toFixed(1)} ${baseY}Z" fill="${c}" opacity=".14"/>` : "";
    return `${area}<path d="${path(s.points)}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="6 4"' : ""}/>${s.dots ? dots(s.points) : ""}`;
  }).join("");
  const head = fig.series.length > 1 ? fig.series.map(s => s.name) : null;
  // Tableau : les points de chaque série, allégés à une vingtaine de lignes.
  const thin = pts => pts.filter((_, i) => i % Math.ceil(pts.length / 20) === 0 || i === pts.length - 1);
  const rows = fig.series.flatMap(s => thin(s.points).map(p => [s.name, num(p[0]), num(p[1])]));

  return `
    <figure class="syn-fig" data-fig="${esc(fig.id)}">
      <div class="syn-fig-title">${esc(fig.title)}</div>
      ${head ? `<div class="syn-legend">${fig.series.map((s, i) => `<span><svg viewBox="0 0 20 10" aria-hidden="true">${s.kind === "dots" ? `<circle cx="10" cy="5" r="4" fill="${COLORS[i]}"/>` : `<line x1="0" x2="20" y1="5" y2="5" stroke="${COLORS[i]}" stroke-width="2.5" ${s.dash ? 'stroke-dasharray="6 4"' : ""}/>`}</svg>${esc(s.name)}</span>`).join("")}</div>` : ""}
      <div class="syn-fig-plot">
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${fig.title}. ${fig.caption}`)}">
          ${fig.y.ticks.map(t => `<line class="grid" x1="${PAD.l}" x2="${W - PAD.r}" y1="${sy(t)}" y2="${sy(t)}"/><text x="${PAD.l - 8}" y="${sy(t) + 4}" text-anchor="end" font-size="12">${num(t)}</text>`).join("")}
          <line class="axis" x1="${PAD.l}" x2="${W - PAD.r}" y1="${baseY}" y2="${baseY}"/>
          ${fig.x.ticks.map(t => `<text x="${sx(t)}" y="${H - PAD.b + 18}" text-anchor="middle" font-size="12">${num(t)}${esc(fig.x.unit || "")}</text>`).join("")}
          <text x="${(PAD.l + W - PAD.r) / 2}" y="${H - 6}" text-anchor="middle" font-size="12.5">${esc(fig.x.label)}</text>
          <text x="4" y="12" font-size="12.5">${esc(fig.y.label)}</text>
          ${(fig.ghosts || []).map(g => `<path class="ghost" d="${path(g)}"/>`).join("")}
          ${(fig.vlines || []).map((v, i) => `<line class="vline" x1="${sx(v.x)}" x2="${sx(v.x)}" y1="${PAD.t + 14 + (fig.vlines.length === 3 ? i * 18 : 0)}" y2="${baseY}"/>`).join("")}
          ${seriesSvg}
          ${(fig.vlines || []).map((v, i) => fig.vlines.length === 3
            ? `<text class="lbl" x="${sx(v.x) + 6}" y="${PAD.t + 18 + i * 18}" font-size="13">${esc(v.label)}</text>`
            : `<text class="lbl" x="${sx(v.x)}" y="${PAD.t + 9}" text-anchor="middle" font-size="13">${esc(v.label)}</text>`).join("")}
          ${(fig.marks || []).map(mk => `<circle cx="${sx(mk.x)}" cy="${sy(mk.y)}" r="5" fill="var(--fg)" stroke="var(--card)" stroke-width="2"/>${markLabel(mk, sx, sy)}`).join("")}
          <line class="cross" x1="0" x2="0" y1="${PAD.t}" y2="${H - PAD.b}" visibility="hidden"/>
        </svg>
        <div class="syn-fig-tip" hidden></div>
      </div>
      <figcaption>${esc(fig.caption)}</figcaption>
      <details class="no-print"><summary>${ui.data}</summary>
        <div class="fp-table-wrap"><table class="fp-table"><thead><tr><th>${ui.series}</th><th>${esc(fig.x.label)}</th><th>${esc(fig.y.label)}</th></tr></thead>
        <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      </details>
    </figure>`;
}

/** Survol : trait vertical et valeurs au point le plus proche. */
function bindFigure(el, fig) {
  const svg = $("svg[role=img]", el);
  const tip = $(".syn-fig-tip", el);
  const cross = $(".cross", el);
  const W = svg.viewBox.baseVal.width;
  const { sx } = scales(fig, W);
  const hide = () => { tip.hidden = true; cross.setAttribute("visibility", "hidden"); };
  svg.addEventListener("pointermove", e => {
    const box = svg.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const xs = fig.series.flatMap(s => s.points.map(p => p[0]));
    const near = xs.reduce((a, b) => (Math.abs(sx(b) - px) < Math.abs(sx(a) - px) ? b : a), xs[0]);
    const gap = (fig.x.max - fig.x.min) / 60;
    const lines = fig.series.flatMap((s, i) => {
      if (s.kind === "dots") return s.points.filter(p => p[0] === near).map(p => [i, s.name, num(p[1])]);
      const hit = s.points.reduce((a, b) => (Math.abs(b[0] - near) < Math.abs(a[0] - near) ? b : a));
      if (Math.abs(hit[0] - near) <= gap) return [[i, s.name, num(hit[1])]];
      // Entre deux points éloignés (droites) : interpolation.
      const k = s.points.findIndex((p, j) => j && (p[0] - near) * (s.points[j - 1][0] - near) <= 0);
      if (k < 1) return [];
      const [a, b] = [s.points[k - 1], s.points[k]];
      return [[i, s.name, num(Math.round((a[1] + ((near - a[0]) / (b[0] - a[0])) * (b[1] - a[1])) * 100) / 100)]];
    });
    if (!lines.length) return hide();
    cross.setAttribute("x1", sx(near));
    cross.setAttribute("x2", sx(near));
    cross.setAttribute("visibility", "visible");
    tip.innerHTML = `<div class="fp-muted">${esc(fig.x.label)}${ui.colon}${num(near)}${esc(fig.x.unit || "")}</div>${lines.map(([i, n, v]) => `<div><span style="color:${COLORS[i]}" aria-hidden="true">●</span> ${esc(n)}${ui.colon}<strong>${v}</strong></div>`).join("")}`;
    tip.hidden = false;
    const left = (sx(near) / W) * box.width;
    const flip = left > box.width / 2;
    tip.style.transform = `translate(${Math.max(0, flip ? left - tip.offsetWidth - 10 : left + 10)}px, 30px)`;
  });
  svg.addEventListener("pointerleave", hide);
}

/* ---------- Blocs de texte ---------- */
function renderBlock(b) {
  if (b.k === "p") return richText(stackMath(b.x));
  if (b.k === "h") return `<h3>${inline(b.x)}</h3>`;
  if (b.k === "ul") return `<ul>${b.x.map(x => `<li>${inline(x)}</li>`).join("")}</ul>`;
  if (b.k === "table") {
    return `<div class="fp-table-wrap" tabindex="0" role="region" aria-label="${ui.table}"><table class="fp-table">
      <thead><tr>${b.head.map(h => `<th scope="col">${inline(h)}</th>`).join("")}</tr></thead>
      <tbody>${b.rows.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  if (b.k === "box") {
    return `<div class="syn-box is-${esc(b.v)}"><div class="syn-box-title"><span class="syn-box-tag">${b.v === "ex" || b.v === "piege" ? ui[b.v] : "Note"}</span>${inline(b.title)}</div>${b.blocks.map(renderBlock).join("")}</div>`;
  }
  if (b.k === "fig") return renderFigure(b);
  if (b.k === "link") return `<p><a href="${esc(b.href)}">${esc(b.x)} →</a></p>`;
  return "";
}

/** Ramène l'ancien format (résumé, points, exemple) à un corps de page. */
function renderSimpleBody(s) {
  return `
    <section class="syn-section syn-rich">
      ${s.summary ? `<p style="font-weight:500">${highlightFigures(s.summary)}</p>` : ""}
      ${s.points && s.points.length ? `<ul>${s.points.map(p => `<li>${highlightFigures(p)}</li>`).join("")}</ul>` : ""}
      ${s.example ? `<div class="syn-box is-ex"><span class="syn-box-tag">${ui.ex}</span>${highlightFigures(s.example)}</div>` : ""}
    </section>`;
}

export function createSynthesisEngine({ modules, store, onOpenTab, onLaunchQcm, countQcm, loadEnglish, qcmLabel }) {
  const english = new Map(); // topic → { syntheses, formulas }
  const getLang = () => (loadEnglish && store.get().synthLang === "en" ? "en" : "fr");
  const setLang = lang => { if (store.get().synthLang !== lang) { store.get().synthLang = lang; store.save(); } };

  const langSwitch = lang => (loadEnglish ? `
    <div class="syn-lang no-print" role="group" aria-label="Langue / Language">
      ${[["fr", "Français", "FR"], ["en", "English", "EN"]].map(([id, name, short]) => `<button type="button" data-lang="${id}" lang="${id}" aria-label="${name}" aria-pressed="${id === lang}">${short}</button>`).join("")}
    </div>` : "");

  /** Affiche en français tout de suite, ou en anglais une fois les textes chargés. */
  function withLang(el, mod, lang, paint) {
    el.dataset.synView = "";
    if (lang !== "en") return paint("fr");
    if (english.has(mod.id)) return paint("en", english.get(mod.id));
    const token = String(Math.random());
    el.dataset.synView = token;
    el.innerHTML = `<p class="fp-sm fp-muted" lang="en">${UI.en.loading}</p>`;
    return loadEnglish(mod).then(data => { english.set(mod.id, data); return true; }, () => false).then(ok => {
      // Le lecteur a pu changer de page pendant le chargement.
      if (el.dataset.synView !== token || !el.firstElementChild || el.firstElementChild.textContent !== UI.en.loading) return;
      if (ok) paint("en", english.get(mod.id));
      else { paint("fr"); el.insertAdjacentHTML("afterbegin", `<p class="fp-sm" role="alert">${UI.fr.missing}</p>`); }
    });
  }

  /** Synthèse dans la langue voulue ; à défaut de traduction, le français. */
  const localized = (s, data) => {
    const t = data && data.syntheses.find(x => x.id === s.id);
    return t ? { ...s, ...t } : s;
  };
  const readKey = (mod, s, i) => `${mod.id}/${synthesisKey(s, i)}`;
  const reads = () => { const st = store.get(); if (!st.synthRead) st.synthRead = {}; return st.synthRead; };

  function renderList(panel, mIdx) {
    withLang(panel, modules[mIdx], getLang(), (lang, data) => paintList(panel, mIdx, lang, data));
  }

  function paintList(panel, mIdx, lang, data) {
    ui = UI[lang];
    const mod = modules[mIdx];
    const list = (mod.syntheses || []).map(s => localized(s, data));
    const done = list.filter((s, i) => reads()[readKey(mod, s, i)]).length;
    panel.innerHTML = `
      <div class="fp-row-between fp-wrap" style="gap:8px">
        <p class="fp-sm fp-muted" style="margin:0" lang="${lang}">${ui.count(list.length, done)}</p>
        ${langSwitch(lang)}
      </div>
      <div class="syn-grid" lang="${lang}">
        ${list.map((s, i) => `
          <a class="syn-link fp-card fp-card-sm" href="${esc(synthesisHash(mod, s, i, lang))}" data-syn="${esc(synthesisKey(s, i))}">
            <div class="fp-h3" style="line-height:1.4">${i + 1}. ${esc(s.title)}</div>
            ${s.summary ? `<div class="syn-sum fp-xs fp-muted">${esc(s.summary)}</div>` : ""}
            <div class="syn-foot fp-row-between fp-xs">
              <span class="fp-muted">${s.minutes ? ui.minutes(s.minutes) : ""}</span>
              ${reads()[readKey(mod, s, i)] ? `<span class="fp-badge fp-badge-success">${ui.read}</span>` : `<span style="color:var(--primary);font-weight:600">${ui.open}</span>`}
            </div>
          </a>`).join("")}
      </div>`;
    $$(".syn-lang button", panel).forEach(b => b.addEventListener("click", () => {
      setLang(b.dataset.lang);
      renderList(panel, mIdx);
    }));
  }

  /** L'adresse fixe la langue de la page, et devient la préférence du lecteur. */
  function renderPage(containerEl, mIdx, sIdx, lang = "fr") {
    setLang(lang);
    withLang(containerEl, modules[mIdx], getLang(), (shown, data) => paintPage(containerEl, mIdx, sIdx, shown, data));
  }

  function paintPage(containerEl, mIdx, sIdx, lang, data) {
    ui = UI[lang];
    const mod = modules[mIdx];
    const list = mod.syntheses.map(x => localized(x, data));
    const s = list[sIdx];
    const rich = Array.isArray(s.sections);
    const key = readKey(mod, s, sIdx);
    const group = s.id;
    const has = arr => group && (arr || []).filter(x => x.group === group).length;
    const formulas = group ? (mod.formulas || []).filter(f => f.group === group).map(f => ({ ...f, ...(data && data.formulas[f.id]) })) : [];
    const nFc = has(mod.flashcards);
    const nCalc = has(mod.calculations);
    const nCases = has(mod.cases);
    const mapIdx = group ? (mod.maps || []).findIndex(x => x.group === group) : -1;
    const nQcm = s.qcmSub ? countQcm(mIdx, s.qcmSub) : 0;
    const toc = rich ? [...s.sections.map(x => ({ id: x.id, title: x.title })), ...(formulas.length ? [{ id: "formules", title: ui.formulas }] : [])] : [];
    const navLink = (i, label) => (list[i]
      ? `<a class="syn-link fp-card fp-card-sm" href="${esc(synthesisHash(mod, list[i], i, lang))}"><span class="fp-xs fp-muted">${label}</span><span style="font-weight:600">${i + 1}. ${esc(list[i].title)}</span></a>` : "");

    containerEl.innerHTML = `
      <article class="fp-stack" style="gap:22px" lang="${lang}">
        <header class="fp-stack-sm" style="max-width:1080px;margin:0 auto;width:100%">
          <div class="fp-row-between fp-wrap no-print" style="gap:8px">
            <button type="button" class="syn-back fp-btn fp-btn-sm">${ui.back} ${esc(mod.shortCode)}</button>
            <div class="fp-row fp-wrap" style="gap:6px">
              ${langSwitch(lang)}
              <button type="button" class="syn-read fp-btn fp-btn-sm"></button>
              <button type="button" class="syn-print fp-btn fp-btn-sm">${ui.print}</button>
            </div>
          </div>
          <div class="fp-xs fp-muted" style="margin-top:8px">${esc(mod.shortCode)} · ${esc(mod.name)}, ${ui.position(sIdx + 1, list.length)}${s.minutes ? ` · ${s.minutes} min` : ""}</div>
          <h1 class="fp-h1" tabindex="-1" style="outline:none">${esc(s.title)}</h1>
          ${rich ? `${s.titleEn && lang === "fr" ? `<div class="fp-sm fp-muted" lang="en"><em>${esc(s.titleEn)}</em></div>` : ""}<p class="fp-muted" style="margin:0;line-height:1.6;max-width:72ch">${esc(s.summary)}</p>` : ""}
        </header>

        <div class="syn-page ${toc.length ? "has-toc" : ""}">
          ${toc.length ? `<nav class="syn-toc no-print" aria-label="${ui.toc}"><strong>${ui.toc}</strong><ol>${toc.map(t => `<li><button type="button" data-to="${esc(t.id)}">${esc(t.title)}</button></li>`).join("")}</ol></nav>` : ""}
          <div class="syn-body">
            ${rich ? `
              <section class="fp-card surf-primary fp-stack-sm">
                <h2 class="fp-h3">${ui.essentials}</h2>
                <ul class="syn-key">${s.key.map(k => `<li>${inline(k)}</li>`).join("")}</ul>
              </section>
              ${s.sections.map(x => `<section class="syn-section" id="syn-${esc(x.id)}"><h2>${esc(x.title)}</h2><div class="syn-rich">${x.blocks.map(renderBlock).join("")}</div></section>`).join("")}
              ${formulas.length ? `
                <section class="syn-section" id="syn-formules">
                  <h2>${ui.formulas}</h2>
                  <div class="syn-formulas">${formulas.map(f => `<div class="fp-card fp-card-sm fp-stack-sm"><strong class="fp-sm">${esc(f.name)}</strong><div class="fm-eq-box">${splitTex(f.latex).map(t => renderLatexToHtml(t, true)).join("")}</div></div>`).join("")}</div>
                </section>` : ""}
            ` : renderSimpleBody(s)}

            ${nFc || nCalc || nCases || nQcm || mapIdx >= 0 ? `
              <section class="fp-card fp-stack-sm no-print">
                <h2 class="fp-h3">${ui.practice}</h2>
                ${ui.practiceNote && (nFc || nCalc || nCases || mapIdx >= 0) ? `<p class="fp-xs fp-muted" style="margin:0">${ui.practiceNote}</p>` : ""}
                <div class="fp-row fp-wrap" style="gap:8px">
                  ${nFc ? `<button type="button" class="syn-go fp-btn fp-btn-primary" data-tab="flashcards">${nFc} flashcards</button>` : ""}
                  ${nQcm ? `<button type="button" class="syn-qcm fp-btn">${(qcmLabel || ui.qcm)(nQcm)}</button>` : ""}
                  ${nCalc ? `<button type="button" class="syn-go fp-btn" data-tab="calc">${ui.calc}</button>` : ""}
                  ${nCases ? `<button type="button" class="syn-go fp-btn" data-tab="cases">${ui.cases} (${nCases})</button>` : ""}
                  ${mapIdx >= 0 ? `<button type="button" class="syn-go fp-btn" data-tab="map">${ui.map}</button>` : ""}
                </div>
              </section>` : ""}
            <nav class="syn-nav no-print" aria-label="${ui.others}">${navLink(sIdx - 1, ui.prev)}${navLink(sIdx + 1, ui.next)}</nav>
          </div>
        </div>
      </article>`;

    const readBtn = $(".syn-read", containerEl);
    const paintRead = () => {
      const on = !!reads()[key];
      readBtn.textContent = on ? UI[lang].read : UI[lang].markRead;
      readBtn.setAttribute("aria-pressed", String(on));
    };
    paintRead();
    readBtn.addEventListener("click", () => {
      if (reads()[key]) delete reads()[key]; else reads()[key] = true;
      store.save();
      paintRead();
    });
    $$(".syn-lang button", containerEl).forEach(b => b.addEventListener("click", () => {
      window.location.hash = synthesisHash(mod, s, sIdx, b.dataset.lang);
    }));
    $(".syn-back", containerEl).addEventListener("click", () => onOpenTab(mIdx, "synthesis", {}));
    $(".syn-print", containerEl).addEventListener("click", () => window.print());
    $$(".syn-toc button", containerEl).forEach(b => b.addEventListener("click", () => {
      document.getElementById(`syn-${b.dataset.to}`).scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    $$(".syn-go", containerEl).forEach(b => b.addEventListener("click", () => onOpenTab(mIdx, b.dataset.tab, { group, i: Math.max(0, mapIdx) })));
    const q = $(".syn-qcm", containerEl);
    if (q) q.addEventListener("click", () => onLaunchQcm(mIdx, s));
    const figs = rich ? s.sections.flatMap(x => x.blocks).filter(b => b.k === "fig") : [];
    figs.forEach(f => bindFigure($(`[data-fig="${f.id}"]`, containerEl), f));
    $("h1", containerEl).focus({ preventScroll: true });
  }

  return { renderList, renderPage, getLang };
}
