/* ============================================================
   finance-prep · gestion/app.js
   Simulateur de gestion de portefeuille. Un seul état (graine, date, portefeuilles et leurs ordres)
   alimente tous les écrans ; les cours sont recalculés à partir de la graine, jamais stockés.
   ============================================================ */

import { GESTION_CONFIG as CONFIG } from "./config.js";
import { initTheme } from "../shared/js/theme.js";
import { createStore } from "../shared/js/storage.js";
import { mountAppShell } from "../shared/js/app-shell.js";
import { setFxEnabled } from "../shared/js/fx.js";
import { $, $$, esc, norm, showToast } from "../shared/js/utils.js";
import { createMarket, benchmarkReturns } from "./moteur/marche.js";
import { INSTRUMENTS, BY_ID, SECTORS, regionOf } from "./moteur/univers.js";
import { replay, periodPnl } from "./moteur/portefeuille.js";
import { snapshot } from "./moteur/risque.js";
import { PROFILES, createPortfolio, checkMandate } from "./moteur/mandat.js";
import { whatIf } from "./moteur/et-si.js";
import { renderDashboard } from "./ecrans/tableau.js";
import { renderMarket, buyTarget } from "./ecrans/marche.js";
import { renderPortfolio, showOrders } from "./ecrans/portefeuille.js";
import { renderStart, renderGames } from "./ecrans/parties.js";
import { renderPerformance } from "./ecrans/performance.js";
import { renderRisk } from "./ecrans/risque.js";
import { renderCalcs, CALCS } from "./ecrans/calculs.js";
import { createWhatIf } from "./ecrans/et-si.js";
import { explanationHtml } from "./ecrans/explication.js";
import { eventImpacts } from "./ecrans/attention.js";
import { eur, date, shortDate, signedEur, signedPct, gain, num, pct, local } from "./ecrans/format.js";

initTheme("gestion");

const VIEWS = { tableau: renderDashboard, marche: renderMarket, portefeuille: renderPortfolio, performance: renderPerformance, risque: renderRisk, calculs: renderCalcs };
/** `day` : séances écoulées depuis l'ouverture du jeu, commune à tous les portefeuilles. */
const VERSION = 2; // 2 : les actions portent le nom de vraies sociétés
const blank = () => ({ version: VERSION, seed: CONFIG.defaultSeed, day: 0, active: null, compare: null, portfolios: [] });
const store = createStore(CONFIG.storageKey, blank);

let market = null;
let ctx = null;
let route = { view: "tableau", sub: "" };
let newsGroup = null; // ordres que le bandeau permet d'annuler
let news = null;    // bandeau : texte HTML de la dernière avance ou du dernier ordre
let timer = null;
let lastBefore = null; // état au début de la période racontée par le bandeau

const getMarket = () => (market?.seed === store.get().seed ? market : (market = createMarket(store.get().seed)));

/** Un état lu dans un fichier ou dans le navigateur est-il utilisable ? */
function isValid(s) {
  const int = x => Number.isInteger(x) && x >= 0;
  return !!s && s.version === VERSION && int(s.seed) && int(s.day) && Array.isArray(s.portfolios) && s.portfolios.length > 0
    && s.portfolios.every(p => p && typeof p.id === "string" && typeof p.name === "string" && Object.hasOwn(PROFILES, p.profile) && p.capital > 0 && int(p.start)
      && p.targets && typeof p.targets === "object" && Object.entries(p.targets).every(([id, w]) => Object.hasOwn(BY_ID, id) && w >= 0 && w <= 1)
      && Array.isArray(p.orders) && p.orders.every(o => Object.hasOwn(BY_ID, o.id) && ["achat", "vente"].includes(o.side) && int(o.qty) && o.qty > 0 && int(o.d) && (o.limit === undefined || o.limit > 0)))
    && s.portfolios.some(p => p.id === s.active);
}

/* ---------- Coquille ---------- */
const shell = mountAppShell({
  rootEl: $("#app"),
  brand: CONFIG.brand,
  navItems: [{ id: "tableau", label: "Tableau de bord" }, { id: "marche", label: "Marché" }, { id: "portefeuille", label: "Portefeuille" }, { id: "performance", label: "Performance" }, { id: "risque", label: "Risque" }, { id: "calculs", label: "Calculs" }],
  views: ["tableau", "marche", "portefeuille", "performance", "risque", "calculs", "depart"],
  shareConfig: { title: "Simulateur de gestion de portefeuille", text: "Gère un portefeuille fictif et vois l'effet de chaque décision.", url: CONFIG.canonicalUrl },
  searchSuggestions: CONFIG.searchSuggestions,
  disclaimerHtml: "Outil pédagogique, sans conseil en investissement. Les sociétés citées existent, mais leurs cours, résultats et événements sont simulés et sans lien avec la réalité. Aucune n'est partenaire du site.",
  onViewChange: (view, opts) => { if (!opts.routed) go(ctx ? view : "depart"); },
  onSearchSelect: hit => ctx && (hit.page ? ctx.go(hit.page) : hit.calc ? ctx.go("calculs", hit.calc) : hit.explain ? explain(hit.explain) : ctx.openInstrument(hit.id))
});
setFxEnabled(false, false); // le curseur dessiné cacherait les chiffres
const PAGES = { performance: "Performance : d'où vient l'écart avec l'indice, mois par mois, frais, change", risque: "Risque : perte possible, contributions, corrélations, diversification" };
const NOTIONS = { valeur: "Valeur du portefeuille", performance: "Performance, TWR, écart avec l'indice", volatilite: "Volatilité, risque", var: "VaR, Expected Shortfall, perte possible", beta: "Bêta", te: "Écart de suivi (tracking error)", duration: "Duration, DV01, hausse des taux, convexité", mandat: "Mandat, limites, politique d'investissement", frais: "Frais, commission, écart achat-vente", latent: "Plus-value latente, PRU, prix de revient", realise: "Plus-value réalisée", revenus: "Coupons, intérêts, taux sans risque" };
shell.setSearchIndex([...Object.entries(PAGES).map(([k, text]) => ({ page: k, text, normText: norm(text), mapTitle: "", modName: "Écran", path: [""] })), ...CALCS.map(c => ({ calc: c.id, text: c.title, normText: norm(c.title), mapTitle: "", modName: "Calcul", path: ["avec tes chiffres ou en exercice"] })), ...Object.entries(NOTIONS).map(([k, text]) => ({ explain: k, text, normText: norm(text), mapTitle: "", modName: "Explication", path: ["avec tes chiffres"] })), ...INSTRUMENTS.map(i => ({ id: i.id, text: i.name, normText: norm(`${i.name} ${i.listing || ""}`), mapTitle: SECTORS[i.sector], modName: regionOf(i), path: [SECTORS[i.sector]] }))]);

$(".fp-main-col").insertBefore(Object.assign(document.createElement("div"), { className: "ge-timebar", hidden: true }), $("#fp-main"));
const bar = $(".ge-timebar");
bar.setAttribute("role", "toolbar");
bar.setAttribute("aria-label", "Temps et essais");
bar.innerHTML = `<span class="ge-date ge-num"></span>
  <button type="button" class="fp-btn fp-btn-sm" data-step="1" aria-label="Avancer d'un jour"><span>+1 j<span class="ge-long">our</span></span></button>
  <button type="button" class="fp-btn fp-btn-sm" data-step="5" aria-label="Avancer d'une semaine"><span>+1 sem<span class="ge-long">aine</span></span></button>
  <button type="button" class="fp-btn fp-btn-sm" data-step="mois" aria-label="Avancer d'un mois">+1 mois</button>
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
  if (!hidePanel("#ge-explain") && !hidePanel("#ge-games")) whatIfPanel.close(true);
});

function explain(key, arg) {
  const { title, html } = explanationHtml(ctx, key, arg, CONFIG.cfaBase);
  $("#ge-explain").innerHTML = `<div class="ge-panel-head"><h2 class="fp-h2" tabindex="-1" style="outline:0">${title}</h2><button type="button" class="fp-btn fp-btn-sm" data-close>Fermer</button></div><div class="ge-panel-body">${html}</div>`;
  $("[data-close]", $("#ge-explain")).addEventListener("click", () => hidePanel("#ge-explain"));
  $$("[data-go]", $("#ge-explain")).forEach(b => b.addEventListener("click", () => { const [view, sub] = b.dataset.go.split("/"); hidePanel("#ge-explain"); if (view === "titre") ctx.openInstrument(sub); else go(view, sub); }));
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
    compare: other ? photo(other) : null,
    evaluate: (targets, mode) => whatIf(m, t, now, targets, mode, profile.equityShare).snap,
    explain, go, placeOrders, cancelOrder, setCompare,
    canUndo, undoText, undo: undoOrders, openOrders: () => { showOrders(); go("portefeuille"); },
    nextMonth: () => { stop(); advance(nextMonth()); },
    openWhatIf: (targets, mode) => { stop(); whatIfPanel.open(targets, mode); },
    openInstrument: id => go("marche", id),
    cfaBase: CONFIG.cfaBase, calcs: () => state.calcs || {},
    calcDone: id => { state.calcs = { ...state.calcs, [id]: true }; store.save(); },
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
  if (route.view !== from && !stripUndo()) news = null;
  shell.setView(route.view, { routed: true });
  $(`.fp-mobile-tab[data-view="${route.view}"]`)?.scrollIntoView({ block: "nearest", inline: "center" });
  hidePanel("#ge-explain");
  if (matchMedia("(max-width: 1023px)").matches) whatIfPanel.close();
  render();
}
window.addEventListener("hashchange", applyRoute);

function canUndo() {
  const last = ctx?.pf.orders.at(-1);
  return !!last && last.d === ctx.t && !!last.group?.startsWith("o");
}

const stripUndo = () => canUndo() && ctx.pf.orders.at(-1).group === newsGroup;
/** Ce que l'annulation déferait, en clair. */
function undoText() {
  const list = ctx.pf.orders.filter(o => o.group === ctx.pf.orders.at(-1).group);
  return `${list.slice(0, 2).map(o => `${o.side} de ${num(o.qty, 0)} ${BY_ID[o.id].name}`).join(", ")}${list.length > 2 ? ` et ${list.length - 2} autres ordres` : ""}`;
}

function render() {
  const first = !ctx;
  document.body.classList.toggle("ge-first", first);
  bar.hidden = first;
  strip.hidden = first || !news || route.view === "calculs";
  if (first) { renderStart($("#view-depart"), create); return; }
  const { m, t, pf } = ctx;
  VIEWS[route.view]($(`#view-${route.view}`), ctx, route.sub);
  const total = m.N - 1 - m.T0;
  shell.updateProgress(Math.round((100 * (t - m.T0)) / total), shortDate(m.days[t]), `Marché simulé n° ${m.seed}, jusqu'à fin 2031`);
  $(".ge-date", bar).textContent = date(m.days[t]);
  $("[data-games]", bar).textContent = "";
  $("[data-games]", bar).setAttribute("aria-label", `Mes portefeuilles, affiché : ${pf.name}`);
  $("[data-games]", bar).innerHTML = `<span class="ge-long">${esc(pf.name)} ▾</span><span class="ge-short">Comptes</span>`;
  $("[data-play]", bar).textContent = timer ? "❚❚" : "▶";
  $("[data-play]", bar).insertAdjacentHTML("beforeend", `<span class="ge-long">${timer ? "Pause" : "Lecture"}</span>`);
  $("[data-play]", bar).setAttribute("aria-label", timer ? "Mettre en pause" : "Lecture continue");
  $$("[data-step], [data-play]", bar).forEach(b => { b.disabled = t >= m.N - 1; });
  if (news) {
    const last = pf.orders.at(-1);
    strip.innerHTML = `<div class="ge-strip" style="margin-bottom:18px"><div>${news}</div><div class="fp-row" style="gap:8px">${stripUndo() ? `<button type="button" class="fp-btn fp-btn-sm" data-undo>Annuler ${pf.orders.filter(o => o.group === last.group).length > 1 ? "ces ordres" : "cet ordre"}</button>` : ""}<button type="button" class="ge-x" data-hide aria-label="Masquer ce message">×</button></div></div>`;
    $("[data-undo]", strip)?.addEventListener("click", undoOrders);
    $("[data-hide]", strip).addEventListener("click", () => { news = null; render(); });
  }
}
function update() { store.save(); derive(); render(); whatIfPanel.refresh(); }

/* ---------- Le temps ---------- */
/** Avance de n séances. En lecture continue, le bilan part du début de la lecture : `since`. */
function advance(n, since) {
  const state = store.get(), t0 = ctx.t;
  const t1 = Math.min(t0 + n, ctx.m.N - 1);
  if (t1 === t0) { stop(); return; }
  const before = since || ctx;
  state.day += t1 - t0;
  derive();
  tellPeriod(before);
  store.save();
  render();
  whatIfPanel.refresh();
}

/** Bandeau : ce qui a fait bouger le portefeuille depuis `before`. */
function tellPeriod(before) {
  const t1 = ctx.t;
  lastBefore = before;
  const gainEur = ctx.snap.value - before.snap.value;
  const events = eventImpacts(ctx.m, ctx.pf, before.t, t1);
  const touched = events.filter(e => e.touched).sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));
  const missed = events.length - touched.length;
  const executed = ctx.now.fills.filter(f => f.t > before.t);
  const lineGains = periodPnl(ctx.m, before.now, ctx.now, before.t, t1).filter(x => Math.abs(x.pnl) > 0.5).sort((a, b) => Math.abs(b.pnl) - Math.abs(a.pnl));
  const main = lineGains.slice(0, 4), rest = Math.round(gainEur) - main.reduce((s, x) => s + Math.round(x.pnl), 0);
  const tell = list => list.map(x => `${esc(BY_ID[x.id].name)} ${gain(x.pnl, signedEur(x.pnl))}`).join(", ");
  const lines = [
    ...(main.length ? [`<li><b>D'où ça vient :</b> ${tell(main)}${lineGains.length > 4 ? `, le reste ${gain(rest, signedEur(rest))}` : ""}</li>`] : []),
    ...touched.slice(0, 3).map(e => `<li>${esc(e.text)}. Effet sur toi : ${gain(e.impact, signedEur(e.impact))}</li>`),
    ...executed.slice(0, 3).map(f => `<li>${{ coupon: "Coupon reçu de", remboursement: "Remboursement de", achat: "Ordre limité passé : acheté", vente: "Ordre limité passé : vendu" }[f.side]} ${f.local ? `${num(f.qty, 0)} ` : ""}${esc(BY_ID[f.id].name)}${f.local ? ` à ${local(f.local, BY_ID[f.id].ccy)}` : ` : ${signedEur(f.cash)}`}</li>`),
    ...ctx.now.refused.filter(o => o.t > before.t).map(o => `<li>Ordre limité refusé sur ${esc(BY_ID[o.id].name)} : ${esc(o.why)}</li>`),
    ...(missed ? [`<li class="fp-muted">${missed}${touched.length ? ` autre${missed > 1 ? "s" : ""}` : ""} événement${missed > 1 ? "s" : ""} sans effet sur toi : ${esc(events.filter(e => !e.touched).slice(0, 2).map(e => BY_ID[e.id]?.name || "taux").join(", "))}${missed > 2 ? "…" : ""}</li>`] : [])
  ].slice(0, timer ? 1 : undefined); // en lecture, une seule ligne : la page ne saute pas
  news = `<b>Du ${date(ctx.m.days[before.t])} au ${date(ctx.m.days[t1])} : ${gain(gainEur, `${signedEur(gainEur)} (${signedPct(gainEur / before.snap.value)})`)}</b>${lines.length ? `<ul>${lines.join("")}</ul>` : `<div class="fp-muted">Aucun événement marquant.</div>`}`;
}
function stop() { if (timer) { clearInterval(timer); timer = null; if (ctx) { if (news && lastBefore) tellPeriod(lastBefore); render(); } } }
$$("[data-step]", bar).forEach(b => b.addEventListener("click", () => { stop(); advance(b.dataset.step === "mois" ? nextMonth() : Number(b.dataset.step)); }));
/** Séances jusqu'au même jour du mois suivant (ou la première séance après lui). */
function nextMonth() {
  const { m, t } = ctx, d = new Date(m.days[t]);
  const goal = Math.min(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()), Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 2, 0));
  let i = t + 1;
  while (i < m.N - 1 && m.days[i] < goal) i++;
  return i - t;
}
$("[data-play]", bar).addEventListener("click", () => { if (timer) stop(); else { const since = ctx; timer = setInterval(() => advance(1, since), 900); advance(1, since); } });
document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
$("[data-whatif]", bar).addEventListener("click", () => {
  if (whatIfPanel.isOpen()) { whatIfPanel.close(true); return; }
  const id = route.sub.split("/").at(-1); // depuis la fiche d'un titre, l'essai porte sur ce titre
  if (Object.hasOwn(BY_ID, id)) ctx.openWhatIf(...(ctx.snap.items.some(l => l.id === id) ? [{ [id]: ctx.snap.items.find(l => l.id === id).weight }, "liquidites"] : buyTarget(ctx, id)));
  else ctx.openWhatIf();
});

/* ---------- Ordres ---------- */
/** `goals` : poids visés dans « Et si ? ». Ils deviennent les poids cibles du portefeuille. */
function placeOrders(orders, goals = {}) {
  // Au téléphone, la barre du temps réapparaît sous le bouton : un second appui ne doit pas avancer la date.
  bar.inert = true;
  setTimeout(() => { bar.inert = false; }, 700);
  const group = `o${Date.now().toString(36)}`;
  const before = ctx;
  ctx.pf.orders.push(...orders.map(o => ({ d: before.t, id: o.id, side: o.side, qty: o.qty, ...(o.limit ? { limit: o.limit } : {}), group })));
  ctx.pf.undo = { group, targets: { ...ctx.pf.targets } };
  for (const [id, w] of Object.entries(goals)) ctx.pf.targets[id] = Math.round(w * 1000) / 1000;
  derive();
  const waiting = ctx.now.pending.filter(o => o.group === group).length;
  const done = ctx.now.fills.filter(f => f.group === group);
  const asked = done.filter(f => f.id in goals), lead = (asked.length ? asked : done).slice(0, 3), rest = done.length - lead.length;
  const text = lead.map((f, i) => `${i && lead[i - 1].side === f.side ? "" : f.side === "achat" ? (i ? "acheté " : "Acheté ") : i ? "vendu " : "Vendu "}${num(f.qty, 0)} ${esc(BY_ID[f.id].name)}`).join(", ");
  newsGroup = group;
  const order = orders[0];
  news = `<b>${waiting ? `Ordre placé : ${order.side === "achat" ? "acheter" : "vendre"} ${num(order.qty, 0)} ${esc(BY_ID[order.id].name)} à ${local(order.limit, BY_ID[order.id].ccy)} ou ${order.side === "achat" ? "moins" : "mieux"}.` : `${text}${rest ? ` et ${rest} ajustement${rest > 1 ? "s" : ""} sur tes autres lignes` : ""}.`}</b>${done.length ? `<div class="fp-muted">Frais : ${num(done.reduce((s, f) => s + f.cost, 0), 2)} €. VaR 95 %, 1 jour : ${eur(before.snap.risk.varEur)} → ${eur(ctx.snap.risk.varEur)}.</div>` : ""}<div class="fp-muted">${waiting ? "Il attend son cours. Tu peux l'annuler à tout moment dans Portefeuille, onglet Ordres." : "Tu peux annuler tant que le temps n'a pas avancé, ici ou dans Portefeuille, onglet Ordres."}</div>`;
  store.save();
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function undoOrders() {
  const last = ctx.pf.orders.at(-1);
  ctx.pf.orders = ctx.pf.orders.filter(o => o.group !== last.group);
  if (ctx.pf.undo?.group === last.group) ctx.pf.targets = ctx.pf.undo.targets;
  delete ctx.pf.undo;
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
    rename: (id, name) => { if (name) state.portfolios.find(p => p.id === id).name = name; redraw(); },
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
if (store.get().portfolios?.length && !isValid(store.get())) { const old = store.get().version === 1; store.reset(); showToast(old ? "Le marché a changé de titres : on repart de zéro." : "La sauvegarde du navigateur était abîmée : on repart de zéro."); }
derive();
applyRoute();
