/* ============================================================
   finance-prep · shared/js/runtimes.js
   Langages exécutés dans le navigateur : Python et SQL (Pyodide, qui
   contient SQLite), R (webR), C et C++ (Clang compilé en WebAssembly). Chaque outil n'est
   téléchargé qu'au premier clic sur « Exécuter ». Aucun serveur,
   aucune donnée envoyée.
   Chaque `run(code, tests, packages, onStatus, ex)` renvoie
   { ok, out, phase?, error?, images?, table? } : phase "code" ou "tests".
   ============================================================ */

import { withTests } from "./clang-build.js";
import { runRExercise } from "./r-run.js";
import { pythonProgram } from "./py-harness.js";

export const PYODIDE_VERSION = "314.0.8";
export const WEBR_VERSION = "0.6.1";
export const CLANG_VERSION = "22.0.0-git20695-13";
const PYODIDE_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
const WEBR_BASE = `https://cdn.jsdelivr.net/npm/webr@${WEBR_VERSION}/dist/`;
const CLANG_URL = `https://cdn.jsdelivr.net/npm/@yowasp/clang@${CLANG_VERSION}/gen/bundle.js`;
const TIME_LIMIT = 15000; // ms : au-delà, un programme R, C ou C++ est arrêté

const lastLines = (err, n) => String((err && err.message) || err).split("\n").slice(-n).join("\n");

function withLimit(promise, onTimeout) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => {
      onTimeout();
      reject(Object.assign(new Error(`Programme arrêté après ${TIME_LIMIT / 1000} secondes : cherche une boucle sans fin.`), { stopped: true }));
    }, TIME_LIMIT);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

/* ---------- Python ---------- */
let pyodidePromise = null;
function loadPyodideOnce(onStatus) {
  if (!pyodidePromise) {
    onStatus("Téléchargement de Python (Pyodide) : première exécution seulement…");
    pyodidePromise = import(`${PYODIDE_BASE}pyodide.mjs`)
      .then(mod => mod.loadPyodide({ indexURL: PYODIDE_BASE }))
      .catch(err => { pyodidePromise = null; throw err; });
  }
  return pyodidePromise;
}

async function runPython(source, sourceTests, packages, onStatus, ex = {}) {
  const { setup, code, tests } = pythonProgram(ex, source, sourceTests);
  const sql = ex.language === "sql";
  const py = await loadPyodideOnce(onStatus);
  if (packages && packages.length) {
    onStatus(`Chargement des paquets : ${packages.join(", ")}…`);
    await py.loadPackage(packages);
  }
  let out = "";
  py.setStdout({ batched: s => { out += s + "\n"; } });
  py.setStderr({ batched: s => { out += s + "\n"; } });
  onStatus("Exécution…");
  // Espace de noms neuf à chaque exécution : pas d'état caché entre deux essais.
  const ns = py.globals.get("dict")();
  let table;
  try {
    if (setup) await py.runPythonAsync(setup, { globals: ns });
    await py.runPythonAsync(code, { globals: ns });
    if (sql) table = JSON.parse(ns.get("_table_json"));
  } catch (err) {
    ns.destroy();
    return { out, ok: false, error: sql ? lastLines(String(err.message).trim(), 1).replace("RuntimeError: ", "") : lastLines(err, 4), phase: "code" };
  }
  try {
    await py.runPythonAsync(tests, { globals: ns });
    return { out, table, ok: true };
  } catch (err) {
    return { out, table, ok: false, error: lastLines(err, 3), phase: "tests" };
  } finally {
    ns.destroy();
  }
}

/* ---------- R ---------- */
let webrPromise = null;
function loadWebrOnce(onStatus) {
  if (!webrPromise) {
    onStatus("Téléchargement de R (webR) : première exécution seulement…");
    webrPromise = import(`${WEBR_BASE}webr.js`)
      .then(async ({ WebR, ChannelType }) => {
        const webR = new WebR({ baseUrl: WEBR_BASE, channelType: ChannelType.PostMessage });
        await webR.init();
        return webR;
      })
      .catch(err => { webrPromise = null; throw err; });
  }
  return webrPromise;
}

async function runR(code, tests, packages, onStatus) {
  const webR = await loadWebrOnce(onStatus);
  onStatus("Exécution…");
  // Sans isolation du site, webR ne sait pas interrompre un calcul : on ferme la session, la suivante sera neuve.
  const stop = () => { webrPromise = null; webR.close(); };
  try {
    return await runRExercise(webR, code, tests, { guard: p => withLimit(p, stop) });
  } catch (err) {
    if (err.stopped) return { ok: false, out: "", phase: "code", error: err.message };
    throw err;
  }
}

/* ---------- C et C++ ---------- */
const WORKER_URL = new URL("./clang-worker.js", import.meta.url);
let messageId = 0;
function ask(worker, message, onProgress) {
  const id = ++messageId;
  return new Promise((resolve, reject) => {
    const done = () => { worker.removeEventListener("message", onMessage); worker.removeEventListener("error", onError); };
    const onError = e => { done(); reject(new Error(e.message || "le worker n'a pas démarré")); };
    const onMessage = ({ data }) => {
      if (data.id !== id) return;
      if (data.progress !== undefined) { if (onProgress) onProgress(data.progress); return; }
      done();
      if (data.error) reject(new Error(data.error)); else resolve(data.result);
    };
    worker.addEventListener("message", onMessage);
    worker.addEventListener("error", onError);
    worker.postMessage({ id, ...message });
  });
}

let compiler = null; // worker gardé en vie : le compilateur n'est chargé qu'une fois
async function compile(lang, source, onStatus, headers) {
  if (!compiler) {
    onStatus("Téléchargement du compilateur Clang : première exécution seulement…");
    compiler = new Worker(WORKER_URL, { type: "module" });
  }
  try {
    return await ask(compiler, { action: "build", url: CLANG_URL, lang, source, headers }, p => {
      onStatus(p < 1 ? `Téléchargement du compilateur Clang : ${Math.round(100 * p)} %` : "Compilation…");
    });
  } catch (err) {
    compiler.terminate();
    compiler = null;
    throw err;
  }
}

async function execute(wasm) {
  const worker = new Worker(WORKER_URL, { type: "module" });
  try { return await withLimit(ask(worker, { action: "run", wasm }), () => {}); }
  catch (err) {
    if (err.stopped) return { code: 1, out: "", trap: err.message };
    throw err;
  } finally { worker.terminate(); }
}

const crash = r => r.trap || `Le programme s'est terminé avec le code ${r.code}.`;

const runClangLanguage = lang => async (code, tests, packages, onStatus, ex = {}) => {
  const main = await compile(lang, code, onStatus, ex.sources);
  if (!main.wasm) return { ok: false, out: main.log, phase: "code", error: "La compilation a échoué." };
  onStatus("Exécution…");
  const run = await execute(main.wasm);
  const out = main.log + run.out;
  if (run.code !== 0) return { ok: false, out, phase: "code", error: crash(run) };
  onStatus("Tests…");
  const test = await compile(lang, withTests(lang, code, tests), onStatus, ex.sources);
  if (!test.wasm) return { ok: false, out, phase: "tests", error: `Les tests ne compilent pas avec ton code : garde les noms et les types demandés.\n${test.log}` };
  const res = await execute(test.wasm);
  return res.code === 0 ? { ok: true, out } : { ok: false, out, phase: "tests", error: `${res.out}${crash(res)}` };
};

/* ---------- Table des langages ---------- */
export const LANGUAGES = {
  python: { label: "Python", tool: "Pyodide", size: "une dizaine de Mo, plus les paquets", run: runPython },
  sql: { label: "SQL", tool: "Pyodide", size: "une dizaine de Mo, plus les paquets", run: runPython },
  r: { label: "R", tool: "webR", size: "une vingtaine de Mo", run: runR },
  c: { label: "C", tool: "Clang", size: "une vingtaine de Mo, et environ 100 Mo en mémoire", run: runClangLanguage("c") },
  cpp: { label: "C++", tool: "Clang", size: "une vingtaine de Mo, et environ 100 Mo en mémoire", run: runClangLanguage("cpp") }
};
