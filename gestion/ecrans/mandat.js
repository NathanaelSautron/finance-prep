/* finance-prep · gestion/ecrans/mandat.js : « Est-ce conforme à ce que j'ai promis ? » : politique, journal, rapport */

import { $, $$, esc } from "../../shared/js/utils.js";
import { BY_ID, CLASSES } from "../moteur/univers.js";
import { PROFILES, OBJECTIVES, policyOf, fixRule } from "../moteur/mandat.js";
import { SCENARIOS, applyScenario } from "../moteur/scenarios.js";
import { ratios } from "../moteur/calculs.js";
import { period, causes } from "./performance.js";
import { hedgeName } from "./couverture.js";
import { eur, pct, num, points, signedEur, signedPct, gain, date, shortDate, parsePct } from "./format.js";

export const TABS = { regles: "Mes règles", journal: "Journal", rapport: "Rapport" };
const FIELDS = [["line", "Poids maximal d'un titre", 0], ["equityMin", "Part d'actions, minimum", 0], ["equityMax", "Part d'actions, maximum", 0], ["vol", "Volatilité maximale", 0], ["foreign", "Titres cotés hors euro, maximum", 0], ["cash", "Liquidités, minimum", 0]];

/** Décisions prises, de la plus récente à la plus ancienne : ordres et couvertures passés ensemble. */
export function decisions(pf) {
  const by = new Map(), at = (group, d) => { if (!by.has(group)) by.set(group, { group, d, orders: [], hedges: [], closed: [] }); return by.get(group); };
  pf.orders.filter(o => o.group?.startsWith("o")).forEach(o => at(o.group, o.d).orders.push(o));
  (pf.hedges || []).forEach(h => { at(h.group, h.d).hedges.push(h); if (h.endGroup) at(h.endGroup, h.end).closed.push(h); });
  return [...by.values()].map(x => ({ ...x, note: pf.notes?.[x.group] || "", mark: pf.marks?.[x.group] })).sort((a, b) => b.d - a.d || (a.group < b.group ? 1 : -1));
}
const verb = o => `${o.side === "achat" ? "Achat" : "Vente"} de ${num(o.qty, 0)} ${BY_ID[o.id].name}${o.limit ? " à cours limité" : ""}`;
export function told(m, x) {
  const all = [...x.orders.map(verb), ...x.hedges.map(h => `Couverture : ${hedgeName(m, h)}`), ...x.closed.map(h => `Clôture : ${hedgeName(m, h)}`)];
  return all.slice(0, 3).map((x, i) => (i ? x[0].toLowerCase() + x.slice(1) : x)).join(", ") + (all.length > 3 ? ` et ${all.length - 3} autres` : "");
}
const crash = ctx => applyScenario(ctx.m, ctx.t, ctx.snap, SCENARIOS.krach, ctx.profile.equityShare).rate;

export function renderMandate(el, ctx, sub = "") {
  const tab = Object.hasOwn(TABS, sub) ? sub : "regles", { broken } = ctx;
  el.innerHTML = `<div class="fp-page-head no-print"><div><div class="fp-kicker">${esc(ctx.pf.name)} · ${date(ctx.m.days[ctx.t])}</div><h1 class="fp-h1" style="margin-top:2px">Est-ce conforme à ce que j'ai promis\u00a0?</h1></div></div>
    <div class="ge-seg ge-tabs is-three no-print" role="group" aria-label="Partie">${Object.entries(TABS).map(([k, l]) => `<button type="button" data-part="${k}" aria-pressed="${k === tab}">${l}</button>`).join("")}</div><div class="fp-stack" style="gap:16px" data-part-body></div>`;
  $$("[data-part]", el).forEach(b => b.addEventListener("click", () => ctx.go("mandat", b.dataset.part)));
  const body = $("[data-part-body]", el);
  ({ regles: renderRules, journal: renderJournal, rapport: renderReport })[tab](body, ctx, broken);
}

/* ---------- Règles ---------- */
function renderRules(el, ctx, broken) {
  const { pf, snap, rules } = ctx, policy = policyOf(pf), thick = rules.filter(r => !r.ok && r.id.startsWith("line")).length;
  el.innerHTML = `
    <section class="fp-card"><p style="font-size:17px"><b>${broken.length ? `Non : ${broken.length} limite${broken.length > 1 ? "s sont dépassées" : " est dépassée"}.` : "Oui, toutes tes limites sont respectées."}</b></p>
      <table class="ge-table ge-cards" style="margin-top:8px"><thead><tr><th>Règle</th><th>Toi</th><th>Limite</th><th></th></tr></thead><tbody>${rules.map((r, i) => `<tr><td class="is-wide">${esc(r.label)}${r.line && r.value ? `<span class="ge-small">${esc(BY_ID[r.line].name)}</span>` : { crash: `<span class="ge-small">scénario inventé, actions −35 %. <button type="button" class="ge-link" data-crash>Voir le calcul</button></span>`, foreign: `<span class="ge-small">sans regarder ce que contiennent les fonds</span>` }[r.id] || ""}</td><td data-l="Toi"><b>${pct(r.value)}</b></td><td data-l="Limite">${r.kind === "max" ? "au plus" : "au moins"} ${pct(r.limit, 0)}</td><td>${r.ok ? `<span class="ge-up">✓ respectée</span>` : r.id.startsWith("line-") ? `<span class="ge-down">✕ dépassée</span>` : `<button type="button" class="fp-btn fp-btn-sm fp-btn-primary" data-fix="${i}">${r.id === "line" && thick > 1 ? `Corriger ces ${thick} titres` : "Corriger"}</button>`}</td></tr>`).join("")}</tbody></table>
      <p class="fp-sm fp-muted" style="margin-top:8px">« Et si ? » refait ce contrôle avant chaque ordre, et le journal garde le résultat d'avant et d'après.</p></section>
    <section class="fp-card"><h2 class="fp-h3">Ma politique d'investissement</h2><p class="fp-sm fp-muted" style="margin-top:4px">En anglais, investment policy statement (IPS). Écris tes règles à froid : elles servent les jours de panique.</p>
      <div class="ge-settings" style="margin-top:12px">
        <label class="ge-field"><span>Objectif</span><select class="fp-select" data-p="objective">${Object.entries(OBJECTIVES).map(([k, l]) => `<option value="${k}" ${k === policy.objective ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="ge-field"><span>Horizon</span><span class="ge-nowrap"><input class="fp-input ge-weight-input" inputmode="numeric" data-p="horizon" value="${num(policy.horizon, 0)}"> ans</span></label>
        <label class="ge-field"><span>Perte que j'accepte dans un krach</span><span class="ge-nowrap"><input class="fp-input ge-weight-input" inputmode="decimal" data-p="loss" value="${num(100 * policy.loss, 0)}"> %</span></label>
        ${FIELDS.map(([k, l]) => `<label class="ge-field"><span>${l}</span><span class="ge-nowrap"><input class="fp-input ge-weight-input" inputmode="decimal" data-l-key="${k}" placeholder="aucune" value="${policy.limits[k] === undefined ? "" : num(100 * policy.limits[k], Number.isInteger(Math.round(1e4 * policy.limits[k]) / 100) ? 0 : 1)}"> %</span></label>`).join("")}
      </div>
      <p data-word class="fp-sm" style="margin-top:12px">${broken.length ? `<b class="ge-down">✕ Avec ces règles, ${broken.length > 1 ? `${broken.length} limites sont dépassées` : "une limite est dépassée"}.</b> <button type="button" class="ge-link" data-fix="${rules.findIndex(r => !r.ok)}">Corriger</button> ` : `<span class="ge-up">✓ Ton portefeuille respecte ces règles.</span> `}${advice(policy)}</p>
      <p data-wrong class="ge-down fp-sm" role="alert"></p>
      ${pf.policy ? `<button type="button" class="ge-link" data-default style="margin-top:8px">Revenir aux règles du profil ${esc(PROFILES[pf.profile].name)}</button>` : ""}</section>`;
  $$("[data-fix]", el).forEach(b => b.addEventListener("click", () => { const f = fixRule(rules[b.dataset.fix], snap, ctx.evaluate, pf); ctx.openWhatIf(f.targets, f.mode); }));
  $("[data-crash]", el)?.addEventListener("click", () => ctx.go("risque", "scenarios/krach"));
  $("[data-default]", el)?.addEventListener("click", () => ctx.setPolicy(null));
  const save = change => {
    const next = policyOf(pf);
    change(next);
    const { limits: L } = next, bad = L.equityMin !== undefined && L.equityMax !== undefined && L.equityMin > L.equityMax ? "Le minimum d'actions dépasse le maximum." : L.equityMin !== undefined && L.cash !== undefined && L.equityMin + L.cash > 1 ? "Le minimum d'actions et celui de liquidités dépassent 100 %." : "";
    $("[data-wrong]", el).textContent = bad;
    if (!bad) ctx.setPolicy(next);
  };
  $("[data-p=objective]", el).addEventListener("change", e => save(p => { p.objective = e.target.value; }));
  const number = (input, lo, hi, read, put) => input.addEventListener("change", () => { const v = read(input.value), ok = v >= lo && v <= hi; input.setAttribute("aria-invalid", !ok); if (ok) save(p => put(p, v)); else $("[data-wrong]", el).textContent = "Cette valeur n'est pas possible."; });
  number($("[data-p=horizon]", el), 1, 60, x => Math.round(Number(x.replace(",", "."))), (p, v) => { p.horizon = v; });
  number($("[data-p=loss]", el), 0.01, 1, parsePct, (p, v) => { p.loss = v; });
  $$("[data-l-key]", el).forEach(i => i.addEventListener("change", () => { const k = i.dataset.lKey; if (!i.value.trim() && k !== "line" && k !== "foreign") { save(p => { delete p.limits[k]; }); return; } const v = parsePct(i.value), ok = v >= 0 && v <= 1; i.setAttribute("aria-invalid", !ok); if (ok) save(p => { p.limits[k] = v; }); else $("[data-wrong]", el).textContent = "Entre un pourcentage entre 0 et 100."; }));
}
/** Cohérence entre horizon, tolérance et limites : une remarque, jamais un conseil sur mesure. */
function advice(p) {
  const top = p.limits.equityMax ?? 1;
  if (p.horizon <= 3 && top > 0.4) return `<b>À vérifier :</b> avec un horizon de ${p.horizon} an${p.horizon > 1 ? "s" : ""}, ${pct(top, 0)} d'actions laisse peu de temps pour se remettre d'un krach.`;
  if (0.35 * (p.limits.equityMin ?? 0) > p.loss) return `<b>À vérifier :</b> ta part minimale d'actions suffit à perdre plus que ${pct(p.loss, 0)} dans un krach de 35 %.`;
  if (p.objective === "preservation" && top > 0.5) return "<b>À vérifier :</b> préserver ton capital et accepter plus de la moitié en actions vont mal ensemble.";
  return "Tes règles ne se contredisent pas entre elles.";
}

/* ---------- Journal ---------- */
function renderJournal(el, ctx) {
  const { m, pf } = ctx, list = decisions(pf);
  el.innerHTML = list.length ? `<p>Relis tes raisons quelques mois plus tard : une bonne décision peut mal tourner, et une mauvaise réussir.</p>${list.map(x => {
    const k = x.mark, fine = n => (n ? `✕ ${num(n, 0)} écart${n > 1 ? "s" : ""}` : "✓ conforme"), since = ctx.now.values[x.d - pf.start];
    return `<section class="fp-card" data-entry="${esc(x.group)}"><div class="ge-card-head"><div><b>${esc(told(m, x))}</b><div class="fp-sm fp-muted">${date(m.days[x.d])}</div></div>${ctx.t > x.d ? `<span class="fp-sm">Ton portefeuille depuis : ${gain(ctx.snap.value / since - 1, signedPct(ctx.snap.value / since - 1))}</span>` : ""}</div>
      ${k ? `<p class="fp-sm" style="margin-top:6px">VaR 95 %, 1 jour : ${eur(k.v0)} → ${eur(k.v1)}. Mandat : ${fine(k.b0)} → ${fine(k.b1)}.</p>` : ""}
      <label class="fp-sm" style="display:block;margin-top:10px">Ma raison<textarea class="fp-textarea fp-textarea-full" rows="2" maxlength="600" placeholder="Pourquoi ai-je fait ça ?" data-note="${esc(x.group)}">${esc(x.note)}</textarea></label><p class="fp-sm ge-up" data-kept role="status" style="min-height:1.4em"></p></section>`; }).join("")}`
    : `<section class="fp-card"><p>Aucune décision pour l'instant. Chaque ordre que tu passes arrive ici, avec ton risque avant et après, et la raison que tu notes.</p><button type="button" class="fp-btn fp-btn-primary" data-first style="margin-top:12px">Essayer une décision</button></section>`;
  $$("[data-note]", el).forEach(a => {
    const said = $("[data-kept]", a.closest("section"));
    const keep = () => { clearTimeout(wait); pf.notes = { ...pf.notes, [a.dataset.note]: a.value.trim() }; ctx.save(); said.textContent = "✓ Enregistré, repris dans ton rapport"; };
    let wait = 0;
    a.addEventListener("input", () => { said.textContent = ""; clearTimeout(wait); wait = setTimeout(keep, 500); });
    a.addEventListener("change", keep);
  });
  $("[data-first]", el)?.addEventListener("click", () => ctx.openWhatIf());
}

/* ---------- Rapport ---------- */
let span = "1a";
function renderReport(el, ctx) {
  const { m, t, pf, snap, profile, rules, broken } = ctx, policy = policyOf(pf);
  if (t === pf.start) {
    el.innerHTML = `<section class="fp-card"><p>Ton portefeuille démarre aujourd'hui. Avance d'un mois pour avoir une période à raconter.</p><button type="button" class="fp-btn fp-btn-primary" data-ahead style="margin-top:12px">Avancer d'un mois</button></section>`;
    $("[data-ahead]", el).addEventListener("click", ctx.nextMonth);
    return;
  }
  const a = period(ctx, span), mine = a.end / a.start - 1, bench = a.bench / a.start - 1, gap = mine - bench, list = causes(a, profile.equityShare), x = ratios(m, t, pf, ctx.now.values, profile.equityShare);
  const done = decisions(pf).filter(d => d.d > a.from || a.from === pf.start), risky = [...snap.items].sort((p, q) => q.riskShare - p.riskShare).slice(0, 5), others = snap.items.length > 5 ? snap.items.filter(l => !risky.includes(l)) : [], k = snap.risk;
  const table = (head, rows) => `<table class="ge-table"><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  el.innerHTML = `
    <div class="ge-card-head no-print"><div class="ge-seg" role="group" aria-label="Période">${[["1m", "1 mois"], ["6m", "6 mois"], ["1a", "1 an"], ["max", "Tout"]].map(([key, l]) => `<button type="button" data-span="${key}" aria-pressed="${key === span}">${l}</button>`).join("")}</div><button type="button" class="fp-btn fp-btn-primary" data-print>Imprimer ou enregistrer en PDF</button></div>
    <article class="fp-card ge-report">
      <header><div class="fp-kicker">Rapport de gestion · portefeuille fictif, marché simulé</div><h2 class="fp-h1">${esc(pf.name)}</h2><p class="fp-muted">Du ${date(m.days[a.from])} au ${date(m.days[t])}</p></header>
      <section><h3 class="fp-h3">L'essentiel</h3><p>Le portefeuille vaut <b>${eur(snap.value)}</b>. Il a fait ${signedPct(mine)} sur la période, contre ${signedPct(bench)} pour son indice, soit ${points(gap, 2)} avant arrondi. ${list.length ? `La première cause d'écart est «\u00a0${esc(list[0].label.toLowerCase())}\u00a0» (${signedEur(list[0].value)}).` : ""} ${broken.length ? `${broken.length} limite${broken.length > 1 ? "s" : ""} du mandat ${broken.length > 1 ? "sont dépassées" : "est dépassée"} à cette date.` : "Le mandat est respecté à cette date."}</p></section>
      <section><h3 class="fp-h3">Le mandat</h3><p>${OBJECTIVES[policy.objective]}, à horizon ${num(policy.horizon, 0)} ans, en acceptant de perdre jusqu'à ${pct(policy.loss, 0)} dans un krach. Indice : ${pct(profile.equityShare, 0)} actions monde, ${pct(1 - profile.equityShare, 0)} obligations en euros.</p>
        ${table(["Règle", "Portefeuille", "Limite", ""], rules.map(r => [esc(r.label), pct(r.value), `${r.kind === "max" ? "≤" : "≥"}\u00a0${pct(r.limit, 0)}`, r.ok ? "✓" : "✕ dépassée"]))}</section>
      <div class="ge-report-two"><section><h3 class="fp-h3">D'où vient l'écart</h3>${table(["Cause", "Effet"], [...list.map(c => [esc(c.label), signedEur(c.value)]), ["<b>Écart total</b>", `<b>${signedEur(a.gap)}</b>`]])}</section>
        <section><h3 class="fp-h3">Allocation</h3>${table(["Classe", "Poids"], Object.entries({ ...CLASSES, couverture: "Puts" }).filter(([c]) => snap.classes[c] > 0).map(([c, l]) => [l, pct(snap.classes[c])]))}</section></div>
      <div class="ge-report-two"><section><h3 class="fp-h3">Le risque aujourd'hui</h3>${table(["Mesure", "Portefeuille"], [["Volatilité par an", pct(k.vol)], ["VaR 95 %, 1 jour, historique", `${eur(k.varEur)} (${pct(k.varRate, 2)})`], ["Perte moyenne au-delà", eur(k.es * snap.value)], ["Bêta", num(k.beta)], ["Écart de suivi", pct(k.te)], ["Perte dans un krach (scénario)", signedEur(crash(ctx) * snap.value)], ...(x ? [["Sharpe, dernière année", `${num(x.mine.sharpe)} (indice ${num(x.bench.sharpe)})`]] : [])])}</section>
        <section><h3 class="fp-h3">Qui porte le risque</h3>${risky.length ? table(["Ligne", "Poids", "Risque"], [...risky.map(l => [esc(BY_ID[l.id].name), pct(l.weight), pct(l.riskShare)]), ...(others.length ? [[`Les ${others.length} autres lignes`, pct(others.reduce((s, l) => s + l.weight, 0)), pct(others.reduce((s, l) => s + l.riskShare, 0))]] : []), ...(snap.hedges.length ? [["Couvertures", "", pct(snap.hedgeShare)]] : [])]) : "<p>Aucun titre en portefeuille.</p>"}</section></div>
      <section><h3 class="fp-h3">Décisions de la période</h3>${done.length ? `<ul class="ge-done">${done.map(d => `<li><b>${shortDate(m.days[d.d])} : ${esc(told(m, d))}.</b> ${d.note ? esc(d.note) : `<span class="fp-muted">Raison non notée.</span>`}</li>`).join("")}</ul>` : "<p>Aucune décision sur cette période.</p>"}</section>
      <footer class="fp-sm fp-muted">Volatilité, VaR, bêta et écart de suivi : poids d'aujourd'hui sur 504 séances, 252 séances par an. Cours, résultats et événements simulés, sans lien avec la réalité des sociétés citées. Document pédagogique, sans conseil en investissement.</footer>
    </article>`;
  $$("[data-span]", el).forEach(b => b.addEventListener("click", () => { span = b.dataset.span; renderReport(el, ctx); $(`[data-span="${span}"]`, el).focus(); }));
  $("[data-print]", el).addEventListener("click", () => window.print());
}
