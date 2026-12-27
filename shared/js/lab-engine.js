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

/* ---------- Traceur de courbes (plusieurs séries, bande facultative) ---------- */
let curveUid = 0;
function curveSvg({ series, band = null, xLabel, yLabel, title, xFmt = null, marker = null, yRange = null }) {
  const W = 640, H = 360, L = 58, R = 16, T = 18, B = 44;
  const uid = `qt-cclip-${++curveUid}`;
  const allPts = series.flatMap(s => s.pts).concat(band ? band.lo.concat(band.hi) : []);
  const xs = allPts.map(p => p[0]), ys = allPts.map(p => p[1]).filter(Number.isFinite);
  const pad = (lo, hi) => { const d = (hi - lo) || 1; return [lo - 0.04 * d, hi + 0.04 * d]; };
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = yRange || pad(Math.min(...ys), Math.max(...ys));
  const sx = v => L + ((v - x0) / ((x1 - x0) || 1)) * (W - L - R);
  const sy = v => H - B - ((v - y0) / (y1 - y0)) * (H - T - B);
  const ticks = (lo, hi) => [0, 1, 2, 3, 4].map(k => lo + (k * (hi - lo)) / 4);
  const fmt = v => { v = Math.abs(v) < 1e-9 ? 0 : v; return fmtRaw(v); };
  const fmtRaw = v => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2)).replace(".", ",");
  const xf = xFmt || fmt;
  const path = pts => pts.filter(p => Number.isFinite(p[1])).map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join("");
  const bandPath = band ? `${path(band.hi)}${band.lo.slice().reverse().map(p => `L${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join("")}Z` : "";
  return `
  <svg viewBox="0 0 ${W} ${H}" class="qt-lab-svg" role="img" aria-label="${esc(title)}">
    <defs><clipPath id="${uid}"><rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" /></clipPath></defs>
    ${ticks(x0, x1).map(t => `<line x1="${sx(t)}" y1="${T}" x2="${sx(t)}" y2="${H - B}" class="qt-grid"/><text x="${sx(t)}" y="${H - B + 16}" text-anchor="middle" class="qt-tick">${xf(t)}</text>`).join("")}
    ${ticks(y0, y1).map(t => `<line x1="${L}" y1="${sy(t)}" x2="${W - R}" y2="${sy(t)}" class="qt-grid"/><text x="${L - 6}" y="${sy(t) + 4}" text-anchor="end" class="qt-tick">${fmt(t)}</text>`).join("")}
    <g clip-path="url(#${uid})">
      ${band ? `<path d="${bandPath}" fill="${band.color}" fill-opacity="0.14" stroke="none" />` : ""}
      ${series.map(s => `<path d="${path(s.pts)}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2.4}" stroke-opacity="${s.opacity ?? 1}" ${s.dash ? 'stroke-dasharray="7 5"' : ""} />`).join("")}
      ${band ? [band.lo, band.hi].map(b => `<path d="${path(b)}" fill="none" stroke="${band.color}" stroke-width="2.4" stroke-dasharray="7 5" />`).join("") : ""}
      ${marker ? `<line x1="${sx(marker)}" y1="${T}" x2="${sx(marker)}" y2="${H - B}" stroke="var(--muted)" stroke-dasharray="3 4" />` : ""}
    </g>
    <text x="${(L + W - R) / 2}" y="${H - 8}" text-anchor="middle" class="qt-axis">${esc(xLabel)}</text>
    <text x="14" y="${(T + H - B) / 2}" text-anchor="middle" class="qt-axis" transform="rotate(-90 14 ${(T + H - B) / 2})">${esc(yLabel)}</text>
  </svg>`;
}

/* ---------- Obligation à coupons annuels : prix, duration, convexité ---------- */
export function bondPrice(c, N, y, face = 100) {
  let p = 0;
  for (let t = 1; t <= N; t++) p += (c * face) / (1 + y) ** t;
  return p + face / (1 + y) ** N;
}
export function bondStats(c, N, y, face = 100) {
  // Dérivées analytiques : P'(y) = -Σ t·CF/(1+y)^(t+1) ; P''(y) = Σ t(t+1)·CF/(1+y)^(t+2)
  let p = 0, d1 = 0, d2 = 0, mac = 0;
  for (let t = 1; t <= N; t++) {
    const cf = c * face + (t === N ? face : 0);
    const pv = cf / (1 + y) ** t;
    p += pv; mac += t * pv;
    d1 -= (t * cf) / (1 + y) ** (t + 1);
    d2 += (t * (t + 1) * cf) / (1 + y) ** (t + 2);
  }
  return { price: p, macaulay: mac / p, modified: -d1 / p, convexity: d2 / p };
}

/* ---------- Labo 3 : Taylor appliqué à une obligation ---------- */
function labTaylorBond(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("tb-c", "Coupon annuel", 0, 10, 0.5, 4, " %")}
        ${slider("tb-n", "Maturité (années)", 1, 30, 1, 10)}
        ${slider("tb-y", "Taux actuariel initial y₀", 0.5, 8, 0.25, 3, " %")}
        ${slider("tb-d", "Choc de taux Δy", -300, 300, 25, 150, " pb")}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="tb-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> prix exact · <span class="qt-key" style="background:var(--chart-2)"></span> Taylor ordre 1 (duration) · <span class="qt-key" style="background:var(--chart-3, #c2410c)"></span> Taylor ordre 2 (+ convexité)</div>
      </div>
      <div class="qt-lab-plot" id="tb-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (v, d = 2) => v.toFixed(d).replace(".", ",");
  function update() {
    const c = get("tb-c") / 100, N = get("tb-n"), y0 = get("tb-y") / 100, dy = get("tb-d") / 10000;
    el.querySelector("#tb-c-out").textContent = `${fr(get("tb-c"), 1)} %`;
    el.querySelector("#tb-n-out").textContent = String(N);
    el.querySelector("#tb-y-out").textContent = `${fr(get("tb-y"))} %`;
    el.querySelector("#tb-d-out").textContent = `${get("tb-d") > 0 ? "+" : ""}${get("tb-d")} pb`;
    const s = bondStats(c, N, y0);
    const grid = [];
    for (let k = -40; k <= 40; k++) grid.push(y0 + (k / 40) * 0.04);
    const ok = grid.filter(y => y > -0.0099);
    const exact = ok.map(y => [100 * y, bondPrice(c, N, y)]);
    const o1 = ok.map(y => [100 * y, s.price * (1 - s.modified * (y - y0))]);
    const o2 = ok.map(y => [100 * y, s.price * (1 - s.modified * (y - y0) + 0.5 * s.convexity * (y - y0) ** 2)]);
    el.querySelector("#tb-plot").innerHTML = curveSvg({
      series: [
        { pts: exact, color: "var(--chart-1)", width: 3 },
        { pts: o1, color: "var(--chart-2)", dash: true },
        { pts: o2, color: "var(--chart-3, #c2410c)", dash: true }
      ],
      xLabel: "taux actuariel y (%)", yLabel: "prix pour 100 de nominal",
      title: "Prix exact de l'obligation fictive et ses approximations de Taylor d'ordre 1 et 2",
      xFmt: v => `${v.toFixed(1).replace(".", ",")} %`, marker: 100 * (y0 + dy)
    });
    const pNew = bondPrice(c, N, y0 + dy);
    const ex = pNew / s.price - 1;
    const a1 = -s.modified * dy, a2 = a1 + 0.5 * s.convexity * dy * dy;
    el.querySelector("#tb-out").innerHTML = `
      <div>Prix initial : <strong>${fr(s.price)}</strong></div>
      <div>Duration de Macaulay : ${fr(s.macaulay)} ans · modifiée : <strong>${fr(s.modified)}</strong> · convexité : <strong>${fr(s.convexity, 1)}</strong></div>
      <div>Variation exacte pour Δy = ${get("tb-d")} pb : <strong>${fr(100 * ex)} %</strong></div>
      <div>Ordre 1 : ${fr(100 * a1)} % (écart ${fr(100 * (a1 - ex))} pt) · Ordre 2 : ${fr(100 * a2)} % (écart ${fr(100 * (a2 - ex), 3)} pt)</div>
      <div class="fp-muted">L'erreur d'ordre 1 croît comme Δy², celle d'ordre 2 comme Δy³ : double le choc et compare.</div>`;
  }
  ["tb-c", "tb-n", "tb-y", "tb-d"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo 4 : marche aléatoire et règle de la racine du temps ---------- */
function labRandomWalk(el, def) {
  let seed = 2026;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("rw-n", "Nombre de pas n", 10, 500, 10, 250)}
        ${slider("rw-m", "Nombre de trajectoires", 5, 200, 5, 60)}
        ${slider("rw-mu", "Dérive par pas μ", -0.2, 0.2, 0.02, 0)}
        <label class="fp-xs fp-row" style="gap:6px"><input type="checkbox" id="rw-coin" /> Pas de pile ou face (±1) au lieu de pas gaussiens</label>
        <button type="button" class="fp-btn fp-btn-sm" id="rw-new">Nouveau tirage</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="rw-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-2)"></span> bande μt ± 1,96 σ√t (σ = 1), bords en tirets</div>
      </div>
      <div class="qt-lab-plot" id="rw-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (v, d = 2) => v.toFixed(d).replace(".", ",");
  function update() {
    const n = get("rw-n"), m = get("rw-m"), mu = get("rw-mu"), coin = el.querySelector("#rw-coin").checked;
    el.querySelector("#rw-n-out").textContent = String(n);
    el.querySelector("#rw-m-out").textContent = String(m);
    el.querySelector("#rw-mu-out").textContent = fr(mu);
    const rand = mulberry32(seed), z = normalSampler(rand);
    const paths = [], finals = [];
    for (let j = 0; j < m; j++) {
      let s = 0; const pts = [[0, 0]];
      for (let t = 1; t <= n; t++) { s += mu + (coin ? (rand() < 0.5 ? -1 : 1) : z()); pts.push([t, s]); }
      paths.push(pts); finals.push(s);
    }
    const lo = [], hi = [];
    for (let t = 0; t <= n; t += Math.max(1, Math.floor(n / 100))) { lo.push([t, mu * t - 1.96 * Math.sqrt(t)]); hi.push([t, mu * t + 1.96 * Math.sqrt(t)]); }
    lo.push([n, mu * n - 1.96 * Math.sqrt(n)]); hi.push([n, mu * n + 1.96 * Math.sqrt(n)]);
    el.querySelector("#rw-plot").innerHTML = curveSvg({
      series: paths.map(p => ({ pts: p, color: "var(--chart-1)", width: 1.2, opacity: 0.45 })),
      band: { lo, hi, color: "var(--chart-2)" },
      xLabel: "pas t", yLabel: "position S_t",
      title: `${m} trajectoires simulées d'une marche aléatoire de ${n} pas`
    });
    const mean = finals.reduce((a, b) => a + b, 0) / m;
    const v = finals.reduce((a, b) => a + (b - mean) ** 2, 0) / (m - 1);
    const out = finals.filter(s => Math.abs(s - mu * n) > 1.96 * Math.sqrt(n)).length;
    el.querySelector("#rw-out").innerHTML = `
      <div>Moyenne finale simulée : <strong>${fr(mean)}</strong> (théorie μn = ${fr(mu * n)})</div>
      <div>Écart-type final simulé : <strong>${fr(Math.sqrt(v))}</strong> (théorie σ√n = ${fr(Math.sqrt(n))})</div>
      <div>Trajectoires finissant hors de la bande : ${out} sur ${m} (≈ 5 % attendu)</div>
      <div class="fp-muted">Multiplier n par 4 ne multiplie l'écart-type que par 2 : c'est la racine du temps.</div>`;
  }
  ["rw-n", "rw-m", "rw-mu", "rw-coin"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#rw-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

/* ---------- Lois : densités, queues (intégration numérique) ---------- */
function lgamma(x) {
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
  x -= 1;
  let a = c[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
export const normPdf = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
/* Student à nu degrés de liberté, réduite à une variance de 1 (nu > 2). */
export function stdTPdf(x, nu) {
  const s = Math.sqrt((nu - 2) / nu), y = x / s;
  return Math.exp(lgamma((nu + 1) / 2) - lgamma(nu / 2) - 0.5 * Math.log(nu * Math.PI) - ((nu + 1) / 2) * Math.log1p(y * y / nu)) / s;
}
/* P(X > k) pour k > 0, par le changement de variable x = k/u et la méthode de Simpson. */
export function upperTail(pdf, k, N = 2000) {
  const h = 1 / N;
  let s = 0;
  for (let i = 1; i <= N; i++) {
    const u = i * h;
    s += pdf(k / u) * (k / (u * u)) * (i === N ? 1 : (i % 2 ? 4 : 2));
  }
  return (s * h) / 3;
}
/* Quantile q (q > 0,5) d'une loi symétrique, par dichotomie sur la queue. */
function quantileSym(pdf, q) {
  let lo = 0.01, hi = 60;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (upperTail(pdf, m, 600) > 1 - q) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
const fsci = p => {
  if (p >= 1e-3) return `${(100 * p).toFixed(p >= 0.01 ? 2 : 3).replace(".", ",")} %`;
  const e = Math.floor(Math.log10(p)), m = p / 10 ** e;
  const sup = String(e).replace("-", "⁻").replace(/\d/g, d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
  return `${m.toFixed(1).replace(".", ",")} × 10${sup}`;
};
const fint = v => Math.round(v).toLocaleString("fr-FR");

/* ---------- Labo : queues épaisses, normale contre Student réduite ---------- */
function labFatTails(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("ft-nu", "Degrés de liberté ν de la Student", 3, 30, 1, 5)}
        ${slider("ft-k", "Seuil k (en écarts-types)", 1, 6, 0.5, 4)}
        <label class="fp-xs fp-row" style="gap:6px"><input type="checkbox" id="ft-log" checked /> Échelle logarithmique (pour voir les queues)</label>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="ft-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> loi normale · <span class="qt-key" style="background:var(--chart-2)"></span> Student réduite (variance 1)</div>
      </div>
      <div class="qt-lab-plot" id="ft-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  function update() {
    const nu = get("ft-nu"), k = get("ft-k"), lg = el.querySelector("#ft-log").checked;
    el.querySelector("#ft-nu-out").textContent = String(nu);
    el.querySelector("#ft-k-out").textContent = String(k).replace(".", ",");
    const tp = x => stdTPdf(x, nu);
    const tr = v => (lg ? Math.log10(v) : v);
    const xsN = [], xsT = [];
    for (let x = -6; x <= 6.0001; x += 0.05) { xsN.push([x, tr(normPdf(x))]); xsT.push([x, tr(tp(x))]); }
    el.querySelector("#ft-plot").innerHTML = curveSvg({
      series: [{ pts: xsN, color: "var(--chart-1)" }, { pts: xsT, color: "var(--chart-2)", dash: true }],
      xLabel: "x (en écarts-types)", yLabel: lg ? "log10 de la densité" : "densité",
      title: `Densités de la loi normale et d'une Student réduite à ${nu} degrés de liberté`, marker: k
    });
    const pN = 2 * upperTail(normPdf, k), pT = 2 * upperTail(tp, k);
    const qN99 = 2.3263, qN999 = 3.0902;
    const qT99 = quantileSym(tp, 0.99), qT999 = quantileSym(tp, 0.999);
    const kurt = nu > 4 ? (6 / (nu - 4)).toFixed(2).replace(".", ",") : "infinie";
    el.querySelector("#ft-out").innerHTML = `
      <div>Kurtosis en excès de la Student : <strong>${kurt}</strong> (normale : 0)</div>
      <div>P(|X| &gt; ${String(k).replace(".", ",")}) : normale <strong>${fsci(pN)}</strong> · Student <strong>${fsci(pT)}</strong></div>
      <div>Soit une fois tous les ${fint(1 / pN)} jours pour la normale, contre ${fint(1 / pT)} jours pour la Student (rapport ${fint(pT / pN)}).</div>
      <div>Quantile à 99 % : normale 2,33 · Student ${qT99.toFixed(2).replace(".", ",")} ; à 99,9 % : normale 3,09 · Student ${qT999.toFixed(2).replace(".", ",")}</div>
      <div class="fp-muted">Avec la même variance, la Student met plus de masse au centre et dans les queues, et moins entre les deux.</div>`;
  }
  ["ft-nu", "ft-k", "ft-log"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : théorème central limite et loi de la moyenne ---------- */
const CLT_LAWS = {
  unif: { label: "uniforme", skew: "0" },
  expo: { label: "exponentielle (asymétrique)", skew: "2" },
  t3: { label: "Student à 3 degrés de liberté (queues épaisses)", skew: "non définie" },
  logn: { label: "lognormale, σ = 1 (très asymétrique)", skew: "6,18" }
};
function labClt(el, def) {
  let seed = 2026;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        <label class="fp-xs fp-stack-sm"><span>Loi des observations (centrée, de variance 1)</span>
          <select id="clt-law" class="fp-select">${Object.entries(CLT_LAWS).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join("")}</select></label>
        ${slider("clt-n", "Taille de chaque échantillon n", 1, 200, 1, 5)}
        <button type="button" class="fp-btn fp-btn-sm" id="clt-new">Nouveau tirage</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="clt-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> histogramme de √n × moyenne (4 000 échantillons) · <span class="qt-key" style="background:var(--chart-2)"></span> densité N(0, 1)</div>
      </div>
      <div class="qt-lab-plot" id="clt-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const R = 4000, bins = 48, lo = -4, hi = 4, w = (hi - lo) / bins;
  function update() {
    const law = el.querySelector("#clt-law").value, n = Number(el.querySelector("#clt-n").value);
    el.querySelector("#clt-n-out").textContent = String(n);
    const rand = mulberry32(seed), z = normalSampler(rand);
    const draw = {
      unif: () => (rand() - 0.5) * Math.sqrt(12),
      expo: () => -Math.log(1 - rand()) - 1,
      t3: () => { const a = z(), b = z(), c = z(); return z() / Math.sqrt((a * a + b * b + c * c) / 3) / Math.sqrt(3); },
      logn: () => (Math.exp(z()) - Math.exp(0.5)) / Math.sqrt((Math.E - 1) * Math.E)
    }[law];
    const zs = new Float64Array(R);
    for (let r = 0; r < R; r++) { let s = 0; for (let i = 0; i < n; i++) s += draw(); zs[r] = s / Math.sqrt(n); }
    const counts = new Array(bins).fill(0);
    zs.forEach(v => { const b = Math.floor((v - lo) / w); if (b >= 0 && b < bins) counts[b]++; });
    const hist = [];
    counts.forEach((c, b) => { const d = c / (R * w); hist.push([lo + b * w, d], [lo + (b + 1) * w, d]); });
    const dens = [];
    for (let x = lo; x <= hi + 1e-9; x += 0.05) dens.push([x, normPdf(x)]);
    el.querySelector("#clt-plot").innerHTML = curveSvg({
      series: [{ pts: hist, color: "var(--chart-1)", width: 1.8 }, { pts: dens, color: "var(--chart-2)", dash: true }],
      xLabel: "√n × moyenne de l'échantillon", yLabel: "densité",
      title: `Loi de la moyenne de ${n} observations, loi ${CLT_LAWS[law].label}`
    });
    const m = zs.reduce((a, b) => a + b, 0) / R;
    const v = zs.reduce((a, b) => a + (b - m) ** 2, 0) / (R - 1);
    const sk = zs.reduce((a, b) => a + (b - m) ** 3, 0) / R / v ** 1.5;
    const out = zs.filter(x => Math.abs(x) > 1.96).length / R;
    const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
    el.querySelector("#clt-out").innerHTML = `
      <div>Écart-type de √n × moyenne : <strong>${fr(v ** 0.5)}</strong> (théorie : 1)</div>
      <div>Asymétrie simulée : <strong>${fr(sk)}</strong> (asymétrie d'une observation : ${CLT_LAWS[law].skew}, divisée par √n pour la moyenne)</div>
      <div>Part hors de ±1,96 : <strong>${fr(100 * out, 1)} %</strong> (5 % si la loi était normale)</div>
      <div class="fp-muted">L'écart-type vaut 1 pour tout n ; c'est la forme qui devient normale, plus ou moins vite selon la loi de départ.</div>`;
  }
  el.querySelector("#clt-law").addEventListener("change", update);
  el.querySelector("#clt-n").addEventListener("input", update);
  el.querySelector("#clt-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

/* ---------- Labo : processus AR(1), trajectoire et autocorrélation ---------- */
function labAr1Acf(el, def) {
  let seed = 41;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("ar-phi", "Coefficient autorégressif φ", -0.95, 0.99, 0.02, 0.71)}
        ${slider("ar-T", "Nombre d'observations T", 60, 400, 20, 200)}
        <label class="fp-xs"><input type="checkbox" id="ar-acf"> Afficher l'autocorrélation (ACF) jusqu'au retard 12</label>
        <button type="button" class="fp-btn fp-btn-sm" id="ar-new">Nouveau tirage</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="ar-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> série / ACF empirique · <span class="qt-key" style="background:var(--chart-2)"></span> théorie (bande ±2σ ou ACF φᵏ)</div>
      </div>
      <div class="qt-lab-plot" id="ar-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
  function update() {
    const phi = get("ar-phi"), T = get("ar-T"), showAcf = el.querySelector("#ar-acf").checked;
    el.querySelector("#ar-phi-out").textContent = fr(phi);
    el.querySelector("#ar-T-out").textContent = String(T);
    const z = normalSampler(mulberry32(seed));
    const y = new Float64Array(T);
    const sigStat = Math.sqrt(1 / (1 - phi * phi));
    y[0] = sigStat * z();
    for (let t = 1; t < T; t++) y[t] = phi * y[t - 1] + z();
    const mean = y.reduce((a, b) => a + b, 0) / T;
    let num = 0, den = 0;
    for (let t = 1; t < T; t++) { num += (y[t] - mean) * (y[t - 1] - mean); den += (y[t - 1] - mean) ** 2; }
    const phiHat = den > 0 ? num / den : 0;
    const varEmp = y.reduce((a, b) => a + (b - mean) ** 2, 0) / (T - 1);
    if (!showAcf) {
      const pts = Array.from(y, (v, t) => [t + 1, v]);
      const hi = [[1, 2 * sigStat], [T, 2 * sigStat]];
      const lo = [[1, -2 * sigStat], [T, -2 * sigStat]];
      el.querySelector("#ar-plot").innerHTML = curveSvg({
        series: [{ pts, color: "var(--chart-1)", width: 1.8 }],
        band: { hi, lo, color: "var(--chart-2)" },
        xLabel: "période t", yLabel: "y_t (σ_ε = 1)",
        xFmt: v => String(Math.round(v)),
        title: `Trajectoire AR(1) simulée, φ = ${fr(phi)}, T = ${T}`
      });
    } else {
      const maxK = 12, denom = y.reduce((a, b) => a + (b - mean) ** 2, 0) || 1;
      const emp = [[0, 1]], theo = [[0, 1]];
      for (let k = 1; k <= maxK; k++) {
        let s = 0;
        for (let t = k; t < T; t++) s += (y[t] - mean) * (y[t - k] - mean);
        emp.push([k, s / denom]);
        theo.push([k, phi ** k]);
      }
      const b = 1.96 / Math.sqrt(T);
      el.querySelector("#ar-plot").innerHTML = curveSvg({
        series: [{ pts: emp, color: "var(--chart-1)", width: 2.2 }, { pts: theo, color: "var(--chart-2)", dash: true }],
        band: { hi: [[0, b], [maxK, b]], lo: [[0, -b], [maxK, -b]], color: "var(--chart-2)" },
        xLabel: "retard k", yLabel: "autocorrélation ρ(k)",
        xFmt: v => String(Math.round(v)),
        title: `ACF empirique contre ACF théorique φᵏ (φ = ${fr(phi)})`
      });
    }
    const hl = phi > 0 ? `${fr(Math.log(2) / (-Math.log(phi)), 1)} périodes` : "non définie (φ ≤ 0)";
    el.querySelector("#ar-out").innerHTML = `
      <div>φ estimé (MCO) : <strong>${fr(phiHat)}</strong> (vrai φ = ${fr(phi)})</div>
      <div>Variance : <strong>${fr(varEmp)}</strong> (théorie 1/(1 − φ²) = ${fr(1 / (1 - phi * phi))})</div>
      <div>Demi-vie d'un choc : <strong>${hl}</strong></div>
      <div class="fp-muted">Plus φ approche 1 (avec φ &gt; 0), plus la mémoire s'allonge et plus φ̂ est biaisé vers le bas sur échantillon fini.</div>`;
  }
  ["ar-phi", "ar-T", "ar-acf"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#ar-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

/* ---------- Labo : GARCH(1,1) et regroupements de volatilité ---------- */
function labGarchVol(el, def) {
  let seed = 73;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("ga-a", "Réaction au choc α", 0.02, 0.25, 0.01, 0.08)}
        ${slider("ga-b", "Persistance passée β", 0.50, 0.95, 0.01, 0.88)}
        <button type="button" class="fp-btn fp-btn-sm" id="ga-new">Nouveau tirage</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="ga-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> volatilité conditionnelle annualisée (%) · <span class="qt-key" style="background:var(--chart-2)"></span> volatilité de long terme (20 %)</div>
      </div>
      <div class="qt-lab-plot" id="ga-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
  const T = 500, volLT = 0.20, varLT = (volLT * volLT) / 252;
  function update() {
    const a = get("ga-a"), bRaw = get("ga-b");
    const b = Math.min(bRaw, 0.99 - a);
    const pers = a + b;
    const clamped = b < bRaw - 1e-9;
    el.querySelector("#ga-a-out").textContent = fr(a);
    el.querySelector("#ga-b-out").textContent = clamped ? `${fr(b)} (plafonné)` : fr(b);
    const omega = varLT * (1 - pers);
    const z = normalSampler(mulberry32(seed));
    const sigAnn = new Float64Array(T), ret = new Float64Array(T);
    let h = varLT;
    for (let t = 0; t < T; t++) {
      sigAnn[t] = Math.sqrt(h * 252) * 100;
      const r = Math.sqrt(h) * z();
      ret[t] = r;
      h = omega + a * r * r + b * h;
    }
    const pts = Array.from(sigAnn, (v, t) => [t + 1, v]);
    const ltPts = [[1, volLT * 100], [T, volLT * 100]];
    el.querySelector("#ga-plot").innerHTML = curveSvg({
      series: [{ pts, color: "var(--chart-1)", width: 1.8 }, { pts: ltPts, color: "var(--chart-2)", dash: true }],
      xLabel: "jour t", yLabel: "volatilité annualisée (%)",
      xFmt: v => String(Math.round(v)),
      title: `Volatilité conditionnelle GARCH(1,1) simulée (α = ${fr(a)}, β = ${fr(b)})`
    });
    const m = ret.reduce((s, v) => s + v, 0) / T;
    const m2 = ret.reduce((s, v) => s + (v - m) ** 2, 0) / T;
    const m4 = ret.reduce((s, v) => s + (v - m) ** 4, 0) / T;
    const exKurt = m2 > 0 ? m4 / (m2 * m2) - 3 : 0;
    const hl = Math.log(2) / (-Math.log(pers));
    let loV = Infinity, hiV = 0;
    for (let t = 0; t < T; t++) { if (sigAnn[t] < loV) loV = sigAnn[t]; if (sigAnn[t] > hiV) hiV = sigAnn[t]; }
    el.querySelector("#ga-out").innerHTML = `
      <div>Persistance α + β : <strong>${fr(pers)}</strong> ${clamped ? "(stationnarité α + β < 1 imposée)" : ""}</div>
      <div>Demi-vie d'un choc de variance : <strong>${fr(hl, 1)} jours</strong></div>
      <div>Volatilité annualisée : de <strong>${fr(loV, 1)} %</strong> à <strong>${fr(hiV, 1)} %</strong></div>
      <div>Kurtosis en excès des rendements : <strong>${fr(exKurt)}</strong> (innovations pourtant normales)</div>`;
  }
  ["ga-a", "ga-b"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#ga-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

/* ---------- Labo : frontière efficiente de Markowitz (2 actifs + taux sans risque) ---------- */
function labMarkowitzFrontier(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("mk-rho", "Corrélation ρ entre les deux actifs", -0.9, 0.9, 0.05, 0.2)}
        ${slider("mk-rf", "Taux sans risque r_f (%)", 0, 5, 0.25, 2.5)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="mk-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> frontière des 2 actifs risqués · <span class="qt-key" style="background:var(--chart-2)"></span> droite CAL (portefeuille tangent)</div>
      </div>
      <div class="qt-lab-plot" id="mk-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
  const mu1 = 0.07, s1 = 0.14, mu2 = 0.12, s2 = 0.24;
  function update() {
    const rho = get("mk-rho"), rf = get("mk-rf") / 100;
    el.querySelector("#mk-rho-out").textContent = fr(rho);
    el.querySelector("#mk-rf-out").textContent = `${fr(get("mk-rf"))} %`;
    const cov = rho * s1 * s2;
    const pts = [];
    for (let i = 0; i <= 100; i++) {
      const w1 = i / 100, w2 = 1 - w1;
      const m = (w1 * mu1 + w2 * mu2) * 100;
      const v = w1 * w1 * s1 * s1 + w2 * w2 * s2 * s2 + 2 * w1 * w2 * cov;
      pts.push([Math.sqrt(Math.max(v, 0)) * 100, m]);
    }
    const denomGmv = s1 * s1 + s2 * s2 - 2 * cov;
    const w1Gmv = (s2 * s2 - cov) / denomGmv;
    const w2Gmv = 1 - w1Gmv;
    const muGmv = w1Gmv * mu1 + w2Gmv * mu2;
    const sigGmv = Math.sqrt(Math.max(w1Gmv * w1Gmv * s1 * s1 + w2Gmv * w2Gmv * s2 * s2 + 2 * w1Gmv * w2Gmv * cov, 0));
    const e1 = mu1 - rf, e2 = mu2 - rf;
    const det = s1 * s1 * s2 * s2 - cov * cov;
    const z1 = (s2 * s2 * e1 - cov * e2) / det;
    const z2 = (-cov * e1 + s1 * s1 * e2) / det;
    const sumZ = z1 + z2;
    const w1Tan = sumZ !== 0 ? z1 / sumZ : 0.5;
    const w2Tan = 1 - w1Tan;
    const muTan = w1Tan * mu1 + w2Tan * mu2;
    const sigTan = Math.sqrt(Math.max(w1Tan * w1Tan * s1 * s1 + w2Tan * w2Tan * s2 * s2 + 2 * w1Tan * w2Tan * cov, 1e-12));
    const srTan = (muTan - rf) / sigTan;
    const maxSig = Math.max(s2 * 100, sigTan * 100) * 1.05;
    const cal = [[0, rf * 100], [maxSig, (rf + srTan * (maxSig / 100)) * 100]];
    el.querySelector("#mk-plot").innerHTML = curveSvg({
      series: [{ pts, color: "var(--chart-1)", width: 2.4 }, { pts: cal, color: "var(--chart-2)", dash: true }],
      xLabel: "volatilité annuelle σ_p (%)", yLabel: "rendement espéré μ_p (%)",
      title: `Frontière de Markowitz (ρ = ${fr(rho)}, r_f = ${fr(rf * 100)} %)`
    });
    el.querySelector("#mk-out").innerHTML = `
      <div><strong>Variance minimale (GMV)</strong> : ${fr(w1Gmv * 100, 1)} % actif 1, σ = ${fr(sigGmv * 100, 2)} %, μ = ${fr(muGmv * 100, 2)} %</div>
      <div><strong>Portefeuille tangent</strong> : ${fr(w1Tan * 100, 1)} % actif 1, ${fr(w2Tan * 100, 1)} % actif 2</div>
      <div>Ratio de Sharpe maximal : <strong>${fr(srTan, 2)}</strong> (σ = ${fr(sigTan * 100, 2)} %, μ = ${fr(muTan * 100, 2)} %)</div>
      <div class="fp-muted">Plus ρ diminue, plus la frontière se creuse vers la gauche et plus le ratio de Sharpe du portefeuille tangent monte.</div>`;
  }
  ["mk-rho", "mk-rf"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : Black-Litterman (vue relative et incertitude) ---------- */
function labBlViews(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("bl-q", "Vue relative Q : actif 1 − actif 2 (%)", -4, 4, 0.25, 1.5)}
        ${slider("bl-conf", "Incertitude de la vue σ_vue (%)", 0.5, 6, 0.25, 2.0)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="bl-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> poids optimal actif 1 selon l'incertitude · <span class="qt-key" style="background:var(--chart-2)"></span> poids d'équilibre marché (60 %)</div>
      </div>
      <div class="qt-lab-plot" id="bl-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
  const delta = 2.5, tau = 0.05;
  const s11 = 0.16 * 0.16, s22 = 0.20 * 0.20, s12 = 0.5 * 0.16 * 0.20;
  const wMkt = [0.6, 0.4];
  const pi1 = delta * (s11 * wMkt[0] + s12 * wMkt[1]);
  const pi2 = delta * (s12 * wMkt[0] + s22 * wMkt[1]);
  const det = s11 * s22 - s12 * s12;
  const invS = [[s22 / det, -s12 / det], [-s12 / det, s11 / det]];
  function blStep(Q, sigView) {
    // P = [1, -1]
    const omega = sigView * sigView;
    const tS11 = tau * s11, tS22 = tau * s22, tS12 = tau * s12;
    const pTs = [tS11 - tS12, tS12 - tS22];
    const denom = pTs[0] - pTs[1] + omega;
    const gap = Q - (pi1 - pi2);
    const mu1 = pi1 + (pTs[0] / denom) * gap;
    const mu2 = pi2 + (pTs[1] / denom) * gap;
    const w1 = (invS[0][0] * mu1 + invS[0][1] * mu2) / delta;
    const w2 = (invS[1][0] * mu1 + invS[1][1] * mu2) / delta;
    return { mu1, mu2, w1, w2 };
  }
  function update() {
    const Q = get("bl-q") / 100, sigV = get("bl-conf") / 100;
    el.querySelector("#bl-q-out").textContent = `${fr(get("bl-q"))} %`;
    el.querySelector("#bl-conf-out").textContent = `${fr(get("bl-conf"))} %`;
    const cur = blStep(Q, sigV);
    const pts = [];
    for (let sv = 0.5; sv <= 6.001; sv += 0.1) {
      pts.push([sv, blStep(Q, sv / 100).w1 * 100]);
    }
    el.querySelector("#bl-plot").innerHTML = curveSvg({
      series: [{ pts, color: "var(--chart-1)", width: 2.4 }, { pts: [[0.5, 60], [6, 60]], color: "var(--chart-2)", dash: true }],
      marker: get("bl-conf"),
      xLabel: "incertitude de la vue σ_vue (%)", yLabel: "poids actif 1 (%)",
      title: `Poids Black-Litterman de l'actif 1 selon l'incertitude de la vue (Q = ${fr(get("bl-q"))} %)`
    });
    el.querySelector("#bl-out").innerHTML = `
      <div>Équilibre implicite Π : actif 1 = <strong>${fr(pi1 * 100, 2)} %</strong>, actif 2 = <strong>${fr(pi2 * 100, 2)} %</strong> (écart ${fr((pi1 - pi2) * 100, 2)} %)</div>
      <div>Rendements a posteriori : actif 1 = <strong>${fr(cur.mu1 * 100, 2)} %</strong>, actif 2 = <strong>${fr(cur.mu2 * 100, 2)} %</strong></div>
      <div>Poids optimaux BL : actif 1 = <strong>${fr(cur.w1 * 100, 1)} %</strong>, actif 2 = <strong>${fr(cur.w2 * 100, 1)} %</strong></div>
      <div class="fp-muted">Quand l'incertitude augmente, le portefeuille revient en douceur vers les poids de marché (60 % / 40 %).</div>`;
  }
  ["bl-q", "bl-conf"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : Courbe zéro-coupon et taux forward (Nelson-Siegel) ---------- */
function labYieldCurve(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("yc-b0", "Niveau long terme β₀ (%)", 1.0, 6.0, 0.25, 4.0)}
        ${slider("yc-b1", "Pente β₁ (% : < 0 courbe normale, > 0 inversée)", -3.0, 3.0, 0.25, -1.5)}
        ${slider("yc-b2", "Courbure β₂ (% : bosse à moyen terme)", -3.0, 3.0, 0.25, 1.0)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="yc-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> taux spot z(T) · <span class="qt-key" style="background:var(--chart-2)"></span> taux forward instantané f(0, T)</div>
      </div>
      <div class="qt-lab-plot" id="yc-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
  const tau = 2.0;
  function spot(t, b0, b1, b2) {
    const x = t / tau;
    const f1 = (1 - Math.exp(-x)) / x;
    const f2 = f1 - Math.exp(-x);
    return b0 + b1 * f1 + b2 * f2;
  }
  function fwd(t, b0, b1, b2) {
    const x = t / tau;
    return b0 + b1 * Math.exp(-x) + b2 * x * Math.exp(-x);
  }
  function update() {
    const b0 = get("yc-b0"), b1 = get("yc-b1"), b2 = get("yc-b2");
    el.querySelector("#yc-b0-out").textContent = `${fr(b0)} %`;
    el.querySelector("#yc-b1-out").textContent = `${fr(b1)} %`;
    el.querySelector("#yc-b2-out").textContent = `${fr(b2)} %`;
    const ptsSpot = [], ptsFwd = [];
    for (let t = 0.5; t <= 20.001; t += 0.25) {
      ptsSpot.push([t, spot(t, b0, b1, b2)]);
      ptsFwd.push([t, fwd(t, b0, b1, b2)]);
    }
    const z2 = spot(2, b0, b1, b2), z10 = spot(10, b0, b1, b2);
    const f10 = fwd(10, b0, b1, b2);
    const slope = z10 - z2;
    el.querySelector("#yc-plot").innerHTML = curveSvg({
      series: [{ pts: ptsSpot, color: "var(--chart-1)", width: 2.4 }, { pts: ptsFwd, color: "var(--chart-2)", dash: true }],
      xLabel: "maturité T (années)", yLabel: "taux annuel (%)",
      title: `Courbe spot z(T) et forward f(0, T) (τ = 2 ans)`
    });
    el.querySelector("#yc-out").innerHTML = `
      <div>Spot 2 ans : <strong>${fr(z2)} %</strong> · Spot 10 ans : <strong>${fr(z10)} %</strong></div>
      <div>Pente 10A − 2A : <strong>${slope >= 0 ? "+" : ""}${fr(slope)} %</strong> · Forward à 10 ans : <strong>${fr(f10)} %</strong></div>
      <div class="fp-muted">${slope >= 0 ? "Courbe croissante : le taux forward passe au-dessus du taux spot." : "Courbe inversée : le taux forward passe sous le taux spot."}</div>`;
  }
  ["yc-b0", "yc-b1", "yc-b2"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : Modèle de Vasicek (courbe zéro-coupon) ---------- */
function labVasicekCurve(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("vs-r0", "Taux court initial r₀ (%)", 0.0, 8.0, 0.25, 2.0)}
        ${slider("vs-th", "Moyenne de long terme θ (%)", 1.0, 7.0, 0.25, 4.5)}
        ${slider("vs-ka", "Vitesse de rappel κ (an⁻¹)", 0.15, 1.5, 0.05, 0.4)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="vs-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> taux zéro-coupon R(0, T) · <span class="qt-key" style="background:var(--chart-2)"></span> asymptote long terme R∞</div>
      </div>
      <div class="qt-lab-plot" id="vs-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
  const sigma = 0.01;
  function vasicekRate(T, r0, theta, kappa) {
    const B = (1 - Math.exp(-kappa * T)) / kappa;
    const rInf = theta - (sigma * sigma) / (2 * kappa * kappa);
    const lnA = (B - T) * rInf - (sigma * sigma * B * B) / (4 * kappa);
    return -(lnA - B * r0) / T;
  }
  function update() {
    const r0 = get("vs-r0") / 100, th = get("vs-th") / 100, ka = get("vs-ka");
    el.querySelector("#vs-r0-out").textContent = `${fr(r0 * 100)} %`;
    el.querySelector("#vs-th-out").textContent = `${fr(th * 100)} %`;
    el.querySelector("#vs-ka-out").textContent = `${fr(ka)}`;
    const rInf = th - (sigma * sigma) / (2 * ka * ka);
    const pts = [];
    for (let t = 0.25; t <= 20.001; t += 0.25) {
      pts.push([t, vasicekRate(t, r0, th, ka) * 100]);
    }
    const r10 = vasicekRate(10, r0, th, ka);
    const halfLife = Math.log(2) / ka;
    const convAdj = (sigma * sigma) / (2 * ka * ka);
    el.querySelector("#vs-plot").innerHTML = curveSvg({
      series: [{ pts, color: "var(--chart-1)", width: 2.4 }, { pts: [[0.25, rInf * 100], [20, rInf * 100]], color: "var(--chart-2)", dash: true }],
      xLabel: "maturité T (années)", yLabel: "taux zéro-coupon R(0, T) (%)",
      title: `Courbe Vasicek (r₀ = ${fr(r0 * 100)} %, θ = ${fr(th * 100)} %, κ = ${fr(ka)}, σ = 1,00 %)`
    });
    el.querySelector("#vs-out").innerHTML = `
      <div>Taux 10 ans : <strong>${fr(r10 * 100)} %</strong> · Asymptote R∞ : <strong>${fr(rInf * 100)} %</strong></div>
      <div>Demi-vie ln(2)/κ : <strong>${fr(halfLife)} ans</strong> · Effet convexité σ²/(2κ²) : <strong>${fr(convAdj * 10000, 1)} pb</strong></div>
      <div class="fp-muted">Plus κ est élevé, plus la courbe rejoint vite l'asymptote R∞ ; l'ajustement de convexité abaisse toujours R∞ sous θ.</div>`;
  }
  ["vs-r0", "vs-th", "vs-ka"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Helpers Black-Scholes pour les labos M7 ---------- */
function bsNormPdf(x) { return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI); }
function bsNormCdf(x) {
  const s = x < 0 ? -1 : 1;
  const a = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * a);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return 0.5 * (1 + s * y);
}
function bsCall(S, K, r, sig, T) {
  const sqT = Math.sqrt(T);
  const d1 = (Math.log(S / K) + (r + 0.5 * sig * sig) * T) / (sig * sqT);
  const d2 = d1 - sig * sqT;
  const price = S * bsNormCdf(d1) - K * Math.exp(-r * T) * bsNormCdf(d2);
  const delta = bsNormCdf(d1);
  const gamma = bsNormPdf(d1) / (S * sig * sqT);
  const vega = S * bsNormPdf(d1) * sqT;
  const theta = -(S * bsNormPdf(d1) * sig) / (2 * sqT) - r * K * Math.exp(-r * T) * bsNormCdf(d2);
  return { price, delta, gamma, vega, theta };
}

/* ---------- Labo : Prix Black-Scholes, valeur temps et grecques ---------- */
function labBsPayoffPrice(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("bs-sig", "Volatilité σ (%)", 5, 60, 1, 20)}
        ${slider("bs-T", "Maturité T (années)", 0.05, 3.0, 0.05, 1.0)}
        ${slider("bs-r", "Taux sans risque r (%)", 0, 8, 0.5, 3)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="bs-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> prix Black-Scholes C(S) · <span class="qt-key" style="background:var(--chart-2)"></span> valeur intrinsèque max(S − 100, 0)</div>
      </div>
      <div class="qt-lab-plot" id="bs-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
  const K = 100;
  function update() {
    const sig = get("bs-sig") / 100, T = get("bs-T"), r = get("bs-r") / 100;
    el.querySelector("#bs-sig-out").textContent = `${fr(sig * 100, 0)} %`;
    el.querySelector("#bs-T-out").textContent = `${fr(T)} an${T > 1 ? "s" : ""}`;
    el.querySelector("#bs-r-out").textContent = `${fr(r * 100, 1)} %`;
    const ptsC = [], ptsPay = [];
    for (let s = 60; s <= 140.001; s += 2) {
      ptsC.push([s, bsCall(s, K, r, sig, T).price]);
      ptsPay.push([s, Math.max(s - K, 0)]);
    }
    const atm = bsCall(K, K, r, sig, T);
    el.querySelector("#bs-plot").innerHTML = curveSvg({
      series: [{ pts: ptsC, color: "var(--chart-1)", width: 2.4 }, { pts: ptsPay, color: "var(--chart-2)", dash: true }],
      marker: K,
      xLabel: "prix du sous-jacent S (€)", yLabel: "prix du call (€)",
      title: `Call européen Black-Scholes (K = 100, σ = ${fr(sig * 100, 0)} %, T = ${fr(T)} an)`
    });
    el.querySelector("#bs-out").innerHTML = `
      <div>Prix ATM (S = 100) : <strong>${fr(atm.price)} €</strong> (valeur temps = ${fr(atm.price)} €)</div>
      <div>Δ = <strong>${fr(atm.delta, 3)}</strong> · Γ = <strong>${fr(atm.gamma, 4)}</strong> · Vega (+1 pt) = <strong>${fr(atm.vega / 100, 2)} €</strong></div>
      <div>Thêta annuel : <strong>${fr(atm.theta, 2)} €/an</strong> (${fr(atm.theta / 365, 3)} €/jour)</div>
      <div class="fp-muted">Quand T diminue, la courbe se colle au payoff coudé ; la valeur temps est maximale à la monnaie (S = K).</div>`;
  }
  ["bs-sig", "bs-T", "bs-r"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : Gamma et risque d'épingle (pin risk) ---------- */
function labBsGamma(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("gm-T", "Maturité résiduelle T (années)", 0.05, 2.0, 0.05, 0.25)}
        ${slider("gm-sig", "Volatilité σ (%)", 10, 50, 1, 20)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="gm-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> Gamma Γ(S) à maturité T · <span class="qt-key" style="background:var(--chart-2)"></span> référence T = 1 an</div>
      </div>
      <div class="qt-lab-plot" id="gm-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
  const K = 100, r = 0.03;
  function update() {
    const T = get("gm-T"), sig = get("gm-sig") / 100;
    el.querySelector("#gm-T-out").textContent = `${fr(T)} an${T > 1 ? "s" : ""}`;
    el.querySelector("#gm-sig-out").textContent = `${fr(sig * 100, 0)} %`;
    const ptsCur = [], ptsRef = [];
    for (let s = 70; s <= 130.001; s += 1.5) {
      ptsCur.push([s, bsCall(s, K, r, sig, T).gamma]);
      ptsRef.push([s, bsCall(s, K, r, sig, 1.0).gamma]);
    }
    const atm = bsCall(K, K, r, sig, T);
    const atmRef = bsCall(K, K, r, sig, 1.0);
    el.querySelector("#gm-plot").innerHTML = curveSvg({
      series: [{ pts: ptsCur, color: "var(--chart-1)", width: 2.4 }, { pts: ptsRef, color: "var(--chart-2)", dash: true }],
      marker: K,
      xLabel: "prix du sous-jacent S (€)", yLabel: "Gamma Γ(S)",
      title: `Profil de Gamma autour du strike K = 100 (T = ${fr(T)} an, σ = ${fr(sig * 100, 0)} %)`
    });
    el.querySelector("#gm-out").innerHTML = `
      <div>Gamma ATM (T = ${fr(T)}) : <strong>${fr(atm.gamma, 4)}</strong> (vs ${fr(atmRef.gamma, 4)} à 1 an)</div>
      <div>Variation de Δ pour ΔS = +1 € : <strong>+${fr(atm.gamma, 4)}</strong> · Thêta ATM : <strong>${fr(atm.theta, 2)} €/an</strong></div>
      <div class="fp-muted">À l'approche de l'échéance (T → 0), le Gamma explose à la monnaie (pin risk) et tombe à zéro loin du strike.</div>`;
  }
  ["gm-T", "gm-sig"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : Convergence Monte-Carlo et variables antithétiques ---------- */
function labMcConvergence(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("mc-sig", "Volatilité σ (%)", 10, 50, 2, 20)}
        ${slider("mc-seed", "Graine de simulation", 1, 20, 1, 7)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="mc-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> MC standard · <span class="qt-key" style="background:var(--chart-2)"></span> MC antithétique · <span class="qt-key" style="background:var(--muted)"></span> Black-Scholes exact</div>
      </div>
      <div class="qt-lab-plot" id="mc-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
  const S0 = 100, K = 100, r = 0.05, T = 1.0, N = 2000;
  function update() {
    const sig = get("mc-sig") / 100, seed = get("mc-seed");
    el.querySelector("#mc-sig-out").textContent = `${fr(sig * 100, 0)} %`;
    el.querySelector("#mc-seed-out").textContent = String(seed);
    const exact = bsCall(S0, K, r, sig, T).price;
    const disc = Math.exp(-r * T);
    const drift = (r - 0.5 * sig * sig) * T;
    const vol = sig * Math.sqrt(T);
    // Générateur congruenciel déterministe + Box-Muller
    let state = (seed * 2654435761) >>> 0;
    const rand = () => { state = (1664525 * state + 1013904223) >>> 0; return (state + 0.5) / 4294967296; };
    const randn = () => Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand());
    let sumStd = 0, sumSqStd = 0, sumAnti = 0, sumSqAnti = 0;
    const ptsStd = [], ptsAnti = [];
    for (let i = 1; i <= N; i++) {
      const z = randn();
      const y1 = disc * Math.max(S0 * Math.exp(drift + vol * z) - K, 0);
      const y2 = disc * Math.max(S0 * Math.exp(drift - vol * z) - K, 0);
      const ya = 0.5 * (y1 + y2);
      sumStd += y1; sumSqStd += y1 * y1;
      sumAnti += ya; sumSqAnti += ya * ya;
      if (i >= 50 && i % 25 === 0) {
        ptsStd.push([i, sumStd / i]);
        ptsAnti.push([i, sumAnti / i]);
      }
    }
    const meanStd = sumStd / N, meanAnti = sumAnti / N;
    const varStd = Math.max(sumSqStd / N - meanStd * meanStd, 1e-12);
    const varAnti = Math.max(sumSqAnti / N - meanAnti * meanAnti, 1e-12);
    const seStd = Math.sqrt(varStd / N), seAnti = Math.sqrt(varAnti / N);
    const vrf = varStd / varAnti;
    el.querySelector("#mc-plot").innerHTML = curveSvg({
      series: [
        { pts: ptsStd, color: "var(--chart-1)", width: 2.0 },
        { pts: ptsAnti, color: "var(--chart-2)", width: 2.2 },
        { pts: [[50, exact], [N, exact]], color: "var(--muted)", dash: true }
      ],
      xLabel: "nombre de tirages N", yLabel: "prix estimé du call (€)",
      title: `Convergence Monte-Carlo (Black-Scholes = ${fr(exact)} €)`
    });
    el.querySelector("#mc-out").innerHTML = `
      <div>Black-Scholes exact : <strong>${fr(exact)} €</strong></div>
      <div>MC standard (N = ${N}) : <strong>${fr(meanStd)} €</strong> (erreur-type ±${fr(seStd, 3)} €)</div>
      <div>MC antithétique (${N} paires) : <strong>${fr(meanAnti)} €</strong> (erreur-type ±${fr(seAnti, 3)} €, gain variance ×${fr(vrf, 1)})</div>
      <div class="fp-muted">Les tirages antithétiques (Z et −Z) annulent une grande part des fluctuations linéaires du sous-jacent.</div>`;
  }
  ["mc-sig", "mc-seed"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : Différences finies (schéma implicite et critère CFL) ---------- */
function labFdStability(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("fd-nt", "Pas de temps Nt", 10, 200, 5, 40)}
        ${slider("fd-m", "Pas d'espace M", 20, 80, 4, 40)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="fd-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> schéma implicite (Thomas) · <span class="qt-key" style="background:var(--chart-2)"></span> Black-Scholes exact</div>
      </div>
      <div class="qt-lab-plot" id="fd-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
  const K = 100, r = 0.05, sig = 0.20, T = 1.0;
  function solveImplicit(Nt, M) {
    const xMax = 1.2, dx = (2 * xMax) / M, dt = T / Nt;
    const xs = Array.from({ length: M + 1 }, (_, j) => -xMax + j * dx);
    const Ss = xs.map(x => K * Math.exp(x));
    let V = Ss.map(s => Math.max(s - K, 0));
    const sig2 = sig * sig;
    const mu = r - 0.5 * sig2;
    const a = -0.5 * dt * (sig2 / (dx * dx) - mu / dx);
    const b = 1 + dt * (sig2 / (dx * dx) + r);
    const c = -0.5 * dt * (sig2 / (dx * dx) + mu / dx);
    const nInt = M - 1;
    // Pré-factorisation de Thomas (matrice constante)
    const cp = new Array(nInt), denom = new Array(nInt);
    for (let i = 0; i < nInt; i++) {
      const m = i === 0 ? b : b - a * cp[i - 1];
      denom[i] = m;
      cp[i] = i < nInt - 1 ? c / m : 0;
    }
    for (let step = 1; step <= Nt; step++) {
      const tau = step * dt;
      const vLow = 0;
      const vHigh = Ss[M] - K * Math.exp(-r * tau);
      const rhs = new Array(nInt);
      for (let i = 0; i < nInt; i++) rhs[i] = V[i + 1];
      rhs[0] -= a * vLow;
      rhs[nInt - 1] -= c * vHigh;
      const dp = new Array(nInt);
      dp[0] = rhs[0] / denom[0];
      for (let i = 1; i < nInt; i++) dp[i] = (rhs[i] - a * dp[i - 1]) / denom[i];
      const next = new Array(M + 1);
      next[0] = vLow; next[M] = vHigh;
      next[M - 1] = dp[nInt - 1];
      for (let i = nInt - 2; i >= 0; i--) next[i + 1] = dp[i] - cp[i] * next[i + 2];
      V = next;
    }
    return { Ss, V, dx, dt };
  }
  function update() {
    const Nt = get("fd-nt"), M = get("fd-m");
    el.querySelector("#fd-nt-out").textContent = String(Nt);
    el.querySelector("#fd-m-out").textContent = String(M);
    const { Ss, V, dx, dt } = solveImplicit(Nt, M);
    const cfl = (sig * sig * dt) / (dx * dx);
    const ptsFd = [], ptsBs = [];
    let maxErr = 0, atmFd = 0, atmBs = bsCall(K, K, r, sig, T).price;
    for (let j = 0; j <= M; j++) {
      const s = Ss[j];
      if (s >= 65 && s <= 140) {
        const bs = bsCall(s, K, r, sig, T).price;
        ptsFd.push([s, V[j]]);
        ptsBs.push([s, bs]);
        maxErr = Math.max(maxErr, Math.abs(V[j] - bs));
      }
      if (Math.abs(s - K) < 1e-6) atmFd = V[j];
    }
    el.querySelector("#fd-plot").innerHTML = curveSvg({
      series: [{ pts: ptsFd, color: "var(--chart-1)", width: 2.4 }, { pts: ptsBs, color: "var(--chart-2)", dash: true }],
      marker: K,
      xLabel: "prix du sous-jacent S (€)", yLabel: "prix du call (€)",
      title: `EDP Black-Scholes par différences finies implicites (Nt = ${Nt}, M = ${M})`
    });
    const expStatus = cfl <= 1.0 ? "stable (ν ≤ 1)" : "INSTABLE (ν > 1 : le schéma explicite divergerait)";
    el.querySelector("#fd-out").innerHTML = `
      <div>Prix ATM : implicite = <strong>${fr(atmFd, 4)} €</strong> · exact = <strong>${fr(atmBs, 4)} €</strong> (erreur max ${fr(maxErr, 4)} €)</div>
      <div>Nombre de Courant ν = σ²Δt/(Δx)² : <strong>${fr(cfl, 3)}</strong> → schéma explicite : <strong>${expStatus}</strong></div>
      <div class="fp-muted">Le schéma implicite reste stable quel que soit ν grâce à la résolution tridiagonale (Thomas) à chaque pas.</div>`;
  }
  ["fd-nt", "fd-m"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : VaR vs Expected Shortfall (Normale vs Student) ---------- */
function labVarEsTails(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("ve-a", "Niveau de confiance α (%)", 90.0, 99.5, 0.5, 97.5)}
        ${slider("ve-nu", "Degrés de liberté Student ν (variance 1)", 3, 30, 1, 4)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="ve-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> densité queue Student réduite · <span class="qt-key" style="background:var(--chart-2)"></span> densité queue Normale N(0, 1)</div>
      </div>
      <div class="qt-lab-plot" id="ve-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
  function logGamma(z) {
    const p = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    let x = 0.99999999999980993;
    for (let i = 0; i < p.length; i++) x += p[i] / (z + i);
    const t = z + p.length - 1.5;
    return 0.5 * Math.log(2 * Math.PI) + (z - 0.5) * Math.log(t) - t + Math.log(x);
  }
  function stdTPdf(x, nu) {
    // Student réduite à variance 1 : X = sqrt((nu-2)/nu) * T_nu
    const scale = Math.sqrt(nu / (nu - 2));
    const u = x * scale;
    const c = Math.exp(logGamma((nu + 1) / 2) - logGamma(nu / 2)) / Math.sqrt(nu * Math.PI);
    return scale * c * Math.pow(1 + (u * u) / nu, -(nu + 1) / 2);
  }
  function invNorm(p) {
    let lo = 0, hi = 5;
    for (let i = 0; i < 40; i++) {
      const m = 0.5 * (lo + hi);
      if (bsNormCdf(m) < p) lo = m; else hi = m;
    }
    return 0.5 * (lo + hi);
  }
  function stdTStats(alpha, nu) {
    // Intégration par trapèzes de 0 à 18 (symétrique) pour CDF, quantile et ES exacte
    const dx = 0.01, xMax = 18;
    let cdf = 0.5, prevF = stdTPdf(0, nu), varT = 0;
    for (let x = dx; x <= xMax; x += dx) {
      const curF = stdTPdf(x, nu);
      const area = 0.5 * (prevF + curF) * dx;
      if (cdf + area >= alpha) {
        const frac = (alpha - cdf) / Math.max(area, 1e-15);
        varT = (x - dx) + frac * dx;
        break;
      }
      cdf += area;
      prevF = curF;
    }
    // Formule analytique exacte ES pour Student réduite : scale = sqrt((nu-2)/nu), u_a = varT / scale
    const s = Math.sqrt((nu - 2) / nu);
    const u = varT / s;
    const c = Math.exp(logGamma((nu + 1) / 2) - logGamma(nu / 2)) / Math.sqrt(nu * Math.PI);
    const fU = c * Math.pow(1 + (u * u) / nu, -(nu + 1) / 2);
    const esT = s * (fU / (1 - alpha)) * ((nu + u * u) / (nu - 1));
    return { varT, esT };
  }
  function update() {
    const alpha = get("ve-a") / 100, nu = get("ve-nu");
    el.querySelector("#ve-a-out").textContent = `${fr(alpha * 100, 1)} %`;
    el.querySelector("#ve-nu-out").textContent = String(nu);
    const z = invNorm(alpha);
    const esN = bsNormPdf(z) / (1 - alpha);
    const { varT, esT } = stdTStats(alpha, nu);
    const ptsT = [], ptsN = [];
    for (let x = 0.5; x <= 5.501; x += 0.1) {
      ptsT.push([x, stdTPdf(x, nu)]);
      ptsN.push([x, bsNormPdf(x)]);
    }
    el.querySelector("#ve-plot").innerHTML = curveSvg({
      series: [{ pts: ptsT, color: "var(--chart-1)", width: 2.4 }, { pts: ptsN, color: "var(--chart-2)", dash: true }],
      marker: Math.min(varT, 5.5),
      xLabel: "perte normalisée L / σ", yLabel: "densité de probabilité",
      title: `Queue des pertes : Student (ν = ${nu}) vs Normale (α = ${fr(alpha * 100, 1)} %)`
    });
    el.querySelector("#ve-out").innerHTML = `
      <div><strong>Normale</strong> : VaR = ${fr(z, 2)} σ · ES = ${fr(esN, 2)} σ</div>
      <div><strong>Student (ν = ${nu})</strong> : VaR = ${fr(varT, 2)} σ · ES = <strong>${fr(esT, 2)} σ</strong></div>
      <div>Ratio ES Student / ES Normale : <strong>×${fr(esT / esN, 2)}</strong> (écart VaR : ×${fr(varT / z, 2)})</div>
      <div class="fp-muted">Plus α approche 100 % et plus ν est petit, plus la loi normale sous-estime la perte moyenne de queue (ES).</div>`;
  }
  ["ve-a", "ve-nu"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : Backtesting de la VaR (test de Kupiec) ---------- */
function labKupiecBacktest(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("kp-T", "Nombre de jours T", 100, 1000, 50, 250)}
        ${slider("kp-x", "Exceptions observées x (VaR 99 %)", 0, 20, 1, 7)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="kp-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> statistique LR_uc(x) · <span class="qt-key" style="background:var(--chart-2)"></span> seuil critique χ²₁ (95 %) = 3,84</div>
      </div>
      <div class="qt-lab-plot" id="kp-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
  const p0 = 0.01, crit = 3.8415;
  function lrUc(T, x) {
    const ph = x / T;
    const ll0 = (T - x) * Math.log(1 - p0) + x * Math.log(p0);
    const ll1 = (x > 0 ? x * Math.log(ph) : 0) + (x < T ? (T - x) * Math.log(1 - ph) : 0);
    return Math.max(0, -2 * (ll0 - ll1));
  }
  function update() {
    const T = get("kp-T"), x = Math.min(get("kp-x"), 20);
    el.querySelector("#kp-T-out").textContent = String(T);
    el.querySelector("#kp-x-out").textContent = String(x);
    const stat = lrUc(T, x);
    const pts = [];
    let loAcc = null, hiAcc = null;
    for (let k = 0; k <= 20; k++) {
      const v = lrUc(T, k);
      pts.push([k, Math.min(v, 25)]);
      if (v <= crit) {
        if (loAcc === null) loAcc = k;
        hiAcc = k;
      }
    }
    const reject = stat > crit;
    el.querySelector("#kp-plot").innerHTML = curveSvg({
      series: [{ pts, color: "var(--chart-1)", width: 2.4 }, { pts: [[0, crit], [20, crit]], color: "var(--chart-2)", dash: true }],
      marker: x,
      xLabel: "nombre d'exceptions x", yLabel: "statistique LR_uc (plafonnée à 25)",
      title: `Test de Kupiec à α = 99 % (T = ${T} jours, attendu = ${fr(T * p0, 1)})`
    });
    el.querySelector("#kp-out").innerHTML = `
      <div>Taux observé p̂ = x/T : <strong>${fr((x / T) * 100, 2)} %</strong> (attendu : 1,00 %)</div>
      <div>Statistique LR_uc : <strong>${fr(stat, 2)}</strong> vs seuil 3,84 → <strong>${reject ? "REJETÉ à 5 %" : "NON REJETÉ à 5 %"}</strong></div>
      <div>Zone de non-rejet à 95 % (pour T = ${T}) : <strong>${loAcc !== null ? `[${loAcc} ; ${hiAcc}]` : "aucune"} exceptions</strong></div>
      <div class="fp-muted">Kupiec teste uniquement la fréquence globale des exceptions : il est aveugle à leur regroupement dans le temps.</div>`;
  }
  ["kp-T", "kp-x"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : Sensibilité DCF (WACC, g et valeur terminale) ---------- */
function labDcfSensitivity(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("dcf-wacc", "WACC (%)", 6.0, 14.0, 0.25, 9.0)}
        ${slider("dcf-g", "Croissance terminale g (%)", 0.0, 4.5, 0.25, 2.0)}
        ${slider("dcf-gr", "Croissance FCFF ans 1–5 (%)", 0.0, 15.0, 1.0, 6.0)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="dcf-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> valeur par action selon le WACC · <span class="qt-key" style="background:var(--chart-2)"></span> référence g = 2,0 %</div>
      </div>
      <div class="qt-lab-plot" id="dcf-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
  const fcf0 = 100, netDebt = 300, shares = 50;
  function dcfVal(wacc, g, gr) {
    if (wacc <= g) return { ev: Infinity, eq: Infinity, perShare: Infinity, tvShare: 100 };
    let pvExp = 0, fcf = fcf0;
    for (let t = 1; t <= 5; t++) {
      fcf *= (1 + gr);
      pvExp += fcf / Math.pow(1 + wacc, t);
    }
    const tv = (fcf * (1 + g)) / (wacc - g);
    const pvTv = tv / Math.pow(1 + wacc, 5);
    const ev = pvExp + pvTv;
    const eq = Math.max(ev - netDebt, 0);
    return { ev, eq, perShare: eq / shares, tvShare: (pvTv / ev) * 100 };
  }
  function update() {
    const wacc = get("dcf-wacc") / 100, g = get("dcf-g") / 100, gr = get("dcf-gr") / 100;
    el.querySelector("#dcf-wacc-out").textContent = `${fr(wacc * 100)} %`;
    el.querySelector("#dcf-g-out").textContent = `${fr(g * 100)} %`;
    el.querySelector("#dcf-gr-out").textContent = `${fr(gr * 100, 0)} %`;
    const cur = dcfVal(wacc, g, gr);
    const ptsCur = [], ptsRef = [];
    for (let w = 6.0; w <= 14.001; w += 0.25) {
      ptsCur.push([w, dcfVal(w / 100, g, gr).perShare]);
      ptsRef.push([w, dcfVal(w / 100, 0.02, gr).perShare]);
    }
    el.querySelector("#dcf-plot").innerHTML = curveSvg({
      series: [{ pts: ptsCur, color: "var(--chart-1)", width: 2.4 }, { pts: ptsRef, color: "var(--chart-2)", dash: true }],
      marker: wacc * 100,
      xLabel: "WACC (%)", yLabel: "valeur par action (€)",
      title: `Sensibilité DCF (FCFF₀ = 100 M€, g = ${fr(g * 100)} %, croissance 1–5 = ${fr(gr * 100, 0)} %)`
    });
    el.querySelector("#dcf-out").innerHTML = `
      <div>Valeur d'entreprise (EV) : <strong>${fr(cur.ev, 0)} M€</strong> · Fonds propres : <strong>${fr(cur.eq, 0)} M€</strong></div>
      <div>Valeur par action : <strong>${fr(cur.perShare)} €</strong> · Poids de la valeur terminale : <strong>${fr(cur.tvShare, 1)} %</strong></div>
      <div class="fp-muted">La valeur terminale représente souvent plus de 70 % de l'EV : un petit écart sur le WACC ou g déplace massivement la valorisation.</div>`;
  }
  ["dcf-wacc", "dcf-g", "dcf-gr"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : Modèle LBO (levier, multiple de sortie et TRI) ---------- */
function labLboReturns(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("lbo-lev", "Levier initial Dette / EBITDA (×)", 2.0, 6.0, 0.5, 4.5)}
        ${slider("lbo-mult", "Multiple de sortie EV / EBITDA (×)", 6.0, 12.0, 0.5, 8.5)}
        ${slider("lbo-gr", "Croissance annuelle EBITDA (%)", 0.0, 12.0, 1.0, 6.0)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="lbo-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> TRI 5 ans selon multiple de sortie · <span class="qt-key" style="background:var(--chart-2)"></span> objectif indicatif 20 %</div>
      </div>
      <div class="qt-lab-plot" id="lbo-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
  const ebitda0 = 100, entryMult = 8.0, rDebt = 0.06, tax = 0.25, da = 15, capex = 20, dBfr = 5;
  function lboSim(lev, exitMult, gr) {
    const ev0 = ebitda0 * entryMult;
    let debt = ebitda0 * lev, cash = 0;
    const eq0 = ev0 - debt;
    let ebitda = ebitda0;
    for (let t = 1; t <= 5; t++) {
      ebitda *= (1 + gr);
      const interest = debt * rDebt;
      const ebt = ebitda - da - interest;
      const taxes = Math.max(ebt, 0) * tax;
      const fcfSweep = (ebitda - da - interest - taxes) + da - capex - dBfr;
      if (fcfSweep >= debt) {
        cash += fcfSweep - debt;
        debt = 0;
      } else {
        debt -= fcfSweep;
      }
    }
    const netDebt5 = debt - cash;
    const ev5 = ebitda * exitMult;
    const eq5 = Math.max(ev5 - netDebt5, 0);
    const moic = eq5 / eq0;
    const irr = moic > 0 ? (Math.pow(moic, 0.2) - 1) * 100 : -100;
    return { eq0, netDebt5, eq5, moic, irr, ebitda5: ebitda };
  }
  function update() {
    const lev = get("lbo-lev"), exitMult = get("lbo-mult"), gr = get("lbo-gr") / 100;
    el.querySelector("#lbo-lev-out").textContent = `${fr(lev, 1)}×`;
    el.querySelector("#lbo-mult-out").textContent = `${fr(exitMult, 1)}×`;
    el.querySelector("#lbo-gr-out").textContent = `${fr(gr * 100, 0)} %`;
    const cur = lboSim(lev, exitMult, gr);
    const pts = [];
    for (let m = 6.0; m <= 12.001; m += 0.25) {
      pts.push([m, lboSim(lev, m, gr).irr]);
    }
    const ndLabel = cur.netDebt5 >= 0
      ? `dette nette résiduelle ${fr(cur.netDebt5, 0)} M€`
      : `trésorerie nette ${fr(-cur.netDebt5, 0)} M€`;
    el.querySelector("#lbo-plot").innerHTML = curveSvg({
      series: [{ pts, color: "var(--chart-1)", width: 2.4 }, { pts: [[6.0, 20], [12.0, 20]], color: "var(--chart-2)", dash: true }],
      marker: exitMult,
      xLabel: "multiple de sortie EV / EBITDA (×)", yLabel: "TRI fonds propres (%)",
      title: `TRI d'un LBO 5 ans (entrée 8,0×, levier ${fr(lev, 1)}×, croissance ${fr(gr * 100, 0)} %)`
    });
    el.querySelector("#lbo-out").innerHTML = `
      <div>Fonds propres : entrée <strong>${fr(cur.eq0, 0)} M€</strong> → sortie <strong>${fr(cur.eq5, 0)} M€</strong> (${ndLabel})</div>
      <div>MoIC : <strong>${fr(cur.moic, 2)}×</strong> · TRI 5 ans : <strong>${fr(cur.irr, 1)} %</strong></div>
      <div class="fp-muted">Le levier amplifie le TRI lorsque la valeur augmente, mais expose les fonds propres à une forte perte si le multiple se contracte.</div>`;
  }
  ["lbo-lev", "lbo-mult", "lbo-gr"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : Érosion du Sharpe par le turnover et les coûts ---------- */
function labTurnoverDecay(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("to-sr", "Sharpe brut annualisé", 0.5, 3.0, 0.1, 1.5)}
        ${slider("to-cost", "Coût unitaire aller simple (bps)", 2, 50, 2, 20)}
        ${slider("to-turn", "Turnover annuel simple (×)", 0, 100, 2, 20)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="to-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> Sharpe net selon le turnover · <span class="qt-key" style="background:var(--chart-2)"></span> seuil de rentabilité (Sharpe = 0)</div>
      </div>
      <div class="qt-lab-plot" id="to-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
  const vol = 0.15;
  function update() {
    const srGross = get("to-sr"), costBps = get("to-cost"), to = get("to-turn");
    el.querySelector("#to-sr-out").textContent = fr(srGross, 1);
    el.querySelector("#to-cost-out").textContent = `${costBps} bps`;
    el.querySelector("#to-turn-out").textContent = `${fr(to, 0)}×`;
    const grossRet = srGross * vol;
    const annualCost = 2 * to * (costBps / 10000);
    const netRet = grossRet - annualCost;
    const srNet = netRet / vol;
    const beTo = grossRet / (2 * (costBps / 10000));
    const pts = [];
    for (let t = 0; t <= 100.001; t += 2) {
      pts.push([t, (grossRet - 2 * t * (costBps / 10000)) / vol]);
    }
    el.querySelector("#to-plot").innerHTML = curveSvg({
      series: [{ pts, color: "var(--chart-1)", width: 2.4 }, { pts: [[0, 0], [100, 0]], color: "var(--chart-2)", dash: true }],
      marker: to,
      xLabel: "turnover annuel simple (×)", yLabel: "ratio de Sharpe net",
      title: `Sharpe net vs turnover (σ = 15 %, Sharpe brut = ${fr(srGross, 1)}, coût = ${costBps} bps)`
    });
    el.querySelector("#to-out").innerHTML = `
      <div>Rendement excédentaire brut : <strong>${fr(grossRet * 100, 1)} %</strong> · Coûts (2 × TO × c) : <strong>${fr(annualCost * 100, 2)} %</strong></div>
      <div>Sharpe net : <strong>${fr(srNet, 2)}</strong> · Turnover d'équilibre (SR = 0) : <strong>${fr(beTo, 1)}×</strong></div>
      <div class="fp-muted">${srNet <= 0 ? "Les coûts de transaction absorbent intégralement l'alpha brut." : "Un signal rapide exige soit un coût unitaire très faible, soit un Sharpe brut très élevé."}</div>`;
  }
  ["to-sr", "to-cost", "to-turn"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : Critère de Kelly et taux de croissance géométrique ---------- */
function labKellyGrowth(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("kel-mu", "Rendement excédentaire μ − r_f (%)", 2, 20, 1, 8)}
        ${slider("kel-sig", "Volatilité annuelle σ (%)", 10, 40, 2, 20)}
        ${slider("kel-k", "Fraction de Kelly k = f / f*", 0.0, 2.5, 0.1, 0.5)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="kel-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> croissance géométrique excédentaire g(f) − r_f · <span class="qt-key" style="background:var(--chart-2)"></span> seuil nul</div>
      </div>
      <div class="qt-lab-plot" id="kel-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",");
  function update() {
    const mu = get("kel-mu") / 100, sig = get("kel-sig") / 100, k = get("kel-k");
    el.querySelector("#kel-mu-out").textContent = `${fr(mu * 100, 0)} %`;
    el.querySelector("#kel-sig-out").textContent = `${fr(sig * 100, 0)} %`;
    el.querySelector("#kel-k-out").textContent = `${fr(k, 1)}× f*`;
    const fStar = mu / (sig * sig);
    const f = k * fStar;
    const gMax = 0.5 * (mu * mu) / (sig * sig);
    const gCur = f * mu - 0.5 * f * f * sig * sig;
    const pctMax = gMax > 0 ? (gCur / gMax) * 100 : 0;
    const pts = [];
    for (let kk = 0; kk <= 2.501; kk += 0.05) {
      const ff = kk * fStar;
      pts.push([kk, (ff * mu - 0.5 * ff * ff * sig * sig) * 100]);
    }
    el.querySelector("#kel-plot").innerHTML = curveSvg({
      series: [{ pts, color: "var(--chart-1)", width: 2.4 }, { pts: [[0, 0], [2.5, 0]], color: "var(--chart-2)", dash: true }],
      marker: k,
      xLabel: "fraction de Kelly k = f / f*", yLabel: "croissance géométrique excédentaire (%)",
      title: `Croissance excédentaire vs Kelly (f* = ${fr(fStar, 2)}×, g_max − r_f = ${fr(gMax * 100, 2)} %)`
    });
    const note = k > 2.0
      ? "Zone de sur-levier critique (k > 2) : la croissance géométrique excédentaire devient négative."
      : k > 1.0
        ? "Sur-Kelly (1 < k ≤ 2) : plus de volatilité pour une croissance géométrique excédentaire plus faible (nulle à k = 2)."
        : Math.abs(k - 1.0) < 1e-9
          ? "Plein Kelly (k = 1) : croissance géométrique excédentaire maximale, mais volatilité et drawdowns élevés."
          : "Sous-Kelly (k < 1) : à demi-Kelly (k = 0,5), on conserve 75 % de la croissance excédentaire pour 25 % de la variance.";
    el.querySelector("#kel-out").innerHTML = `
      <div>Plein Kelly f* : <strong>${fr(fStar, 2)}×</strong> · Levier appliqué f : <strong>${fr(f, 2)}×</strong> (volatilité ${fr(f * sig * 100, 1)} %)</div>
      <div>Croissance géométrique excédentaire : <strong>${fr(gCur * 100, 2)} %</strong> (${fr(pctMax, 0)} % du max)</div>
      <div class="fp-muted">${note}</div>`;
  }
  ["kel-mu", "kel-sig", "kel-k"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : pénalité ridge, erreur d'apprentissage et erreur de test ---------- */
// Résout (A + λI) b = c par Cholesky (A symétrique semi-définie positive).
function solveRidge(A, c, lam) {
  const p = c.length;
  const L = Array.from({ length: p }, () => new Float64Array(p));
  for (let i = 0; i < p; i++) {
    for (let j = 0; j <= i; j++) {
      let s = A[i][j] + (i === j ? lam : 0);
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j];
    }
  }
  const b = new Float64Array(p);
  for (let i = 0; i < p; i++) { let s = c[i]; for (let k = 0; k < i; k++) s -= L[i][k] * b[k]; b[i] = s / L[i][i]; }
  for (let i = p - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < p; k++) s -= L[k][i] * b[k]; b[i] = s / L[i][i]; }
  return b;
}

// Moyenne sur `reps` échantillons : p variables N(0,1) indépendantes, β_j ~ N(0, R²/p), bruit de variance 1 − R².
// L'erreur de test est l'espérance exacte sur une nouvelle observation : σ² + ‖β̂ − β‖².
export function ridgePath({ n, r2, seed = 5, reps = 30, p = 30 }) {
  const z = normalSampler(mulberry32(seed));
  const logs = [];
  for (let k = 0; k <= 50; k++) logs.push(-1 + k / 10);
  const train = logs.map(() => 0), test = logs.map(() => 0);
  const s2 = 1 - r2;
  let base = 0;
  for (let r = 0; r < reps; r++) {
    const beta = Array.from({ length: p }, () => Math.sqrt(r2 / p) * z());
    const A = Array.from({ length: p }, () => new Float64Array(p));
    const c = new Float64Array(p);
    let yy = 0;
    const x = new Float64Array(p);
    for (let i = 0; i < n; i++) {
      let y = Math.sqrt(s2) * z();
      for (let j = 0; j < p; j++) { x[j] = z(); y += beta[j] * x[j]; }
      yy += y * y;
      for (let j = 0; j < p; j++) { c[j] += x[j] * y; for (let k = 0; k <= j; k++) A[j][k] += x[j] * x[k]; }
    }
    for (let j = 0; j < p; j++) for (let k = 0; k < j; k++) A[k][j] = A[j][k];
    base += (s2 + beta.reduce((s, v) => s + v * v, 0)) / reps;
    logs.forEach((lg, q) => {
      const b = solveRidge(A, c, 10 ** lg);
      let bc = 0, bAb = 0, d2 = 0;
      for (let j = 0; j < p; j++) {
        bc += b[j] * c[j];
        d2 += (b[j] - beta[j]) ** 2;
        let s = 0;
        for (let k = 0; k < p; k++) s += A[j][k] * b[k];
        bAb += b[j] * s;
      }
      train[q] += (yy - 2 * bc + bAb) / n / reps;
      test[q] += (s2 + d2) / reps;
    });
  }
  return { logs, train, test, base, noise: s2, lamStar: (p * s2) / r2 };
}

function labRidgePenalty(el, def) {
  let seed = 5, cache = null, key = "";
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("rp-n", "Observations d'apprentissage n", 40, 400, 20, 120)}
        ${slider("rp-r2", "Part prévisible R² (vraie)", 1, 50, 1, 5, " %")}
        ${slider("rp-l", "Pénalité log₁₀(λ)", -1, 4, 0.1, 0)}
        <button type="button" class="fp-btn fp-btn-sm" id="rp-new">Nouveau tirage</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="rp-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> erreur de test · <span class="qt-key" style="background:var(--chart-2)"></span> erreur d'apprentissage · <span class="qt-key" style="background:var(--muted)"></span> prévision constante</div>
      </div>
      <div class="qt-lab-plot" id="rp-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",").replace("-", "−");
  function update() {
    const n = get("rp-n"), r2 = get("rp-r2") / 100, lg = get("rp-l");
    el.querySelector("#rp-n-out").textContent = String(n);
    el.querySelector("#rp-r2-out").textContent = `${get("rp-r2")} %`;
    el.querySelector("#rp-l-out").textContent = `${fr(lg, 1)} (λ = ${fr(10 ** lg, lg < 1 ? 1 : 0)})`;
    const k = `${n}|${r2}|${seed}`;
    if (k !== key) { cache = ridgePath({ n, r2, seed }); key = k; }
    const d = cache;
    const at = Math.min(d.logs.length - 1, Math.max(0, Math.round((lg + 1) * 10)));
    const best = d.test.indexOf(Math.min(...d.test));
    const r2os = q => 100 * (1 - d.test[q] / d.base);
    el.querySelector("#rp-plot").innerHTML = curveSvg({
      series: [
        { pts: d.logs.map((v, i) => [v, d.base]), color: "var(--muted)", dash: true, width: 1.6 },
        { pts: d.logs.map((v, i) => [v, d.train[i]]), color: "var(--chart-2)" },
        { pts: d.logs.map((v, i) => [v, d.test[i]]), color: "var(--chart-1)", width: 3 }
      ],
      marker: lg === 0 ? 1e-9 : lg,
      xLabel: "log₁₀(λ) : modèle souple à gauche, modèle rétréci à droite", yLabel: "erreur quadratique moyenne",
      title: `Erreurs d'apprentissage et de test d'une régression ridge simulée (n = ${n}, 30 variables)`,
      xFmt: v => fr(v, 1)
    });
    el.querySelector("#rp-out").innerHTML = `
      <div>Erreur d'apprentissage : <strong>${fr(d.train[at], 3)}</strong> · erreur de test : <strong>${fr(d.test[at], 3)}</strong></div>
      <div>R² hors échantillon : <strong>${fr(r2os(at), 1)} %</strong> (plafond : environ ${get("rp-r2")} %)</div>
      <div>Meilleur λ en moyenne sur 30 échantillons : ${fr(10 ** d.logs[best], d.logs[best] < 1 ? 1 : 0)} (R² : ${fr(r2os(best), 1)} %) · λ théorique p(1 − R²)/R² : ${fr(d.lamStar, 0)}</div>
      <div class="fp-muted">${r2os(at) < 0 ? "Ce modèle fait moins bien qu'une prévision constante : il a appris du bruit." : "Le modèle bat la prévision constante, sans atteindre le plafond."}</div>`;
  }
  ["rp-n", "rp-r2", "rp-l"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#rp-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

/* ---------- Labo : fuite de données et validation croisée ---------- */
// Rendements purement aléatoires : le vrai IC est nul. Étiquette = somme des h rendements suivants.
// Trois variables AR(1) sans lien avec les rendements ; prévision par les 5 plus proches voisins.
export function leakCv({ h, phi, seed = 3, reps = 60, T = 300, K = 5 }) {
  const z = normalSampler(mulberry32(seed));
  const kNN = 5, F = 3;
  const res = [[], [], []];
  for (let r = 0; r < reps; r++) {
    const ret = Array.from({ length: T + h + 1 }, () => z());
    const y = new Float64Array(T);
    for (let t = 0; t < T; t++) for (let j = 1; j <= h; j++) y[t] += ret[t + j];
    const X = [];
    for (let f = 0; f < F; f++) {
      const x = new Float64Array(T);
      x[0] = z();
      for (let t = 1; t < T; t++) x[t] = phi * x[t - 1] + Math.sqrt(1 - phi * phi) * z();
      X.push(x);
    }
    const perm = Array.from({ length: T }, (_, i) => i);
    for (let i = T - 1; i > 0; i--) {
      const j = Math.floor(((Math.abs(z()) * 1e4) % 1) * (i + 1));
      [perm[i], perm[j]] = [perm[j], perm[i]];
    }
    const size = T / K;
    const shuffled = new Int32Array(T);
    perm.forEach((t, i) => { shuffled[t] = Math.floor(i / size); });
    const pred = [new Float64Array(T), new Float64Array(T), new Float64Array(T)];
    const near = [0, 1, 2].map(() => ({ d: new Float64Array(kNN), v: new Float64Array(kNN) }));
    for (let t = 0; t < T; t++) {
      near.forEach(o => o.d.fill(Infinity));
      const block = Math.floor(t / size), a = block * size, b = a + size - 1;
      for (let s = 0; s < T; s++) {
        const dist = (X[0][s] - X[0][t]) ** 2 + (X[1][s] - X[1][t]) ** 2 + (X[2][s] - X[2][t]) ** 2;
        const out = s < a || s > b;
        // Purge : h − 1 dates de chaque côté du bloc de test ; embargo : h dates de plus après le bloc.
        const ok = [shuffled[s] !== shuffled[t], out, s <= a - h || s >= b + 2 * h];
        for (let m = 0; m < 3; m++) {
          const o = near[m];
          if (!ok[m] || dist >= o.d[kNN - 1]) continue;
          let q = kNN - 1;
          while (q > 0 && o.d[q - 1] > dist) { o.d[q] = o.d[q - 1]; o.v[q] = o.v[q - 1]; q--; }
          o.d[q] = dist; o.v[q] = y[s];
        }
      }
      near.forEach((o, m) => { pred[m][t] = o.v.reduce((s, v) => s + v, 0) / kNN; });
    }
    // IC calculé pli par pli, puis moyenné : mettre tous les plis en commun créerait un biais négatif
    // (un bloc de test au-dessus de la moyenne laisse un apprentissage en dessous).
    pred.forEach((q, m) => {
      let s = 0;
      for (let k = 0; k < K; k++) {
        const idx = perm.map((_, i) => i).filter(t => (m === 0 ? shuffled[t] : Math.floor(t / size)) === k);
        s += corr(idx.map(t => q[t]), idx.map(t => y[t])) / K;
      }
      res[m].push(s);
    });
  }
  return res.map(v => {
    const mean = v.reduce((s, x) => s + x, 0) / v.length;
    const sd = Math.sqrt(v.reduce((s, x) => s + (x - mean) ** 2, 0) / (v.length - 1));
    return { mean, se: sd / Math.sqrt(v.length) };
  });
}
function corr(a, b) {
  const n = a.length;
  let ma = 0, mb = 0;
  for (let i = 0; i < n; i++) { ma += a[i] / n; mb += b[i] / n; }
  let sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}

function labLeakCv(el, def) {
  let seed = 3;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("lk-h", "Horizon de l'étiquette h (jours)", 1, 40, 1, 20)}
        ${slider("lk-phi", "Persistance des variables φ", 0, 0.98, 0.02, 0.9)}
        <button type="button" class="fp-btn fp-btn-sm" id="lk-new">Nouveau tirage</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="lk-out"></div>
      </div>
      <div class="qt-lab-plot" id="lk-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => { const v = Math.abs(x) < 0.5 * 10 ** -d ? 0 : x; return v.toFixed(d).replace(".", ",").replace("-", "−"); };
  const names = ["Plis mélangés au hasard", "Blocs, sans purge", "Blocs, purge et embargo"];
  const colors = ["var(--chart-2)", "var(--chart-3, #c2410c)", "var(--chart-1)"];
  function bars(res) {
    const W = 640, H = 300, L = 30, R = 30, B = 44;
    const lo = -0.2, hi = 1;
    const sx = v => L + ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (W - L - R);
    const ticks = [-0.2, 0, 0.2, 0.4, 0.6, 0.8, 1];
    return `
    <svg viewBox="0 0 ${W} ${H}" class="qt-lab-svg" role="img" aria-label="${esc(names.map((nm, i) => `${nm} : IC ${fr(res[i].mean)}`).join(" ; "))}">
      ${ticks.map(t => `<line x1="${sx(t)}" y1="14" x2="${sx(t)}" y2="${H - B}" class="qt-grid"/><text x="${sx(t)}" y="${H - B + 16}" text-anchor="middle" class="qt-tick">${fr(t, 1)}</text>`).join("")}
      ${res.map((o, i) => {
        const y = 42 + i * 74, x0 = sx(Math.min(0, o.mean)), x1 = sx(Math.max(0, o.mean));
        const e0 = sx(o.mean - 1.96 * o.se), e1 = sx(o.mean + 1.96 * o.se);
        return `<text x="${sx(0) + 6}" y="${y - 7}" class="qt-axis">${names[i]} : ${fr(o.mean)}</text>
          <rect x="${x0}" y="${y}" width="${Math.max(1, x1 - x0)}" height="28" fill="${colors[i]}" />
          <line x1="${e0}" y1="${y + 14}" x2="${e1}" y2="${y + 14}" stroke="var(--fg)" stroke-width="2" />`;
      }).join("")}
      <line x1="${sx(0)}" y1="14" x2="${sx(0)}" y2="${H - B}" stroke="var(--fg)" stroke-width="1.5" />
      <text x="${W / 2}" y="${H - 8}" text-anchor="middle" class="qt-axis">IC mesuré en validation (vraie valeur : 0)</text>
    </svg>`;
  }
  function update() {
    const h = get("lk-h"), phi = get("lk-phi");
    el.querySelector("#lk-h-out").textContent = String(h);
    el.querySelector("#lk-phi-out").textContent = fr(phi);
    const res = leakCv({ h, phi, seed });
    el.querySelector("#lk-plot").innerHTML = bars(res);
    el.querySelector("#lk-out").innerHTML = `
      ${res.map((o, i) => `<div>${names[i]} : <strong>${fr(o.mean)}</strong> (± ${fr(1.96 * o.se)})</div>`).join("")}
      <div>Étiquettes voisines : ${h - 1} rendement${h - 1 > 1 ? "s" : ""} en commun sur ${h}</div>
      <div class="fp-muted">${res[0].mean > 0.1 ? "Les variables ne prédisent rien : tout l'IC des plis mélangés vient de la fuite." : res[0].mean > 1.96 * res[0].se ? "Fuite faible : l'IC des plis mélangés dépasse à peine le bruit de simulation." : "Pas de fuite visible : il faut à la fois des étiquettes chevauchantes et des variables persistantes."}</div>`;
  }
  ["lk-h", "lk-phi"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#lk-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

/* ---------- Labo : chercher la bonne spécification quand l'effet est nul ---------- */
// m statistiques t de loi N(0,1), corrélées deux à deux (corrélation rho ≥ 0) : t_j = √ρ·F + √(1 − ρ)·e_j.
// Probabilité qu'au moins une dépasse c en valeur absolue : intégration numérique sur le facteur commun F.
export function falseFindingProb(m, rho, c) {
  const a = Math.sqrt(rho), b = Math.sqrt(1 - rho), h = 0.05;
  let none = 0, mass = 0;
  for (let i = -160; i <= 160; i++) {
    const f = i * h, w = bsNormPdf(f);
    const inside = bsNormCdf((c - a * f) / b) - bsNormCdf((-c - a * f) / b);
    none += w * inside ** m;
    mass += w;
  }
  return 1 - none / mass;
}

function labSpecSearch(el, def) {
  let seed = 4;
  const M = 50;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("sp-m", "Spécifications essayées m", 1, M, 1, 20)}
        ${slider("sp-rho", "Corrélation entre statistiques t", 0, 0.95, 0.05, 0.5)}
        ${slider("sp-c", "Seuil exigé sur |t|", 1.96, 3.96, 0.1, 1.96)}
        <button type="button" class="fp-btn fp-btn-sm" id="sp-new">Nouveau chercheur</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="sp-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> corrélation choisie · <span class="qt-key" style="background:var(--chart-2)"></span> essais indépendants · <span class="qt-key" style="background:var(--muted)"></span> un seul essai</div>
      </div>
      <div class="qt-lab-plot" id="sp-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => x.toFixed(d).replace(".", ",").replace("-", "−");
  function update() {
    const m = get("sp-m"), rho = get("sp-rho"), c = get("sp-c");
    el.querySelector("#sp-m-out").textContent = String(m);
    el.querySelector("#sp-rho-out").textContent = fr(rho);
    el.querySelector("#sp-c-out").textContent = fr(c);
    const ms = Array.from({ length: M }, (_, i) => i + 1);
    const cur = ms.map(k => [k, 100 * falseFindingProb(k, rho, c)]);
    const ind = ms.map(k => [k, 100 * falseFindingProb(k, 0, c)]);
    const p = cur[m - 1][1];
    el.querySelector("#sp-plot").innerHTML = curveSvg({
      series: [
        { pts: ms.map(k => [k, ind[0][1]]), color: "var(--muted)", dash: true, width: 1.6 },
        { pts: ind, color: "var(--chart-2)" },
        { pts: cur, color: "var(--chart-1)", width: 3 }
      ],
      marker: m,
      xLabel: "nombre de spécifications essayées m", yLabel: "au moins un « résultat » (%)",
      title: `Probabilité d'au moins un faux résultat : ${fr(p, 1)} % pour ${m} spécifications`,
      xFmt: v => String(Math.round(v))
    });
    // Un chercheur simulé : m statistiques t alors que l'effet est nul.
    const z = normalSampler(mulberry32(seed));
    const F = z();
    const ts = Array.from({ length: M }, () => Math.sqrt(rho) * F + Math.sqrt(1 - rho) * z()).slice(0, m);
    const best = ts.reduce((s, t) => (Math.abs(t) > Math.abs(s) ? t : s), 0);
    const hits = ts.filter(t => Math.abs(t) > c).length;
    el.querySelector("#sp-out").innerHTML = `
      <div>Probabilité d'au moins un faux résultat : <strong>${fr(p, 1)} %</strong></div>
      <div>Si les essais étaient indépendants : ${fr(ind[m - 1][1], 1)} % · avec un seul essai : ${fr(ind[0][1], 1)} %</div>
      <div>Ce chercheur : meilleur t = <strong>${fr(best)}</strong>, ${hits} spécification${hits > 1 ? "s" : ""} au-delà du seuil sur ${m}</div>
      <div class="fp-muted">${hits ? "Il peut publier un « résultat » alors que l'effet est nul." : "Il n'a rien trouvé cette fois, ce qui est la bonne réponse."}</div>`;
  }
  ["sp-m", "sp-rho", "sp-c"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#sp-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

/* ---------- Labo : filtre de publication et réplication ---------- */
// 400 études du même effet vrai ; erreur-type uniforme entre 0,10 et 0,50 (% par mois) ; estimation ~ N(effet, se²).
// Une étude significative (|t| > 1,96) est toujours publiée ; une autre l'est avec la probabilité q.
// Chaque étude publiée et significative est refaite une fois, avec la même erreur-type.
export function publicationSim({ effect, q, seed = 9, N = 400 }) {
  const rand = mulberry32(seed), z = normalSampler(mulberry32(seed + 1000));
  const st = [];
  for (let i = 0; i < N; i++) {
    const se = 0.1 + 0.4 * rand(), b = effect + se * z(), u = rand(), b2 = effect + se * z();
    const sig = Math.abs(b) > 1.96 * se;
    st.push({ se, b, sig, pub: sig || u < q, ok: Math.sign(b2) === Math.sign(b) && Math.abs(b2) > 1.96 * se });
  }
  const mean = a => (a.length ? a.reduce((s, x) => s + x.b, 0) / a.length : NaN);
  const pub = st.filter(x => x.pub), sig = st.filter(x => x.sig);
  return { st, all: mean(st), pub: mean(pub), nPub: pub.length, nSig: sig.length, rep: sig.length ? sig.filter(x => x.ok).length / sig.length : NaN };
}

function labPublicationFunnel(el, def) {
  let seed = 9;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("pf-e", "Effet vrai (% par mois)", 0, 1, 0.05, 0.2)}
        ${slider("pf-q", "Études non significatives publiées", 0, 100, 5, 10, " %")}
        <button type="button" class="fp-btn fp-btn-sm" id="pf-new">Nouveau tirage</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="pf-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> publiée · <span class="qt-key" style="background:var(--muted)"></span> restée dans un tiroir · <span class="qt-key" style="background:var(--chart-3)"></span> effet vrai · <span class="qt-key" style="background:var(--chart-2)"></span> moyenne publiée</div>
      </div>
      <div class="qt-lab-plot" id="pf-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const fr = (x, d = 2) => (Number.isFinite(x) ? (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d).replace(".", ",").replace("-", "−") : "—");
  function funnel(r, effect) {
    const W = 640, H = 360, L = 54, R = 16, T = 18, B = 44;
    const x0 = -1.5, x1 = 2.5, y0 = 0, y1 = 0.52;
    const sx = v => L + ((v - x0) / (x1 - x0)) * (W - L - R);
    const sy = v => T + ((v - y0) / (y1 - y0)) * (H - T - B);
    const dots = pub => r.st.filter(s => s.pub === pub).map(s => `<circle cx="${sx(Math.max(x0, Math.min(x1, s.b))).toFixed(1)}" cy="${sy(s.se).toFixed(1)}" r="${pub ? 3 : 2.4}" fill="${pub ? "var(--chart-1)" : "var(--muted)"}" fill-opacity="${pub ? 0.75 : 0.4}" />`).join("");
    const vline = (v, color, dash) => (Number.isFinite(v) ? `<line x1="${sx(v)}" y1="${T}" x2="${sx(v)}" y2="${H - B}" stroke="${color}" stroke-width="2.6" ${dash ? 'stroke-dasharray="7 5"' : ""} />` : "");
    return `
    <svg viewBox="0 0 ${W} ${H}" class="qt-lab-svg" role="img" aria-label="${esc(`Entonnoir de 400 études simulées : effet vrai ${fr(effect)}, moyenne publiée ${fr(r.pub)}`)}">
      ${[-1, 0, 1, 2].map(t => `<line x1="${sx(t)}" y1="${T}" x2="${sx(t)}" y2="${H - B}" class="qt-grid"/><text x="${sx(t)}" y="${H - B + 16}" text-anchor="middle" class="qt-tick">${fr(t, 0)}</text>`).join("")}
      ${[0.1, 0.2, 0.3, 0.4, 0.5].map(t => `<line x1="${L}" y1="${sy(t)}" x2="${W - R}" y2="${sy(t)}" class="qt-grid"/><text x="${L - 6}" y="${sy(t) + 4}" text-anchor="end" class="qt-tick">${fr(t, 1)}</text>`).join("")}
      ${[-1, 1].map(s => `<line x1="${sx(0)}" y1="${sy(0)}" x2="${sx(s * 1.96 * 0.52)}" y2="${sy(0.52)}" stroke="var(--fg)" stroke-opacity="0.5" stroke-dasharray="3 4" />`).join("")}
      ${dots(false)}${dots(true)}
      ${vline(effect, "var(--chart-3)", false)}${vline(r.pub, "var(--chart-2)", true)}
      <text x="${(L + W - R) / 2}" y="${H - 8}" text-anchor="middle" class="qt-axis">effet estimé (% par mois) ; pointillés fins : |t| = 1,96</text>
      <text x="14" y="${(T + H - B) / 2}" text-anchor="middle" class="qt-axis" transform="rotate(-90 14 ${(T + H - B) / 2})">erreur-type (précis en haut)</text>
    </svg>`;
  }
  function update() {
    const effect = get("pf-e"), q = get("pf-q") / 100;
    el.querySelector("#pf-e-out").textContent = fr(effect);
    el.querySelector("#pf-q-out").textContent = `${get("pf-q")} %`;
    const r = publicationSim({ effect, q, seed });
    el.querySelector("#pf-plot").innerHTML = funnel(r, effect);
    const gap = r.pub - effect;
    el.querySelector("#pf-out").innerHTML = `
      <div>Moyenne des 400 études : ${fr(r.all)} · des ${r.nPub} publiées : <strong>${fr(r.pub)}</strong> (effet vrai : ${fr(effect)})</div>
      <div>Études significatives : ${r.nSig} sur 400</div>
      <div>Réplications réussies (même signe, |t| &gt; 1,96) : <strong>${Number.isFinite(r.rep) ? `${fr(100 * r.rep, 0)} %` : "—"}</strong> des études significatives</div>
      <div class="fp-muted">${effect === 0 ? "L'effet est nul : toutes les études significatives sont des faux positifs." : gap > 0.05 ? `La littérature publiée surestime l'effet d'un facteur ${fr(r.pub / effect, 1)}.` : "Ici, la littérature publiée donne une image à peu près juste."}</div>`;
  }
  ["pf-e", "pf-q"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#pf-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

/* ---------- Labo : la pile, le tas et un pointeur, instruction par instruction ---------- */
// Adresses fictives : le bloc du tas commence à 0x5000, la pile est dessinée à part.
const MEM_TYPES = { int: { size: 4, vals: [100, 102, 99], put: "105" }, double: { size: 8, vals: [100.5, 102.25, 99.75], put: "105.5" } };
const MEM_BASE = 0x5000;

export function memoryState({ type, k, step }) {
  const { size, vals, put } = MEM_TYPES[type];
  const addr = i => MEM_BASE + i * size;
  const cells = vals.map((v, i) => ({ addr: addr(i), value: step >= 2 ? v : null }));
  const inside = k < 3;
  if (step >= 4 && inside) cells[k].value = Number(put);
  return {
    cells, inside,
    allocated: step >= 1 && step < 5,
    freed: step >= 5,
    prix: step >= 1 ? MEM_BASE : null,
    p: step >= 3 ? addr(k) : null,
    bytes: 3 * size
  };
}

function labMemoryLayout(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("ml-s", "Instruction exécutée", 0, 5, 1, 3)}
        ${slider("ml-k", "Décalage k du pointeur", 0, 4, 1, 1)}
        <label class="qt-slider fp-xs"><span>Type des éléments</span>
          <select id="ml-t" class="fp-select"><option value="int">int (4 octets)</option><option value="double">double (8 octets)</option></select></label>
        <pre class="qt-snippet" id="ml-code" style="white-space:pre-wrap;font-size:11.5px"></pre>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="ml-out"></div>
      </div>
      <div class="qt-lab-plot" id="ml-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const hex = a => `0x${a.toString(16)}`;
  const fr = v => String(v).replace(".", ",");
  function draw(s, k) {
    const W = 640, H = 330, cw = 84, x0 = 200, yHeap = 84;
    const cx = i => x0 + i * cw;
    const color = s.freed ? "var(--error)" : "var(--chart-1)";
    const box = (x, y, w, label, value, stroke, dash) => `
      <rect x="${x}" y="${y}" width="${w}" height="46" fill="var(--card)" stroke="${stroke}" stroke-width="2" ${dash ? 'stroke-dasharray="5 4"' : ""} />
      <text x="${x + w / 2}" y="${y + 28}" text-anchor="middle" class="qt-axis" style="font-size:15px">${value}</text>
      <text x="${x + w / 2}" y="${y - 8}" text-anchor="middle" class="qt-tick">${label}</text>`;
    const heap = s.prix === null
      ? `<text x="${x0}" y="${yHeap + 28}" class="qt-axis">Rien n'est encore réservé.</text>`
      : [0, 1, 2, 3, 4].map(i => (i < 3
        ? box(cx(i), yHeap, cw - 6, hex(s.cells[i].addr), s.freed ? "?" : s.cells[i].value === null ? "?" : fr(s.cells[i].value), color, s.freed)
        : box(cx(i), yHeap, cw - 6, hex(MEM_BASE + i * (s.bytes / 3)), "hors bloc", "var(--border)", true))).join("");
    const arrow = (fromX, fromY, i, c) => `<path d="M${fromX},${fromY} C${fromX},${fromY - 40} ${cx(i) + 39},${yHeap + 100} ${cx(i) + 39},${yHeap + 54}" fill="none" stroke="${c}" stroke-width="2.4" marker-end="url(#ml-arrow)" />`;
    const yStack = 240;
    return `
    <svg viewBox="0 0 ${W} ${H}" class="qt-lab-svg" role="img" aria-label="${esc(`Mémoire : ${s.prix === null ? "aucun bloc" : s.freed ? "bloc rendu au système" : `bloc de ${s.bytes} octets`}${s.p === null ? "" : `, p contient ${hex(s.p)}`}`)}">
      <defs><marker id="ml-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke" /></marker></defs>
      <text x="20" y="36" class="qt-axis" style="font-weight:700">Tas (heap)</text>
      <text x="20" y="${yHeap + 28}" class="qt-tick">${s.freed ? "bloc libéré" : s.allocated ? `${s.bytes} octets` : ""}</text>
      <line x1="20" y1="190" x2="${W - 20}" y2="190" stroke="var(--border)" />
      <text x="20" y="${yStack + 28}" class="qt-axis" style="font-weight:700">Pile (stack)</text>
      ${heap}
      ${box(200, yStack, 130, "prix", s.prix === null ? "—" : hex(s.prix), "var(--chart-2)", false)}
      ${box(400, yStack, 130, "p", s.p === null ? "—" : hex(s.p), "var(--chart-3, var(--primary))", false)}
      ${s.prix === null ? "" : arrow(265, yStack - 22, 0, "var(--chart-2)")}
      ${s.p === null ? "" : arrow(465, yStack - 22, k, s.inside && !s.freed ? "var(--chart-3, var(--primary))" : "var(--error)")}
    </svg>`;
  }
  function update() {
    const step = get("ml-s"), k = get("ml-k"), type = el.querySelector("#ml-t").value;
    const { size, vals, put } = MEM_TYPES[type];
    const lines = [
      `${type} *prix = malloc(3 * sizeof *prix);`,
      vals.map((v, i) => `prix[${i}] = ${v};`).join(" "),
      `${type} *p = prix + ${k};`,
      `*p = ${put};`,
      "free(prix);"
    ];
    el.querySelector("#ml-s-out").textContent = step ? `${step} sur 5` : "aucune";
    el.querySelector("#ml-k-out").textContent = String(k);
    el.querySelector("#ml-code").innerHTML = lines.map((l, i) => `<span style="${i + 1 === step ? "font-weight:700;color:var(--primary)" : i + 1 > step ? "opacity:.45" : ""}">${i + 1 === step ? "▶" : " "} ${esc(l)}</span>`).join("\n");
    const s = memoryState({ type, k, step });
    el.querySelector("#ml-plot").innerHTML = draw(s, k);
    const msg = [
      "La pile contient deux variables locales. Elles existent, mais ne pointent encore vers rien.",
      `malloc réserve 3 × ${size} = ${3 * size} octets et renvoie l'adresse du premier. Le contenu est indéterminé.`,
      "Les trois cases sont remplies : prix[i] désigne la case numéro i.",
      `prix + ${k} avance de ${k} × ${size} = ${k * size} octets : p contient ${hex(MEM_BASE + k * size)}.${k === 3 ? " Cette adresse, juste après le bloc, peut être calculée mais pas lue." : k > 3 ? " Calculer cette adresse est déjà un comportement indéfini." : ""}`,
      s.inside ? `*p écrit dans la case ${k} : prix[${k}] vaut maintenant ${fr(put)}.` : "*p écrit hors du bloc : comportement indéfini. Le programme peut planter, ou corrompre une autre donnée sans rien dire.",
      `Le bloc est rendu. prix et p gardent leur adresse, mais elles ne sont plus valables : ce sont des pointeurs pendants.${s.inside ? "" : " L'écriture hors du bloc, elle, a déjà fait ses dégâts."}`
    ][step];
    el.querySelector("#ml-out").innerHTML = `<div>${esc(msg)}</div>${step === 5 ? '<div class="fp-muted">Sans cette dernière ligne, le bloc resterait réservé : c\'est une fuite de mémoire.</div>' : ""}`;
  }
  ["ml-s", "ml-k", "ml-t"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : additionner un petit nombre des millions de fois ---------- */
// Erreur relative de la somme de n fois x, aux points n = 10^(j/4) : float, double, et float avec correction de Kahan.
export function floatSums(x, maxExp = 7) {
  const marks = Array.from({ length: 4 * maxExp + 1 }, (_, j) => Math.round(10 ** (j / 4)));
  const f = Math.fround, xf = f(x);
  let single = 0, double = 0, kahan = 0, c = 0, m = 0;
  const pts = [];
  for (let n = 1; n <= marks[marks.length - 1]; n++) {
    single = f(single + xf);
    double += x;
    const y = f(xf - c), t = f(kahan + y);
    c = f(f(t - kahan) - y);
    kahan = t;
    if (n === marks[m]) {
      const exact = n * x;
      pts.push({ n, exact, single, double, kahan });
      while (marks[m] === n) m++;
    }
  }
  return pts;
}

function labFloatSum(el, def) {
  // En dessous de la précision du type, l'erreur relative n'est plus que le hasard du dernier arrondi.
  const PRECISION = { single: 2 ** -24, kahan: 2 ** -24, double: 2 ** -53 };
  const cache = {};
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        <label class="qt-slider fp-xs"><span>Nombre additionné</span>
          <select id="fs-x" class="fp-select"><option value="0.1">0,1</option><option value="0.01">0,01</option><option value="0.3">0,3</option><option value="0.25">0,25 (exact en binaire)</option></select></label>
        ${slider("fs-n", "Nombre d'additions", 0, 7, 0.25, 7)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="fs-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> float · <span class="qt-key" style="background:var(--chart-2)"></span> double · <span class="qt-key" style="background:var(--chart-3)"></span> float corrigé (Kahan). Chaque courbe s'arrête à la précision de son type.</div>
      </div>
      <div class="qt-lab-plot" id="fs-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const num = (v, d) => v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
  const rel = (v, exact) => Math.abs(v / exact - 1);
  const sup = k => String(k).replace(/\d/g, d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
  const short = n => (n >= 1e6 ? `${num(n / 1e6, 0)} M` : n >= 1e4 ? `${num(n / 1e3, 0)} k` : num(n, 0));
  const show = e => (e === 0 ? "aucune erreur" : `erreur relative ${e >= 1e-4 ? `${num(100 * e, 2)} %` : e.toExponential(1).replace(".", ",").replace(/e-(\d+)/, (_, k) => ` × 10⁻${sup(k)}`)}`);
  function update() {
    const x = Number(el.querySelector("#fs-x").value), j = Number(el.querySelector("#fs-n").value);
    const pts = (cache[x] = cache[x] || floatSums(x));
    const target = Math.round(10 ** j);
    const p = pts.find(q => q.n === target) || pts[pts.length - 1];
    el.querySelector("#fs-n-out").textContent = num(p.n, 0);
    const line = key => pts.map(q => [Math.log10(q.n), Math.log10(Math.max(rel(q[key], q.exact), PRECISION[key]))]);
    el.querySelector("#fs-plot").innerHTML = curveSvg({
      series: [
        { pts: line("double"), color: "var(--chart-2)" },
        { pts: line("kahan"), color: "var(--chart-3)", dash: true },
        { pts: line("single"), color: "var(--chart-1)", width: 3 }
      ],
      marker: Math.log10(p.n) || 0.001,
      xLabel: "nombre d'additions (échelle logarithmique)", yLabel: "log10 de l'erreur relative",
      title: `Erreur relative après ${num(p.n, 0)} additions : float, ${show(rel(p.single, p.exact))}`,
      xFmt: v => short(Math.round(10 ** v))
    });
    el.querySelector("#fs-out").innerHTML = `
      <div>Valeur exacte : <strong>${num(p.exact, 2)}</strong></div>
      <div>float : <strong>${num(p.single, 2)}</strong> (${show(rel(p.single, p.exact))})</div>
      <div>double : ${num(p.double, 2)} (${show(rel(p.double, p.exact))})</div>
      <div>float corrigé : ${num(p.kahan, 2)} (${show(rel(p.kahan, p.exact))})</div>`;
  }
  ["fs-x", "fs-n"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : la jointure dans le temps ---------- */
// Douze trimestres simulés de 63 séances. Le résultat du trimestre q est connu `delay` séances après sa fin,
// et le cours saute ce jour-là dans le sens du résultat. Position +1 ou −1 selon le dernier résultat « connu ».
const ASOF_Q = 12, ASOF_LEN = 63;
export function asofJoin({ delay, seed = 35 }) {
  const z = normalSampler(mulberry32(seed));
  const news = Array.from({ length: ASOF_Q }, () => (z() >= 0 ? 1 : -1));
  const T = (ASOF_Q + 1) * ASOF_LEN;
  const end = q => (q + 1) * ASOF_LEN - 1;
  const ret = Array.from({ length: T }, () => 0.003 * z());
  news.forEach((s, q) => { ret[end(q) + delay] += 0.03 * s; });
  // Dernier trimestre utilisable avant l'ouverture de la séance t : date de fin, ou date de publication, strictement antérieure.
  const last = (t, lag) => { let q = -1; while (q + 1 < ASOF_Q && end(q + 1) + lag < t) q++; return q; };
  const days = [];
  let wrong = 0, sumNaive = 0, sumRight = 0;
  // Bilan sur les jours où un premier résultat est publié pour les deux jointures.
  const start = end(0) + ASOF_LEN + 1;
  for (let t = 0; t < T; t++) {
    const naive = last(t, 0), right = last(t, delay);
    if (t >= start) {
      if (naive !== right) wrong++;
      sumNaive += news[naive] * ret[t];
      sumRight += news[right] * ret[t];
    }
    days.push({ t, naive, right, naiveCum: sumNaive, rightCum: sumRight });
  }
  return { news, days, start, end, T, share: wrong / (T - start), sumNaive, sumRight };
}

function labAsofJoin(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("aj-d", "Délai de publication (séances)", 0, 60, 5, 30)}
        ${slider("aj-t", "Séance où tu décides", 127, 818, 1, 270)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="aj-out"></div>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="aj-perf"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--error)"></span> jointure sur la fin du trimestre · <span class="qt-key" style="background:var(--chart-1)"></span> jointure sur la date de publication</div>
      </div>
      <div class="qt-lab-plot fp-stack-sm"><div id="aj-line"></div><div id="aj-plot"></div></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  const name = q => `T${q + 1}`;
  const signed = v => { const r = Math.round(100 * v); return `${r < 0 ? "−" : r > 0 ? "+" : ""}${Math.abs(r)} %`; };
  function timeline(s, delay, t) {
    // Fenêtre de quatre trimestres autour de la séance choisie.
    const W = 640, H = 190, L = 20, R = 20;
    const x0 = Math.max(0, Math.min(t - 150, s.T - 252)), x1 = x0 + 252;
    const sx = v => L + ((v - x0) / (x1 - x0)) * (W - L - R);
    const inside = v => v >= x0 && v <= x1;
    const d = s.days[t];
    const marks = s.news.map((_, q) => {
      const e = s.end(q), p = e + delay;
      const a = Math.max(e, x0), b = Math.min(p, x1);
      return `${b > a ? `<rect x="${sx(a)}" y="78" width="${sx(b) - sx(a)}" height="22" fill="var(--error)" opacity=".18" />` : ""}
        ${inside(e) ? `<line x1="${sx(e)}" y1="66" x2="${sx(e)}" y2="112" stroke="var(--fg)" stroke-width="2" /><text x="${sx(e)}" y="58" text-anchor="middle" class="qt-tick">fin ${name(q)}</text>` : ""}
        ${inside(p) ? `<circle cx="${sx(p)}" cy="89" r="6" fill="var(--chart-1)" /><text x="${sx(p)}" y="${delay < 15 ? 146 : 130}" text-anchor="middle" class="qt-tick">${name(q)} publié</text>` : ""}`;
    }).join("");
    return `<svg viewBox="0 0 ${W} ${H}" class="qt-lab-svg" role="img" aria-label="${esc(`Séance ${t} : la jointure sur la fin du trimestre donne ${name(d.naive)}, celle sur la date de publication donne ${name(d.right)}`)}">
      <line x1="${L}" y1="89" x2="${W - R}" y2="89" stroke="var(--border)" stroke-width="2" />
      ${marks}
      <line x1="${sx(t)}" y1="28" x2="${sx(t)}" y2="114" stroke="var(--primary)" stroke-width="2.5" stroke-dasharray="6 4" />
      <text x="${sx(t)}" y="20" text-anchor="middle" class="qt-axis" style="font-weight:700">tu décides ici</text>
      <text x="${W / 2}" y="180" text-anchor="middle" class="qt-tick">En rouge : le trimestre est fini, mais son résultat n'est pas encore publié</text>
    </svg>`;
  }
  function update() {
    const delay = get("aj-d"), t = get("aj-t");
    el.querySelector("#aj-d-out").textContent = String(delay);
    el.querySelector("#aj-t-out").textContent = String(t);
    const s = asofJoin({ delay });
    const d = s.days[t];
    const leak = d.naive !== d.right;
    el.querySelector("#aj-line").innerHTML = timeline(s, delay, t);
    el.querySelector("#aj-out").innerHTML = `
      <div>Jointure sur la fin du trimestre : <strong>${name(d.naive)}</strong></div>
      <div>Jointure sur la date de publication : <strong>${name(d.right)}</strong></div>
      <div>${leak ? `<strong style="color:var(--error)">Anticipation</strong> : ${name(d.naive)} n'est publié que le ${s.end(d.naive) + delay}, au plus tôt utilisable à la séance suivante.` : "Les deux jointures donnent le même résultat à cette séance."}</div>`;
    el.querySelector("#aj-perf").innerHTML = `
      <div>Séances avec anticipation : <strong>${pct(s.share)}</strong></div>
      <div>Gain cumulé affiché, fin du trimestre : <strong>${signed(s.sumNaive)}</strong></div>
      <div>Gain cumulé affiché, date de publication : <strong>${signed(s.sumRight)}</strong></div>
      <div class="fp-muted">Somme des rendements quotidiens, sans frais.</div>`;
    const pts = key => s.days.filter(x => x.t >= s.start).map(x => [x.t, 100 * x[key]]);
    el.querySelector("#aj-plot").innerHTML = curveSvg({
      series: [
        { pts: pts("naiveCum"), color: "var(--error)" },
        { pts: pts("rightCum"), color: "var(--chart-1)" }
      ],
      marker: t,
      xLabel: "séance", yLabel: "gain cumulé (%)",
      title: `Gain cumulé simulé : ${signed(s.sumNaive)} avec la fin du trimestre, ${signed(s.sumRight)} avec la date de publication`,
      xFmt: v => String(Math.round(v))
    });
  }
  ["aj-d", "aj-t"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : le graphe Git, commande par commande ---------- */
// `advanced` : main a reçu un commit pendant le travail sur la branche. `same` : ce commit touche la même ligne.
export function gitState({ step, advanced, same }) {
  const conflict = advanced && same;
  const commits = [
    { id: "A", lane: 0, col: 0, parents: [] },
    { id: "B", lane: 0, col: 1, parents: ["A"] }
  ];
  const refs = { main: "B" };
  let head = "main", conflicted = false;
  const base = { seuil: "20 %", source: "bourse" };
  let mine = { ...base }, theirs = { ...base }, work = { ...base };
  if (step >= 1) { refs.nettoyage = "B"; head = "nettoyage"; }
  if (step >= 2) { commits.push({ id: "C", lane: 1, col: 2, parents: ["B"] }); refs.nettoyage = "C"; theirs = { ...base, seuil: "15 %" }; work = theirs; }
  if (step >= 3) {
    head = "main";
    if (advanced) {
      mine = same ? { ...base, seuil: "25 %" } : { ...base, source: "agence" };
      commits.push({ id: "D", lane: 0, col: 3, parents: ["B"] });
      refs.main = "D";
    }
    work = mine;
  }
  const merged = { seuil: "15 %", source: mine.source };
  if (step >= 4) {
    if (!advanced) { refs.main = "C"; work = merged; }
    else if (conflict && step === 4) conflicted = true;
    else { commits.push({ id: "M", lane: 0, col: 4, parents: ["D", "C"] }); refs.main = "M"; work = merged; }
  }
  if (step >= 5 && !conflict) delete refs.nettoyage;
  return { commits, refs, head, conflicted, conflict, work, mine, theirs };
}

function labGitGraph(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("gg-s", "Commandes exécutées", 0, 5, 1, 2)}
        <label class="qt-slider fp-xs"><span>Pendant ton travail, main…</span>
          <select id="gg-c" class="fp-select"><option value="same">a changé la même ligne</option><option value="other">a changé une autre ligne</option><option value="none">n'a pas bougé</option></select></label>
        <pre class="qt-snippet" id="gg-code" style="white-space:pre-wrap;font-size:11.5px"></pre>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="gg-out"></div>
      </div>
      <div class="qt-lab-plot fp-stack-sm">
        <div id="gg-plot"></div>
        <div class="fp-xs" style="font-weight:700">Fichier regles.txt dans ton dossier</div>
        <pre class="qt-snippet" id="gg-file" style="margin:0"></pre>
      </div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const LANES = ["var(--chart-1)", "var(--chart-2)"];
  function draw(s) {
    const W = 640, H = 250;
    const cx = c => 70 + c.col * 120, cy = c => (c.lane ? 170 : 90);
    const at = id => s.commits.find(c => c.id === id);
    const links = s.commits.flatMap(c => c.parents.map(p => {
      const a = at(p), b = c;
      const mx = (cx(a) + cx(b)) / 2;
      return `<path d="M${cx(a)},${cy(a)} C${mx},${cy(a)} ${mx},${cy(b)} ${cx(b)},${cy(b)}" fill="none" stroke="${LANES[Math.max(a.lane, b.lane)]}" stroke-width="3" />`;
    })).join("");
    const nodes = s.commits.map(c => `<circle cx="${cx(c)}" cy="${cy(c)}" r="17" fill="var(--card)" stroke="${LANES[c.lane]}" stroke-width="3" /><text x="${cx(c)}" y="${cy(c) + 5}" text-anchor="middle" class="qt-axis" style="font-weight:700;font-size:14px">${c.id}</text>`).join("");
    const labels = Object.entries(s.refs).map(([name, id]) => {
      const c = at(id), text = s.head === name ? `HEAD → ${name}` : name, w = 14 + 7.6 * text.length;
      // main au-dessus, l'autre branche au-dessous : deux étiquettes sur un même commit restent lisibles.
      const y = name === "main" ? cy(c) - 54 : cy(c) + 28;
      const x = Math.min(Math.max(cx(c) - w / 2, 4), W - w - 4);
      return `<rect x="${x}" y="${y}" width="${w}" height="24" rx="4" fill="var(--card)" stroke="${LANES[name === "main" ? 0 : 1]}" stroke-width="1.5" /><text x="${x + w / 2}" y="${y + 16}" text-anchor="middle" class="qt-axis" style="font-family:var(--font-mono,monospace)${s.head === name ? ";font-weight:700" : ""}">${text}</text>`;
    }).join("");
    const pending = s.conflicted ? `<circle cx="550" cy="90" r="17" fill="none" stroke="var(--error)" stroke-width="3" stroke-dasharray="4 4" /><text x="550" y="95" text-anchor="middle" class="qt-axis" style="font-weight:700">?</text><text x="550" y="130" text-anchor="middle" class="qt-tick">fusion en attente</text>` : "";
    return `<svg viewBox="0 0 ${W} ${H}" class="qt-lab-svg" role="img" aria-label="${esc(`Graphe : ${s.commits.map(c => c.id).join(", ")}. ${Object.entries(s.refs).map(([n, id]) => `${n} désigne ${id}`).join(", ")}. HEAD est sur ${s.head}.${s.conflicted ? " Conflit en attente." : ""}`)}">${links}${nodes}${labels}${pending}</svg>`;
  }
  function update() {
    const step = Number(el.querySelector("#gg-s").value), choice = el.querySelector("#gg-c").value;
    const advanced = choice !== "none", same = choice === "same";
    const s = gitState({ step, advanced, same });
    const lines = [
      "git switch -c nettoyage",
      'git commit -am "Seuil à 15 %"',
      `git switch main${advanced ? `\ngit commit -am "${same ? "Seuil à 25 %" : "Source : agence"}"` : ""}`,
      "git merge nettoyage",
      s.conflict ? "git add regles.txt\ngit commit" : "git branch -d nettoyage"
    ];
    el.querySelector("#gg-s-out").textContent = `${step} sur 5`;
    el.querySelector("#gg-code").innerHTML = lines.map((l, i) => `<span style="${i + 1 === step ? "font-weight:700;color:var(--primary)" : i + 1 > step ? "opacity:.45" : ""}">${l.split("\n").map((x, j) => `${i + 1 === step && !j ? "▶" : " "} ${esc(x)}`).join("\n")}</span>`).join("\n");
    el.querySelector("#gg-plot").innerHTML = draw(s);
    el.querySelector("#gg-file").textContent = s.conflicted
      ? `<<<<<<< HEAD\nseuil = ${s.mine.seuil}\n=======\nseuil = ${s.theirs.seuil}\n>>>>>>> nettoyage\ncontrôle = doublons\nsource = ${s.mine.source}`
      : `seuil = ${s.work.seuil}\ncontrôle = doublons\nsource = ${s.work.source}`;
    const msg = [
      "Deux commits sur main. HEAD indique la branche sur laquelle tu travailles.",
      "Une branche n'est qu'une étiquette : nettoyage désigne le même commit B que main. Aucun fichier n'est copié.",
      "Le commit C s'ajoute à nettoyage, et l'étiquette avance. main n'a pas bougé.",
      advanced ? "Tu reviens sur main : le fichier reprend la version de main. Un commit D y est ajouté : les deux branches ont divergé." : "Tu reviens sur main : le fichier reprend son ancienne version. Le commit C existe toujours, sur nettoyage.",
      !advanced ? "main n'avait pas bougé : Git avance simplement son étiquette jusqu'à C. C'est une avance rapide (fast-forward), sans commit de fusion."
        : same ? "La même ligne a changé des deux côtés : Git ne choisit pas. Il écrit les deux versions dans le fichier, entre des repères, et attend."
          : "Les deux changements touchent des lignes différentes : Git les réunit et crée un commit de fusion M, qui a deux parents.",
      s.conflict ? "Tu as gardé 15 % et effacé les repères, puis validé : le commit M termine la fusion. Relance tes tests, car Git ne vérifie pas le sens du résultat."
        : "L'étiquette nettoyage est supprimée. Les commits restent dans l'historique de main."
    ][step];
    el.querySelector("#gg-out").innerHTML = `<div>${esc(msg)}</div>`;
  }
  ["gg-s", "gg-c"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : le carnet qui se vide ---------- */
// Prix en centimes. Le carnet « nerveux » a moins de titres et des trous entre les niveaux.
const BOOKS = {
  calme: { asks: [[5002, 600], [5003, 900], [5004, 1200], [5005, 1500], [5006, 1800], [5007, 2000]], bids: [[5000, 700], [4999, 900], [4998, 1300], [4997, 1400], [4996, 1900], [4995, 2000]] },
  nerveux: { asks: [[5005, 200], [5008, 300], [5010, 300], [5015, 500], [5019, 400], [5026, 600]], bids: [[4997, 200], [4994, 200], [4991, 400], [4987, 400], [4981, 500], [4975, 600]] }
};
// Un ordre au marché consomme les niveaux opposés, du meilleur au moins bon.
export function sweepBook({ book, side, qty }) {
  const { asks, bids } = BOOKS[book];
  const mid = (asks[0][0] + bids[0][0]) / 2;
  const levels = (side > 0 ? asks : bids).map(([price, size]) => ({ price, size, taken: 0 }));
  let left = qty, value = 0;
  for (const l of levels) {
    l.taken = Math.min(left, l.size);
    left -= l.taken;
    value += l.taken * l.price;
  }
  const filled = qty - left;
  const next = levels.find(l => l.taken < l.size);
  const other = (side > 0 ? bids : asks)[0][0];
  const avg = filled ? value / filled : null;
  return {
    mid, levels, filled, left, avg, asks, bids,
    costBps: filled ? (10000 * side * (avg - mid)) / mid : 0,
    newMid: next ? (next.price + other) / 2 : null,
    newSpread: next ? Math.abs(next.price - other) : null
  };
}

function labOrderBook(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("ob-q", "Taille de ton ordre au marché (titres)", 0, 3000, 100, 1200)}
        <label class="qt-slider fp-xs"><span>Sens</span>
          <select id="ob-s" class="fp-select"><option value="1">Achat</option><option value="-1">Vente</option></select></label>
        <label class="qt-slider fp-xs"><span>État du carnet</span>
          <select id="ob-b" class="fp-select"><option value="calme">Calme : dense et serré</option><option value="nerveux">Nerveux : mince et troué</option></select></label>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="ob-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> acheteurs · <span class="qt-key" style="background:var(--chart-2)"></span> vendeurs · <span class="qt-key" style="background:var(--error)"></span> consommé par ton ordre</div>
      </div>
      <div class="qt-lab-plot" id="ob-plot"></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const eur = (cents, d = 2) => `${(cents / 100).toFixed(d).replace(".", ",")} €`;
  const int = v => v.toLocaleString("fr-FR");
  const dec = v => v.toFixed(1).replace(".", ",");
  function draw(s, side) {
    const W = 640, H = 400, L = 78, R = 62, row = 28, top = 14, gap = 36;
    const max = Math.max(...s.asks.concat(s.bids).map(l => l[1]));
    const w = v => (v / max) * (W - L - R);
    const taken = price => s.levels.find(l => l.price === price)?.taken || 0;
    const bar = ([price, size], y, color, hit) => {
      const t = hit ? taken(price) : 0;
      return `<text x="${L - 8}" y="${y + 16}" text-anchor="end" class="qt-tick">${eur(price)}</text>
        <rect x="${L}" y="${y}" width="${w(size)}" height="${row - 6}" rx="3" fill="${color}" opacity=".75" />
        ${t ? `<rect x="${L}" y="${y}" width="${w(t)}" height="${row - 6}" rx="3" fill="var(--error)" />` : ""}
        <text x="${L + w(size) + 6}" y="${y + 16}" class="qt-tick">${int(size)}</text>`;
    };
    const midY = top + 6 * row + gap / 2 - 3;
    return `<svg viewBox="0 0 ${W} ${H}" class="qt-lab-svg" role="img" aria-label="${esc(`Carnet : milieu ${eur(s.mid, 3)}, ${int(s.filled)} titres exécutés${s.avg ? ` à ${eur(s.avg, 3)} en moyenne` : ""}`)}">
      ${s.asks.slice().reverse().map((l, i) => bar(l, top + i * row, "var(--chart-2)", side > 0)).join("")}
      <line x1="${L}" y1="${midY}" x2="${W - R}" y2="${midY}" stroke="var(--fg)" stroke-dasharray="4 4" />
      <text x="${W - R}" y="${midY - 5}" text-anchor="end" class="qt-axis">milieu avant l'ordre : ${eur(s.mid, 3)}</text>
      ${s.bids.map((l, i) => bar(l, top + 6 * row + gap + i * row, "var(--chart-1)", side < 0)).join("")}
    </svg>`;
  }
  function update() {
    const qty = Number(el.querySelector("#ob-q").value), side = Number(el.querySelector("#ob-s").value);
    const s = sweepBook({ book: el.querySelector("#ob-b").value, side, qty });
    el.querySelector("#ob-q-out").textContent = int(qty);
    el.querySelector("#ob-plot").innerHTML = draw(s, side);
    el.querySelector("#ob-out").innerHTML = qty === 0
      ? `<div>Fourchette affichée : <strong>${eur(s.newSpread)}</strong>. Augmente la taille de l'ordre.</div>`
      : `<div>Prix moyen : <strong>${eur(s.avg, 3)}</strong></div>
        <div>Coût face au milieu : <strong>${dec(s.costBps)} pb</strong></div>
        <div>Niveaux touchés : <strong>${s.levels.filter(l => l.taken).length}</strong></div>
        ${s.left ? `<div><strong style="color:var(--error)">${int(s.left)} titres sans contrepartie</strong> : ce côté du carnet affiché est vide.</div>`
          : `<div>Juste après : milieu <strong>${eur(s.newMid, 3)}</strong>, fourchette <strong>${eur(s.newSpread)}</strong></div>`}`;
  }
  ["ob-q", "ob-s", "ob-b"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : vendre vite ou lentement (Almgren-Chriss, temps continu) ---------- */
// Q titres à vendre en T jours. Impact temporaire linéaire eta, aversion phi, volatilité sigma en €/√jour.
export function acPlan({ Q = 100000, T = 1, sigma, eta = 5e-7, phi }) {
  const k = Math.sqrt((phi * sigma * sigma) / eta);
  if (k * T < 1e-4) {
    return { k: 0, hold: t => Q * (1 - t / T), cost: (eta * Q * Q) / T, risk: sigma * Q * Math.sqrt(T / 3) };
  }
  const sh = Math.sinh(k * T), a = Math.sinh(2 * k * T) / (4 * k);
  return {
    k,
    hold: t => (Q * Math.sinh(k * (T - t))) / sh,
    cost: (eta * Q * Q * k * k * (a + T / 2)) / (sh * sh),
    risk: (sigma * Q * Math.sqrt(a - T / 2)) / sh
  };
}

function labExecFrontier(el, def) {
  const PHIS = [0, 1e-7, 2e-7, 5e-7, 1e-6, 2e-6, 5e-6, 1e-5, 2e-5];
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("ef-p", "Aversion au risque φ (par million d'euros)", 0, 8, 1, 5)}
        ${slider("ef-s", "Volatilité du titre (€ par √jour)", 0.4, 2, 0.1, 1)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="ef-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> plan optimal · <span class="qt-key" style="background:var(--muted)"></span> vitesse constante (TWAP)</div>
      </div>
      <div class="qt-lab-plot fp-stack-sm"><div id="ef-traj"></div><div id="ef-front"></div></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const keur = v => `${(v / 1000).toFixed(1).replace(".", ",")} k€`;
  const grid = Array.from({ length: 61 }, (_, i) => i / 60);
  function frontier(sigma, now) {
    const W = 640, H = 300, L = 58, R = 20, T = 18, B = 44;
    const pts = Array.from({ length: 80 }, (_, i) => acPlan({ sigma, phi: i ? 1e-8 * 10 ** ((3.31 * i) / 79) : 0 }));
    const x1 = 1.05 * pts[0].risk, y1 = 1.05 * Math.max(...pts.map(p => p.cost), now.cost);
    const sx = v => L + (v / x1) * (W - L - R), sy = v => H - B - (v / y1) * (H - T - B);
    const tk = [0, 1, 2, 3, 4].map(i => i / 4);
    const twap = pts[0];
    return `<svg viewBox="0 0 ${W} ${H}" class="qt-lab-svg" role="img" aria-label="${esc(`Frontière : coût moyen ${keur(now.cost)} pour un risque de ${keur(now.risk)}`)}">
      ${tk.map(f => `<line x1="${sx(f * x1)}" y1="${T}" x2="${sx(f * x1)}" y2="${H - B}" class="qt-grid"/><text x="${sx(f * x1)}" y="${H - B + 16}" text-anchor="middle" class="qt-tick">${Math.round((f * x1) / 1000)}</text>
        <line x1="${L}" y1="${sy(f * y1)}" x2="${W - R}" y2="${sy(f * y1)}" class="qt-grid"/><text x="${L - 6}" y="${sy(f * y1) + 4}" text-anchor="end" class="qt-tick">${((f * y1) / 1000).toFixed(1).replace(".", ",")}</text>`).join("")}
      <path d="${pts.map((p, i) => `${i ? "L" : "M"}${sx(p.risk).toFixed(1)},${sy(p.cost).toFixed(1)}`).join("")}" fill="none" stroke="var(--chart-1)" stroke-width="2.4" />
      <circle cx="${sx(twap.risk)}" cy="${sy(twap.cost)}" r="6" fill="var(--muted)" />
      <circle cx="${sx(now.risk)}" cy="${sy(now.cost)}" r="7" fill="var(--chart-1)" stroke="var(--card)" stroke-width="2" />
      <text x="${(L + W - R) / 2}" y="${H - 8}" text-anchor="middle" class="qt-axis">risque : écart-type du coût (k€)</text>
      <text x="14" y="${(T + H - B) / 2}" text-anchor="middle" class="qt-axis" transform="rotate(-90 14 ${(T + H - B) / 2})">coût moyen (k€)</text>
    </svg>`;
  }
  function update() {
    const phi = PHIS[Number(el.querySelector("#ef-p").value)], sigma = Number(el.querySelector("#ef-s").value);
    const p = acPlan({ sigma, phi }), twap = acPlan({ sigma, phi: 0 });
    el.querySelector("#ef-p-out").textContent = (phi * 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 });
    el.querySelector("#ef-s-out").textContent = sigma.toFixed(1).replace(".", ",");
    const half = 1 - p.hold(0.5) / 100000;
    el.querySelector("#ef-out").innerHTML = `
      <div>Vendu à la mi-journée : <strong>${pct(half)}</strong> (TWAP : 50,0 %)</div>
      <div>Coût moyen : <strong>${keur(p.cost)}</strong> (TWAP : ${keur(twap.cost)})</div>
      <div>Risque : <strong>${keur(p.risk)}</strong> (TWAP : ${keur(twap.risk)})</div>
      <div>${p.k ? `Temps caractéristique 1/κ : <strong>${(1 / p.k).toFixed(2).replace(".", ",")} jour</strong>` : "Sans aversion au risque, le plan optimal est la vitesse constante."}</div>`;
    el.querySelector("#ef-traj").innerHTML = curveSvg({
      series: [
        { pts: grid.map(t => [t, twap.hold(t) / 1000]), color: "var(--muted)", dash: true },
        { pts: grid.map(t => [t, p.hold(t) / 1000]), color: "var(--chart-1)" }
      ],
      xLabel: "temps (fraction de la journée)", yLabel: "reste à vendre (milliers)", yRange: [0, 100],
      title: `Trajectoire de vente : ${pct(half)} vendus à la mi-journée`
    });
    el.querySelector("#ef-front").innerHTML = frontier(sigma, p);
  }
  ["ef-p", "ef-s"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : zoomer sur le brownien ---------- */
// Trajectoire de 2^12 pas sur [0, 1] ; on l'observe un point sur 2^(12 - k).
export function brownianPath(seed, K = 12) {
  const n = 2 ** K, z = normalSampler(mulberry32(seed)), w = [0];
  for (let i = 1; i <= n; i++) w.push(w[i - 1] + z() / Math.sqrt(n));
  return w;
}
export function observedVariation(path, k) {
  const n = 2 ** k, stride = (path.length - 1) / n;
  const pts = [[0, path[0]]], cum = [[0, 0]];
  let quad = 0, total = 0;
  for (let i = 1; i <= n; i++) {
    const d = path[i * stride] - path[(i - 1) * stride];
    quad += d * d; total += Math.abs(d);
    pts.push([i / n, path[i * stride]]); cum.push([i / n, quad]);
  }
  return { pts, cum, quad, total };
}

function labQuadVariation(el, def) {
  let seed = 2026;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("qv-k", "Nombre de pas observés", 1, 12, 1, 5)}
        <label class="qt-slider fp-xs"><span>Trajectoire</span>
          <select id="qv-c" class="fp-select"><option value="w">Mouvement brownien</option><option value="s">Courbe lisse</option></select></label>
        <button type="button" class="fp-btn fp-btn-sm" id="qv-new">Nouveau tirage</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="qv-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> trajectoire observée · <span class="qt-key" style="background:var(--chart-2)"></span> somme des carrés · <span class="qt-key" style="background:var(--muted)"></span> temps écoulé</div>
      </div>
      <div class="qt-lab-plot fp-stack-sm"><div id="qv-path"></div><div id="qv-quad"></div></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const fr = (v, d = 2) => v.toFixed(d).replace(".", ",");
  const smooth = Array.from({ length: 4097 }, (_, i) => Math.sin((2 * Math.PI * i) / 4096) / 2);
  function update() {
    const k = Number(el.querySelector("#qv-k").value), lisse = el.querySelector("#qv-c").value === "s";
    const n = 2 ** k, s = observedVariation(lisse ? smooth : brownianPath(seed), k);
    el.querySelector("#qv-k-out").textContent = n.toLocaleString("fr-FR");
    el.querySelector("#qv-new").disabled = lisse;
    el.querySelector("#qv-path").innerHTML = curveSvg({
      series: [{ pts: s.pts, color: "var(--chart-1)", width: 1.6 }],
      xLabel: "temps", yLabel: "valeur", title: `Trajectoire observée en ${n} pas`
    });
    el.querySelector("#qv-quad").innerHTML = curveSvg({
      series: [{ pts: [[0, 0], [1, 1]], color: "var(--muted)", dash: true }, { pts: s.cum, color: "var(--chart-2)" }],
      yRange: [0, Math.max(1.2, 1.05 * s.quad)],
      xLabel: "temps", yLabel: "carrés cumulés", title: `Somme des carrés : ${fr(s.quad)} à la date 1`
    });
    el.querySelector("#qv-out").innerHTML = `
      <div>Somme des carrés : <strong>${fr(s.quad, 3)}</strong> (limite : ${lisse ? "0" : "1"})</div>
      <div>Distance parcourue : <strong>${fr(s.total)}</strong> (limite : ${lisse ? "2" : "infinie"})</div>
      <div class="fp-muted">${lisse ? "Une courbe lisse finit par ressembler à des segments droits : les carrés s'effacent." : `Écart-type attendu de la somme des carrés : ${fr(Math.sqrt(2 / n), 3)}.`}</div>`;
  }
  ["qv-k", "qv-c"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#qv-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

/* ---------- Labo : repondérer les scénarios (Girsanov) ---------- */
const normCdf = x => (x < 0 ? upperTail(normPdf, -x) : 1 - upperTail(normPdf, x));
export function girsanovStats({ mu, r, sigma, T = 1 }) {
  const lam = (mu - r) / sigma, sd = sigma * Math.sqrt(T);
  const mP = (mu - sigma * sigma / 2) * T, mQ = (r - sigma * sigma / 2) * T;
  return { lam, sd, mP, mQ, upP: normCdf(mP / sd), upQ: normCdf(mQ / sd), weight: w => Math.exp(-lam * w - (lam * lam * T) / 2) };
}

function labGirsanovTilt(el, def) {
  let seed = 7;
  const N = 40, STEPS = 60;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("gt-mu", "Rendement espéré réel μ (%)", -6, 20, 1, 8)}
        ${slider("gt-r", "Taux sans risque r (%)", 0, 8, 0.5, 3)}
        ${slider("gt-s", "Volatilité σ (%)", 10, 40, 1, 20)}
        <button type="button" class="fp-btn fp-btn-sm" id="gt-new">Nouveau tirage</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="gt-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> monde réel P · <span class="qt-key" style="background:var(--chart-2)"></span> risque-neutre Q</div>
      </div>
      <div class="qt-lab-plot fp-stack-sm"><div id="gt-paths"></div><div id="gt-dens"></div></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const fr = (v, d = 2) => v.toFixed(d).replace(".", ",").replace("-", "−");
  const get = id => Number(el.querySelector(`#${id}`).value);
  function update() {
    const mu = get("gt-mu") / 100, r = get("gt-r") / 100, sigma = get("gt-s") / 100;
    [["gt-mu", 0], ["gt-r", 1], ["gt-s", 0]].forEach(([id, d]) => { el.querySelector(`#${id}-out`).textContent = fr(get(id), d); });
    const g = girsanovStats({ mu, r, sigma });
    const z = normalSampler(mulberry32(seed)), series = [];
    for (let j = 0; j < N; j++) {
      let w = 0; const pts = [[0, 100]];
      for (let i = 1; i <= STEPS; i++) {
        const t = i / STEPS;
        w += z() / Math.sqrt(STEPS);
        pts.push([t, 100 * Math.exp((mu - (sigma * sigma) / 2) * t + sigma * w)]);
      }
      const p = g.weight(w);
      series.push({ pts, color: "var(--chart-2)", width: Math.min(6, 1.6 * p ** 1.5), opacity: Math.min(0.9, 0.4 * p) });
    }
    el.querySelector("#gt-paths").innerHTML = curveSvg({
      series, xLabel: "temps (années)", yLabel: "cours (€)",
      title: `${N} trajectoires simulées, épaisseur selon leur poids sous Q`
    });
    const lo = Math.min(g.mP, g.mQ) - 3.5 * g.sd, hi = Math.max(g.mP, g.mQ) + 3.5 * g.sd;
    const dens = m => Array.from({ length: 141 }, (_, i) => { const x = lo + (i * (hi - lo)) / 140; return [100 * x, normPdf((x - m) / g.sd) / g.sd]; });
    el.querySelector("#gt-dens").innerHTML = curveSvg({
      series: [{ pts: dens(g.mP), color: "var(--chart-1)" }, { pts: dens(g.mQ), color: "var(--chart-2)", dash: true }],
      yRange: [0, 1.08 * normPdf(0) / g.sd],
      xFmt: v => Math.round(v).toString().replace("-", "−"),
      xLabel: "rendement logarithmique sur un an (%)", yLabel: "densité (% par point)", title: "Loi du rendement final sous P et sous Q"
    });
    el.querySelector("#gt-out").innerHTML = `
      <div>Prix du risque λ : <strong>${fr(g.lam)}</strong></div>
      <div>Probabilité de finir en hausse : <strong>${pct(g.upP)}</strong> sous P, <strong>${pct(g.upQ)}</strong> sous Q</div>
      <div>Poids d'un scénario W = +1 : <strong>${fr(g.weight(1))}</strong> ; W = −1 : <strong>${fr(g.weight(-1))}</strong></div>
      <div class="fp-muted">${Math.abs(g.lam) < 1e-9 ? "Sans prime de risque, P et Q coïncident : tous les poids valent 1." : "Les deux courbes ont la même largeur : la volatilité ne change pas."}</div>`;
  }
  ["gt-mu", "gt-r", "gt-s"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#gt-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

/* ---------- Labo : tranches et corrélation (modèle à un facteur, grand portefeuille) ---------- */
// Fonction de répartition normale rapide (Abramowitz et Stegun 7.1.26, erreur < 2e-7).
const fastCdf = x => {
  const z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.3275911 * z);
  const e = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-z * z);
  return x < 0 ? e / 2 : 1 - e / 2;
};
// Quantile par dichotomie.
export function normInv(p) {
  let lo = -9, hi = 9;
  for (let i = 0; i < 45; i++) { const mid = (lo + hi) / 2; if (fastCdf(mid) < p) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
export function trancheLoss(L, A, D) { return Math.min(Math.max(L - A, 0), D - A) / (D - A); }
// Perte moyenne de chaque tranche, par intégration sur l'état de l'économie.
export function expectedTrancheLosses({ pd, rho, lgd = 0.6, tranches }) {
  const k = normInv(pd), a = Math.sqrt(rho), b = Math.sqrt(1 - rho), h = 0.02, out = tranches.map(() => 0);
  for (let m = -8; m <= 8 + 1e-9; m += h) {
    const w = normPdf(m) * h, L = lgd * fastCdf((k - a * m) / b);
    tranches.forEach(([A, D], j) => { out[j] += w * trancheLoss(L, A, D); });
  }
  return out;
}
// Probabilité que la perte du portefeuille dépasse x.
export function lossExceedance({ pd, rho, lgd = 0.6 }, x) {
  if (x <= 0) return 1;
  if (x >= lgd) return 0;
  return 1 - fastCdf((Math.sqrt(1 - rho) * normInv(x / lgd) - normInv(pd)) / Math.sqrt(rho));
}

function labTrancheLoss(el, def) {
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("tl-r", "Corrélation ρ (%)", 2, 90, 1, 10)}
        ${slider("tl-p", "Probabilité de défaut (%)", 1, 25, 1, 8)}
        ${slider("tl-a", "Fin de l'equity (%)", 1, 10, 1, 4)}
        ${slider("tl-d", "Fin de la mezzanine (%)", 11, 30, 1, 12)}
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="tl-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> equity · <span class="qt-key" style="background:var(--chart-3)"></span> mezzanine · <span class="qt-key" style="background:var(--chart-2)"></span> senior</div>
      </div>
      <div class="qt-lab-plot fp-stack-sm"><div id="tl-tail"></div><div id="tl-mean"></div></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const fr = (v, d) => v.toFixed(d).replace(".", ",");
  const get = id => Number(el.querySelector(`#${id}`).value);
  const RHOS = Array.from({ length: 45 }, (_, i) => 2 + 2 * i);
  function update() {
    ["tl-r", "tl-p", "tl-a", "tl-d"].forEach(id => { el.querySelector(`#${id}-out`).textContent = get(id); });
    const rho = get("tl-r") / 100, pd = get("tl-p") / 100, A = get("tl-a") / 100, D = get("tl-d") / 100;
    const tranches = [[0, A], [A, D], [D, 1]], colors = ["var(--chart-1)", "var(--chart-3)", "var(--chart-2)"];
    const el3 = expectedTrancheLosses({ pd, rho, tranches });
    const xMax = 0.4, seg = ([a, b]) => {
      const hi = Math.min(b, xMax);
      return Array.from({ length: 41 }, (_, i) => { const x = a + (i * (hi - a)) / 40; return [100 * x, 100 * lossExceedance({ pd, rho }, x)]; });
    };
    el.querySelector("#tl-tail").innerHTML = curveSvg({
      series: tranches.map((t, i) => ({ pts: seg(t), color: colors[i] })), yRange: [0, 100],
      xFmt: v => Math.round(v).toString(), xLabel: "perte du portefeuille (%)", yLabel: "probabilité (%)",
      title: "Probabilité que la perte du portefeuille dépasse chaque niveau"
    });
    const curves = RHOS.map(r => expectedTrancheLosses({ pd, rho: r / 100, tranches }));
    el.querySelector("#tl-mean").innerHTML = curveSvg({
      series: tranches.map((_, j) => ({ pts: RHOS.map((r, i) => [r, 100 * curves[i][j]]), color: colors[j] })), yRange: [0, 100],
      marker: 100 * rho, xFmt: v => Math.round(v).toString(), xLabel: "corrélation ρ (%)", yLabel: "perte moyenne (% du nominal)",
      title: "Perte moyenne de chaque tranche selon la corrélation"
    });
    el.querySelector("#tl-out").innerHTML = `
      <div>Perte moyenne du portefeuille : <strong>${fr(60 * pd, 2)} %</strong></div>
      <div>Equity : <strong>${fr(100 * el3[0], 1)} %</strong> · mezzanine : <strong>${fr(100 * el3[1], 1)} %</strong> · senior : <strong>${fr(100 * el3[2], 2)} %</strong></div>
      <div>La senior est touchée avec une probabilité de <strong>${fr(100 * lossExceedance({ pd, rho }, D), 2)} %</strong>.</div>
      <div class="fp-muted">Pertes moyennes en part du nominal de chaque tranche.</div>`;
  }
  ["tl-r", "tl-p", "tl-a", "tl-d"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  update();
}

/* ---------- Labo : autocall, trajectoire par trajectoire ---------- */
// z : n × 5 tirages normaux. Observation annuelle, barrière observée à l'échéance.
export function autocallStats(z, { sigma, q, coupon, barrier, r = 0.025, spread = 0.01 }) {
  const Y = 5, n = z.length / Y, drift = r - q - (sigma * sigma) / 2;
  const called = [0, 0, 0, 0, 0]; let kept = 0, lost = 0, back = 0, value = 0, life = 0;
  for (let i = 0; i < n; i++) {
    let x = 0, done = false;
    for (let t = 1; t <= Y && !done; t++) {
      x += drift + sigma * z[i * Y + t - 1];
      if (x >= 0) { called[t - 1]++; value += 100 * (1 + coupon * t) * Math.exp(-(r + spread) * t); life += t; done = true; }
    }
    if (done) continue;
    const s = Math.exp(x); let flux = 100;
    if (s < barrier) { flux = 100 * s; lost++; back += flux; } else kept++;
    value += flux * Math.exp(-(r + spread) * Y); life += Y;
  }
  return { called: called.map(c => c / n), kept: kept / n, lost: lost / n, back: lost ? back / lost : null, value: value / n, life: life / n };
}

function labAutocallPaths(el, def) {
  let seed = 17;
  const N = 40, STEPS = 24, Y = 5;
  const draw = normalSampler(mulberry32(1717)), z = Float64Array.from({ length: 40000 * Y }, () => draw());
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("ac-c", "Coupon par an (%)", 2, 16, 1, 10)}
        ${slider("ac-b", "Barrière de protection (%)", 40, 80, 5, 60)}
        ${slider("ac-s", "Volatilité (%)", 10, 40, 1, 20)}
        ${slider("ac-q", "Dividende (%)", 0, 6, 0.5, 3)}
        <button type="button" class="fp-btn fp-btn-sm" id="ac-new">Nouvelles trajectoires</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="ac-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> rappelé · <span class="qt-key" style="background:var(--muted)"></span> capital rendu · <span class="qt-key" style="background:var(--error)"></span> perte</div>
      </div>
      <div class="qt-lab-plot fp-stack-sm"><div id="ac-paths"></div><div id="ac-bars"></div></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const fr = (v, d = 1) => v.toFixed(d).replace(".", ",");
  const get = id => Number(el.querySelector(`#${id}`).value);
  function bars(rows) {
    const W = 640, row = 34, L = 150, R = 70, H = rows.length * row + 12, max = Math.max(...rows.map(r => r.v), 0.01);
    return `<svg viewBox="0 0 ${W} ${H}" class="qt-lab-svg" role="img" aria-label="Probabilité de chaque issue">
      ${rows.map((r, i) => `<text x="${L - 10}" y="${i * row + 25}" text-anchor="end" class="qt-axis">${esc(r.label)}</text>
        <rect x="${L}" y="${i * row + 8}" width="${Math.max(1, (r.v / max) * (W - L - R)).toFixed(1)}" height="${row - 10}" rx="3" fill="${r.color}" />
        <text x="${(L + (r.v / max) * (W - L - R) + 8).toFixed(1)}" y="${i * row + 25}" class="qt-axis">${pct(r.v)}</text>`).join("")}
    </svg>`;
  }
  function update() {
    [["ac-c", 0], ["ac-b", 0], ["ac-s", 0], ["ac-q", 1]].forEach(([id, d]) => { el.querySelector(`#${id}-out`).textContent = fr(get(id), d); });
    const sigma = get("ac-s") / 100, q = get("ac-q") / 100, barrier = get("ac-b") / 100, coupon = get("ac-c") / 100;
    const g = normalSampler(mulberry32(seed)), dt = 1 / STEPS, series = [];
    for (let j = 0; j < N; j++) {
      const w = Array.from({ length: Y * STEPS }, () => g());
      let x = 0, color = null; const pts = [[0, 100]];
      for (let i = 1; i <= Y * STEPS && !color; i++) {
        x += (0.025 - q - (sigma * sigma) / 2) * dt + sigma * Math.sqrt(dt) * w[i - 1];
        pts.push([i * dt, 100 * Math.exp(x)]);
        if (i % STEPS === 0 && x >= 0) color = "var(--chart-1)";
      }
      series.push({ pts, color: color || (Math.exp(x) < barrier ? "var(--error)" : "var(--muted)"), width: 1.6, opacity: 0.6 });
    }
    series.push({ pts: [[0, 100], [Y, 100]], color: "var(--fg)", width: 1.4, dash: true });
    series.push({ pts: [[0, 100 * barrier], [Y, 100 * barrier]], color: "var(--error)", width: 1.8, dash: true });
    el.querySelector("#ac-paths").innerHTML = curveSvg({
      series, xFmt: v => fr(v, 2).replace(",00", ""), xLabel: "années", yLabel: "indice (départ : 100)",
      title: `${N} trajectoires simulées de l'indice, arrêtées au rappel ; pointillés : seuil de rappel et barrière`
    });
    const s = autocallStats(z, { sigma, q, coupon, barrier });
    el.querySelector("#ac-bars").innerHTML = bars([
      ...s.called.map((v, i) => ({ label: `rappel à ${i + 1} an${i ? "s" : ""}`, v, color: "var(--chart-1)" })),
      { label: "capital rendu", v: s.kept, color: "var(--muted)" }, { label: "perte", v: s.lost, color: "var(--error)" }
    ]);
    el.querySelector("#ac-out").innerHTML = `
      <div>Valeur pour 100 investis : <strong>${fr(s.value)}</strong></div>
      <div>Durée de vie moyenne : <strong>${fr(s.life)} ans</strong></div>
      <div>Perte : <strong>${pct(s.lost)}</strong>${s.back === null ? "" : `, avec <strong>${fr(s.back)}</strong> rendus en moyenne`}</div>
      <div class="fp-muted">${s.value < 100 ? `Écart avec le prix payé : ${fr(100 - s.value)}, frais et marge commerciale.` : "Au-dessus de 100, une banque ne vendrait pas ce produit à ce prix."}</div>`;
  }
  ["ac-c", "ac-b", "ac-s", "ac-q"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#ac-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

/* ---------- Labo : carry de change et krachs ---------- */
// Excès de rendement mensuel : écart de taux / 12 + bruit de change − J × (krach ? 1 : 0).
// Moments exacts : le krach suit une loi de Bernoulli de probabilité p par mois.
export function carryMoments({ gap, freq, jump, sigma = 0.08 }) {
  const p = freq / 12, m = gap / 12 - p * jump, v = (sigma * sigma) / 12 + p * (1 - p) * jump * jump;
  const third = -(jump ** 3) * p * (1 - p) * (1 - 2 * p);
  return { mean: 12 * m, vol: Math.sqrt(12 * v), sharpe: (12 * m) / Math.sqrt(12 * v), skew: third / v ** 1.5, breakEven: jump > 0 ? gap / jump : null };
}
export function carryPath({ gap, freq, jump, lev = 1, sigma = 0.08, seed = 3, years = 20 }) {
  const u = mulberry32(seed), z = normalSampler(mulberry32(seed + 500));
  const wealth = [1], crashes = []; let peak = 1; const dd = [0];
  for (let i = 1; i <= years * 12; i++) {
    const hit = u() < freq / 12, r = gap / 12 + (sigma / Math.sqrt(12)) * z() - (hit ? jump : 0);
    const w = Math.max(0, wealth[i - 1] * (1 + lev * r));
    if (hit) crashes.push(i);
    wealth.push(w); peak = Math.max(peak, w); dd.push(w / peak - 1);
  }
  return { wealth, dd, crashes };
}

function labFxCarry(el, def) {
  let seed = 4;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("fc-g", "Écart de taux par an (%)", 0, 10, 0.5, 5)}
        ${slider("fc-f", "Krachs par an, en moyenne", 0, 1, 0.05, 0.25)}
        ${slider("fc-j", "Taille d'un krach (%)", 0, 30, 1, 12)}
        ${slider("fc-l", "Levier", 1, 6, 0.5, 1)}
        <button type="button" class="fp-btn fp-btn-sm" id="fc-new">Nouvelle histoire</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="fc-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> avec krachs · <span class="qt-key" style="background:var(--chart-2)"></span> même histoire sans krach</div>
      </div>
      <div class="qt-lab-plot fp-stack-sm"><div id="fc-path"></div><div id="fc-dd"></div></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const fr = (v, d = 1) => v.toFixed(d).replace(".", ",").replace("-", "−");
  const get = id => Number(el.querySelector(`#${id}`).value);
  function update() {
    [["fc-g", 1], ["fc-f", 2], ["fc-j", 0], ["fc-l", 1]].forEach(([id, d]) => { el.querySelector(`#${id}-out`).textContent = fr(get(id), d); });
    const par = { gap: get("fc-g") / 100, freq: get("fc-f"), jump: get("fc-j") / 100 }, lev = get("fc-l");
    const a = carryPath({ ...par, lev, seed }), b = carryPath({ ...par, jump: 0, lev, seed }), m = carryMoments(par);
    const pts = (s, k) => s.map((v, i) => [i / 12, k * v]);
    el.querySelector("#fc-path").innerHTML = curveSvg({
      series: [{ pts: pts(b.wealth, 100), color: "var(--chart-2)", width: 1.8, dash: true }, { pts: pts(a.wealth, 100), color: "var(--chart-1)" }],
      xFmt: v => Math.round(v).toString(), xLabel: "années", yLabel: "valeur (départ : 100)",
      title: "Valeur d'un portage de change simulé sur vingt ans, avec et sans krachs"
    });
    el.querySelector("#fc-dd").innerHTML = curveSvg({
      series: [{ pts: pts(b.dd, 100), color: "var(--chart-2)", width: 1.8, dash: true }, { pts: pts(a.dd, 100), color: "var(--chart-1)" }],
      yRange: [Math.min(-1, 105 * Math.min(...a.dd, ...b.dd)), 0],
      xFmt: v => Math.round(v).toString(), xLabel: "années", yLabel: "baisse depuis le plus haut (%)",
      title: "Baisse depuis le plus haut, avec et sans krachs"
    });
    const ruin = a.wealth[a.wealth.length - 1] === 0;
    el.querySelector("#fc-out").innerHTML = `
      <div>Excès de rendement moyen : <strong>${fr(100 * lev * m.mean)} % par an</strong> · volatilité : <strong>${fr(100 * lev * m.vol)} %</strong></div>
      <div>Ratio de Sharpe : <strong>${fr(m.sharpe, 2)}</strong> · asymétrie mensuelle : <strong>${fr(m.skew, 2)}</strong></div>
      <div>${m.breakEven === null ? (par.gap > 0 ? "Sans krach, le portage est gagnant en moyenne." : "Sans écart de taux ni krach, le gain moyen est nul.") : m.breakEven > 12 ? "Même un krach par mois ne suffirait pas à effacer le portage." : `Le portage s'annule à <strong>${fr(m.breakEven, 2)} krach par an</strong>.`}</div>
      <div>Dans cette histoire : ${a.crashes.length} krach${a.crashes.length > 1 ? "s" : ""}, pire baisse de <strong>${fr(-100 * Math.min(...a.dd))} %</strong>${ruin ? ", <strong>capital détruit</strong>" : ""}.</div>`;
  }
  ["fc-g", "fc-f", "fc-j", "fc-l"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#fc-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

/* ---------- Labo : courbe à terme et rendement de roulement ---------- */
// Courbe log-linéaire de pente constante c : F(t, T) = S(t) · exp(c · (T − t)).
// Position : un contrat à terme garanti en totalité par du monétaire, renouvelé chaque mois.
export function rollDecomposition({ slope, drift, cash, years = 3 }) {
  const spot = drift * years, roll = -slope * years, coll = cash * years;
  return { spot, roll, coll, total: spot + roll + coll };
}
export function futuresRoll({ slope, drift, cash, sigma = 0.25, seed = 6, years = 3 }) {
  const z = normalSampler(mulberry32(seed)), n = years * 12, dt = 1 / 12;
  // Pont brownien : la variation totale du comptant vaut exactement drift × years.
  const w = [0]; for (let i = 1; i <= n; i++) w.push(w[i - 1] + Math.sqrt(dt) * z());
  const spot = [], fut = [], tot = [];
  for (let i = 0; i <= n; i++) {
    const t = i * dt, x = drift * t + sigma * (w[i] - (i / n) * w[n]);
    spot.push(100 * Math.exp(x)); fut.push(100 * Math.exp(x - slope * t)); tot.push(100 * Math.exp(x + (cash - slope) * t));
  }
  return { spot, fut, tot };
}

function labFuturesCurve(el, def) {
  let seed = 6;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("fu-c", "Pente de la courbe (% par an)", -20, 20, 1, 8)}
        ${slider("fu-g", "Variation du comptant (% par an)", -20, 20, 1, 4)}
        ${slider("fu-r", "Taux du collatéral (%)", 0, 6, 0.5, 3)}
        <button type="button" class="fp-btn fp-btn-sm" id="fu-new">Autre trajectoire du comptant</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="fu-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--muted)"></span> prix au comptant · <span class="qt-key" style="background:var(--chart-2)"></span> contrats renouvelés · <span class="qt-key" style="background:var(--chart-1)"></span> avec le collatéral</div>
      </div>
      <div class="qt-lab-plot fp-stack-sm"><div id="fu-curve"></div><div id="fu-path"></div></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const fr = (v, d = 1) => v.toFixed(d).replace(".", ",").replace("-", "−");
  const signed = v => `${v > 1e-9 ? "+" : ""}${fr(v)}`;
  const get = id => Number(el.querySelector(`#${id}`).value);
  function update() {
    [["fu-c", 0], ["fu-g", 0], ["fu-r", 1]].forEach(([id, d]) => { el.querySelector(`#${id}-out`).textContent = fr(get(id), d); });
    const par = { slope: get("fu-c") / 100, drift: get("fu-g") / 100, cash: get("fu-r") / 100 };
    const curve = Array.from({ length: 13 }, (_, m) => [m, 100 * Math.exp((par.slope * m) / 12)]);
    el.querySelector("#fu-curve").innerHTML = curveSvg({
      series: [{ pts: [[0, 100], [12, 100]], color: "var(--muted)", width: 1.6, dash: true }, { pts: curve, color: "var(--chart-3)" }], yRange: [80, 124],
      xFmt: v => Math.round(v).toString(), xLabel: "échéance du contrat (mois)", yLabel: "prix à terme (comptant : 100)",
      title: "Courbe des prix à terme aujourd'hui"
    });
    const s = futuresRoll({ ...par, seed }), pts = a => a.map((v, i) => [i / 12, v]);
    el.querySelector("#fu-path").innerHTML = curveSvg({
      series: [{ pts: pts(s.spot), color: "var(--muted)", dash: true }, { pts: pts(s.fut), color: "var(--chart-2)" }, { pts: pts(s.tot), color: "var(--chart-1)" }],
      xFmt: v => fr(v, 2).replace(",00", ""), xLabel: "années", yLabel: "valeur (départ : 100)",
      title: "Prix au comptant, contrats renouvelés et placement avec collatéral sur trois ans"
    });
    const d = rollDecomposition(par), name = par.slope > 0 ? "contango" : par.slope < 0 ? "backwardation" : "courbe plate";
    el.querySelector("#fu-out").innerHTML = `
      <div>Forme de la courbe : <strong>${name}</strong></div>
      <div>Sur trois ans, en rendement logarithmique :</div>
      <div>comptant ${signed(100 * d.spot)} % · roulement ${signed(100 * d.roll)} % · collatéral ${signed(100 * d.coll)} %</div>
      <div>Total : <strong>${signed(100 * d.total)} %</strong>, soit <strong>${fr(s.tot[s.tot.length - 1])}</strong> pour 100 placés.</div>`;
  }
  ["fu-c", "fu-g", "fu-r"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#fu-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

/* ---------- Labo : choisir le mot suivant (température et top-p) ---------- */
// Scores fictifs. Chaque réponse est traitée comme un seul token.
const TOKEN_OPTIONS = [["10 %", 2, 2], ["12 %", 1.7, 1.7], ["8 %", 1.4, 1.4], ["15 %", 0.6, 0.6], ["je ne sais pas", 0.2, 0.2], ["7,4 %", -0.5, 4]];
const TOKEN_TRUTH = 5;
export function nextTokenProbs(scores, temp, topP = 1) {
  const top = Math.max(...scores), e = scores.map(s => Math.exp((s - top) / temp)), sum = e.reduce((a, b) => a + b, 0);
  const raw = e.map(v => v / sum), order = raw.map((_, i) => i).sort((a, b) => raw[b] - raw[a]);
  const kept = new Set(); let cum = 0;
  for (const i of order) { if (cum >= topP - 1e-12) break; kept.add(i); cum += raw[i]; }
  return { raw, kept, probs: raw.map((v, i) => (kept.has(i) ? v / cum : 0)) };
}

function labNextToken(el, def) {
  let seed = 1;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        <label class="fp-xs"><input type="checkbox" id="nt-doc" /> Donner le rapport au modèle (il contient « 7,4 % »)</label>
        ${slider("nt-t", "Température", 0.1, 2, 0.1, 1)}
        ${slider("nt-p", "Top-p", 0.5, 1, 0.05, 1)}
        <button type="button" class="fp-btn fp-btn-sm" id="nt-new">Poser encore 20 fois la question</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="nt-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> réponse exacte · <span class="qt-key" style="background:var(--chart-2)"></span> autres réponses · le trait marque la probabilité avant top-p</div>
      </div>
      <div class="qt-lab-plot fp-stack-sm"><div id="nt-bars"></div></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const fr = (v, d = 1) => v.toFixed(d).replace(".", ",");
  const get = id => Number(el.querySelector(`#${id}`).value);
  function update() {
    el.querySelector("#nt-t-out").textContent = fr(get("nt-t")); el.querySelector("#nt-p-out").textContent = fr(get("nt-p"), 2);
    const doc = el.querySelector("#nt-doc").checked, { raw, probs } = nextTokenProbs(TOKEN_OPTIONS.map(o => o[doc ? 2 : 1]), get("nt-t"), get("nt-p"));
    const u = mulberry32(seed), draws = TOKEN_OPTIONS.map(() => 0);
    for (let k = 0; k < 20; k++) { let x = u(), i = 0; while (i < probs.length - 1 && x >= probs[i]) { x -= probs[i]; i++; } if (probs[i] === 0) i = probs.indexOf(Math.max(...probs)); draws[i]++; }
    const W = 640, L = 122, R = 150, row = 50, H = 6 * row + 40, w = v => v * (W - L - R);
    el.querySelector("#nt-bars").innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="qt-lab-svg" role="img" aria-label="Probabilité de chaque réponse possible et résultat de 20 tirages">
        ${TOKEN_OPTIONS.map(([name], i) => { const y = 14 + i * row; return `
        <text x="${L - 10}" y="${y + 19}" text-anchor="end" class="qt-axis">${esc(name)}</text>
        <rect x="${L}" y="${y}" width="${w(1)}" height="28" fill="var(--muted)" fill-opacity="0.08" />
        <rect x="${L}" y="${y}" width="${w(probs[i]).toFixed(1)}" height="28" fill="var(--chart-${i === TOKEN_TRUTH ? 1 : 2})" />
        <line x1="${(L + w(raw[i])).toFixed(1)}" x2="${(L + w(raw[i])).toFixed(1)}" y1="${y - 3}" y2="${y + 31}" stroke="var(--fg)" stroke-width="1.5" />
        <text x="${W - R + 8}" y="${y + 19}" class="qt-axis">${fr(100 * probs[i])} % · ${draws[i]}/20</text>`; }).join("")}
        <text x="${L + w(0.5)}" y="${H - 8}" text-anchor="middle" class="qt-axis">probabilité de la réponse</text>
      </svg>`;
    const h = -probs.reduce((s, p) => s + (p > 0 ? p * Math.log(p) : 0), 0), ok = probs[TOKEN_TRUTH], best = probs.indexOf(Math.max(...probs));
    el.querySelector("#nt-out").innerHTML = `
      <div>Réponse la plus probable : <strong>${esc(TOKEN_OPTIONS[best][0])}</strong> (${fr(100 * probs[best])} %), ${best === TOKEN_TRUTH ? "exacte" : "<strong>fausse</strong>"}</div>
      <div>Probabilité de répondre juste : <strong>${fr(100 * ok)} %</strong></div>
      <div>Hésitation du modèle (perplexité) : <strong>${fr(Math.exp(h))}</strong> réponse${Math.exp(h) >= 2 ? "s" : ""} équivalente${Math.exp(h) >= 2 ? "s" : ""}</div>
      <div>Sur 20 essais : ${draws[TOKEN_TRUTH]} juste${draws[TOKEN_TRUTH] > 1 ? "s" : ""}.</div>`;
  }
  ["nt-t", "nt-p"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#nt-doc").addEventListener("change", update);
  el.querySelector("#nt-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

/* ---------- Labo : un modèle qui connaît la suite ---------- */
// Dix ans, 20 paris indépendants par mois, ±8 % chacun, à parts égales. Avant la date de fin
// d'entraînement, le modèle se souvient d'une part `mem` des issues ; ailleurs il a raison avec probabilité `skill`.
export const apparentAccuracy = (skill, mem) => mem + (1 - mem) * skill;
export function cutoffStats(p, move = 0.08, bets = 20) {
  const mean = 12 * (2 * p - 1) * move, vol = Math.sqrt((12 * 4 * p * (1 - p)) / bets) * move;
  return { mean, vol, sharpe: vol > 0 ? mean / vol : null };
}
export function cutoffPath({ skill, mem, cutoff, seed = 2, months = 120, bets = 20, move = 0.08 }) {
  const u = mulberry32(seed), real = [100], honest = [100], hits = { before: 0, after: 0 };
  for (let t = 1; t <= months; t++) {
    let a = 0, b = 0;
    for (let k = 0; k < bets; k++) {
      const x = u(), known = u() < mem && t <= cutoff, ok = x < skill;
      if (ok || known) { a++; hits[t <= cutoff ? "before" : "after"]++; }
      if (ok) b++;
    }
    real.push(real[t - 1] * (1 + ((2 * a) / bets - 1) * move)); honest.push(honest[t - 1] * (1 + ((2 * b) / bets - 1) * move));
  }
  return { real, honest, before: cutoff ? hits.before / (cutoff * bets) : null, after: cutoff < months ? hits.after / ((months - cutoff) * bets) : null };
}

function labMemoryCutoff(el, def) {
  let seed = 2;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("mc-s", "Vraie part de prévisions justes (%)", 48, 56, 0.5, 51)}
        ${slider("mc-m", "Part des issues mémorisées (%)", 0, 40, 1, 15)}
        ${slider("mc-c", "Fin d'entraînement (mois)", 12, 114, 6, 96)}
        <button type="button" class="fp-btn fp-btn-sm" id="mc-new">Nouvelle histoire</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="mc-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> backtest affiché · <span class="qt-key" style="background:var(--chart-2)"></span> même modèle sans mémoire</div>
      </div>
      <div class="qt-lab-plot fp-stack-sm"><div id="mc-path"></div></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const fr = (v, d = 1) => v.toFixed(d).replace(".", ",").replace("-", "−");
  const get = id => Number(el.querySelector(`#${id}`).value);
  function update() {
    [["mc-s", 1], ["mc-m", 0], ["mc-c", 0]].forEach(([id, d]) => { el.querySelector(`#${id}-out`).textContent = fr(get(id), d); });
    const skill = get("mc-s") / 100, mem = get("mc-m") / 100, cutoff = get("mc-c");
    const s = cutoffPath({ skill, mem, cutoff, seed }), app = apparentAccuracy(skill, mem);
    const n = 20 * (120 - cutoff), half = 1.96 * Math.sqrt((s.after * (1 - s.after)) / n);
    const pts = a => a.map((v, i) => [i / 12, Math.log10(v)]);
    el.querySelector("#mc-path").innerHTML = curveSvg({
      series: [{ pts: pts(s.honest), color: "var(--chart-2)", width: 1.8, dash: true }, { pts: pts(s.real), color: "var(--chart-1)" }], marker: cutoff / 12,
      xFmt: v => fr(v), xLabel: "années (trait vertical : fin d'entraînement)", yLabel: "log10 de la valeur (2 = 100, 3 = 1 000)",
      title: "Valeur d'un portefeuille simulé suivant les prévisions du modèle, avant et après sa date de fin d'entraînement"
    });
    el.querySelector("#mc-out").innerHTML = `
      <div>Avant la date, justes en théorie : <strong>${fr(100 * app)} %</strong> · Sharpe <strong>${fr(cutoffStats(app).sharpe, 2)}</strong></div>
      <div>Après la date : <strong>${fr(100 * skill)} %</strong> · Sharpe <strong>${fr(cutoffStats(skill).sharpe, 2)}</strong></div>
      <div>Dans cette histoire : ${fr(100 * s.before)} % avant, ${fr(100 * s.after)} % après.</div>
      <div>Intervalle à 95 % après la date, sur ${n} prévisions : <strong>${fr(100 * (s.after - half))} % à ${fr(100 * (s.after + half))} %</strong>. ${s.after - half > 0.5 ? "Le modèle fait mieux que le hasard." : "Impossible d'affirmer qu'il bat le hasard."}</div>`;
  }
  ["mc-s", "mc-m", "mc-c"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#mc-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

/* ---------- Labo : les frais d'un fonds, année après année ---------- */
// Frais de gestion sur la valeur de début d'année ; commission sur ce qui dépasse le seuil,
// c'est-à-dire la base (plus haut net, ou valeur de début d'année) augmentée du hurdle.
export function fundFees(gross, { mgmt, perf, hurdle = 0, hwm = true, start = 100 }) {
  let nav = start, peak = start, g = start;
  const out = { gross: [start], net: [start], mgmt: [], perf: [] };
  for (const r of gross) {
    const m = mgmt * nav, before = nav * (1 + r) - m, p = perf * Math.max(before - (hwm ? peak : nav) * (1 + hurdle), 0);
    nav = before - p; peak = Math.max(peak, nav); g *= 1 + r;
    out.gross.push(g); out.net.push(nav); out.mgmt.push(m); out.perf.push(p);
  }
  return out;
}
export function yearlyReturns({ mean, vol, seed, years = 10 }) {
  const z = normalSampler(mulberry32(seed));
  return Array.from({ length: years }, () => Math.max(mean + vol * z(), -0.9));
}

function labFundFees(el, def) {
  let seed = 3;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("ff-m", "Frais de gestion (%)", 0, 3, 0.25, 2)}
        ${slider("ff-p", "Commission de performance (%)", 0, 30, 1, 20)}
        ${slider("ff-h", "Hurdle (%)", 0, 6, 0.5, 0)}
        ${slider("ff-r", "Rendement brut moyen (%)", 0, 15, 0.5, 8)}
        ${slider("ff-v", "Volatilité (%)", 2, 25, 1, 12)}
        <label class="fp-xs"><input type="checkbox" id="ff-w" checked /> High-water mark</label>
        <button type="button" class="fp-btn fp-btn-sm" id="ff-new">Nouvelle histoire</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="ff-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-2)"></span> valeur brute, puis frais de gestion · <span class="qt-key" style="background:var(--chart-1)"></span> valeur nette, puis commission</div>
      </div>
      <div class="qt-lab-plot fp-stack-sm"><div id="ff-path"></div><div id="ff-bars"></div></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const fr = (v, d = 1) => v.toFixed(d).replace(".", ",").replace("-", "−");
  const get = id => Number(el.querySelector(`#${id}`).value);
  const sum = a => a.reduce((x, y) => x + y, 0);
  function update() {
    [["ff-m", 2], ["ff-p", 0], ["ff-h", 1], ["ff-r", 1], ["ff-v", 0]].forEach(([id, d]) => { el.querySelector(`#${id}-out`).textContent = fr(get(id), d); });
    const terms = { mgmt: get("ff-m") / 100, perf: get("ff-p") / 100, hurdle: get("ff-h") / 100, hwm: el.querySelector("#ff-w").checked };
    const law = { mean: get("ff-r") / 100, vol: get("ff-v") / 100 };
    const s = fundFees(yearlyReturns({ ...law, seed }), terms), last = a => a[a.length - 1];
    el.querySelector("#ff-path").innerHTML = curveSvg({
      series: [{ pts: s.gross.map((v, i) => [i, v]), color: "var(--chart-2)", width: 1.8, dash: true }, { pts: s.net.map((v, i) => [i, v]), color: "var(--chart-1)" }],
      xFmt: v => fr(v), xLabel: "années", yLabel: "valeur (départ : 100)", title: "Valeur d'un fonds simulé sur dix ans, avant et après frais"
    });
    const W = 640, H = 230, L = 58, R = 16, T = 14, B = 40, n = s.mgmt.length, top = Math.max(1, ...s.mgmt.map((m, i) => m + s.perf[i]));
    const x = i => L + ((i + 0.18) * (W - L - R)) / n, bw = (0.64 * (W - L - R)) / n, h = v => (v / top) * (H - T - B);
    el.querySelector("#ff-bars").innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="qt-lab-svg" role="img" aria-label="Frais de gestion et commission de performance de chaque année">
        ${[0, 0.5, 1].map(k => `<line x1="${L}" x2="${W - R}" y1="${H - B - h(k * top)}" y2="${H - B - h(k * top)}" class="qt-grid"/><text x="${L - 6}" y="${H - B - h(k * top) + 4}" text-anchor="end" class="qt-tick">${fr(k * top)}</text>`).join("")}
        ${s.mgmt.map((m, i) => `<rect x="${x(i).toFixed(1)}" y="${(H - B - h(m)).toFixed(1)}" width="${bw.toFixed(1)}" height="${h(m).toFixed(1)}" fill="var(--chart-2)" />
        <rect x="${x(i).toFixed(1)}" y="${(H - B - h(m + s.perf[i])).toFixed(1)}" width="${bw.toFixed(1)}" height="${h(s.perf[i]).toFixed(1)}" fill="var(--chart-1)" />
        <text x="${(x(i) + bw / 2).toFixed(1)}" y="${H - B + 15}" text-anchor="middle" class="qt-tick">${i + 1}</text>`).join("")}
        <text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle" class="qt-axis">frais payés chaque année (pour 100 placés au départ)</text>
      </svg>`;
    let drag = 0; const sims = 500;
    for (let k = 1; k <= sims; k++) { const q = fundFees(yearlyReturns({ ...law, seed: 1000 + k }), terms); drag += (last(q.gross) / 100) ** 0.1 - (Math.max(last(q.net), 0) / 100) ** 0.1; }
    const gain = last(s.gross) - 100, kept = last(s.net) - 100;
    el.querySelector("#ff-out").innerHTML = `
      <div>Valeur finale : <strong>${fr(last(s.gross))}</strong> avant frais, <strong>${fr(last(s.net))}</strong> après.</div>
      <div>Frais payés : gestion <strong>${fr(sum(s.mgmt))}</strong>, performance <strong>${fr(sum(s.perf))}</strong> (${s.perf.filter(p => p > 1e-9).length} année(s) sur ${n}).</div>
      <div>${gain > 0 ? `Tu gardes <strong>${fr((100 * kept) / gain, 0)} %</strong> du gain brut.` : "Le fonds perd de l'argent avant même les frais."}</div>
      <div>En moyenne sur ${sims} histoires, les frais coûtent <strong>${fr((100 * drag) / sims, 2)} point(s) de rendement par an</strong>.</div>`;
  }
  ["ff-m", "ff-p", "ff-h", "ff-r", "ff-v", "ff-w"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#ff-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

/* ---------- Labo : risk parity contre 60/40 quand la corrélation bascule ---------- */
// Actions 16 % de volatilité, obligations 6 %. Poids et levier fixés avec la corrélation d'avant.
const RPS = { ss: 0.16, sb: 0.06, ms: 0.05, mb: 0.02 };
export function twoAssetVol(ws, wb, rho) {
  const a = ws * RPS.ss, b = wb * RPS.sb;
  return Math.sqrt(Math.max(a * a + b * b + 2 * rho * a * b, 0));
}
export function parityShift({ rho0, rho1 }) {
  const w = RPS.sb / (RPS.ss + RPS.sb), lev = twoAssetVol(0.6, 0.4, rho0) / twoAssetVol(w, 1 - w, rho0);
  const share = (ws, wb, rho) => { const v = twoAssetVol(ws, wb, rho); return ((ws * RPS.ss) ** 2 + rho * ws * wb * RPS.ss * RPS.sb) / (v * v); };
  return { ws: lev * w, wb: lev * (1 - w), lev, rp: [rho0, rho1].map(r => lev * twoAssetVol(w, 1 - w, r)), mix: [rho0, rho1].map(r => twoAssetVol(0.6, 0.4, r)), shareMix: [rho0, rho1].map(r => share(0.6, 0.4, r)) };
}
// Tirages recentrés et décorrélés : chaque moitié a exactement la moyenne, la volatilité et la corrélation choisies.
function exactPair(rand, n, rho) {
  const z = normalSampler(rand), std = a => { const m = a.reduce((x, y) => x + y, 0) / n, s = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / n); return a.map(v => (v - m) / s); };
  const a = std(Array.from({ length: n }, () => z())), e = std(Array.from({ length: n }, () => z()));
  const c = a.reduce((s, v, i) => s + v * e[i], 0) / n, o = std(e.map((v, i) => v - c * a[i]));
  return [a, a.map((v, i) => rho * v + Math.sqrt(1 - rho * rho) * o[i])];
}
export function parityPaths({ rho0, rho1, mbAfter, spread, seed = 5, half = 60 }) {
  const p = parityShift({ rho0, rho1 }), rand = mulberry32(seed), rp = [100], mix = [100];
  [[rho0, RPS.mb], [rho1, mbAfter]].forEach(([rho, mb]) => {
    const [a, b] = exactPair(rand, half, rho);
    for (let t = 0; t < half; t++) {
      const s = RPS.ms / 12 + (RPS.ss / Math.sqrt(12)) * a[t], o = mb / 12 + (RPS.sb / Math.sqrt(12)) * b[t];
      rp.push(rp[rp.length - 1] * (1 + p.ws * s + p.wb * o - (Math.max(p.lev - 1, 0) * spread) / 12));
      mix.push(mix[mix.length - 1] * (1 + 0.6 * s + 0.4 * o));
    }
  });
  return { rp, mix };
}

function labParityShift(el, def) {
  let seed = 5;
  el.innerHTML = `
    <div class="qt-lab-grid">
      <div class="qt-lab-controls fp-stack-sm">
        ${slider("ps-a", "Corrélation avant", -0.6, 0.6, 0.1, -0.3)}
        ${slider("ps-b", "Corrélation après", -0.6, 0.8, 0.1, 0.5)}
        ${slider("ps-o", "Prime des obligations après (% par an)", -8, 4, 0.5, -3)}
        ${slider("ps-f", "Surcoût du financement (%)", 0, 2, 0.1, 0.5)}
        <button type="button" class="fp-btn fp-btn-sm" id="ps-new">Nouvelle histoire</button>
        <div class="fp-card fp-card-sm fp-xs qt-lab-out" aria-live="polite" id="ps-out"></div>
        <div class="fp-xs"><span class="qt-key" style="background:var(--chart-1)"></span> risk parity avec levier · <span class="qt-key" style="background:var(--chart-2)"></span> 60/40</div>
      </div>
      <div class="qt-lab-plot fp-stack-sm"><div id="ps-path"></div><div id="ps-vol"></div></div>
    </div>
    <p class="fp-xs fp-muted">${esc(def.dataNote)}</p>`;
  const fr = (v, d = 1) => v.toFixed(d).replace(".", ",").replace("-", "−");
  const get = id => Number(el.querySelector(`#${id}`).value);
  function update() {
    ["ps-a", "ps-b", "ps-o", "ps-f"].forEach(id => { el.querySelector(`#${id}-out`).textContent = fr(get(id)); });
    const par = { rho0: get("ps-a"), rho1: get("ps-b"), mbAfter: get("ps-o") / 100, spread: get("ps-f") / 100 };
    const s = parityShift(par), h = parityPaths({ ...par, seed });
    el.querySelector("#ps-path").innerHTML = curveSvg({
      series: [{ pts: h.mix.map((v, i) => [i / 12, v]), color: "var(--chart-2)", width: 1.8, dash: true }, { pts: h.rp.map((v, i) => [i / 12, v]), color: "var(--chart-1)" }],
      marker: 5, xFmt: v => fr(v), xLabel: "années (trait vertical : la corrélation bascule)", yLabel: "valeur (départ : 100)",
      title: "Portefeuille risk parity avec levier et portefeuille 60/40, avant et après la bascule de la corrélation"
    });
    const W = 640, H = 190, L = 150, R = 60, top = Math.max(...s.rp, ...s.mix), w = v => (v / top) * (W - L - R);
    const rows = [["60/40, avant", s.mix[0], 2], ["risk parity, avant", s.rp[0], 1], ["60/40, après", s.mix[1], 2], ["risk parity, après", s.rp[1], 1]];
    el.querySelector("#ps-vol").innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="qt-lab-svg" role="img" aria-label="Volatilité des deux portefeuilles avant et après la bascule">
        ${rows.map(([name, v, c], i) => { const y = 8 + i * 36 + (i > 1 ? 8 : 0); return `<text x="${L - 10}" y="${y + 18}" text-anchor="end" class="qt-axis">${name}</text><rect x="${L}" y="${y}" width="${w(v).toFixed(1)}" height="26" fill="var(--chart-${c})" /><text x="${(L + w(v) + 6).toFixed(1)}" y="${y + 18}" class="qt-axis">${fr(100 * v)} %</text>`; }).join("")}
        <text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle" class="qt-axis">volatilité annuelle</text>
      </svg>`;
    const mu = (ws, wb, mb, lev) => 100 * (ws * RPS.ms + wb * mb - Math.max(lev - 1, 0) * par.spread);
    el.querySelector("#ps-out").innerHTML = `
      <div>Risk parity : <strong>${fr(100 * s.ws, 0)} %</strong> d'actions et <strong>${fr(100 * s.wb, 0)} %</strong> d'obligations, levier <strong>${fr(s.lev, 2)}</strong>.</div>
      <div>Volatilité : risk parity ${s.rp[1] >= s.rp[0] ? "+" : ""}${fr(100 * (s.rp[1] / s.rp[0] - 1), 0)} %, 60/40 ${s.mix[1] >= s.mix[0] ? "+" : ""}${fr(100 * (s.mix[1] / s.mix[0] - 1), 0)} %.</div>
      <div>Excès de rendement moyen après : risk parity <strong>${fr(mu(s.ws, s.wb, par.mbAfter, s.lev))} %</strong>, 60/40 <strong>${fr(mu(0.6, 0.4, par.mbAfter, 1))} %</strong> par an.</div>
      <div>Pour revenir à la volatilité d'avant, la risk parity devrait ${s.rp[1] >= s.rp[0] ? "vendre" : "acheter l'équivalent de"} <strong>${fr(100 * Math.abs(1 - s.rp[0] / s.rp[1]), 0)} %</strong> de ses positions.</div>`;
  }
  ["ps-a", "ps-b", "ps-o", "ps-f"].forEach(id => el.querySelector(`#${id}`).addEventListener("input", update));
  el.querySelector("#ps-new").addEventListener("click", () => { seed += 1; update(); });
  update();
}

const LABS = { "ols-hetero": labHetero, "ols-ovb": labOvb, "taylor-bond": labTaylorBond, "random-walk": labRandomWalk, "fat-tails": labFatTails, "clt": labClt, "ar1-acf": labAr1Acf, "garch-vol": labGarchVol, "markowitz-frontier": labMarkowitzFrontier, "bl-views": labBlViews, "yield-curve": labYieldCurve, "vasicek-curve": labVasicekCurve, "bs-payoff-price": labBsPayoffPrice, "bs-gamma": labBsGamma, "mc-convergence": labMcConvergence, "fd-stability": labFdStability, "var-es-tails": labVarEsTails, "kupiec-backtest": labKupiecBacktest, "dcf-sensitivity": labDcfSensitivity, "lbo-returns": labLboReturns, "turnover-decay": labTurnoverDecay, "kelly-growth": labKellyGrowth, "ridge-penalty": labRidgePenalty, "leak-cv": labLeakCv, "spec-search": labSpecSearch, "publication-funnel": labPublicationFunnel, "memory-layout": labMemoryLayout, "float-sum": labFloatSum, "asof-join": labAsofJoin, "git-graph": labGitGraph, "order-book": labOrderBook, "exec-frontier": labExecFrontier, "quad-variation": labQuadVariation, "girsanov-tilt": labGirsanovTilt, "tranche-loss": labTrancheLoss, "autocall-paths": labAutocallPaths, "fx-carry": labFxCarry, "futures-curve": labFuturesCurve, "next-token": labNextToken, "memory-cutoff": labMemoryCutoff, "fund-fees": labFundFees, "parity-shift": labParityShift };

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
