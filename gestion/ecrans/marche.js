/* finance-prep · gestion/ecrans/marche.js : « Que puis-je acheter ? », puis la fiche d'un titre */

import { $, $$, esc, norm } from "../../shared/js/utils.js";
import { INSTRUMENTS, BY_ID, CLASSES, SECTORS, REGIONS, RECENT_LISTING, regionOf } from "../moteur/univers.js";
import { isAlive, compound, priceEur } from "../moteur/marche.js";
import { instrumentStats } from "../moteur/risque.js";
import { yieldToMaturity } from "../moteur/obligations.js";
import { quoteOrder } from "../moteur/portefeuille.js";
import { cashFloor } from "../moteur/mandat.js";
import { unitCost } from "../moteur/et-si.js";
import { eur, pct, num, local, signedPct, signedEur, gain, date } from "./format.js";
import { lineChart, rangeButtons, rangeStart } from "./graphiques.js";
import { kpi, wireExplain } from "./tableau.js";
import { eventsBetween } from "../moteur/marche.js";

const CHIPS = [["tous", "Tout"], ["actions", "Actions"], ["obligations", "Obligations"], ["fonds", "Fonds"], ["or", "Or"]];
/** Tri par taille : les grandes sociétés d'abord, puis fonds, or et obligations. */
const sizeOf = i => i.cap || { fund: 3, gold: 2, bond: 1 }[i.kind];
const COLUMNS = [["name", "Titre"], ["price", "Cours"], ["day", "1 jour"], ["year", "1 an"], ["vol", "Volatilité"], ["weight", "Dans ton portefeuille"]];
const MONEY = { EUR: "euros", USD: "dollars", GBP: "livres", JPY: "yens" };
const plain = (label, value, sub) => `<div class="ge-kpi is-plain"><span class="ge-kpi-label">${label}</span><span class="ge-kpi-value">${value}</span>${sub ? `<span class="ge-kpi-sub">${sub}</span>` : ""}</div>`;
const ui = { chip: "tous", sector: "", region: "", q: "", sort: "size", dir: -1, range: "1a" };

/** Poids visé par le bouton « Acheter » : 2 points de plus, dans la limite des liquidités que le mandat laisse libres. */
export function buyTarget(ctx, id) {
  const w = ctx.snap.items.find(l => l.id === id)?.weight || 0;
  const step = Math.max(0.02, (1.2 * unitCost(ctx.m, ctx.t, id)) / ctx.snap.value);
  const room = (ctx.snap.cashWeight - cashFloor(ctx.pf.profile)) * 0.995;
  // Sans liquidités, l'achat est proposé en prenant sur les autres lignes.
  return room >= (1.2 * unitCost(ctx.m, ctx.t, id)) / ctx.snap.value ? [{ [id]: w + Math.min(step, room) }, "liquidites"] : [{ [id]: w + step }, "prorata"];
}

export function renderMarket(el, ctx, sub) {
  if (sub && BY_ID[sub]) return renderInstrument(el, ctx, sub);
  if (CHIPS.some(c => c[0] === sub)) { ui.chip = sub; ui.sector = ""; ui.q = ""; ui.region = ""; }
  const { m, t, snap } = ctx, yearAgo = rangeStart(m.days, t, "1a");
  const data = INSTRUMENTS.filter(i => isAlive(m, i.id, t)).map(i => ({
    i, name: i.name, size: sizeOf(i), price: priceEur(m, i.id, t), day: m.ret[i.id][t], year: compound(m.ret[i.id], yearAgo, t),
    vol: instrumentStats(m, t, i.id, null, 1).vol, weight: snap.items.find(l => l.id === i.id)?.weight || 0
  }));

  el.innerHTML = `
    <div class="fp-page-head"><div><div class="fp-kicker">${data.length} titres · cours simulés · ${date(m.days[t])}</div><h1 class="fp-h1" style="margin-top:2px">Que puis-je acheter ?</h1></div></div>
    <section class="fp-card">
      <div class="ge-filters">
        <input type="search" class="fp-input" placeholder="Chercher un titre" aria-label="Chercher un titre" value="${esc(ui.q)}">
        <div class="ge-seg" role="group" aria-label="Classe d'actifs">${CHIPS.map(([k, l]) => `<button type="button" data-chip="${k}" aria-pressed="${k === ui.chip}">${l}</button>`).join("")}</div>
        <select class="fp-select" data-f="sector" aria-label="Secteur"><option value="">Tous les secteurs</option>${Object.entries(SECTORS).filter(([k]) => !k.startsWith("fonds") && k !== "or").map(([k, l]) => `<option value="${k}" ${k === ui.sector ? "selected" : ""}>${l}</option>`).join("")}</select>
        <select class="fp-select" data-f="region" aria-label="Région"><option value="">Toutes les régions</option>${Object.entries(REGIONS).map(([k, l]) => `<option value="${k}" ${k === ui.region ? "selected" : ""}>${l}</option>`).join("")}</select>
        <select class="fp-select ge-only-small" data-sort-select aria-label="Trier par">${[["size", "Taille"], ...COLUMNS].map(([k, l]) => `<option value="${k}" ${k === ui.sort ? "selected" : ""}>Trier : ${l.toLowerCase()}</option>`).join("")}</select>
      </div>
      <p class="ge-note" style="margin-top:12px"><b>Vraies sociétés, cours inventés.</b> Les prix, résultats et événements sont simulés : ils ne disent rien des vraies actions.</p>
      <table class="ge-table ge-cards" style="margin-top:10px"><thead><tr>${COLUMNS.map(([k, l]) => `<th><button type="button" data-sort="${k}">${l}</button></th>`).join("")}<th><span class="sr-only">Action</span></th></tr></thead><tbody></tbody></table>
      <p class="fp-sm fp-muted" style="margin-top:10px">De la plus grande société à la plus petite. Rendements en euros, change et coupons compris. Volatilité sur deux ans.</p>
    </section>`;
  const body = $("tbody", el);
  const list = () => {
    const q = norm(ui.q).trim();
    const rows = data.filter(({ i }) => (ui.chip === "tous" || (ui.chip === "fonds" ? i.kind === "fund" : i.cls === ui.chip && i.kind !== "fund")) && (!ui.sector || i.sector === ui.sector) && (!ui.region || regionOf(i) === REGIONS[ui.region]) && (!q || norm(`${i.name} ${i.listing || ""} ${SECTORS[i.sector]} ${regionOf(i)}`).includes(q)))
      .sort((a, b) => ui.dir * (ui.sort === "name" ? a.name.localeCompare(b.name, "fr") : a[ui.sort] - b[ui.sort]));
    $$("[data-sort]", el).forEach(b => { const on = b.dataset.sort === ui.sort; b.setAttribute("aria-pressed", on); b.textContent = COLUMNS.find(c => c[0] === b.dataset.sort)[1] + (on ? (ui.dir > 0 ? " ↑" : " ↓") : ""); });
    body.innerHTML = rows.map(({ i, day, year, vol, weight }) => `<tr class="is-link" data-id="${i.id}">
      <td class="is-name"><button type="button" class="ge-name">${esc(i.name)}</button><span class="ge-small">${esc(SECTORS[i.sector])} · ${esc(regionOf(i))}${weight ? ` <b class="ge-short">· ${pct(weight)} chez toi</b>` : ""}</span></td>
      <td data-l="Cours">${local(m.price[i.id][t], i.ccy)}</td><td data-l="1 jour" class="ge-hide-s">${gain(day, signedPct(day))}</td><td data-l="1 an">${gain(year, signedPct(year))}</td><td data-l="Volatilité">${pct(vol)}</td>
      <td data-l="Dans ton portefeuille" class="ge-hide-s">${weight ? pct(weight) : "–"}</td><td class="is-act"><button type="button" class="fp-btn fp-btn-sm fp-btn-subtle" data-buy aria-label="Acheter ${esc(i.name)}">Acheter</button></td></tr>`).join("")
      || `<tr><td colspan="7" class="is-wide">Aucun titre ne correspond. <button type="button" class="ge-link" data-clear>Effacer les filtres</button></td></tr>`;
    $("[data-clear]", body)?.addEventListener("click", () => { Object.assign(ui, { chip: "tous", sector: "", region: "", q: "" }); renderMarket(el, ctx); });
  };
  list();
  body.addEventListener("click", e => {
    const id = e.target.closest("tr[data-id]")?.dataset.id;
    if (!id) return;
    if (e.target.closest("[data-buy]")) ctx.openWhatIf(...buyTarget(ctx, id)); else ctx.openInstrument(id);
  });
  $("input[type=search]", el).addEventListener("input", e => { ui.q = e.target.value; list(); });
  $$("[data-chip]", el).forEach(b => b.addEventListener("click", () => { ui.chip = b.dataset.chip; $$("[data-chip]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); list(); }));
  $$("[data-f]", el).forEach(s => s.addEventListener("change", () => { ui[s.dataset.f] = s.value; list(); }));
  $$("[data-sort]", el).forEach(b => b.addEventListener("click", () => { const k = b.dataset.sort; ui.dir = ui.sort === k ? -ui.dir : k === "name" ? 1 : -1; ui.sort = k; list(); }));
  $("[data-sort-select]", el).addEventListener("change", e => { ui.sort = e.target.value; ui.dir = ui.sort === "name" ? 1 : -1; list(); });
}

/** `from` : niveau du portefeuille d'où l'on vient (« actions/technologie »), ou rien depuis le marché. */
export function renderInstrument(el, ctx, id, from) {
  const { m, t, snap } = ctx;
  const ins = BY_ID[id];
  const back = `<button type="button" class="ge-link" data-back>← ${from === undefined ? "Marché" : `Portefeuille${from ? `, ${esc(SECTORS[from.split("/")[1]] || CLASSES[from])}` : ""}`}</button>`;
  const goBack = () => (from === undefined ? ctx.go("marche") : ctx.go("portefeuille", from));
  if (!isAlive(m, id, t)) {
    el.innerHTML = `<div>${back}</div><h1 class="fp-h1">${esc(ins.name)}</h1><p class="fp-card">Cette obligation a été remboursée le ${date(ins.maturity)}.</p>`;
    $("[data-back]", el).addEventListener("click", goBack);
    return;
  }
  const s = instrumentStats(m, t, id, snap.series, ctx.profile.equityShare);
  const line = snap.items.find(l => l.id === id);
  const [targets, mode] = buyTarget(ctx, id);
  const after = ctx.evaluate(targets, mode);
  const yearAgo = rangeStart(m.days, t, "1a");
  const year = compound(m.ret[id], yearAgo, t);
  const news = eventsBetween(m, yearAgo, t).filter(ev => ev.id === id).reverse();
  const bond = ins.kind === "bond";
  const pending = ctx.now.pending.filter(o => o.id === id);
  el.innerHTML = `
    <div>${back}</div>
    <div class="fp-page-head"><div><div class="fp-kicker">${esc(SECTORS[ins.sector])} · ${esc(regionOf(ins))}</div><h1 class="fp-h1" style="margin-top:2px">${esc(ins.name)}</h1>
      <div style="margin-top:5px;font-size:15px" class="ge-num"><b>${local(m.price[id][t], ins.ccy)}</b>${ins.ccy === "EUR" ? "" : ` (${eur(priceEur(m, id, t), 2)})`} · ${gain(m.ret[id][t], signedPct(m.ret[id][t]))} aujourd'hui</div>
      ${ins.kind === "stock" ? `<p class="fp-sm fp-muted" style="margin-top:5px;max-width:68ch"><span class="fp-badge fp-badge-muted">Cours simulé</span> Vraie société (${esc(ins.listing)}), mais prix inventé, parti de ${local(ins.price, ins.ccy)} en janvier 2017.${RECENT_LISTING[id] ? ` En réalité, elle n'est cotée que depuis ${esc(RECENT_LISTING[id]).replace(/^en /, "")} : tout ce passé boursier est fictif.` : ""}</p>` : ""}</div>
      <div class="fp-row"><button type="button" class="fp-btn fp-btn-primary" data-buy>Acheter</button>${line ? `<button type="button" class="fp-btn" data-sell>Vendre</button>` : ""}</div></div>
    <div class="ge-kpis">
      ${bond ? kpi("rendement", "Rendement à l'échéance", pct(yieldToMaturity({ coupon: ins.coupon, maturity: ins.maturity, now: m.days[t], price: m.price[id][t] }), 2), `coupon ${pct(ins.coupon, 2)}, échéance ${date(ins.maturity)}`, id) : plain("Sur un an", signedPct(year), ins.ccy === "EUR" ? "en euros" : `en euros ; ${signedPct(m.price[id][t] / m.price[id][yearAgo] - 1)} en ${MONEY[ins.ccy]}`)}
      ${plain("Volatilité", pct(s.vol), `ton portefeuille : ${pct(snap.risk.vol)}`)}
      ${m.duration[id] ? plain("Duration", num(m.duration[id][t], 1), `si les taux montent de 1 point : ${signedPct(-0.01 * m.duration[id][t])} environ`) : plain("Bêta face à ton indice", num(s.beta), "")}
      ${kpi("correlation", "Corrélation avec toi", s.correlation === null ? "–" : num(s.correlation), s.correlation === null ? "rien à comparer" : s.correlation > 0.7 ? "diversifie peu" : s.correlation > 0.3 ? "diversifie un peu" : "diversifie bien", id)}
    </div>
    <div class="ge-two">
      <section class="fp-card"><div class="ge-card-head"><h2 class="fp-h3">Cours en ${MONEY[ins.ccy]}${bond ? ", pour 100 de nominal" : ""}</h2>${rangeButtons(ui.range)}</div><div data-chart style="margin-top:8px"></div>${bond ? `<p class="fp-sm fp-muted">Le cours inclut le coupon couru : il baisse d'autant le jour où le coupon est versé.</p>` : ""}</section>
      <section class="fp-card fp-stack"><h2 class="fp-h3">Si tu achetais ${pct(targets[id] - (line?.weight || 0))} ${mode === "prorata" ? "en prenant sur tes autres lignes" : "avec tes liquidités"}</h2>
        <table class="ge-table"><tbody>
          <tr><td>Volatilité</td><td>${pct(snap.risk.vol)} → <b>${pct(after.risk.vol)}</b></td></tr>
          <tr><td>VaR 95 %, 1 jour</td><td>${eur(snap.risk.varEur)} → <b>${eur(after.risk.varEur)}</b></td></tr></tbody></table>
        <button type="button" class="fp-btn" data-buy>Ajuster dans « Et si ? »</button>
        <button type="button" class="ge-link" data-to-limit style="align-self:flex-start">Plutôt attendre un meilleur cours</button>
        ${line ? `<div class="fp-sm" style="border-top:1px solid var(--border);padding-top:10px">Tu en détiens ${num(line.qty, 0)}, soit ${eur(line.value)} et ${pct(line.weight)}. <button type="button" class="ge-link" data-explain="latent" data-arg="${id}">Plus-value latente : ${signedEur(line.value - line.cost)}</button></div>` : ""}</section>
    </div>
    <details class="fp-card" data-limit ${pending.length ? "open" : ""}><summary style="cursor:pointer;font-weight:700">Placer un ordre à cours limité</summary>
      <form class="ge-filters" style="margin-top:12px;align-items:flex-end">
        <label class="fp-sm">Sens<br><select class="fp-select" name="side"><option value="achat">Acheter</option>${line ? `<option value="vente">Vendre</option>` : ""}</select></label>
        <label class="fp-sm">Quantité<br><input class="fp-input" name="qty" inputmode="numeric" style="width:110px" value="${line ? Math.max(1, Math.round(line.qty / 4)) : Math.max(1, Math.floor((0.02 * snap.value) / priceEur(m, id, t)))}"></label>
        <label class="fp-sm">Limite, en ${ins.ccy}<br><input class="fp-input" name="limit" inputmode="decimal" style="width:130px" value="${num(m.price[id][t] * 0.97, ins.ccy === "JPY" ? 0 : 2)}"></label>
        <button class="fp-btn fp-btn-primary">Placer l'ordre</button></form>
      <p class="fp-sm" data-form-note style="margin-top:10px" role="status"></p>
      ${pending.map(o => `<div class="fp-row-between fp-sm" style="margin-top:8px">En attente : ${o.side === "achat" ? "acheter" : "vendre"} ${num(o.qty, 0)} à ${local(o.limit, ins.ccy)} ${o.side === "achat" ? "ou moins" : "ou plus"} <button type="button" class="ge-link" data-cancel="${o.index}">Annuler</button></div>`).join("")}</details>
    ${ins.kind === "stock" ? `<section class="fp-card"><h2 class="fp-h3">Résultats simulés depuis un an</h2><ul style="margin:8px 0 0;padding-left:18px;font-size:14.5px">${news.length ? news.map(ev => `<li>${date(m.days[ev.t])} : résultats ${ev.good ? "meilleurs" : "moins bons"} que prévu, ${gain(ev.move, signedPct(ev.move))}</li>`).join("") : "<li>Aucune surprise.</li>"}</ul></section>` : ""}`;

  $("[data-back]", el).addEventListener("click", goBack);
  $$("[data-buy]", el).forEach(b => b.addEventListener("click", () => ctx.openWhatIf(targets, mode)));
  $("[data-sell]", el)?.addEventListener("click", () => ctx.openWhatIf({ [id]: line.weight / 2 }, "liquidites"));
  $$("[data-cancel]", el).forEach(b => b.addEventListener("click", () => ctx.cancelOrder(Number(b.dataset.cancel))));
  $("[data-to-limit]", el).addEventListener("click", () => { const d = $("[data-limit]", el); d.open = true; d.scrollIntoView({ block: "center" }); d.querySelector("[name=limit]").focus({ preventScroll: true }); });
  wireExplain(el, ctx);
  const chart = () => {
    const n = t - rangeStart(m.days, t, ui.range);
    lineChart($("[data-chart]", el), { days: m.days.slice(t - n, t + 1), series: [{ name: "Cours", color: "--chart-1", values: m.price[id].slice(t - n, t + 1) }], format: v => num(v, v >= 1000 ? 0 : v >= 100 ? 1 : 2), label: `Cours de ${ins.name}` });
  };
  $$("[data-range]", el).forEach(b => b.addEventListener("click", () => { ui.range = b.dataset.range; $$("[data-range]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); chart(); }));
  chart();

  const form = $("form", el), note = $("[data-form-note]", el);
  const read = () => {
    const parse = v => Number(String(v).replace(/[\s\u00a0\u202f]/g, "").replace(",", "."));
    return { id, side: form.side.value, qty: parse(form.qty.value), limit: parse(form.limit.value) };
  };
  const problem = o => {
    if (!Number.isInteger(o.qty) || o.qty < 1) return "Entre un nombre entier de titres.";
    if (!(o.limit > 0)) return "Entre une limite positive.";
    if (o.side === "vente" && o.qty > (line?.qty || 0)) return `Tu n'en détiens que ${num(line?.qty || 0, 0)}.`;
    if (o.side === "achat" && o.qty * o.limit * m.fx[ins.ccy][t] * 1.002 > snap.cash) return `Il te faudrait ${eur(o.qty * o.limit * m.fx[ins.ccy][t] * 1.002)}, tu as ${eur(snap.cash)} de liquidités.`;
    return "";
  };
  const describe = () => {
    const o = read(), p = problem(o);
    if (p) { note.innerHTML = `<span class="ge-down">✕ ${esc(p)}</span>`; return; }
    const q = quoteOrder(m, t, id, o.side, o.qty);
    const now = o.side === "achat" ? q.local <= o.limit : q.local >= o.limit;
    note.textContent = now ? `La limite est déjà atteinte : l'ordre passera tout de suite, à ${local(q.local, ins.ccy)}.` : `L'ordre passera à la première clôture ${o.side === "achat" ? "à ou sous" : "à ou au-dessus de"} ${local(o.limit, ins.ccy)}, soit ${signedPct(o.limit / m.price[id][t] - 1)} par rapport à aujourd'hui.`;
  };
  form.addEventListener("input", describe);
  form.side.addEventListener("change", () => { form.limit.value = num(m.price[id][t] * (form.side.value === "achat" ? 0.97 : 1.03), ins.ccy === "JPY" ? 0 : 2); describe(); });
  form.addEventListener("submit", e => { e.preventDefault(); const o = read(); if (problem(o)) describe(); else ctx.placeOrders([o]); });
  describe();
}
