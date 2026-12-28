/* finance-prep · gestion/ecrans/et-si.js
   Panneau « Et si ? » : on déplace des poids, on compare avant et après, puis on passe les ordres ou on annule. */

import { $, $$, esc } from "../../shared/js/utils.js";
import { INSTRUMENTS, BY_ID, CLASSES } from "../moteur/univers.js";
import { isAlive } from "../moteur/marche.js";
import { whatIf } from "../moteur/et-si.js";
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
    return whatIf(c.m, c.t, c.now, targets(), draft.mode, c.profile.equityShare);
  };

  function open(initial = {}, mode = "liquidites") {
    if (panel.hidden) opener = document.activeElement;
    document.body.classList.add("ge-modal");
    const c = getCtx();
    let ids = Object.keys(initial);
    if (!ids.length && kept?.pf === c.pf.id) {
      const alive = Object.entries(kept.targets).filter(([id]) => isAlive(c.m, id, c.t));
      if (alive.length) { initial = Object.fromEntries(alive); mode = kept.mode; ids = Object.keys(initial); }
    }
    if (!ids.length) {
      const top = [...c.snap.items].sort((a, b) => (b.riskShare || 0) - (a.riskShare || 0))[0];
      initial = { [top ? top.id : "FMON"]: top ? top.weight : 0 };
      ids = Object.keys(initial);
    }
    draft = { mode, targets: Object.fromEntries(ids.map(id => [id, { w: initial[id], scale: scaleFor(id, initial[id]) }])) };
    panel.hidden = false;
    document.body.classList.add("ge-side");
    render();
    $("h2", panel).focus();
  }
  /** « Fermer » garde l'essai pour la prochaine ouverture ; « Annuler » l'efface. */
  function close(keep = false) {
    if (panel.hidden) return;
    panel.hidden = true;
    kept = keep ? { targets: targets(), mode: draft.mode, pf: getCtx().pf.id } : null;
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
        ${ids.length > 3 ? `<p class="fp-sm">Voici l'effet de tes ${ids.length} poids cibles d'un coup.</p><div data-result aria-live="polite" class="ge-result"></div><details><summary style="cursor:pointer;font-weight:700">Régler les ${ids.length} poids un par un</summary><div class="ge-result" style="margin-top:12px">` : ""}
        ${ids.map(id => `<div class="ge-line" data-id="${id}">
          <label for="w-${id}"><strong>${esc(BY_ID[id].name)}</strong><span class="ge-small">aujourd'hui ${pct(ctxWeight(id))}</span></label>
          <span><input id="w-${id}" class="fp-input" inputmode="decimal" aria-label="Poids visé pour ${esc(BY_ID[id].name)}, en pour cent"> %</span>
          <button type="button" class="ge-x" data-x aria-label="Retirer ${esc(BY_ID[id].name)} de l'essai">×</button>
          <input type="range" min="0" step="0.1" aria-label="Poids visé pour ${esc(BY_ID[id].name)}">
        </div>`).join("")}
        <select class="fp-select fp-select-full" data-add aria-label="Ajouter un titre à l'essai"><option value="">+ Ajouter un autre titre…</option>
          ${optgroup("Mes lignes", free.filter(i => mine.has(i.id)))}${Object.entries(CLASSES).map(([k, l]) => optgroup(l, free.filter(i => i.cls === k && !mine.has(i.id)))).join("")}</select>
        <div class="fp-row fp-wrap fp-sm" style="gap:8px"><span>Compenser avec :</span><div class="ge-seg" role="group" aria-label="Contrepartie">
          <button type="button" data-mode="liquidites" aria-pressed="${draft.mode === "liquidites"}">Liquidités</button><button type="button" data-mode="prorata" aria-pressed="${draft.mode === "prorata"}">Autres lignes</button></div></div>
        ${ids.length > 3 ? "</div></details>" : `<div data-result aria-live="polite" class="ge-result"></div>`}
      </div>
      <div class="ge-panel-foot"><button type="button" class="fp-btn fp-btn-primary" style="flex:1" data-send></button><button type="button" class="fp-btn" data-cancel>Annuler</button></div>`;
    syncInputs();
    renderResult();

    $("[data-close]", panel).addEventListener("click", () => close(true));
    $("[data-cancel]", panel).addEventListener("click", () => close());
    $$(".ge-line", panel).forEach(row => {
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
      $("[data-x]", row).addEventListener("click", () => { delete draft.targets[id]; if (Object.keys(draft.targets).length) render(); else close(); });
    });
    $("[data-add]", panel).addEventListener("change", e => { const id = e.target.value, w = ctxWeight(id); draft.targets[id] = { w, scale: scaleFor(id, w) }; render(); $(`#w-${id}`).focus(); });
    $$("[data-mode]", panel).forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));
    $("[data-send]", panel).addEventListener("click", () => { const { orders } = compute(); const goals = targets(); if (orders.length) { close(); getCtx().placeOrders(orders, goals); } });
  }
  function setMode(mode) {
    draft.mode = mode;
    $$("[data-mode]", panel).forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === mode));
    renderResult();
  }
  function syncInputs() {
    $$(".ge-line", panel).forEach(row => {
      const d = draft.targets[row.dataset.id], range = $("input[type=range]", row);
      range.max = 100 * d.scale; range.value = 100 * d.w;
      $(".fp-input", row).value = num(100 * d.w, 1);
    });
  }
  const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(renderResult); };

  function renderResult() {
    if (!draft) return;
    const c = getCtx(), a = c.snap, w = compute(), b = w.snap;
    const rules = checkMandate(c.pf.profile, b), broken = rules.filter(r => !r.ok);
    const row = (key, label, x, y, diff) => `<tr><td><button type="button" class="ge-why" data-explain="${key}">${label}</button></td><td>${x}</td><td><b>${y}</b></td><td>${diff}</td></tr>`;
    const same = (d, text) => (Math.abs(d) < 5e-5 ? "=" : text);
    const gap = (x, y) => { const d = shownGap(x, y, 100, 1); return same(d, points(d)); };
    const none = "–";
    const word = list => (list.length ? `<span class="ge-down">✕ ${list.length} écart${list.length > 1 ? "s" : ""}</span>` : `<span class="ge-up">✓ conforme</span>`);
    const box = $("[data-result]", panel);
    box.innerHTML = `
      ${w.short ? `<div class="ge-note">Pas assez de liquidités pour aller aussi loin : ${Object.keys(draft.targets).filter(id => draft.targets[id].w > (b.items.find(l => l.id === id)?.weight || 0) + 0.002).slice(0, 2).map(id => `${esc(BY_ID[id].name)} s'arrêterait à ${pct(b.items.find(l => l.id === id)?.weight || 0)}`).join(", ")}.${draft.mode === "liquidites" && a.items.length ? ` <button type="button" class="ge-link" data-prorata>Prendre sur les autres lignes</button>` : ""}</div>` : ""}
      <p style="font-size:14.5px"><b>En clair :</b> ${sentence(c, a, b, broken, w.orders)}</p>
      <table class="ge-table ge-ba"><thead><tr><th></th><th>Avant</th><th>Après</th><th>Écart</th></tr></thead><tbody>
        ${row("volatilite", "Volatilité", pct(a.risk.vol), pct(b.risk.vol), gap(a.risk.vol, b.risk.vol))}
        ${row("var", "VaR 95 %, 1 jour", eur(a.risk.varEur), eur(b.risk.varEur), signedEur(Math.round(b.risk.varEur) - Math.round(a.risk.varEur)))}
        ${row("beta", "Bêta", num(a.risk.beta), num(b.risk.beta), same(shownGap(a.risk.beta, b.risk.beta, 1, 2), signedNum(shownGap(a.risk.beta, b.risk.beta, 1, 2))))}
        ${row("te", "Écart de suivi (tracking error)", pct(a.risk.te), pct(b.risk.te), gap(a.risk.te, b.risk.te))}
        ${row("duration", "Duration des obligations", a.duration === null ? none : num(a.duration, 1), b.duration === null ? none : num(b.duration, 1), a.duration === null || b.duration === null ? "" : same(shownGap(a.duration, b.duration, 1, 1), signedNum(shownGap(a.duration, b.duration, 1, 1), 1)))}
        <tr><td>Liquidités</td><td>${pct(a.cashWeight)}</td><td><b>${pct(b.cashWeight)}</b></td><td>${gap(a.cashWeight, b.cashWeight)}</td></tr>
        ${row("frais", "Frais de ces ordres", none, eur(w.cost, w.cost < 10 ? 2 : 0), "")}
        ${row("mandat", "Mandat", word(c.broken), word(broken), "")}
      </tbody></table>
      ${w.orders.length ? `<details><summary style="cursor:pointer;font-weight:600;font-size:14px">Voir ${w.orders.length > 1 ? `les ${w.orders.length} ordres` : `l'ordre : ${eur(quoteOrder(c.m, c.t, w.orders[0].id, w.orders[0].side, w.orders[0].qty).gross)}`}</summary><ul style="margin:8px 0 0;padding-left:18px;font-size:14px">${w.orders.map(o => `<li>${o.side === "achat" ? "Acheter" : "Vendre"} ${num(o.qty, 0)} ${esc(BY_ID[o.id].name)}, pour ${eur(quoteOrder(c.m, c.t, o.id, o.side, o.qty).gross)}</li>`).join("")}</ul></details>` : ""}`;
    const send = $("[data-send]", panel);
    send.disabled = !w.orders.length;
    const [only] = w.orders;
    send.textContent = !only ? "Déplace un curseur" : w.orders.length > 1 ? `Passer les ${w.orders.length} ordres` : `${only.side === "achat" ? "Acheter" : "Vendre"} ${num(only.qty, 0)} titre${only.qty > 1 ? "s" : ""}`;
    $("[data-prorata]", box)?.addEventListener("click", () => setMode("prorata"));
    $$("[data-explain]", box).forEach(x => x.addEventListener("click", () => getCtx().explain(x.dataset.explain)));
  }

  function sentence(c, a, b, broken, orders) {
    if (!orders.length) return "rien ne change encore. Déplace un curseur pour voir l'effet.";
    const parts = [];
    const d = b.risk.varEur - a.risk.varEur;
    if (Math.abs(d) < Math.max(5, 0.01 * a.risk.varEur)) parts.push("ton risque ne bouge presque pas.");
    else parts.push(`un mauvais jour sur vingt te coûterait au moins ${eur(b.risk.varEur)}, au lieu de ${eur(a.risk.varEur)}${a.risk.varEur > 50 ? ` (${d > 0 ? "+" : "−"}${num(Math.abs(100 * d) / a.risk.varEur, 0)} %)` : ""}.`);
    const before = new Set(c.broken.map(r => r.id)), after = new Set(broken.map(r => r.id));
    const fixed = c.broken.filter(r => !after.has(r.id)), added = broken.filter(r => !before.has(r.id));
    if (added.length) parts.push(`Attention, ${before.size ? "une limite de plus serait dépassée" : "tu sortirais du mandat"} : ${added.map(ruleText).join(" ; ")}.`);
    if (fixed.length) parts.push(broken.length ? `${fixed.length > 1 ? `${fixed.length} limites seraient` : "Une limite serait"} de nouveau respectée${fixed.length > 1 ? "s" : ""}.` : "Tu respecterais de nouveau ton mandat.");
    if (b.cashWeight > 0.15 && b.cashWeight > a.cashWeight + 0.02) parts.push(`Tes liquidités monteraient à ${pct(b.cashWeight, 0)} : elles protègent, mais rapportent peu.`);
    return parts.join(" ");
  }

  return { open, close, isOpen: () => !panel.hidden, refresh: () => { if (draft) { const gone = Object.keys(draft.targets).filter(id => !isAlive(getCtx().m, id, getCtx().t)); gone.forEach(id => delete draft.targets[id]); if (!Object.keys(draft.targets).length) close(); else render(); } } };
}
