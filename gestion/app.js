/* ============================================================
   finance-prep · gestion/app.js
   Simulateur de gestion de portefeuille. Un seul état (graine, date, portefeuilles et leurs ordres)
   alimente tous les écrans ; les cours sont recalculés à partir de la graine, jamais stockés.
   ============================================================ */

import { GESTION_CONFIG as CONFIG } from "./config.js";
import { initTheme } from "../shared/js/theme.js";
import { createStore } from "../shared/js/storage.js";
import { mountAppShell } from "../shared/js/app-shell.js";
import { $, $$, esc, norm, showToast } from "../shared/js/utils.js";
import { createMarket, benchmarkReturns } from "./moteur/marche.js";
import { INSTRUMENTS, BY_ID, SECTORS, REGIONS } from "./moteur/univers.js";
import { replay } from "./moteur/portefeuille.js";
import { snapshot } from "./moteur/risque.js";
import { PROFILES, createPortfolio, checkMandate } from "./moteur/mandat.js";
import { whatIf } from "./moteur/et-si.js";
import { renderDashboard } from "./ecrans/tableau.js";
import { renderMarket } from "./ecrans/marche.js";
import { renderPortfolio } from "./ecrans/portefeuille.js";
import { renderStart, renderGames } from "./ecrans/parties.js";
import { createWhatIf } from "./ecrans/et-si.js";
import { explanationHtml } from "./ecrans/explication.js";
import { eventImpacts } from "./ecrans/attention.js";
import { date, shortDate, signedEur, signedPct, gain, num, pct } from "./ecrans/format.js";

initTheme("gestion");

const VIEWS = { tableau: renderDashboard, marche: renderMarket, portefeuille: renderPortfolio };
/** `day` : séances écoulées depuis l'ouverture du jeu, commune à tous les portefeuilles. */
const blank = () => ({ version: 1, seed: CONFIG.defaultSeed, day: 0, active: null, compare: null, portfolios: [] });
const store = createStore(CONFIG.storageKey, blank);

let market = null;
let ctx = null;
let route = { view: "tableau", sub: "" };
let news = null;    // bandeau : texte HTML de la dernière avance ou du dernier ordre
let timer = null;

const getMarket = () => (market?.seed === store.get().seed ? market : (market = createMarket(store.get().seed)));

/** Un état lu dans un fichier ou dans le navigateur est-il utilisable ? */
function isValid(s) {
  const int = x => Number.isInteger(x) && x >= 0;
  return !!s && int(s.seed) && int(s.day) && Array.isArray(s.portfolios) && s.portfolios.length > 0
    && s.portfolios.every(p => p && typeof p.id === "string" && typeof p.name === "string" && Object.hasOwn(PROFILES, p.profile) && p.capital > 0 && int(p.start)
      && p.targets && typeof p.targets === "object" && Object.entries(p.targets).every(([id, w]) => Object.hasOwn(BY_ID, id) && w >= 0 && w <= 1)
      && Array.isArray(p.orders) && p.orders.every(o => Object.hasOwn(BY_ID, o.id) && ["achat", "vente"].includes(o.side) && int(o.qty) && o.qty > 0 && int(o.d) && (o.limit === undefined || o.limit > 0)))
    && s.portfolios.some(p => p.id === s.active);
}

/* ---------- Coquille ---------- */
const shell = mountAppShell({
  rootEl: $("#app"),
  brand: CONFIG.brand,
  navItems: [{ id: "tableau", label: "Tableau de bord" }, { id: "marche", label: "Marché" }, { id: "portefeuille", label: "Portefeuille" }],
  views: ["tableau", "marche", "portefeuille", "depart"],
  shareConfig: { title: "Simulateur de gestion de portefeuille", text: "Gère un portefeuille fictif et vois l'effet de chaque décision.", url: CONFIG.canonicalUrl },
  searchSuggestions: CONFIG.searchSuggestions,
  disclaimerHtml: "Outil pédagogique, sans conseil en investissement. Marché, titres et émetteurs sont fictifs ; toute ressemblance avec une société existante serait fortuite.",
  onViewChange: (view, opts) => { if (!opts.routed) go(ctx ? view : "depart"); },
  onSearchSelect: hit => ctx && ctx.openInstrument(hit.id)
});
shell.setSearchIndex(INSTRUMENTS.map(i => ({ id: i.id, text: i.name, normText: norm(i.name), mapTitle: SECTORS[i.sector], modName: REGIONS[i.ccy], path: [SECTORS[i.sector]] })));

$(".fp-main-col").insertBefore(Object.assign(document.createElement("div"), { className: "ge-timebar", hidden: true }), $("#fp-main"));
const bar = $(".ge-timebar");
bar.setAttribute("role", "toolbar");
bar.setAttribute("aria-label", "Temps et essais");
bar.innerHTML = `<span class="ge-date ge-num"></span>
  <button type="button" class="fp-btn fp-btn-sm" data-step="1" aria-label="Avancer d'un jour"><span>+1 j<span class="ge-long">our</span></span></button>
  <button type="button" class="fp-btn fp-btn-sm" data-step="5" aria-label="Avancer d'une semaine"><span>+1 sem<span class="ge-long">aine</span></span></button>
  <button type="button" class="fp-btn fp-btn-sm" data-step="21" aria-label="Avancer d'un mois">+1 mois</button>
  <button type="button" class="fp-btn fp-btn-sm" data-play></button>
  <button type="button" class="fp-btn fp-btn-sm ge-push ge-games-btn" data-games></button>
  <button type="button" class="fp-btn fp-btn-sm fp-btn-primary ge-whatif-btn" data-whatif>Et si ?</button>`;
const strip = Object.assign(document.createElement("div"), { id: "ge-strip" });
strip.setAttribute("aria-live", "polite");
$("#fp-main").prepend(strip);
document.body.insertAdjacentHTML("beforeend", `
  <aside id="ge-whatif" class="ge-panel" role="dialog" aria-label="Et si ?" hidden></aside>
  <aside id="ge-games" class="ge-panel" role="dialog" aria-label="Mes portefeuilles" hidden></aside>
  <aside id="ge-explain" class="ge-panel" role="dialog" aria-label="Explication" hidden></aside>`);

const whatIfPanel = createWhatIf($("#ge-whatif"), () => ctx);

/* ---------- Panneaux secondaires ---------- */
const openers = {};
function showPanel(id) { const p = $(id); if (p.hidden) openers[id] = document.activeElement; p.hidden = false; $("h2", p)?.focus(); }
function hidePanel(id) { const p = $(id); if (p.hidden) return false; p.hidden = true; if (openers[id]?.isConnected) openers[id].focus(); return true; }
document.addEventListener("keydown", e => {
  if (e.key !== "Escape" || !$("#fp-search-modal").classList.contains("hidden")) return;
  if (!hidePanel("#ge-explain") && !hidePanel("#ge-games")) whatIfPanel.close();
});

function explain(key, arg) {
  const { title, html } = explanationHtml(ctx, key, arg, CONFIG.cfaBase);
  $("#ge-explain").innerHTML = `<div class="ge-panel-head"><h2 class="fp-h2" tabindex="-1" style="outline:0">${title}</h2><button type="button" class="fp-btn fp-btn-sm" data-close>Fermer</button></div><div class="ge-panel-body">${html}</div>`;
  $("[data-close]", $("#ge-explain")).addEventListener("click", () => hidePanel("#ge-explain"));
  showPanel("#ge-explain");
}

/* ---------- État dérivé ---------- */
function photo(pf) {
  const m = getMarket(), t = m.T0 + store.get().day;
  const now = replay(m, pf, t);
  return { m, t, pf, now, profile: PROFILES[pf.profile], snap: snapshot(m, t, now.positions, now.cash, PROFILES[pf.profile].equityShare) };
}

function derive() {
  const state = store.get();
  const pf = state.portfolios.find(p => p.id === state.active);
  if (!pf) { ctx = null; return; }
  const base = photo(pf);
  const { m, t, now, snap, profile } = base;
  const bench = t > pf.start ? benchmarkReturns(m, profile.equityShare, pf.start + 1, t) : [];
  const rules = checkMandate(pf.profile, snap);
  const other = state.portfolios.find(p => p.id === state.compare && p.id !== pf.id);
  ctx = {
    ...base, rules, broken: rules.filter(r => !r.ok),
    perf: snap.value / pf.capital - 1,
    benchPerf: bench.reduce((v, r) => v * (1 + r), 1) - 1,
    benchReturn: d => bench[d - pf.start - 1],
    day: t > pf.start ? now.values.at(-1) - now.values.at(-2) : 0,
    others: state.portfolios.filter(p => p.id !== pf.id),
    compare: other ? { pf: other, now: replay(m, other, t) } : null,
    evaluate: (targets, mode) => whatIf(m, t, now, targets, mode, profile.equityShare).snap,
    explain, go, placeOrders, cancelOrder, setCompare,
    openWhatIf: (targets, mode) => { stop(); whatIfPanel.open(targets, mode); },
    openInstrument: id => go("marche", id),
    save: () => store.save()
  };
}

/* ---------- Navigation : l'adresse décide de l'écran ---------- */
function go(view, sub = "") {
  const hash = `#${view}${sub ? `/${sub}` : ""}`;
  if (location.hash === hash) applyRoute(); else location.hash = hash;
}
function applyRoute() {
  const [view, ...rest] = location.hash.slice(1).split("/");
  const from = route.view;
  route = ctx ? { view: Object.hasOwn(VIEWS, view) ? view : "tableau", sub: rest.join("/") } : { view: "depart", sub: "" };
  // Le bandeau suit la page où il est né, sauf s'il permet encore d'annuler un ordre.
  if (route.view !== from && !canUndo()) news = null;
  shell.setView(route.view, { routed: true });
  if (matchMedia("(max-width: 1023px)").matches) { whatIfPanel.close(); hidePanel("#ge-explain"); }
  render();
}
window.addEventListener("hashchange", applyRoute);

function canUndo() {
  const last = ctx?.pf.orders.at(-1);
  return !!last && last.d === ctx.t && !!last.group?.startsWith("o");
}

function render() {
  const first = !ctx;
  document.body.classList.toggle("ge-first", first);
  bar.hidden = first;
  strip.hidden = first || !news;
  if (first) { renderStart($("#view-depart"), create); return; }
  const { m, t, pf } = ctx;
  VIEWS[route.view]($(`#view-${route.view}`), ctx, route.sub);
  const total = m.N - 1 - m.T0;
  shell.updateProgress(Math.round((100 * (t - m.T0)) / total), shortDate(m.days[t]), `Marché fictif n° ${m.seed}, jusqu'à fin 2031`);
  $(".ge-date", bar).textContent = date(m.days[t]);
  $("[data-games]", bar).textContent = `${pf.name} ▾`;
  $("[data-games]", bar).setAttribute("aria-label", `Mes portefeuilles, affiché : ${pf.name}`);
  $("[data-play]", bar).textContent = timer ? "❚❚" : "▶";
  $("[data-play]", bar).insertAdjacentHTML("beforeend", `<span class="ge-long">${timer ? "Pause" : "Lecture"}</span>`);
  $("[data-play]", bar).setAttribute("aria-label", timer ? "Mettre en pause" : "Lecture continue");
  $$("[data-step], [data-play]", bar).forEach(b => { b.disabled = t >= m.N - 1; });
  if (news) {
    const last = pf.orders.at(-1);
    strip.innerHTML = `<div class="ge-strip" style="margin-bottom:18px"><div>${news}</div><div class="fp-row" style="gap:8px">${canUndo() ? `<button type="button" class="fp-btn fp-btn-sm" data-undo>Annuler ${pf.orders.filter(o => o.group === last.group).length > 1 ? "ces ordres" : "cet ordre"}</button>` : ""}<button type="button" class="ge-x" data-hide aria-label="Masquer ce message">×</button></div></div>`;
    $("[data-undo]", strip)?.addEventListener("click", undoOrders);
    $("[data-hide]", strip).addEventListener("click", () => { news = null; render(); });
  }
}
function update() { store.save(); derive(); render(); whatIfPanel.refresh(); }

/* ---------- Le temps ---------- */
function advance(n) {
  const state = store.get(), before = ctx;
  const t1 = Math.min(before.t + n, before.m.N - 1);
  if (t1 === before.t) { stop(); return; }
  state.day += t1 - before.t;
  derive();
  const gainEur = ctx.snap.value - before.snap.value;
  const events = eventImpacts(ctx.m, ctx.pf, before.t, t1);
  const touched = events.filter(e => e.touched).sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));
  const missed = events.length - touched.length;
  const executed = ctx.now.fills.filter(f => f.t > before.t);
  const lines = [
    ...touched.slice(0, 3).map(e => `<li>${esc(e.text)}. Effet sur toi : ${gain(e.impact, signedEur(e.impact))}</li>`),
    ...executed.slice(0, 3).map(f => `<li>${{ coupon: "Coupon reçu de", remboursement: "Remboursement de", achat: "Ordre limité exécuté, achat de", vente: "Ordre limité exécuté, vente de" }[f.side]} ${esc(BY_ID[f.id].name)} : ${signedEur(f.cash)}</li>`),
    ...ctx.now.refused.filter(o => o.t > before.t).map(o => `<li>Ordre limité refusé sur ${esc(BY_ID[o.id].name)} : ${esc(o.why)}</li>`),
    ...(missed ? [`<li class="fp-muted">${missed} autre${missed > 1 ? "s" : ""} événement${missed > 1 ? "s" : ""} sans effet sur toi : ${esc(events.filter(e => !e.touched).slice(0, 2).map(e => BY_ID[e.id]?.name || "taux").join(", "))}${missed > 2 ? "…" : ""}</li>`] : [])
  ];
  news = `<b>Du ${date(ctx.m.days[before.t])} au ${date(ctx.m.days[t1])} : ${gain(gainEur, `${signedEur(gainEur)} (${signedPct(gainEur / before.snap.value)})`)}</b>${lines.length ? `<ul>${lines.join("")}</ul>` : `<div class="fp-muted">Aucun événement marquant.</div>`}`;
  store.save();
  render();
  whatIfPanel.refresh();
}
function stop() { if (timer) { clearInterval(timer); timer = null; if (ctx) render(); } }
$$("[data-step]", bar).forEach(b => b.addEventListener("click", () => { stop(); advance(Number(b.dataset.step)); }));
$("[data-play]", bar).addEventListener("click", () => { if (timer) stop(); else { timer = setInterval(() => advance(1), 700); advance(1); } });
document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
$("[data-whatif]", bar).addEventListener("click", () => (whatIfPanel.isOpen() ? whatIfPanel.close() : ctx.openWhatIf()));

/* ---------- Ordres ---------- */
function placeOrders(orders) {
  const group = `o${Date.now().toString(36)}`;
  const before = ctx;
  ctx.pf.orders.push(...orders.map(o => ({ d: before.t, id: o.id, side: o.side, qty: o.qty, ...(o.limit ? { limit: o.limit } : {}), group })));
  derive();
  const waiting = ctx.now.pending.filter(o => o.group === group).length;
  const done = ctx.now.fills.filter(f => f.group === group);
  const text = done.slice(0, 3).map(f => `${f.side === "achat" ? "Acheté" : "Vendu"} ${num(f.qty, 0)} ${esc(BY_ID[f.id].name)}`).join(", ");
  news = `<b>${waiting ? "Ordre placé, en attente du cours limite." : `${text}${done.length > 3 ? ` et ${done.length - 3} autres` : ""}.`}</b>${done.length ? `<div class="fp-muted">Frais : ${num(done.reduce((s, f) => s + f.cost, 0), 2)} €. Volatilité : ${pct(before.snap.risk.vol)} → ${pct(ctx.snap.risk.vol)}.</div>` : ""}<div class="fp-muted">Tu peux annuler tant que le temps n'a pas avancé.</div>`;
  store.save();
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function undoOrders() {
  const last = ctx.pf.orders.at(-1);
  ctx.pf.orders = ctx.pf.orders.filter(o => o.group !== last.group);
  news = "<b>C'est annulé.</b> Ton portefeuille est revenu à son état précédent.";
  update();
}
function cancelOrder(index) {
  ctx.pf.orders.splice(index, 1);
  news = "<b>Ordre en attente annulé.</b>";
  update();
}

/* ---------- Portefeuilles ---------- */
function setCompare(id) { store.get().compare = id || null; update(); }
function addPortfolio(pf) {
  const state = store.get(), names = new Set(state.portfolios.map(p => p.name)), base = pf.name;
  for (let i = 2; names.has(pf.name); i++) pf.name = `${base} ${i}`;
  state.portfolios.push(pf);
  if (state.active) state.compare = state.active;
  state.active = pf.id;
}
function create(profile) {
  const m = getMarket();
  addPortfolio(createPortfolio(m, profile, m.T0 + store.get().day));
  news = null;
  hidePanel("#ge-games");
  whatIfPanel.close();
  store.save(); derive(); go("tableau"); applyRoute();
}
function openGames() {
  stop();
  const state = store.get();
  const redraw = () => { update(); openGames(); };
  renderGames($("#ge-games"), {
    state,
    summary: p => { const s = photo(p).snap; return { value: s.value, perf: s.value / p.capital - 1, vol: s.risk.vol }; },
    close: () => hidePanel("#ge-games"),
    activate: id => { if (state.compare === id) state.compare = state.active; state.active = id; news = null; whatIfPanel.close(); hidePanel("#ge-games"); update(); },
    duplicate: id => { const src = state.portfolios.find(p => p.id === id); addPortfolio({ ...structuredClone(src), id: `p${Date.now().toString(36)}`, name: `${src.name.replace(/ \(copie\)( \d+)?$/, "")} (copie)` }); news = "<b>Copie créée et affichée.</b> Change une décision ici : le tableau de bord compare les deux courbes."; whatIfPanel.close(); hidePanel("#ge-games"); update(); },
    remove: id => { state.portfolios = state.portfolios.filter(p => p.id !== id); if (state.active === id) state.active = state.portfolios[0].id; if (state.compare === id || state.compare === state.active) state.compare = null; whatIfPanel.close(); redraw(); },
    create,
    exportFile: () => store.exportJson("finance-prep-gestion.json"),
    importText: text => {
      let s;
      try { s = JSON.parse(text); } catch (_) { s = null; }
      if (!isValid(s)) { showToast("Cette sauvegarde n'est pas lisible. Rien n'a changé."); return; }
      const m = createMarket(s.seed), t = m.T0 + s.day;
      if (t >= m.N || s.portfolios.some(p => p.start > t || p.orders.some(o => o.d < p.start || o.d > t))) { showToast("Cette sauvegarde n'est pas lisible. Rien n'a changé."); return; }
      Object.keys(state).forEach(k => delete state[k]);
      Object.assign(state, blank(), s);
      news = "<b>Sauvegarde restaurée.</b>";
      whatIfPanel.close(); hidePanel("#ge-games");
      store.save(); derive(); applyRoute();
    },
    reset: seed => { store.reset(); if (Number.isInteger(seed) && seed >= 0) store.get().seed = seed; news = null; store.save(); whatIfPanel.close(); hidePanel("#ge-games"); derive(); applyRoute(); }
  });
  showPanel("#ge-games");
}
$("[data-games]", bar).addEventListener("click", () => ($("#ge-games").hidden ? openGames() : hidePanel("#ge-games")));

/* ---------- Démarrage ---------- */
if (store.get().portfolios?.length && !isValid(store.get())) { store.reset(); showToast("La sauvegarde du navigateur était abîmée : on repart de zéro."); }
derive();
applyRoute();
