/* ============================================================
   finance-prep · quant/hero.js
   En-tête du programme : un éventail de trajectoires simulées
   (mouvement brownien géométrique) et la loi du prix à un an.
   ============================================================ */

import { mulberry32, normalSampler } from "../shared/js/lab-engine.js";

const S0 = 100, MU = 0.05, STEPS = 52, PATHS = 36, Z95 = 1.6448536;
const W = 520, H = 236, X1 = 408, LO = 30, HI = 220;
const y = s => H - 8 - ((Math.max(LO, Math.min(HI, s)) - LO) / (HI - LO)) * (H - 16);
const r1 = v => Math.round(v * 10) / 10;
/** Quantile du prix à la date t : loi lognormale exacte. */
const quantile = (t, sigma, z) => S0 * Math.exp((MU - sigma * sigma / 2) * t + sigma * Math.sqrt(t) * z);

function fanSvg(sigma, seed) {
  const z = normalSampler(mulberry32(seed));
  const dt = 1 / STEPS;
  const pts = Array.from({ length: PATHS }, () => {
    let s = S0;
    const p = [`0,${r1(y(s))}`];
    for (let i = 1; i <= STEPS; i++) {
      s *= Math.exp((MU - sigma * sigma / 2) * dt + sigma * Math.sqrt(dt) * z());
      p.push(`${r1((X1 * i) / STEPS)},${r1(y(s))}`);
    }
    return p.join(" ");
  });
  const band = q => Array.from({ length: STEPS + 1 }, (_, i) => `${r1((X1 * i) / STEPS)},${r1(y(quantile(i / STEPS, sigma, q)))}`).join(" ");
  // Densité lognormale à un an, tracée à la verticale sur le bord droit.
  const m = Math.log(S0) + MU - sigma * sigma / 2;
  const dens = s => Math.exp(-((Math.log(s) - m) ** 2) / (2 * sigma * sigma)) / (s * sigma);
  const grid = Array.from({ length: 111 }, (_, i) => LO + ((HI - LO) * i) / 110);
  const scale = 78 / Math.max(...grid.map(dens));
  const shape = grid.map(s => `${r1(X1 + 8 + scale * dens(s))},${r1(y(s))}`).join(" ");
  const [lo, hi] = [quantile(1, sigma, -Z95), quantile(1, sigma, Z95)];
  return {
    lo, hi,
    svg: `<svg viewBox="0 0 ${W} ${H}" class="qt-fan-svg" role="img" aria-label="${PATHS} trajectoires de prix simulées sur un an, au départ de 100, et loi du prix final">
      <line class="qf-base" x1="0" x2="${X1}" y1="${r1(y(S0))}" y2="${r1(y(S0))}"/>
      ${pts.map((p, i) => `<polyline class="${i ? "qf-path" : "qf-lead"}" pathLength="1" points="${p}"/>`).reverse().join("")}
      <polyline class="qf-band" points="${band(-Z95)}"/><polyline class="qf-band" points="${band(Z95)}"/>
      <polygon class="qf-dens" points="${X1 + 8},${r1(y(LO))} ${shape} ${X1 + 8},${r1(y(HI))}"/>
      <text class="qf-txt" x="${W - 2}" y="${r1(y(hi) - 5)}" text-anchor="end">${Math.round(hi)}</text>
      <text class="qf-txt" x="${W - 2}" y="${r1(y(lo) + 14)}" text-anchor="end">${Math.round(lo)}</text>
    </svg>`
  };
}

let sigma = 25;
let seed = 7;

export function mountFan(el) {
  el.innerHTML = `
    <div class="qt-fan-plot"></div>
    <div class="qt-fan-ctl">
      <label class="qt-fan-label" for="qt-sigma">Volatilité σ <output for="qt-sigma" class="tabular-nums"></output></label>
      <input id="qt-sigma" type="range" min="5" max="45" step="1" value="${sigma}" />
      <button type="button" class="fp-btn fp-btn-sm">Nouveau tirage</button>
    </div>
    <p class="qt-fan-note" aria-live="polite"></p>`;
  const plot = el.querySelector(".qt-fan-plot");
  const draw = animate => {
    const { svg, lo, hi } = fanSvg(sigma / 100, seed);
    plot.innerHTML = svg;
    plot.classList.toggle("is-drawing", animate);
    el.querySelector("output").textContent = `${sigma} %`;
    el.querySelector(".qt-fan-note").textContent = `Un prix part de 100. Dans un an, il a 90 % de chances d'être entre ${Math.round(lo)} et ${Math.round(hi)}. Données simulées, rendement moyen de 5 %.`;
  };
  el.querySelector("input").addEventListener("input", e => { sigma = Number(e.target.value); draw(false); });
  el.querySelector("button").addEventListener("click", () => { seed += 1; draw(true); });
  draw(true);
}
