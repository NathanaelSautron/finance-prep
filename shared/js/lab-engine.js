/* ============================================================
   finance-prep · shared/js/lab-engine.js
   Labos interactifs en SVG natif (aucune bibliothèque).
   Chaque labo est déclaré dans le JSON du module par son « type ».
   Toutes les données sont SIMULÉES (générateur pseudo-aléatoire à graine).
   ============================================================ */

import { esc } from "./utils.js";

/* ---------- Aléa reproductible ---------- */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalSampler(rand) {
  let spare = null;
  return function () {
    if (spare !== null) { const s = spare; spare = null; return s; }
    let u = 0, v = 0;
    while (u === 0) u = rand();
    while (v === 0) v = rand();
    const r = Math.sqrt(-2 * Math.log(u));
    spare = r * Math.sin(2 * Math.PI * v);
    return r * Math.cos(2 * Math.PI * v);
  };
}

/* ---------- MCO simple : y = a + b x ---------- */
export function olsSimple(x, y) {
  const n = x.length;
  let mx = 0, my = 0;
  for (let i = 0; i < n; i++) { mx += x[i]; my += y[i]; }
  mx /= n; my /= n;
  let sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) { sxx += (x[i] - mx) ** 2; sxy += (x[i] - mx) * (y[i] - my); }
  const b = sxy / sxx;
  const a = my - b * mx;
  let ssr = 0, meat = 0;
  for (let i = 0; i < n; i++) {
    const e = y[i] - a - b * x[i];
    ssr += e * e;
    meat += (x[i] - mx) ** 2 * e * e;
  }
  const s2 = ssr / (n - 2);
  const seClassic = Math.sqrt(s2 / sxx);
  const seHC1 = Math.sqrt((n / (n - 2)) * meat / (sxx * sxx));
  return { a, b, seClassic, seHC1, mx, my };
}

/* ---------- Petit traceur SVG ---------- */
function scatterSvg({ points, lines = [], xLabel, yLabel, title }) {
  const W = 640, H = 360, L = 54, R = 16, T = 18, B = 44;
  const xs = points.map(p => p[0]);
  const ys = points.map(p => p[1]);
  const pad = (lo, hi) => { const d = (hi - lo) || 1; return [lo - 0.05 * d, hi + 0.05 * d]; };
  const [x0, x1] = pad(Math.min(...xs), Math.max(...xs));
  const [y0, y1] = pad(Math.min(...ys), Math.max(...ys));
  const sx = v => L + ((v - x0) / (x1 - x0)) * (W - L - R);
  const sy = v => H - B - ((v - y0) / (y1 - y0)) * (H - T - B);
  const ticks = (lo, hi) => { const out = []; for (let k = 0; k <= 4; k++) out.push(lo + (k * (hi - lo)) / 4); return out; };
  const fmt = v => (Math.abs(v) >= 10 ? v.toFixed(0) : v.toFixed(1)).replace(".", ",");
  const clipLine = ln => {
    const ya = ln.a + ln.b * x0;
    const yb = ln.a + ln.b * x1;
    return `<line x1="${sx(x0)}" y1="${sy(ya)}" x2="${sx(x1)}" y2="${sy(yb)}" stroke="${ln.color}" stroke-width="2.5" ${ln.dash ? 'stroke-dasharray="7 5"' : ""} />`;
  };
  return `
  <svg viewBox="0 0 ${W} ${H}" class="qt-lab-svg" role="img" aria-label="${esc(title)}">
    <defs><clipPath id="qt-clip"><rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" /></clipPath></defs>
    ${ticks(x0, x1).map(t => `<line x1="${sx(t)}" y1="${T}" x2="${sx(t)}" y2="${H - B}" class="qt-grid"/><text x="${sx(t)}" y="${H - B + 16}" text-anchor="middle" class="qt-tick">${fmt(t)}</text>`).join("")}
    ${ticks(y0, y1).map(t => `<line x1="${L}" y1="${sy(t)}" x2="${W - R}" y2="${sy(t)}" class="qt-grid"/><text x="${L - 6}" y="${sy(t) + 4}" text-anchor="end" class="qt-tick">${fmt(t)}</text>`).join("")}
    <g clip-path="url(#qt-clip)">
      ${points.map(p => `<circle cx="${sx(p[0]).toFixed(1)}" cy="${sy(p[1]).toFixed(1)}" r="2.6" class="qt-pt" />`).join("")}
      ${lines.map(clipLine).join("")}
    </g>
    <text x="${(L + W - R) / 2}" y="${H - 8}" text-anchor="middle" class="qt-axis">${esc(xLabel)}</text>
    <text x="14" y="${(T + H - B) / 2}" text-anchor="middle" class="qt-axis" transform="rotate(-90 14 ${(T + H - B) / 2})">${esc(yLabel)}</text>
  </svg>`;
}

function slider(id, label, min, max, step, value, unit = "") {
  return `<label class="qt-slider fp-xs"><span>${esc(label)} : <output id="${id}-out">${String(value).replace(".", ",")}${unit}</output></span>
    <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}" /></label>`;
}

const f3 = v => (Number.isFinite(v) ? v.toFixed(3).replace(".", ",") : "—");
const pct = v => `${(100 * v).toFixed(1).replace(".", ",")} %`;

/* ---------- Labo 1 : hétéroscédasticité et erreurs-types robustes ---------- */
function labHetero(el, def) {
  let seed = 7;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("lh-n", "Taille d'échantillon n", 30, 500, 10, 120)}
        ${slider("lh-b", "Vraie pente β", 0, 2, 0.1, 1)}
        ${slider("lh-h", "Intensité de l'hétéroscédasticité h", 0, 3, 0.1, 1.5)}
        <div class="fp-row fp-wrap" style="gap:8px">
          <button type="button" class="fp-btn fp-btn-sm" id="lh-new">Nouveau tirage</button>
          <button type="button" class="fp-btn fp-btn-sm fp-btn-primary" id="lh-mc">Monte-Carlo : 1 000 échantillons</button>
        </div>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="lh-out"></div>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="lh-mc-out"><span class="fp-muted">Lance le Monte-Carlo pour mesurer le taux de couverture réel des intervalles à 95 %.</span></div>
      </div>
      <div class="qt-lab-plot" id="lh-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;

  const get = id => Number(el.querySelector(`#${id}`).value);
  function draw(n, beta, h, rng) {
    const z = normalSampler(rng);
    const x = [], y = [];
    for (let i = 0; i < n; i++) {
      const xi = z();
      x.push(xi);
      y.push(beta * xi + (1 + h * Math.abs(xi)) * z());
    }
    return { x, y };
  }
  function update() {
    const n = get("lh-n"), beta = get("lh-b"), h = get("lh-h");
    ["lh-n", "lh-b", "lh-h"].forEach(id => { el.querySelector(`#${id}-out`).textContent = String(get(id)).replace(".", ","); });
    const { x, y } = draw(n, beta, h, mulberry32(seed));
    const r = olsSimple(x, y);
    el.querySelector("#lh-plot").innerHTML = scatterSvg({
      points: x.map((v, i) => [v, y[i]]),
      lines: [{ a: r.a, b: r.b, color: "var(--chart-1)" }],
      xLabel: "x (facteur simulé, centré réduit)",
      yLabel: "y simulé",
      title: `Nuage de ${n} points simulés et droite des MCO de pente ${f3(r.b)}`
    });
    el.querySelector("#lh-out").innerHTML = `
      <div><strong>β̂ = ${f3(r.b)}</strong> (vraie valeur ${String(beta).replace(".", ",")})</div>
      <div>Erreur-type classique : ${f3(r.seClassic)} → t = ${f3(r.b / r.seClassic)}</div>
      <div>Erreur-type robuste HC1 : ${f3(r.seHC1)} → t = ${f3(r.b / r.seHC1)}</div>
      <div class="fp-muted">Rapport robuste / classique : ${f3(r.seHC1 / r.seClassic)}</div>`;
  }
  function monteCarlo() {
    const n = get("lh-n"), beta = get("lh-b"), h = get("lh-h");
    const rng = mulberry32(seed * 7919 + 1);
    const reps = 1000;
    let covC = 0, covR = 0;
    for (let k = 0; k < reps; k++) {
      const { x, y } = draw(n, beta, h, rng);
      const r = olsSimple(x, y);
      if (Math.abs(r.b - beta) <= 1.96 * r.seClassic) covC++;
      if (Math.abs(r.b - beta) <= 1.96 * r.seHC1) covR++;
    }
    el.querySelector("#lh-mc-out").innerHTML = `
      <div><strong>Couverture réelle des IC à 95 %</strong> sur ${reps} échantillons simulés (n = ${n}, h = ${String(h).replace(".", ",")}) :</div>
      <div>Erreur-type classique : <strong>${pct(covC / reps)}</strong></div>
      <div>Erreur-type robuste HC1 : <strong>${pct(covR / reps)}</strong></div>
      <div class="fp-muted">Avec h = 0 (homoscédasticité), les deux restent proches de 95 %. Une couverture nettement inférieure signifie des tests trop optimistes.</div>`;
  }
  ["lh-n", "lh-b", "lh-h"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#lh-new").addEventListener("click", () => { seed += 1; update(); });
  el.querySelector("#lh-mc").addEventListener("click", monteCarlo);
  update();
}

/* ---------- Labo 2 : biais de variable omise ---------- */
function labOvb(el, def) {
  let seed = 11;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("lo-b2", "Effet de la variable omise β₂", -1, 1, 0.1, 0.5)}
        ${slider("lo-rho", "Corrélation ρ entre x₁ et x₂", -0.9, 0.9, 0.1, 0.6)}
        ${slider("lo-n", "Taille d'échantillon n", 50, 1000, 50, 300)}
        <button type="button" class="fp-btn fp-btn-sm" id="lo-new">Nouveau tirage</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="lo-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-2)"></span> régression courte (x₂ omise) · <span class="qt-key" style="background:var(--chart-1)"></span> vraie pente β₁ = 1</div>
      </div>
      <div class="qt-lab-plot" id="lo-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  function update() {
    const b2 = get("lo-b2"), rho = get("lo-rho"), n = get("lo-n");
    ["lo-b2", "lo-rho", "lo-n"].forEach(id => { el.querySelector(`#${id}-out`).textContent = String(get(id)).replace(".", ","); });
    const z = normalSampler(mulberry32(seed));
    const x1 = [], y = [];
    for (let i = 0; i < n; i++) {
      const a = z();
      const x2 = rho * a + Math.sqrt(1 - rho * rho) * z();
      x1.push(a);
      y.push(1 * a + b2 * x2 + 0.5 * z());
    }
    const r = olsSimple(x1, y);
    el.querySelector("#lo-plot").innerHTML = scatterSvg({
      points: x1.map((v, i) => [v, y[i]]),
      lines: [{ a: r.a, b: r.b, color: "var(--chart-2)" }, { a: r.my - r.mx, b: 1, color: "var(--chart-1)", dash: true }],
      xLabel: "x₁ simulé (variance 1)",
      yLabel: "y simulé",
      title: `Régression courte de pente ${f3(r.b)} contre une vraie pente de 1`
    });
    el.querySelector("#lo-out").innerHTML = `
      <div>Pente estimée sans x₂ : <strong>${f3(r.b)}</strong></div>
      <div>Biais théorique β₂·δ = β₂·ρ·σ₂/σ₁ = <strong>${f3(b2 * rho)}</strong> (ici σ₁ = σ₂ = 1)</div>
      <div>Valeur limite attendue : 1 + ${f3(b2 * rho)} = <strong>${f3(1 + b2 * rho)}</strong></div>
      <div class="fp-muted">Le biais disparaît si β₂ = 0 ou si ρ = 0, et pas en augmentant n.</div>`;
  }
  ["lo-b2", "lo-rho", "lo-n"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#lo-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

const LABS = { "ols-hetero": labHetero, "ols-ovb": labOvb };

export function renderLabs(containerEl, mod) {
  const labs = mod.labs || [];
  containerEl.innerHTML = labs.map((lab, i) => `
    <article class="fp-card fp-stack-sm">
      <span class="fp-badge fp-badge-accent">Labo ${i + 1}</span>
      <h2 class="fp-h3">${esc(lab.title)}</h2>
      <p class="fp-sm">${esc(lab.description)}</p>
      <div class="qt-lab" data-lab="${i}"></div>
      ${lab.takeaway ? `<p class="fp-xs"><strong>À retenir :</strong> ${esc(lab.takeaway)}</p>` : ""}
    </article>`).join("") || `<div class="fp-card fp-sm fp-muted">Aucun labo pour ce module.</div>`;
  containerEl.querySelectorAll(".qt-lab").forEach(box => {
    const lab = labs[Number(box.dataset.lab)];
    const fn = LABS[lab.type];
    if (fn) fn(box, lab);
    else box.innerHTML = `<p class="fp-xs fp-muted">Type de labo inconnu : ${esc(lab.type)}</p>`;
  });
}

export const LAB_TYPES = Object.keys(LABS);
