/* finance-prep · gestion/ecrans/parties.js
   Premier choix du profil, puis gestion des portefeuilles : changer, dupliquer, exporter, importer, recommencer. */

import { $, $$, esc, showToast } from "../../shared/js/utils.js";
import { PROFILES } from "../moteur/mandat.js";
import { eur, signedPct, pct } from "./format.js";

const mix = p => {
  const s = { equity: 0, bond: 0 };
  const EQ = p.equityShare;
  s.equity = EQ; s.bond = 1 - EQ;
  return `<span class="ge-mix" aria-hidden="true"><i style="flex:${s.equity};background:var(--chart-1)"></i><i style="flex:${s.bond};background:var(--chart-2)"></i></span><span class="fp-sm fp-muted">Indice : ${pct(EQ, 0)} actions, ${pct(1 - EQ, 0)} obligations</span>`;
};

export function profileChoices() {
  return `<div class="ge-choices">${Object.entries(PROFILES).map(([k, p]) => `<button type="button" class="ge-choice" data-profile="${k}"><strong>${p.name}</strong>${mix(p)}<span>${p.pitch}</span><span class="fp-sm fp-muted" style="margin-top:auto">${k === "liquidites" ? "Départ aujourd'hui" : "Déjà deux ans d'historique"}</span></button>`).join("")}</div>`;
}

export function renderStart(el, onPick) {
  el.innerHTML = `<div class="ge-start"><div><h1 class="fp-h1" style="font-size:clamp(27px,4vw,40px)">Prends les commandes d'un portefeuille</h1>
    <p style="font-size:16.5px;max-width:62ch;margin-top:10px">Le marché est simulé : les sociétés existent, de Nvidia à LVMH, mais leurs cours et leurs résultats sont inventés. Tu essaies une décision, tu vois son effet, puis tu fais avancer le temps. Choisis ton point de départ.</p></div>
    ${profileChoices()}<p class="fp-sm fp-muted">Outil pédagogique, sans conseil en investissement. Tout reste dans ton navigateur.</p></div>`;
  $$("[data-profile]", el).forEach(b => b.addEventListener("click", () => onPick(b.dataset.profile)));
}

export function renderGames(panel, api) {
  const { state, summary } = api;
  let armed = false;
  panel.innerHTML = `
    <div class="ge-panel-head"><h2 class="fp-h2" tabindex="-1" style="outline:0">Mes portefeuilles</h2><button type="button" class="fp-btn fp-btn-sm" data-close>Fermer</button></div>
    <div class="ge-panel-body">
      ${state.portfolios.map(p => { const s = summary(p); return `<div class="fp-card fp-card-sm fp-stack-sm"><div class="fp-row-between"><input class="fp-input" style="font-weight:700;min-width:0;flex:1" aria-label="Nom du portefeuille" maxlength="40" data-name="${p.id}" value="${esc(p.name)}">${p.id === state.active ? `<span class="fp-badge fp-badge-primary">affiché</span>` : `<button type="button" class="fp-btn fp-btn-sm fp-btn-subtle" data-open="${p.id}">Afficher</button>`}</div>
        <div class="fp-sm ge-num">${eur(s.value)} · ${signedPct(s.perf)} · volatilité ${pct(s.vol)}</div>
        <div class="fp-row fp-sm" style="gap:14px"><button type="button" class="ge-link" data-copy="${p.id}">Dupliquer</button>${state.portfolios.length > 1 ? `<button type="button" class="ge-link" data-del="${p.id}">Supprimer</button>` : ""}</div></div>`; }).join("")}
      <p class="fp-sm fp-muted">Tous tes portefeuilles vivent dans le même marché et avancent ensemble. Duplique le tien, change une décision, puis compare les deux courbes sur le tableau de bord.</p>
      <details><summary style="cursor:pointer;font-weight:700">Nouveau portefeuille</summary><div class="fp-row fp-wrap" style="margin-top:10px;gap:8px">${Object.entries(PROFILES).map(([k, p]) => `<button type="button" class="fp-btn fp-btn-sm" data-new="${k}">${p.name}</button>`).join("")}</div></details>
      <details><summary style="cursor:pointer;font-weight:700">Sauvegarder ou restaurer</summary><div class="fp-stack-sm" style="margin-top:10px">
        <div class="fp-row fp-wrap" style="gap:8px"><button type="button" class="fp-btn fp-btn-sm" data-export>Télécharger</button><button type="button" class="fp-btn fp-btn-sm" data-clip>Copier le texte</button></div>
        <label class="fp-sm">Restaurer un fichier<br><input type="file" accept="application/json,.json" data-file></label>
        <label class="fp-sm">Ou coller le texte<br><textarea class="fp-textarea fp-textarea-full" rows="3" data-paste></textarea></label><button type="button" class="fp-btn fp-btn-sm" data-import style="align-self:flex-start">Restaurer ce texte</button></div></details>
      <details><summary style="cursor:pointer;font-weight:700">Repartir de zéro</summary><div class="fp-stack-sm" style="margin-top:10px"><p class="fp-sm">Efface tous tes portefeuilles et change de marché. Un même numéro redonne toujours les mêmes cours.</p>
        <label class="fp-sm">Numéro du nouveau marché (sa graine)<br><input class="fp-input" style="width:120px" inputmode="numeric" data-seed value="${Math.floor(Math.random() * 9000) + 1000}"></label>
        <button type="button" class="fp-btn fp-btn-danger fp-btn-sm" data-reset style="align-self:flex-start">Tout effacer et recommencer</button></div></details>
    </div>`;
  const on = (sel, fn) => $$(sel, panel).forEach(b => b.addEventListener("click", () => fn(b)));
  on("[data-close]", api.close);
  $$("[data-name]", panel).forEach(i => i.addEventListener("change", () => api.rename(i.dataset.name, i.value.trim())));
  on("[data-open]", b => api.activate(b.dataset.open));
  on("[data-copy]", b => api.duplicate(b.dataset.copy));
  on("[data-del]", b => { if (b.dataset.sure) api.remove(b.dataset.del); else { b.dataset.sure = "1"; b.textContent = "Confirmer la suppression"; } });
  on("[data-new]", b => api.create(b.dataset.new));
  on("[data-export]", api.exportFile);
  on("[data-clip]", async () => { try { await navigator.clipboard.writeText(JSON.stringify(state)); showToast("Sauvegarde copiée."); } catch (_) { const box = $("[data-paste]", panel); box.value = JSON.stringify(state); box.select(); showToast("Copie ce texte à la main."); } });
  on("[data-import]", () => api.importText($("[data-paste]", panel).value));
  $("[data-file]", panel).addEventListener("change", async e => { if (e.target.files[0]) api.importText(await e.target.files[0].text()); });
  on("[data-reset]", b => { if (armed) api.reset(Number($("[data-seed]", panel).value)); else { armed = true; b.textContent = "Confirmer : tout effacer"; } });
}
