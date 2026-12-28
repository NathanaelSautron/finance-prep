/* ============================================================
   finance-prep · quant/glyphs.js
   Une figure miniature par module : la forme que le module apprend
   à lire. Schémas décoratifs, sans données réelles.
   Classes : g-l trait, g-s trait signal, g-a aplat, g-as aplat signal,
   g-d trait secondaire (couleurs dans theme-quant.css).
   ============================================================ */

const W = 160, H = 48;
const f = v => Math.round(v * 10) / 10;
const line = (pts, cls) => `<polyline class="${cls}" points="${pts.map(([x, y]) => `${f(x)},${f(y)}`).join(" ")}"/>`;
const area = (pts, cls, base = 44) => `<polygon class="${cls}" points="${f(pts[0][0])},${base} ${pts.map(([x, y]) => `${f(x)},${f(y)}`).join(" ")} ${f(pts[pts.length - 1][0])},${base}"/>`;
const rect = (x, y, w, h, cls) => `<rect class="${cls}" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"/>`;
const dot = (x, y, cls = "g-a", r = 1.8) => `<circle class="${cls}" cx="${f(x)}" cy="${f(y)}" r="${r}"/>`;
/** Échantillonne une fonction x -> y sur [a, b]. */
const curve = (fn, a = 4, b = 156, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return [x, fn(x)]; });
const bell = (mid, sd, h) => x => 44 - h * Math.exp(-((x - mid) ** 2) / (2 * sd * sd));

/** Bruit reproductible, assez pour un dessin. */
function noise(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s / 2147483647) * 2 - 1; };
}
function walk(seed, step, { start = 24, drift = 0, n = 38, x0 = 4, x1 = 156, vol = () => 1 } = {}) {
  const r = noise(seed);
  let y = start;
  return Array.from({ length: n + 1 }, (_, i) => {
    if (i) y = Math.max(4, Math.min(44, y + drift + step * vol(i / n) * (r() + r())));
    return [x0 + ((x1 - x0) * i) / n, y];
  });
}

const GLYPHS = {
  "m00-programmation": () => [[4, 46], [16, 70], [28, 38], [28, 58], [16, 30]].map(([x, w], i) => rect(x, 6 + i * 8, w, 3, i === 2 ? "g-as" : "g-a")).join("") + rect(50, 37, 5, 6, "g-as"),
  "m01-outils": () => [[66, 20], [46, 14], [27, 8.5], [11, 3.5]].map(([a, b]) => `<ellipse class="g-l" cx="92" cy="24" rx="${a}" ry="${b}"/>`).join("") + line([[34, 15], [52, 30], [70, 20], [82, 26], [92, 24]], "g-s") + dot(92, 24, "g-as", 2.6),
  "m02-probas": () => area(curve(bell(80, 24, 29)), "g-a") + line(curve(bell(80, 24, 29)), "g-l") + line(curve(x => 44 - 37 / (1 + ((x - 80) / 17) ** 2) ** 1.2), "g-s"),
  "m03-econometrie": () => { const r = noise(77); return Array.from({ length: 30 }, (_, i) => { const x = 8 + i * 5; return dot(x, 38 - x * 0.18 + 8 * (r() + r()) * 0.8); }).join("") + line([[4, 38], [156, 10]], "g-s"); },
  "m04-series": () => { const r = noise(4242); return line(Array.from({ length: 77 }, (_, i) => { const t = i / 76; const v = t > 0.42 && t < 0.66 ? 1 : 0.3; return [4 + 152 * t, 24 + 17 * v * r()]; }), "g-l") + line([[4, 17], [66, 17], [72, 6], [102, 6], [110, 17], [156, 17]], "g-s"); },
  // Frontière s² = 56² + (4,2 (r − 14))² ; la droite part du taux sans risque (r = 4) et la touche en r = 31,8.
  "m05-portefeuille": () => { const at = (s, r) => [8 + s, 44 - r]; const s = r => Math.sqrt(3136 + 17.64 * (r - 14) ** 2); return line(Array.from({ length: 40 }, (_, i) => at(s(i + 1), i + 1)), "g-l") + line([at(0, 4), at(126, 4 + 126 * 27.8 / 93.4)], "g-s") + dot(...at(93.4, 31.8), "g-as", 3) + [[88, 18], [104, 12], [112, 23], [98, 6], [128, 15]].map(p => dot(...at(...p))).join(""); },
  "m06-taux": () => { const y = x => 40 - 30 * (1 - Math.exp(-(x - 4) / 42)); return line(curve(y), "g-l") + [10, 24, 46, 78, 112, 150].map(x => dot(x, y(x), "g-as", 2.4)).join("") + line(curve(x => 16 + 14 * (1 - Math.exp(-(x - 4) / 50))), "g-d"); },
  "m07-derives": () => line([[4, 40], [84, 40], [156, 6]], "g-l") + line(curve(x => 40 - 0.472 * 16 * Math.log(1 + Math.exp((x - 84) / 16))), "g-s") + line([[84, 44], [84, 6]], "g-d"),
  "m08-numerique": () => { let s = ""; for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) s += dot(14 + i * 12, 6 + j * 12); return line([[74, 6], [86, 18], [74, 18], [74, 30], [74, 18]], "g-s") + line([[86, 18], [74, 6]], "g-s") + s + [[74, 6], [74, 18], [74, 30], [86, 18]].map(([x, y]) => dot(x, y, "g-as", 2.8)).join(""); },
  "m09-risques": () => { const b = bell(92, 26, 37); return area(curve(b, 4, 52), "g-as") + line(curve(b), "g-l") + line([[52, 44], [52, 8]], "g-s"); },
  "m10-modelisation": () => [[8, 10, 34], [32, 10, 12], [56, 22, 9], [80, 31, 5], [104, 24, 12]].map(([x, y, h]) => rect(x, y, 18, h, "g-a")).join("") + rect(128, 24, 18, 20, "g-as") + line([[4, 44], [156, 44]], "g-d"),
  "m11-strategies": () => { const p = walk(90210, 3, { start: 40, drift: -0.85 }); let m = 99; const top = p.map(([x, y]) => [x, (m = Math.min(m, y))]); return `<polygon class="g-a" points="${[...top, ...p.slice().reverse()].map(([x, y]) => `${f(x)},${f(y)}`).join(" ")}"/>` + line(top, "g-d") + line(p, "g-s"); },
  "m12-ml": () => line(curve(x => 8 + 34 * (1 - Math.exp(-(x - 4) / 45))), "g-l") + line(curve(x => 5 + 26 * (1 - Math.exp(-(x - 4) / 28)) - (x > 70 ? 15 * ((x - 70) / 86) ** 2 : 0)), "g-s") + line([[78, 4], [78, 44]], "g-d"),
  "m13-recherche": () => [0, 1, 2, 3].map(i => rect(4 + i * 22, 5 + i * 10.5, 58, 6, "g-a") + rect(65 + i * 22, 5 + i * 10.5, 22, 6, "g-as")).join(""),
  "m14-donnees": () => { let s = ""; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) s += rect(4 + i * 31, 5 + j * 10.5, 28, 7.5, j === 2 ? "g-as" : j === 0 ? "g-l" : "g-a"); return s; },
  "m15-microstructure": () => [16, 22, 30, 41, 27, 14].map((h, i) => rect(6 + i * 11.5, 44 - h, 8.5, h, "g-a")).join("") + [11, 24, 37, 33, 25, 18].map((h, i) => rect(88 + i * 11.5, 44 - h, 8.5, h, "g-as")).join("") + line([[80, 4], [80, 44]], "g-d"),
  "m16-calcul-stochastique": () => [11, 222, 3333, 5150, 616].map(s => line(walk(s, 2.6), "g-d")).join("") + line(walk(31337, 2.8), "g-s"),
  "m17-credit": () => rect(4, 4, 152, 20, "g-l") + rect(4, 26, 152, 9, "g-a") + rect(4, 37, 152, 7, "g-as"),
  "m18-macro-change": () => line([[4, 38], [34, 38], [34, 30], [62, 30], [62, 20], [92, 20], [92, 11], [124, 11], [124, 18], [156, 18]], "g-l") + line(walk(8080, 2.2, { start: 12, drift: 0.55 }), "g-s"),
  "m19-nlp-llm": () => [[4, 6, 26], [34, 6, 44], [82, 6, 18], [104, 6, 40], [4, 20, 38], [46, 20, 30], [80, 20, 52], [4, 34, 20], [28, 34, 46]].map(([x, y, w]) => rect(x, y, w, 8, "g-a")).join("") + rect(78, 34, 34, 8, "g-as"),
  "m20-gestion-alternative": () => line([[4, 24], [156, 24]], "g-d") + line(curve(x => { const t = (x - 4) / 152; return 24 + 62 * t * (1 - t) ** 3 * 2.4 - 20 * t ** 2.2; }), "g-s") + [[16, 9], [30, 12], [44, 9], [58, 5]].map(([x, h]) => rect(x, 24, 8, h, "g-a")).join("") + [[86, 5], [102, 9], [118, 13], [134, 16]].map(([x, h]) => rect(x, 24 - h, 8, h, "g-a")).join("")
};

/** SVG décoratif du module, ou chaîne vide si le module n'a pas encore sa figure. */
export function moduleGlyph(id) {
  const draw = GLYPHS[id];
  return draw ? `<svg class="qt-glyph" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">${draw()}</svg>` : "";
}
