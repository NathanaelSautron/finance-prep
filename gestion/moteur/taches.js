/* finance-prep · gestion/moteur/taches.js
   Calculs longs, exécutés dans un Web Worker (voir ouvrier.js). Entrées et sorties : nombres et tableaux seulement. */

import { monteCarlo } from "./risque.js";
import { mulberry32, normalSampler } from "../../shared/js/lab-engine.js";
import { frontier, maxSharpe, sensitivity } from "./construction.js";

export const TASKS = {
  monteCarlo: ({ series, horizon, seed }) => monteCarlo(series, horizon, seed),
  /** Frontière, puis Sharpe maximal. */
  frontiere: ({ S, mu, c }) => { const path = frontier(S, mu, c); return { path, best: maxSharpe(S, mu, c, path) }; },
  /** Vingt jeux de rendements attendus, chacun décalé d'une erreur normale d'écart-type `noise`. */
  sensibilite: ({ S, mu, c, noise, seed }) => { const g = normalSampler(mulberry32(seed)); return sensitivity(S, mu, c, Array.from({ length: 20 }, () => mu.map(() => noise * g()))); }
};
