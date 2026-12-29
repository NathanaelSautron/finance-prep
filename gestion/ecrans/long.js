/* finance-prep · gestion/ecrans/long.js
   Lance un calcul long hors de l'écran. Si le navigateur refuse le Web Worker, le calcul se fait dans la page. */

import { TASKS } from "../moteur/taches.js";

let worker = null, next = 0;
const waiting = new Map(), done = new Map();
const local = job => { try { job.resolve(TASKS[job.name](job.input)); } catch (e) { job.reject(e); } };
function fall() { worker = null; const jobs = [...waiting.values()]; waiting.clear(); jobs.forEach(local); }
function start() {
  try {
    worker = new Worker(new URL("../moteur/ouvrier.js", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }) => { waiting.get(data.id)?.resolve(data.output); waiting.delete(data.id); };
    worker.onerror = e => { e.preventDefault?.(); fall(); };
  } catch (_) { worker = null; }
}
start();

/** Promesse du résultat ; un calcul déjà demandé avec les mêmes données n'est pas refait. */
export function run(name, input) {
  const key = `${name}|${JSON.stringify(input, (_, v) => (ArrayBuffer.isView(v) ? Array.from(v) : v))}`;
  if (done.has(key)) return done.get(key);
  const p = new Promise((resolve, reject) => {
    const job = { name, input, resolve, reject };
    if (!worker) { setTimeout(() => local(job)); return; }
    waiting.set(++next, job);
    worker.postMessage({ id: next, name, input });
  });
  done.set(key, p);
  if (done.size > 12) done.delete(done.keys().next().value);
  return p;
}
