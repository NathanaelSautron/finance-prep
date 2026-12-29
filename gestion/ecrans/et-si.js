/* finance-prep · gestion/ecrans/et-si.js
   Panneau « Et si ? » : on déplace des poids, on compare avant et après, puis on passe les ordres ou on annule. */

import { $, $$, esc } from "../../shared/js/utils.js";
import { INSTRUMENTS, BY_ID, CLASSES } from "../moteur/univers.js";
import { isAlive } from "../moteur/marche.js";
import { whatIf } from "../moteur/et-si.js";
import { SCENARIOS, applyScenario } from "../moteur/scenarios.js";
import { KINDS, contractValue, openingCash } from "../moteur/couverture.js";
import { hedgeName } from "./couverture.js";
import { checkMandate } from "../moteur/mandat.js";
import { quoteOrder } from "../moteur/portefeuille.js";
import { ruleText } from "./attention.js";
import { eur, pct, num, points, signedEur, signedNum, parsePct, shownGap } from "./format.js";

export function createWhatIf(panel, getCtx) {
  let draft = null; // { targets: { id: { w, scale } }, mode }
  let frame = 0;
  let opener = null;
  let kept = null; // essai refermé sans être annulé

  const ctxWeight = id => getCtx().snap.items.find(l => l.id === id)?.weight || 0;
  const scaleFor = (id, w) => Math.min(1, Math.max(0.2, Math.ceil(Math.max(w, ctxWeight(id) * 1.5, Math.min(ctxWeight(id) + getCtx().snap.cashWeight, 1)) * 20) / 20));
  const targets = () => Object.fromEntries(Object.entries(draft.targets).map(([id, x]) => [id, x.w]));
  const compute = () => {
    const c = getCtx();
    return whatIf(c.m, c.t, c.now, targets(), draft.mode, c.profile.equityShare, fresh());
  };
  /** Couvertures à l'essai, sans les réglages du curseur. */
  const fresh = () => draft.hedges.filter(h => h.n > 0).map(({ kind, n, ccy, strike, expiry }) => ({ kind, n, d: getCtx().t, ...(ccy ? { ccy } : {}), ...(strike ? { strike, expiry } : {}) }));

  function open(initial = {}, mode = "liquidites", hedges = [], note = "") {
    if (panel.hidden) opener = document.activeElement;
    document.body.classList.add("ge-modal");
    const c = getCtx();
    let ids = Object.keys(initial);
    if (!ids.length && !hedges.length && kept?.pf === c.pf.id) {
      if (kept.t === c.t) hedges = kept.hedges;
      const alive = Object.entries(kept.targets).filter(([id]) => isAlive(c.m, id, c.t));
      if (alive.length) { initial = Object.fromEntries(alive); mode = kept.mode; ids = Object.keys(initial); }
    }
    if (!ids.length && !hedges.length) {
      const top = [...c.snap.items].sort((a, b) => (b.riskShare || 0) - (a.riskShare || 0))[0];
      initial = { [top ? top.id : "FMON"]: top ? top.weight : 0 };
      ids = Object.keys(initial);
    }
    draft = { mode, note, hedges: hedges.map(h => ({ ...h })), reason: kept?.pf === c.pf.id ? kept.reason : "", targets: Object.fromEntries(ids.map(id => [id, { w: initial[id], scale: scaleFor(id, initial[id]) }])) };
    panel.hidden = false;
    document.body.classList.add("ge-side");
    render();
    $("h2", panel).focus();
  }
  /** « Fermer » garde l'essai pour la prochaine ouverture ; « Annuler » l'efface. */
  function close(keep = false) {
    if (panel.hidden) return;
    panel.hidden = true;
    kept = keep ? { targets: targets(), mode: draft.mode, hedges: draft.hedges, reason: draft.reason, t: getCtx().t, pf: getCtx().pf.id } : null;
    draft = null;
    document.body.classList.remove("ge-side", "ge-modal");
    if (opener?.isConnected) opener.focus();
  }

  function render() {
    const c = getCtx();
    const ids = Object.keys(draft.targets);
    const free = INSTRUMENTS.filter(i => !ids.includes(i.id) && isAlive(c.m, i.id, c.t));
    const optgroup = (label, list) => (list.length ? `<optgroup label="${esc(label)}">${list.map(i => `<option value="${i.id}">${esc(i.name)}</option>`).join("")}</optgroup>` : "");
    const mine = new Set(c.snap.items.map(l => l.id));
    panel.innerHTML = `
      <div class="ge-panel-head"><div><h2 class="fp-h2" tabindex="-1" style="outline:0">Et si ?</h2><div class="fp-sm fp-muted">Rien n'est exécuté tant que tu n'as pas validé.</div></div>
        <button type="button" class="fp-btn fp-btn-sm" data-close>Fermer</button></div>
      <div class="ge-panel-body">
        <div data-coach></div>${draft.note ? `<p class="ge-note">${esc(draft.note)}</p>` : ""}
        ${draft.hedges.map((h, i) => `<div class="ge-line" data-hedge="${i}">
          <label for="h-${i}"><strong>${KINDS[h.kind]}</strong><span class="ge-small" data-hname></span></label>
          <span><input id="h-${i}" class="fp-input" inputmode="numeric" style="width:92px" aria-label="${h.kind === "change" ? `Montant à couvrir, en ${h.ccy}` : "Nombre de contrats"}"></span>
          <button type="button" class="ge-x" data-x aria-label="Retirer cette couverture de l'essai">×</button>
          <input type="range" min="0" max="${h.max}" step="${h.step || 1}" aria-label="${h.kind === "change" ? "Montant à couvrir" : "Nombre de contrats"}">
        </div>`).join("")}
        ${ids.length > 3 ? `<p class="fp-sm">Voici l'effet de tes ${ids.length} poids cibles d'un coup.</p><div data-result aria-live="polite" class="ge-result"></div><details><summary style="cursor:pointer;font-weight:700">Régler les ${ids.length} poids un par un</summary><div class="ge-result" style="margin-top:12px">` : ""}
        ${ids.map(id => `<div class="ge-line" data-id="${id}">
          <label for="w-${id}"><strong>${esc(BY_ID[id].name)}</strong><span class="ge-small">aujourd'hui ${pct(ctxWeight(id))}</span></label>
          <span><input id="w-${id}" class="fp-input" inputmode="decimal" aria-label="Poids visé pour ${esc(BY_ID[id].name)}, en pour cent"> %</span>
          <button type="button" class="ge-x" data-x aria-label="Retirer ${esc(BY_ID[id].name)} de l'essai">×</button>
          <input type="range" min="0" step="0.1" aria-label="Poids visé pour ${esc(BY_ID[id].name)}">
        </div>`).join("")}
        <select class="fp-select fp-select-full" data-add aria-label="Ajouter un titre à l'essai"><option value="">+ Ajouter un autre titre…</option>
          ${optgroup("Mes lignes", free.filter(i => mine.has(i.id)))}${Object.entries(CLASSES).map(([k, l]) => optgroup(l, free.filter(i => i.cls === k && !mine.has(i.id)))).join("")}</select>
        <div class="fp-wrap fp-sm" style="gap:8px;align-items:center;display:${ids.length ? "flex" : "none"}"><span>Compenser avec :</span><div class="ge-seg" role="group" aria-label="Contrepartie">
          <button type="button" data-mode="liquidites" aria-pressed="${draft.mode === "liquidites"}">Liquidités</button><button type="button" data-mode="prorata" aria-pressed="${draft.mode === "prorata"}">Autres lignes</button></div></div>
        ${ids.length > 3 ? "</div></details>" : `<div data-result aria-live="polite" class="ge-result"></div>`}
        <label class="fp-sm">Pourquoi cette décision ? <span class="fp-muted">(facultatif, gardé dans ton journal)</span><input class="fp-input" style="width:100%;margin-top:4px" maxlength="200" data-reason value="${esc(draft.reason)}"></label>
      </div>
      <div class="ge-panel-foot"><button type="button" class="fp-btn fp-btn-primary" style="flex:1" data-send></button><button type="button" class="fp-btn" data-cancel>Annuler</button></div>`;
    syncInputs();
    renderResult();

    $("[data-close]", panel).addEventListener("click", () => close(true));
    $("[data-cancel]", panel).addEventListener("click", () => close());
    $("[data-reason]", panel).addEventListener("input", e => { draft.reason = e.target.value; });
    $$("[data-hedge]", panel).forEach(row => {
      const h = draft.hedges[row.dataset.hedge], range = $("input[type=range]", row), box = $(".fp-input", row);
      range.value = h.n; box.value = num(h.n, 0);
      range.addEventListener("input", () => { h.n = Number(range.value); box.value = num(h.n, 0); schedule(); });
      box.addEventListener("input", () => { const n = Number(box.value.replace(/[\s\u00a0\u202f]/g, "")), ok = Number.isInteger(n) && n >= 0 && n < 1e8; box.setAttribute("aria-invalid", !ok); if (!ok) { const send = $("[data-send]", panel); send.disabled = true; send.textContent = "Entre un nombre entier"; return; } h.n = n; range.value = n; schedule(); });
      box.addEventListener("focus", () => box.select());
      box.addEventListener("blur", () => { box.value = num(h.n, 0); box.setAttribute("aria-invalid", false); renderResult(); });
      $("[data-x]", row).addEventListener("click", () => { draft.hedges.splice(row.dataset.hedge, 1); if (ids.length || draft.hedges.length) render(); else close(); });
    });
    $$(".ge-line[data-id]", panel).forEach(row => {
      const id = row.dataset.id, d = draft.targets[id];
      const range = $("input[type=range]", row), box = $(".fp-input", row);
      range.addEventListener("input", () => { d.w = range.value / 100; box.value = num(100 * d.w, 1); schedule(); });
      box.addEventListener("input", () => {
        const w = parsePct(box.value), ok = w >= 0 && w <= 1;
        box.setAttribute("aria-invalid", !ok);
        if (!ok) { const send = $("[data-send]", panel); send.disabled = true; send.textContent = "Entre un poids de 0 à 100 %"; return; }
        d.w = w;
        if (w > d.scale) { d.scale = scaleFor(id, w); range.max = 100 * d.scale; }
        range.value = 100 * w;
        schedule();
      });
      box.addEventListener("focus", () => box.select());
      box.addEventListener("blur", () => { box.value = num(100 * d.w, 1); box.setAttribute("aria-invalid", false); renderResult(); });
      $("[data-x]", row).addEventListener("click", () => { delete draft.targets[id]; if (Object.keys(draft.targets).length || draft.hedges.length) render(); else close(); });
    });
    $("[data-add]", panel).addEventListener("change", e => { const id = e.target.value, w = ctxWeight(id); draft.targets[id] = { w, scale: scaleFor(id, w) }; render(); $(`#w-${id}`).focus(); });
    $$("[data-mode]", panel).forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));
    $("[data-send]", panel).addEventListener("click", () => { const w = compute(), goals = targets(), hedges = fresh(), reason = draft.reason.trim(); if (w.orders.length || hedges.length) { close(); getCtx().placeOrders(w.orders, goals, { hedges, reason, after: w.snap }); } });
  }
  function setMode(mode) {
    draft.mode = mode;
    $$("[data-mode]", panel).forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === mode));
    renderResult();
  }
  function syncInputs() {
    $$(".ge-line[data-id]", panel).forEach(row => {
      const d = draft.targets[row.dataset.id], range = $("input[type=range]", row);
      range.max = 100 * d.scale; range.value = 100 * d.w;
      $(".fp-input", row).value = num(100 * d.w, 1);
    });
  }
  const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(renderResult); };

  function renderResult() {
    if (!draft) return;
    const c = getCtx(), a = c.snap, w = compute(), b = w.snap;
    const covers = fresh(), broke = w.cash < -0.5;
    $$("[data-hedge]", panel).forEach(r => { const h = draft.hedges[r.dataset.hedge]; $("[data-hname]", r).textContent = !h.n ? "rien pour l'instant" : h.kind === "terme" ? `${eur(h.n * contractValue(c.m, c.t))} d'indice vendus` : h.kind === "change" ? `soit ${eur(h.n * c.m.fx[h.ccy][c.t])}` : `${hedgeName(c.m, h)}, prime et frais ${eur(openingCash(c.m, h, c.t))}`; });
    const rules = checkMandate(c.pf, b), broken = rules.filter(r => !r.ok);
    const row = (key, label, x, y, diff) => `<tr><td><button type="button" class="ge-why" data-explain="${key}">${label}</button></td><td>${x}</td><td><b>${y}</b></td><td>${diff}</td></tr>`;
    const same = (d, text) => (Math.abs(d) < 5e-5 ? "=" : text);
    const gap = (x, y) => { const d = shownGap(x, y, 100, 1); return same(d, points(d)); };
    const none = "–";
    const word = list => (list.length ? `<span class="ge-down">✕ ${list.length} écart${list.length > 1 ? "s" : ""}</span>` : `<span class="ge-up">✓ conforme</span>`);
    const box = $("[data-result]", panel);
    box.innerHTML = `
      ${w.short ? `<div class="ge-note">Pas assez de liquidités pour aller aussi loin : ${Object.keys(draft.targets).filter(id => draft.targets[id].w > (b.items.find(l => l.id === id)?.weight || 0) + 0.002).slice(0, 2).map(id => `${esc(BY_ID[id].name)} s'arrêterait à ${pct(b.items.find(l => l.id === id)?.weight || 0)}`).join(", ")}.${draft.mode === "liquidites" && a.items.length ? ` <button type="button" class="ge-link" data-prorata>Prendre sur les autres lignes</button>` : ""}</div>` : ""}
      <p style="font-size:14.5px"><b>En clair :</b> ${sentence(c, a, b, broken, w.orders.length + covers.length, broke)}</p>
      <table class="ge-table ge-ba"><thead><tr><th></th><th>Avant</th><th>Après</th><th>Écart</th></tr></thead><tbody>
        ${row("volatilite", `Volatilité${covers.length || a.hedges.length ? `<span class="ge-small">couvertures comprises</span>` : ""}`, pct(a.risk.vol), pct(b.risk.vol), gap(a.risk.vol, b.risk.vol))}
        ${row("var", "VaR 95 %, 1 jour", eur(a.risk.varEur), eur(b.risk.varEur), signedEur(Math.round(b.risk.varEur) - Math.round(a.risk.varEur)))}
        ${row("beta", "Bêta", num(a.risk.beta), num(b.risk.beta), same(shownGap(a.risk.beta, b.risk.beta, 1, 2), signedNum(shownGap(a.risk.beta, b.risk.beta, 1, 2))))}
        ${row("te", "Écart de suivi (tracking error)", pct(a.risk.te), pct(b.risk.te), gap(a.risk.te, b.risk.te))}
        ${row("duration", "Duration des obligations", a.duration === null ? none : num(a.duration, 1), b.duration === null ? none : num(b.duration, 1), a.duration === null || b.duration === null ? "" : same(shownGap(a.duration, b.duration, 1, 1), signedNum(shownGap(a.duration, b.duration, 1, 1), 1)))}
        <tr><td>Liquidités</td><td>${pct(a.cashWeight)}</td><td><b>${pct(b.cashWeight)}</b></td><td>${gap(a.cashWeight, b.cashWeight)}</td></tr>
        ${row("frais", "Frais", none, eur(w.cost, w.cost < 10 ? 2 : 0), "")}
        ${(() => { const k = s => applyScenario(c.m, c.t, s, SCENARIOS.krach, c.profile.equityShare).total, x = k(a), y = k(b); return row("krach", "Effet d'un krach", signedEur(x), signedEur(y), signedEur(Math.round(y) - Math.round(x))); })()}
        ${row("mandat", "Mandat", word(c.broken), word(broken), "")}
      </tbody></table>
      ${w.orders.length ? `<details><summary style="cursor:pointer;font-weight:600;font-size:14px">Voir ${w.orders.length > 1 ? `les ${w.orders.length} ordres` : `l'ordre : ${eur(quoteOrder(c.m, c.t, w.orders[0].id, w.orders[0].side, w.orders[0].qty).gross)}`}</summary><ul style="margin:8px 0 0;padding-left:18px;font-size:14px">${w.orders.map(o => `<li>${o.side === "achat" ? "Acheter" : "Vendre"} ${num(o.qty, 0)} ${esc(BY_ID[o.id].name)}, pour ${eur(quoteOrder(c.m, c.t, o.id, o.side, o.qty).gross)}</li>`).join("")}</ul></details>` : ""}`;
    const send = $("[data-send]", panel);
    send.disabled = broke || !(w.orders.length + covers.length);
    const [only] = w.orders;
    send.textContent = broke ? "Liquidités insuffisantes" : covers.length ? `Mettre en place${w.orders.length ? ` et passer ${w.orders.length} ordre${w.orders.length > 1 ? "s" : ""}` : " cette couverture"}` : !only ? "Déplace un curseur" : w.orders.length > 1 ? `Passer les ${w.orders.length} ordres` : `${only.side === "achat" ? "Acheter" : "Vendre"} ${num(only.qty, 0)} titre${only.qty > 1 ? "s" : ""}`;
    getCtx().coachPanel?.($("[data-coach]", panel), !!(w.orders.length + covers.length));
    $("[data-prorata]", box)?.addEventListener("click", () => setMode("prorata"));
    $$("[data-explain]", box).forEach(x => x.addEventListener("click", () => getCtx().explain(x.dataset.explain)));
  }

  function sentence(c, a, b, broken, count, broke) {
    if (broke) return "tu n'as pas assez de liquidités pour payer cette protection. Réduis le nombre de contrats, ou vends d'abord un titre.";
    if (!count) return "rien ne change encore. Déplace un curseur pour voir l'effet.";
    const parts = [];
    const d = b.risk.varEur - a.risk.varEur;
    if (Math.abs(d) < Math.max(5, 0.01 * a.risk.varEur)) parts.push("ton risque ne bouge presque pas.");
    else parts.push(`un mauvais jour sur vingt te coûterait au moins ${eur(b.risk.varEur)}, au lieu de ${eur(a.risk.varEur)}${a.risk.varEur > 50 ? ` (${d > 0 ? "+" : "−"}${num(Math.abs(100 * d) / a.risk.varEur, 0)} %)` : ""}.`);
    const fall = s => Math.round(applyScenario(c.m, c.t, s, SCENARIOS.krach, c.profile.equityShare).total);
    if (b.hedges.length > a.hedges.length && fall(b) > fall(a) + 100) parts.push(`Dans un krach, ${fall(b) < 0 ? `tu perdrais ${eur(-fall(b))}` : `tu gagnerais ${eur(fall(b))}`} au lieu de ${fall(a) < 0 ? `perdre ${eur(-fall(a))}` : `gagner ${eur(fall(a))}`}.`);
    const before = new Set(c.broken.map(r => r.id)), after = new Set(broken.map(r => r.id));
    const fixed = c.broken.filter(r => !after.has(r.id)), added = broken.filter(r => !before.has(r.id));
    if (added.length) parts.push(`Attention, ${before.size ? "une limite de plus serait dépassée" : "tu sortirais du mandat"} : ${added.map(ruleText).join(" ; ")}.`);
    if (fixed.length) parts.push(broken.length ? `${fixed.length > 1 ? `${fixed.length} limites seraient` : "Une limite serait"} de nouveau respectée${fixed.length > 1 ? "s" : ""}.` : "Tu respecterais de nouveau ton mandat.");
    if (b.cashWeight > 0.15 && b.cashWeight > a.cashWeight + 0.02) parts.push(`Tes liquidités monteraient à ${pct(b.cashWeight, 0)} : elles protègent, mais rapportent peu.`);
    return parts.join(" ");
  }

  return { open, close, isOpen: () => !panel.hidden, refresh: () => { if (draft) { const gone = Object.keys(draft.targets).filter(id => !isAlive(getCtx().m, id, getCtx().t)); gone.forEach(id => delete draft.targets[id]); draft.hedges = draft.hedges.filter(h => !h.expiry || h.expiry > getCtx().t); if (!Object.keys(draft.targets).length && !draft.hedges.length) close(); else render(); } } };
}
