#!/usr/bin/env node
// finance-prep · npm run check
// Vérifications : schéma JSON, identifiants uniques, liens formules ↔ QCM,
// compilation KaTeX stricte, synthèses CFA et FRM, fichiers PDF/EPUB, exécution des exercices (Python, SQL, R, C, C++),
// moteur du simulateur de gestion, questions d'entretien, chargement réel des pages dans Chromium.
// Options : --page <dossier/> (charge une seule page), --no-browser, --no-python, --file <chemin> (valide un seul module quant).

import { readFile, readdir, writeFile, mkdtemp, rm } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { sourceHash } from "./traduction.mjs";
import { build, withTests } from "../shared/js/clang-build.js";
import { buildReports, runProjectProgram } from "./projet-cpp.mjs";
import { runWasm } from "../shared/js/wasi.js";
import { runRExercise } from "../shared/js/r-run.js";
import { pythonProgram } from "../shared/js/py-harness.js";
import { displayOrder } from "../shared/js/utils.js";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = {
  browser: !args.includes("--no-browser"),
  python: !args.includes("--no-python"),
  page: args.includes("--page") ? args[args.indexOf("--page") + 1] : null,
  file: args.includes("--file") ? path.resolve(args[args.indexOf("--file") + 1]) : null
};

const errors = [];
const warnings = [];
const fail = (where, msg) => errors.push(`${where} : ${msg}`);
const warn = (where, msg) => warnings.push(`${where} : ${msg}`);
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
const readJson = async p => JSON.parse(await readFile(p, "utf8"));
const section = t => console.log(`\n— ${t}`);

const config = await readJson(path.join(ROOT, "scripts/check.config.json"));

/* ---------- 1. Schéma ---------- */
async function loadQuantModules() {
  const programmePath = path.join(ROOT, "quant/data/programme.json");
  const programme = await readJson(programmePath);
  const files = opt.file ? [opt.file] : programme.modules.filter(m => m.file).map(m => path.join(ROOT, "quant/data", m.file));
  const mods = [];
  for (const f of files) {
    try { mods.push({ file: f, data: await readJson(f) }); }
    catch (e) { fail(rel(f), `JSON illisible (${e.message})`); }
  }
  return { programme, mods };
}

function checkSchema(programme, mods) {
  section("Schéma JSON des modules quant");
  const Ajv = require("ajv");
  const ajv = new Ajv({ allErrors: true, strict: false });
  const schema = JSON.parse(require("node:fs").readFileSync(path.join(ROOT, "schemas/quant-module.schema.json"), "utf8"));
  const validate = ajv.compile(schema);
  for (const { file, data } of mods) {
    if (!validate(data)) validate.errors.forEach(e => fail(rel(file), `schéma ${e.instancePath || "/"} ${e.message}`));
  }
  const ids = new Set(programme.modules.map(m => m.id));
  programme.modules.forEach(m => {
    (m.prerequisites || []).forEach(p => { if (!ids.has(p)) fail("programme.json", `prérequis inconnu ${p} pour ${m.id}`); });
    if (m.file && !existsSync(path.join(ROOT, "quant/data", m.file))) fail("programme.json", `fichier absent ${m.file}`);
  });
  programme.tracks.forEach(t => t.order.forEach(n => { if (!programme.modules.some(m => m.number === n)) fail("programme.json", `parcours ${t.id} : module ${n} inconnu`); }));
  checkDisplayOrder(programme);
  console.log(`  ${mods.length} module(s) contrôlé(s)`);
}

/** Ordre d'affichage : numéros connus et uniques, niveaux croissants, prérequis avant le module. */
function checkDisplayOrder(programme) {
  const order = programme.order || [];
  if (new Set(order).size !== order.length) fail("programme.json", "order : module en double");
  order.forEach(n => { if (!programme.modules.some(m => m.number === n)) fail("programme.json", `order : module ${n} inconnu`); });
  const shown = displayOrder(programme.modules, order).map(x => x.m);
  const levels = ["Socle", "Intermédiaire", "Avancé"];
  shown.forEach((m, i) => {
    if (i && levels.indexOf(m.level) < levels.indexOf(shown[i - 1].level)) fail("programme.json", `order : M${m.number} (${m.level}) après M${shown[i - 1].number} (${shown[i - 1].level})`);
    (m.prerequisites || []).forEach(p => {
      if (shown.findIndex(x => x.id === p) > i) fail("programme.json", `order : M${m.number} avant son prérequis ${p}`);
    });
  });
}

/* ---------- 1 bis. Projets de synthèse ---------- */
// Un projet est rendu sous la forme d'un module (étapes, python, entretien) pour suivre les mêmes contrôles KaTeX et de code.
async function loadProjects(programme, mods) {
  section("Projets de synthèse");
  const Ajv = require("ajv");
  const ajv = new Ajv({ allErrors: true, strict: false });
  ajv.addSchema(await readJson(path.join(ROOT, "schemas/quant-module.schema.json")));
  const validate = ajv.compile(await readJson(path.join(ROOT, "schemas/quant-project.schema.json")));
  const modIds = new Set(programme.modules.map(m => m.id));
  // La progression (stepChecks, pyDone) est commune aux modules et aux projets : un identifiant ne sert qu'une fois.
  const used = new Set(mods.flatMap(({ data: m }) => [...(m.steps || []), ...(m.python || [])].map(x => x.id)));
  const out = [];
  for (const entry of programme.projects.filter(p => p.file)) {
    const file = path.join(ROOT, "quant/data", entry.file);
    const w = rel(file);
    let p;
    try { p = await readJson(file); } catch (e) { fail(w, `JSON illisible (${e.message})`); continue; }
    if (!validate(p)) { validate.errors.forEach(e => fail(w, `schéma ${e.instancePath || "/"} ${e.message}`)); continue; }
    for (const k of ["id", "number", "name", "track", "summary"]) if (entry[k] !== p[k]) fail(w, `${k} différent de programme.json`);
    const dir = path.join(ROOT, "quant", p.folder);
    const missing = p.files.filter(f => !existsSync(path.join(dir, f)));
    if (missing.length) { fail(w, `fichiers absents : ${missing.join(", ")}`); continue; }
    const forgotten = (await readdir(dir)).filter(f => /\.(py|hpp|cpp)$/.test(f) && !p.files.includes(f));
    if (forgotten.length) fail(w, `fichiers de code hors de la liste « files » : ${forgotten.join(", ")}`);
    const texts = Object.fromEntries(p.files.filter(f => /\.(py|hpp)$/.test(f)).map(f => [f, readFileSync(path.join(dir, f), "utf8").replace(/\r\n/g, "\n")]));
    for (const id of [...p.modules, ...p.steps.flatMap(s => s.modules)]) if (!modIds.has(id)) fail(w, `module inconnu ${id}`);
    for (const s of p.steps) {
      for (const id of [s.id, s.exercise.id]) { if (used.has(id)) fail(w, `identifiant déjà utilisé « ${id} »`); used.add(id); }
      checkOptions(`${w} étape ${s.id}`, s.check);
      // Le corrigé affiché doit être le code du projet, à la lettre.
      const cpp = s.exercise.language === "cpp";
      const functions = s.exercise.solution.split("\n\n\n").map(b => b.trim()).filter(b => (cpp ? !/^(#include|int main)/.test(b) : b.startsWith("def ")));
      if (!functions.length) fail(`${w} ${s.exercise.id}`, "aucune fonction dans le corrigé");
      functions.forEach(b => { if (!(texts[s.exercise.module] || "").includes(b)) fail(`${w} ${s.exercise.id}`, `${b.split("(")[0]} diffère de ${s.exercise.module}`); });
    }
    out.push({ file, dir, data: { ...p, python: p.steps.map(s => ({ ...s.exercise, sources: texts })) } });
    console.log(`  ✓ ${p.id}`);
  }
  return out;
}

const isCpp = p => p.data.files.includes("rapport.cpp");

/** Projet C++ : tests.cpp doit réussir, et rapport.cpp redonner les fichiers publiés. */
async function checkCppProject(dir) {
  const tests = await runProjectProgram(dir, "tests.cpp");
  const last = tests.out.trim().split("\n");
  if (tests.ok) console.log(`  ✓ tests : ${last.at(-1)}`);
  else fail(rel(dir), `tests : ${last.slice(-8).join("\n")}`);
  try {
    const stale = Object.entries(await buildReports(dir)).filter(([f, text]) => readFileSync(path.join(dir, f), "utf8").replace(/\r\n/g, "\n") !== text).map(([f]) => f);
    if (stale.length) fail(rel(dir), `${stale.join(" et ")} ne correspond plus au code : node scripts/projet-cpp.mjs ${rel(dir)}`);
    else console.log("  ✓ résultats : fichiers publiés identiques");
  } catch (e) { fail(rel(dir), `résultats : ${e.message}`); }
}

/** Relance les tests du projet et compare tous ses résultats aux fichiers publiés. */
async function checkProjectCode(projects) {
  if (!projects.length) return;
  section("Projets : tests et résultats publiés");
  for (const { dir } of projects.filter(isCpp)) await checkCppProject(dir);
  const py = findPython();
  if (!py) return; // déjà signalé par pythonRunner
  const run = (dir, label, params) => new Promise(resolve => {
    const child = spawn(py[0], [...py[1], ...params], { cwd: dir, env: { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONDONTWRITEBYTECODE: "1" } });
    let out = "";
    child.stdout.on("data", d => { out += d; });
    child.stderr.on("data", d => { out += d; });
    child.on("error", e => { fail(rel(dir), e.message); resolve(); });
    child.on("close", code => {
      const last = out.trim().split("\n");
      if (code) fail(rel(dir), `${label} : ${last.slice(-8).join("\n")}`);
      else console.log(`  ✓ ${label} : ${last.at(-1)}`);
      resolve();
    });
  });
  for (const { dir } of projects.filter(p => !isCpp(p))) await Promise.all([
    run(dir, "tests", ["-m", "pytest", "-q", "-p", "no:cacheprovider"]),
    run(dir, "résultats", ["rapport.py", "--verifier"])
  ]);
}

/* ---------- 2. Identifiants et liens ---------- */
const checkOptions = (where, item) => {
  if (!Array.isArray(item.o)) return;
  if (item.a < 0 || item.a >= item.o.length) fail(where, `bonne réponse hors limites (a = ${item.a})`);
  if (!Array.isArray(item.oe) || item.oe.length !== item.o.length) { fail(where, "il faut une explication par proposition (oe)"); return; }
  item.oe.forEach((x, i) => {
    if (i === item.a && x) warn(where, "l'explication de la bonne réponse devrait être vide (elle est dans e)");
    if (i !== item.a && !String(x).trim()) fail(where, `mauvaise réponse n° ${i + 1} sans explication`);
  });
  if (new Set(item.o.map(s => s.trim())).size !== item.o.length) fail(where, "propositions en double");
};

function checkIdsAndLinks(programme, mods) {
  section("Identifiants uniques et liens formules ↔ QCM");
  const seen = new Map();
  const add = (id, where) => {
    if (seen.has(id)) fail(where, `identifiant dupliqué « ${id} » (déjà dans ${seen.get(id)})`);
    else seen.set(id, where);
  };
  for (const { file, data: m } of mods) {
    const w = rel(file);
    add(m.id, w);
    const progEntry = programme.modules.find(p => p.id === m.id);
    if (!progEntry) fail(w, `module absent de programme.json`);
    else if (progEntry.number !== m.number || progEntry.name !== m.name || progEntry.level !== m.level) fail(w, "numéro, nom ou niveau différent de programme.json");
    (m.steps || []).forEach(s => { add(`${m.id}/${s.id}`, w); checkOptions(`${w} étape ${s.id}`, s.check || {}); });
    (m.labs || []).forEach(l => add(`${m.id}/${l.id}`, w));
    (m.python || []).forEach(p => add(`${m.id}/${p.id}`, w));
    ["calculations", "formulas", "flashcards", "qcm"].forEach(k => (m[k] || []).forEach(x => add(x.id, w)));
    (m.qcm || []).forEach(q => checkOptions(`${w} ${q.id}`, q));
    const qIds = new Set((m.qcm || []).map(q => q.id));
    const linked = new Set();
    (m.formulas || []).forEach(f => (f.qcmIds || []).forEach(id => {
      if (!qIds.has(id)) fail(w, `formule ${f.id} → QCM inexistant ${id}`);
      linked.add(id);
    }));
    const orphans = [...qIds].filter(id => !linked.has(id));
    if (orphans.length) warn(w, `${orphans.length} QCM non rattaché(s) à une formule : ${orphans.join(", ")}`);
    const lab = require("node:fs").readFileSync(path.join(ROOT, "shared/js/lab-engine.js"), "utf8");
    (m.labs || []).forEach(l => { if (!lab.includes(`"${l.type}"`)) fail(w, `labo de type inconnu « ${l.type} »`); });
  }
  console.log(`  ${seen.size} identifiants`);
}

/* ---------- 3. KaTeX strict ---------- */
function* richStrings(m) {
  const S = (where, s) => ({ where, s });
  yield S("why.text", m.why && m.why.text);
  if (m.cfaLink) yield S("cfaLink.text", m.cfaLink.text);
  for (const st of m.steps || []) {
    for (const k of ["intuition", "example", "statement", "proof", "limits"]) yield S(`${st.id}.${k}`, st[k]);
    for (const h of st.assumptions || []) yield S(`${st.id}.assumptions`, h);
    if (st.check) { yield S(`${st.id}.check.q`, st.check.q); yield S(`${st.id}.check.e`, st.check.e); for (const o of [...st.check.o, ...st.check.oe]) yield S(`${st.id}.check`, o); }
  }
  for (const p of m.python || []) { yield S(`${p.id}.context`, p.context); yield S(`${p.id}.explain`, p.explain); for (const h of p.hints) yield S(`${p.id}.hints`, h); }
  for (const iq of m.interview || []) for (const x of [...iq.expected, ...iq.followups]) yield S("interview", x);
}

function checkKatex(mods) {
  section("Compilation KaTeX stricte");
  const katex = require("katex");
  let n = 0;
  const compile = (where, tex, display) => {
    n++;
    try { katex.renderToString(tex, { throwOnError: true, strict: "error", displayMode: display }); }
    catch (e) { fail(where, `KaTeX : ${e.message.split("\n")[0]} ⟶ ${tex.slice(0, 80)}`); }
  };
  for (const { file, data: m } of mods) {
    const w = rel(file);
    for (const f of m.formulas || []) {
      compile(`${w} ${f.id}.latex`, f.latex, true);
      (f.vars || []).forEach(v => compile(`${w} ${f.id}.vars`, v.sym, false));
      if (f.example && f.example.calcLatex) compile(`${w} ${f.id}.example`, f.example.calcLatex, false);
    }
    for (const c of m.calculations || []) (c.steps || []).forEach(s => s.latex && compile(`${w} ${c.id}`, s.latex, false));
    for (const { where, s: raw } of richStrings(m)) {
      if (!raw) continue;
      // Le code (blocs ``` et `…`) n'est pas du LaTeX : il peut contenir des $.
      const s = raw.replace(/^```[a-z+]*\n[\s\S]*?\n```$/gm, "").replace(/`[^`\n]+`/g, "");
      if (s.includes("```")) fail(`${w} ${where}`, "bloc de code non fermé (``` seul sur sa ligne)");
      const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
      let mm;
      while ((mm = re.exec(s)) !== null) compile(`${w} ${where}`, mm[1] ?? mm[2], mm[1] !== undefined);
      const stripped = s.replace(re, "");
      if (stripped.includes("$")) fail(`${w} ${where}`, "symbole $ non apparié");
    }
    // Les champs affichés en texte brut ne doivent pas contenir de LaTeX.
    const plain = [];
    (m.calculations || []).forEach(c => { plain.push([c.id, c.prompt], [c.id, c.answer], [c.id, c.trap]); c.steps.forEach(s => plain.push([c.id, s.detail])); });
    (m.formulas || []).forEach(f => { plain.push([f.id, f.example.given], [f.id, f.example.result], [f.id, f.pitfall]); f.vars.forEach(v => plain.push([f.id, v.desc])); });
    (m.qcm || []).forEach(q => [q.q, q.e, ...q.o, ...q.oe].forEach(x => plain.push([q.id, x])));
    (m.labs || []).forEach(l => [l.title, l.description, l.dataNote, l.takeaway].forEach(x => plain.push([l.id, x])));
    plain.forEach(([id, x]) => { if (x && /\$|\\[a-zA-Z]+/.test(x)) fail(`${w} ${id}`, `LaTeX dans un champ en texte brut : « ${String(x).slice(0, 60)} »`); });
  }
  console.log(`  ${n} expressions compilées`);
}

/* ---------- 4. Fichiers du dépôt ---------- */
async function walk(dir, out = []) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if ([".git", "node_modules"].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p, out); else out.push(p);
  }
  return out;
}

/* ---------- 5. PDF / EPUB / sources ---------- */
function checkForbiddenFiles(allFiles) {
  section("Absence de livres (PDF, EPUB…) et de finance-sources");
  const bad = /\.(pdf|epub|mobi|azw3?|djvu|cbz)$/i;
  allFiles.filter(f => bad.test(f) || /finance-sources/i.test(rel(f))).forEach(f => fail(rel(f), "fichier interdit dans le dépôt"));
  const git = spawnSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" });
  if (git.status === 0) git.stdout.split("\n").filter(f => bad.test(f) || /finance-sources/i.test(f)).forEach(f => fail(f, "fichier interdit suivi par Git"));
  console.log(`  ${allFiles.length} fichiers inspectés`);
}

/* ---------- 6. Python ---------- */
function findPython() {
  for (const [cmd, pre] of [["python3", []], ["python", []], ["py", ["-3"]]]) {
    const r = spawnSync(cmd, [...pre, "-c", "import sys; print(sys.version_info[0])"], { encoding: "utf8" });
    if (r.status === 0 && r.stdout.trim() === "3") return [cmd, pre];
  }
  return null;
}

// Chaque lanceur exécute `code`, puis `code` suivi de `tests` s'ils sont donnés : { ok, out, error }.
async function pythonRunner() {
  const py = findPython();
  if (!py) { fail("python", "Python 3 introuvable : installe-le (avec numpy, scipy, statsmodels, pandas, pytest) ou lance npm run check:fast"); return null; }
  const tmp = await mkdtemp(path.join(os.tmpdir(), "fp-py-"));
  return {
    run: async (source, sourceTests, ex) => {
      const { setup = "", code, tests } = pythonProgram(ex, source, sourceTests);
      const f = path.join(tmp, "exercice.py");
      await writeFile(f, `${setup}${code}\n${sourceTests ? tests : ""}`, "utf8");
      const r = spawnSync(py[0], [...py[1], "-I", f], { encoding: "utf8", timeout: 180000, env: { ...process.env, PYTHONIOENCODING: "utf-8" } });
      return { ok: r.status === 0, out: (r.stdout || "").replace(/\r\n/g, "\n"), error: (r.stderr || "").trim().split("\n").slice(-2).join(" ") };
    },
    close: () => rm(tmp, { recursive: true, force: true })
  };
}

async function rRunner() {
  const { WebR } = await import("webr");
  const webR = new WebR();
  await webR.init();
  return {
    run: async (code, tests) => {
      // Le dessin demande un navigateur : ici, les graphiques vont dans un fichier PDF virtuel, aussitôt perdu.
      await webR.evalRVoid("options(device = function(...) pdf(NULL))");
      return runRExercise(webR, code, tests || "", { graphics: false });
    },
    close: () => webR.close()
  };
}

async function clangRunner(lang) {
  const { runClang } = await import("@yowasp/clang");
  const quiet = () => {};
  return {
    run: async (code, tests, ex) => {
      const { wasm, log } = await build(runClang, lang, tests ? withTests(lang, code, tests) : code, quiet, ex.sources);
      if (!wasm) return { ok: false, out: "", error: log.trim().split("\n").slice(0, 3).join(" ") };
      const r = await runWasm(wasm);
      return { ok: r.code === 0, out: log + r.out, error: `${r.out.trim().split("\n").slice(-1)[0]} ${r.trap || ""}` };
    },
    close: quiet
  };
}

const RUNNERS = { python: pythonRunner, sql: pythonRunner, r: rRunner, c: () => clangRunner("c"), cpp: () => clangRunner("cpp") };

async function checkCode(mods) {
  section("Exécution réelle des exercices (Python, SQL, R, C, C++)");
  const started = {};
  try {
    for (const { file, data: m } of mods) for (const ex of m.python || []) {
      const lang = ex.language || "python";
      if (lang === "sql" && !ex.tables) { fail(`${rel(file)} ${ex.id}`, "un exercice SQL demande un champ tables"); continue; }
      const w = `${rel(file)} ${ex.id}`;
      if (!(lang in started)) {
        try { started[lang] = await RUNNERS[lang](); }
        catch (e) { started[lang] = null; fail(lang, `outil indisponible (${e.message.split("\n")[0]}) : npm install`); }
      }
      const runner = started[lang];
      if (!runner) continue;
      const ok = await runner.run(ex.solution, ex.tests, ex);
      if (!ok.ok) {
        if (/ModuleNotFoundError/.test(ok.error)) fail(w, `paquet manquant (${ok.error}) : pip install ${ex.packages.join(" ")}`);
        else fail(w, `la solution échoue : ${ok.error}`);
        continue;
      }
      if ((await runner.run(ex.starter, ex.tests, ex)).ok) fail(w, "le code à trous passe les tests : les tests ne vérifient rien");
      if (ex.expected !== undefined) {
        const { out } = await runner.run(ex.solution, "", ex);
        if (out.trim() !== ex.expected.trim()) fail(w, `la sortie attendue diffère de la sortie réelle :\n${out.trim()}`);
      }
      console.log(`  ✓ ${ex.id}`);
    }
  } finally {
    for (const r of Object.values(started)) if (r) await r.close();
  }
}

/* ---------- 6 bis. Contenu CFA et FRM (synthèses par chapitre) ---------- */
// `inlineQcm` : les QCM sont dans le fichier du domaine, avec quatre propositions et une explication par erreur.
async function checkSyntheses({ name, folder, pattern, english, inlineQcm }) {
  section(`${name} : synthèses, chapitres et formules`);
  const katex = require("katex");
  const dir = path.join(ROOT, folder);
  const ids = new Set();
  let pages = 0;
  let exprs = 0;
  let translated = 0;
  const stale = [];
  // Synthèses que l'on peut viser : celles de cette section (#synthese/…) et celles du CFA.
  const targets = new Set();
  for (const [d, re, prefix] of [[dir, pattern, ""], [path.join(ROOT, "cfa/data"), /^t\d+.*\.json$/, "../cfa/"]]) {
    for (const f of (await readdir(d)).filter(n => re.test(n))) {
      const m = await readJson(path.join(d, f));
      (m.syntheses || []).forEach(s => targets.add(`${prefix}#synthese/${m.id}/${s.id}`));
    }
  }
  const linkOk = href => {
    const id = (href.match(/^\.\.\/quant\/#module\/([\w-]+)$/) || [])[1];
    return id ? mods.some(m => m.data.id === id) : targets.has(href) || href === "https://www.garp.org/about/code-of-conduct";
  };
  for (const f of (await readdir(dir)).filter(n => pattern.test(n)).sort()) {
    const mod = await readJson(path.join(dir, f));
    const where = `${folder}/${f}`;
    const tex = (src, displayMode, ctx) => {
      exprs++;
      // « € » s'affiche bien : seul ce symbole hors LaTeX est toléré.
      try { katex.renderToString(src, { displayMode, throwOnError: true, strict: code => (code === "unknownSymbol" && /€/.test(src) ? "ignore" : "error") }); }
      catch (e) { fail(`${where} ${ctx}`, `KaTeX : ${e.message.slice(0, 160)}`); }
    };
    const text = (src, ctx) => {
      if (((src.match(/\$/g) || []).length) % 2) fail(`${where} ${ctx}`, `« $ » non fermé : ${src.slice(0, 80)}`);
      const rest = src.replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, (_, d, i) => { tex(d ?? i, d !== undefined, ctx); return "\u0000"; });
      if (rest.split("\u0000").some(t => ((t.match(/\*\*/g) || []).length) % 2)) fail(`${where} ${ctx}`, `gras mal fermé : ${src.slice(0, 80)}`);
    };
    const block = (b, ctx) => {
      if (b.k === "p" || b.k === "h") text(b.x, ctx);
      else if (b.k === "ul") b.x.forEach(x => text(x, ctx));
      else if (b.k === "table") {
        if (b.rows.some(r => r.length !== b.head.length)) fail(`${where} ${ctx}`, `tableau irrégulier (${b.head.join(" / ")})`);
        [...b.head, ...b.rows.flat()].forEach(x => text(x, ctx));
      } else if (b.k === "box") { text(b.title, ctx); b.blocks.forEach(x => block(x, ctx)); }
      else if (b.k === "fig") {
        if (!b.title || !b.caption) fail(`${where} ${ctx}`, `figure ${b.id} sans titre ou légende`);
        const pts = [...b.series.flatMap(x => x.points), ...(b.ghosts || []).flat()];
        if (pts.some(([x, y]) => x < b.x.min || x > b.x.max || y < b.y.min || y > b.y.max)) fail(`${where} ${ctx}`, `figure ${b.id} : point hors des axes`);
      } else if (b.k === "link") {
        if (!b.x || !linkOk(b.href)) fail(`${where} ${ctx}`, `lien invalide ${b.href}`);
      } else fail(`${where} ${ctx}`, `bloc inconnu ${b.k}`);
    };
    for (const x of [...(mod.flashcards || []), ...(mod.calculations || []), ...(mod.formulas || [])]) {
      if (ids.has(x.id)) fail(where, `identifiant en double ${x.id}`);
      ids.add(x.id);
    }
    const rich = (mod.syntheses || []).filter(s => Array.isArray(s.sections));
    const chapters = new Set(rich.map(s => s.id));
    pages += (mod.syntheses || []).length;
    if (chapters.size !== rich.length) fail(where, "identifiant de synthèse absent ou en double");
    rich.forEach(s => {
      s.key.forEach(k => text(k, s.id));
      if (new Set(s.sections.map(x => x.id)).size !== s.sections.length) fail(`${where} ${s.id}`, "section en double");
      s.sections.forEach(x => x.blocks.forEach(b => block(b, `${s.id}/${x.id}`)));
    });
    const fmChapters = new Set([...chapters, ...(mod.formulaChapters || []).map(c => c.id)]);
    if (mod.formulaChapters) (mod.formulas || []).forEach(x => { if (!fmChapters.has(x.group)) fail(where, `formule ${x.id} sans chapitre valide (${x.group})`); });
    if (chapters.size) {
      for (const k of ["flashcards", "calculations", "cases", "formulas", "maps"]) {
        // Une carte mentale sans « group » couvre tout le topic : elle n'est liée à aucune page.
        (mod[k] || []).filter(x => k !== "maps" || x.group).forEach(x => { if (!chapters.has(x.group)) fail(where, `${k} : ${x.id || x.t} sans chapitre valide (${x.group})`); });
      }
      (mod.cases || []).forEach(c => {
        const w = `${where} ${c.id}`;
        if (ids.has(c.id)) fail(w, "identifiant en double");
        ids.add(c.id);
        for (const k of ["standard", "theme", "title", "scenario", "question", "verdict", "analysis", "recommended"]) if (!c[k]) fail(w, `champ « ${k} » vide`);
      });
      const subs = new Set(inlineQcm ? mod.qcm.map(q => q.topicSub) : (await readJson(path.join(dir, "qcm", f))).map(r => r[1]));
      rich.forEach(s => { if (s.qcmSub && !subs.has(s.qcmSub)) fail(`${where} ${s.id}`, `aucun QCM pour « ${s.qcmSub} »`); });
    }
    if (inlineQcm) {
      const subs = new Set(rich.map(s => s.qcmSub));
      const linked = new Set((mod.formulas || []).flatMap(x => x.qcmIds || []));
      mod.qcm.forEach(q => {
        const w = `${where} ${q.id}`;
        if (ids.has(q.id)) fail(w, "identifiant en double");
        ids.add(q.id);
        linked.delete(q.id);
        if (!subs.has(q.topicSub)) fail(w, `chapitre inconnu « ${q.topicSub} »`);
        if (q.o.length !== 4 || new Set(q.o).size !== 4) fail(w, "il faut quatre propositions différentes");
        if (!q.o[q.a] || !q.e) fail(w, "réponse ou explication absente");
        if (q.oe.length !== 4 || q.oe.some((t, i) => !t !== (i === q.a))) fail(w, "chaque mauvaise réponse, et elle seule, porte une explication");
      });
      linked.forEach(id => fail(where, `formule liée à un QCM inconnu ${id}`));
    }
    // Version anglaise : même structure, mêmes figures que le français.
    const enFile = path.join(dir, "en", f);
    if (!english) { /* pas de traduction dans cette section */ }
    else if (!existsSync(enFile)) fail(where, `version anglaise absente (${folder}/en/${f})`);
    else {
      const en = await readJson(enFile);
      const shape = (a, b, ctx) => {
        if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) return fail(`${where} en ${ctx}`, "structure différente du français");
        if (typeof a === "number" && a !== b) return fail(`${where} en ${ctx}`, `valeur ${b} au lieu de ${a}`);
        if (typeof a === "string") {
          if (a.trim() && !b.trim()) fail(`${where} en ${ctx}`, "texte vide");
          if (/\.(id|k|v|kind|pos)$/.test(ctx) && a !== b) fail(`${where} en ${ctx}`, `« ${b} » au lieu de « ${a} »`);
        } else if (a && typeof a === "object") {
          if (Object.keys(a).join() !== Object.keys(b).join()) return fail(`${where} en ${ctx}`, "structure différente du français");
          Object.keys(a).forEach(k => shape(a[k], b[k], `${ctx}.${k}`));
        }
      };
      rich.forEach(s => {
        const t = en.syntheses.find(x => x.id === s.id);
        if (!t) return fail(`${where} en ${s.id}`, "synthèse non traduite");
        translated++;
        if (!t.title || !t.summary) fail(`${where} en ${s.id}`, "titre ou résumé absent");
        shape({ key: s.key, sections: s.sections }, { key: t.key, sections: t.sections }, s.id);
        t.key.forEach(k => text(k, `en ${s.id}`));
        t.sections.forEach(x => x.blocks.forEach(b => block(b, `en ${s.id}/${x.id}`)));
        if (t.src !== sourceHash(s, mod.formulas || [])) stale.push(`${mod.id}/${s.id}`);
      });
      (mod.formulas || []).filter(x => chapters.has(x.group)).forEach(x => {
        const t = en.formulas[x.id];
        if (!t || !t.name || !t.latex) return fail(`${where} en ${x.id}`, "formule non traduite");
        tex(t.latex, true, `en ${x.id}`);
      });
    }
    (mod.formulas || []).forEach(x => {
      tex(x.latex, true, x.id);
      (x.vars || []).forEach(v => tex(v.sym, false, x.id));
      (x.variants || []).forEach(v => {
        if (!v.label) fail(`${where} ${x.id}`, "variante sans libellé");
        tex(v.latex, true, x.id);
      });
      // Tous ces champs s'affichent en texte brut.
      const plain = [x.name, x.summary, x.pitfall, ...(x.assumptions || []), ...(x.vars || []).map(v => v.desc), ...(x.variants || []).map(v => v.label), x.example && x.example.given, x.example && x.example.result];
      plain.filter(Boolean).forEach(t => { if (/\$[^$]*\$|\\[a-zA-Z]+/.test(t)) fail(`${where} ${x.id}`, `LaTeX dans un champ en texte brut : « ${t.slice(0, 60)} »`); });
      if (x.example && x.example.calcLatex) tex(x.example.calcLatex, false, x.id);
    });
    (mod.calculations || []).forEach(x => x.steps.forEach(st => { if (st.latex) tex(st.latex, true, x.id); }));
  }
  console.log(`  ${pages} synthèses${english ? `, dont ${translated} traduites en anglais` : ""}, ${exprs} expressions compilées`);
  if (stale.length) console.log(`  ! français modifié depuis la traduction, version anglaise à revoir : ${stale.join(", ")}`);
}

/* ---------- 7. Pages dans Chromium ---------- */
// Clique « Exécuter » sur chaque exercice R, C et C++ après y avoir mis la solution.
async function runInPage(page, errs) {
  for (const { data: m } of mods) {
    const list = (m.python || []).filter(ex => ["r", "c", "cpp"].includes(ex.language));
    if (!list.length) continue;
    await page.locator('[data-view="overview"]:visible').first().click();
    await page.locator(".qt-mod-card", { has: page.locator("h2, h3", { hasText: m.name }) }).locator(".qt-open").click();
    await page.click('.qt-tab-btn[data-tab="python"]');
    for (const ex of list) await runExercise(page, ex, errs);
  }
}

/** Le menu garde le dernier projet ouvert : on repasse par la liste. */
async function openProject(page, id) {
  await page.locator('[data-view="projects"]:visible').first().click();
  if (await page.locator(".pj-back").count()) await page.click(".pj-back");
  await page.click(`.pj-open[data-id="${id}"]`);
}

/** FRM : chaque synthèse par son lien, puis chaque onglet et chaque vue. */
async function browseFrm(page, vp, errs) {
  const look = async (sel, where) => {
    if ((await page.locator(sel).innerText()).trim().length < 100) errs.push(`${where} : presque vide`);
    if (await page.locator(`${sel} .katex-error`).count()) errs.push(`${where} : formule KaTeX en erreur`);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    if (w > vp.width + 1) errs.push(`${where} : débordement horizontal (${w} px)`);
  };
  const hrefs = await page.locator("a[data-syn]").evaluateAll(xs => xs.map(x => x.getAttribute("href")));
  if (!hrefs.length) errs.push("aucune synthèse listée");
  for (const href of hrefs) {
    await page.evaluate(h => { window.location.hash = h; }, href);
    await page.waitForSelector(".syn-body", { timeout: 5000 });
    await look(".syn-body", href);
  }
  await page.locator(".syn-back").click();
  // Chaque domaine, avec chacun de ses onglets.
  const domains = await page.locator(".frm-domain-sel option").evaluateAll(xs => xs.map(x => x.value));
  for (const d of domains.length ? domains : [null]) {
    if (d !== null) await page.selectOption(".frm-domain-sel", d);
    for (const t of ["map", "calc", "formulas", "flashcards", "qcm", "synthesis"]) {
      await page.click(`.frm-tab-btn[data-tab="${t}"]`);
      await page.waitForTimeout(80);
      await look("#frm-tab-panel", `domaine ${d ?? 0}, onglet ${t}`);
    }
  }
  for (const v of ["flashcards", "formulas", "quiz"]) {
    await page.evaluate(id => document.querySelector(`[data-view="${id}"]`).click(), v);
    await page.waitForTimeout(80);
    await look(`#view-${v}`, v);
  }
}

// Même essai pour les exercices C++ des projets, qui incluent les fichiers du projet.
async function runProjectsInPage(page, errs) {
  for (const { data: p } of projects.filter(isCpp)) {
    await openProject(page, p.id);
    for (const [i, s] of p.steps.entries()) {
      await page.locator(".pj-step").nth(i).click();
      await runExercise(page, s.exercise, errs);
    }
  }
}

async function runExercise(page, ex, errs) {
  const card = page.locator(`article[data-ex="${ex.id}"]`);
  await card.locator("textarea").fill(ex.solution);
  await card.locator(".py-run").click();
  try { await card.locator(".py-status strong").waitFor({ timeout: 120000 }); }
  catch { errs.push(`${ex.id} : pas de réponse (${await card.locator(".py-status").innerText()})`); return; }
  const status = await card.locator(".py-status").innerText();
  if (!status.includes("Tous les tests passent")) errs.push(`${ex.id} : ${status} ${await card.locator("pre.qt-console").first().innerText()}`);
  else console.log(`  ✓ ${ex.id} exécuté dans la page`);
}

async function checkPages() {
  section("Chargement des pages (Chromium)");
  let chromium;
  try { ({ chromium } = require("playwright")); }
  catch { fail("navigateur", "playwright absent : npm install, puis npx playwright install chromium"); return; }
  const { createStaticServer } = await import("./serve.mjs");
  const server = createStaticServer(ROOT);
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  let browser;
  try {
    browser = await chromium.launch();
  } catch (e) {
    fail("navigateur", `Chromium ne démarre pas (${e.message.split("\n")[0]}) : npx playwright install chromium`);
    server.close();
    return;
  }
  const katexDir = path.join(path.dirname(require.resolve("katex/package.json")), "dist");
  try {
    for (const vp of [{ width: 1280, height: 860 }, { width: 390, height: 844 }]) {
      const ctx = await browser.newContext({ viewport: vp });
      // KaTeX servi localement : le test ne dépend pas du réseau.
      await ctx.route(/cdn\.jsdelivr\.net\/npm\/katex@[^/]+\/dist\/(.*)$/, r => r.fulfill({ path: path.join(katexDir, r.request().url().split("/dist/")[1].split("?")[0]) }).catch(() => r.abort()));
      await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
      // R et Clang servis depuis node_modules : mêmes versions que sur la page (contrôlé dans runtimes.js).
      await ctx.route(/cdn\.jsdelivr\.net\/npm\/(webr|@yowasp\/clang)@/, r => {
        const [, name, version, file] = new URL(r.request().url()).pathname.match(/^\/npm\/((?:@[^/]+\/)?[^/@]+)@([^/]+)\/(.*)$/);
        const dir = path.join(ROOT, "node_modules", name);
        if (JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8")).version !== version) { fail("runtimes.js", `${name}@${version} : version différente de package.json`); return r.abort(); }
        return r.fulfill({ path: path.join(dir, file), headers: { "access-control-allow-origin": "*", "content-type": file.endsWith(".js") ? "text/javascript" : file.endsWith(".wasm") ? "application/wasm" : "application/octet-stream" } }).catch(() => r.abort());
      });
      for (const p of config.pages.filter(x => opt.page === null || x === opt.page)) {
        if (!existsSync(path.join(ROOT, p, "index.html"))) continue;
        const page = await ctx.newPage();
        const errs = [];
        page.on("pageerror", e => errs.push(`exception : ${e.message}`));
        page.on("console", m => { if (m.type() === "error" && !/fonts\.g|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 160)); });
        page.on("requestfailed", r => { if (r.url().startsWith(base)) errs.push(`ressource introuvable : ${r.url().slice(base.length)}`); });
        page.on("response", r => { if (r.url().startsWith(base) && r.status() >= 400) errs.push(`HTTP ${r.status()} : ${r.url().slice(base.length)}`); });
        await page.goto(base + p, { waitUntil: "networkidle", timeout: 60000 });
        if (p) {
          const shell = await page.locator(".fp-shell").count();
          if (!shell) errs.push("l'application ne s'est pas montée (.fp-shell absent)");
        }
        if (p === "quant/") {
          // Le premier module (plusieurs langages) et le deuxième (Python seul).
          for (let k = 0; k < Math.min(2, await page.locator(".qt-open").count()); k++) {
            if (k) await page.locator('[data-view="overview"]:visible').first().click();
            await page.locator(".qt-open").nth(k).click();
            for (const t of ["course", "lab", "python", "calc", "formulas", "flashcards", "qcm", "interview", "reading"]) {
              await page.click(`.qt-tab-btn[data-tab="${t}"]`);
              await page.waitForTimeout(80);
              if (!(await page.locator("#qt-panel").innerText()).trim()) errs.push(`onglet ${t} vide`);
            }
            if (await page.locator(".katex-error").count()) errs.push("formule KaTeX en erreur à l'affichage");
          }
          // Projets : chaque étape et chaque onglet, à la recherche d'un vide, d'une formule en erreur ou d'un débordement.
          for (const { data: p } of projects) {
            const check = async where => {
              if ((await page.locator("#pj-panel").innerText()).trim().length < 200) errs.push(`${p.id}, ${where} : presque vide`);
              if (await page.locator("#pj-panel .katex-error").count()) errs.push(`${p.id}, ${where} : formule KaTeX en erreur`);
              const w = await page.evaluate(() => document.documentElement.scrollWidth);
              if (w > vp.width + 1) errs.push(`${p.id}, ${where} : débordement horizontal (${w} px)`);
            };
            await openProject(page, p.id);
            for (let i = 0; i < p.steps.length; i++) {
              await page.locator(".pj-step").nth(i).click();
              await page.waitForSelector(".pj-exercise textarea", { timeout: 5000 }).catch(() => errs.push(`${p.id}, étape ${i + 1} : exercice absent`));
              await check(`étape ${i + 1}`);
            }
            await page.click("#pj-tab-results");
            await page.waitForSelector(".pj-svg path", { timeout: 5000 }).catch(() => errs.push(`${p.id} : aucun graphique`));
            await check("résultats");
            await page.click("#pj-tab-code");
            const [zip] = await Promise.all([page.waitForEvent("download", { timeout: 5000 }).catch(() => null), page.click(".pj-zip")]);
            if (!zip) errs.push(`${p.id} : l'archive ne se télécharge pas`);
            for (const t of ["code", "interview", "reading"]) { await page.click(`#pj-tab-${t}`); await page.waitForTimeout(80); await check(t); }
          }
          if (opt.python && vp.width === 1280) { await runInPage(page, errs); await runProjectsInPage(page, errs); }
        }
        if (p === "gestion/") await checkGestionPage(page, vp, errs);
        if (p === "frm/") await browseFrm(page, vp, errs);
        if (p === "cfa/") {
          // Une page par synthèse : ouverture par lien, contenu, retour du navigateur.
          for (const topic of ["t02-quant", "t03-econ", "t05-corpfin", "t04-fsa", "t06-equities", "t07-fi", "t08-deriv", "t09-alts", "t10-portfolio", "t01-ethics"]) {
            await page.goto(`${base}cfa/#synthese/${topic}/${{ "t02-quant": "r01", "t03-econ": "r12", "t05-corpfin": "r20", "t04-fsa": "r26b", "t06-equities": "r39", "t07-fi": "r51", "t08-deriv": "r70", "t09-alts": "r80", "t10-portfolio": "r87", "t01-ethics": "r93" }[topic]}`);
            await page.reload({ waitUntil: "networkidle" });
            await page.locator(".syn-back").click();
            await page.waitForSelector("a[data-syn]", { timeout: 5000 });
            const n = await page.locator("a[data-syn]").count();
            if (!n) errs.push("aucune synthèse listée");
            for (let i = 0; i < n; i++) {
              const href = await page.locator("a[data-syn]").nth(i).getAttribute("href");
              await page.locator("a[data-syn]").nth(i).click();
              await page.waitForSelector(".syn-body", { timeout: 5000 });
              const where = href.slice(1);
              if ((await page.locator(".syn-body").innerText()).length < 400) errs.push(`${where} : page presque vide`);
              if (await page.locator(".syn-body .katex-error").count()) errs.push(`${where} : formule KaTeX en erreur`);
              const w = await page.evaluate(() => document.documentElement.scrollWidth);
              if (w > vp.width + 1) errs.push(`${where} : débordement horizontal (${w} px)`);
              // Même page en anglais, puis retour au français.
              await page.locator('.syn-lang [data-lang="en"]').click();
              await page.waitForSelector('article[lang="en"] .syn-body', { timeout: 5000 }).catch(() => errs.push(`${where} : la version anglaise ne s'affiche pas`));
              if (await page.locator(".syn-body .katex-error").count()) errs.push(`${where}/en : formule KaTeX en erreur`);
              const wEn = await page.evaluate(() => document.documentElement.scrollWidth);
              if (wEn > vp.width + 1) errs.push(`${where}/en : débordement horizontal (${wEn} px)`);
              await page.goBack();
              await page.waitForSelector('article[lang="fr"] .syn-body', { timeout: 5000 });
              await page.goBack();
              await page.waitForSelector("a[data-syn]", { timeout: 5000 });
            }
          }
          // Formulaire : filtres, recherche, fiche repliable.
          await page.evaluate(() => document.querySelector('[data-view="formulas"]').click());
          await page.waitForSelector(".fs-card", { timeout: 5000 });
          const all = await page.locator(".fs-card").count();
          const wf = await page.evaluate(() => document.documentElement.scrollWidth);
          if (wf > vp.width + 1) errs.push(`formules : débordement horizontal (${wf} px)`);
          if (await page.locator("#view-formulas .katex-error").count()) errs.push("formules : KaTeX en erreur");
          await page.selectOption(".fs-topic-sel", "1");
          await page.selectOption(".fs-chapter-sel", "r01");
          const some = await page.locator(".fs-card").count();
          if (!some || some >= all) errs.push("formules : les menus topic et chapitre ne filtrent pas");
          await page.locator(".fs-more > summary").first().click();
          await page.waitForSelector(".fs-more[open] .fs-result", { timeout: 2000 }).catch(() => errs.push("formules : le détail ne s'ouvre pas"));
          await page.fill(".fs-search", "zzzz");
          await page.waitForSelector(".fs-reset", { timeout: 2000 }).catch(() => errs.push("formules : la recherche ne filtre pas"));
          await page.goto(`${base}cfa/#synthese/t01-ethics/r101`);
          await page.reload({ waitUntil: "networkidle" });
          if (!(await page.locator(".syn-body").count())) errs.push("un lien direct vers une synthèse ne l'ouvre pas");
          await page.goto(`${base}cfa/#synthese/t01-ethics/r101/en`);
          await page.reload({ waitUntil: "networkidle" });
          if (!(await page.locator('article[lang="en"] .syn-body').count())) errs.push("un lien direct vers une synthèse anglaise ne l'ouvre pas");
        }
        if (p === "entretiens/") await checkEntretiensPage(page, vp, base, errs);
        const sw = await page.evaluate(() => document.documentElement.scrollWidth);
        if (sw > vp.width + 1) errs.push(`débordement horizontal (${sw} px pour ${vp.width} px)`);
        errs.forEach(e => fail(`page /${p} (${vp.width} px)`, e));
        console.log(`  ${errs.length ? "✗" : "✓"} /${p} à ${vp.width} px`);
        await page.close();
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}

/* ---------- Simulateur de gestion : moteur, puis parcours réel dans la page ---------- */
function checkGestion() {
  section("Gestion : tests du moteur (node --test)");
  const r = spawnSync(process.execPath, ["--test", "--test-reporter=tap", "gestion/tests/moteur.test.mjs"], { cwd: ROOT, encoding: "utf8", timeout: 180000 });
  const lines = (r.stdout || "").split("\n");
  lines.filter(l => l.startsWith("not ok")).forEach(l => fail("gestion", l));
  if (r.status !== 0 && !lines.some(l => l.startsWith("not ok"))) fail("gestion", `les tests ne se lancent pas : ${(r.stderr || "").slice(0, 200)}`);
  if (lines.some(l => /^ok .*# SKIP/.test(l))) (opt.python ? fail : warn)("gestion", "comparaison avec NumPy et SciPy non exécutée (installe numpy et scipy)");
  console.log(`  ${lines.filter(l => l.startsWith("ok ")).length} tests passés`);
}

/* ---------- Entretiens : schéma, chiffres recalculés, formules, liens, tests ---------- */
async function checkEntretiens() {
  section("Entretiens : questions et tests");
  const dir = path.join(ROOT, "entretiens/data");
  const { metiers, themes } = await readJson(path.join(dir, "metiers.json"));
  const { ENTRETIENS_CONFIG } = await import("../entretiens/config.js");
  const files = (await readdir(path.join(dir, "questions"))).filter(f => f.endsWith(".json"));
  if ([...files].sort().join() !== [...ENTRETIENS_CONFIG.questionFiles].sort().join()) fail("entretiens/config.js", "questionFiles ne correspond pas au dossier data/questions");
  const Ajv = require("ajv"), katex = require("katex");
  const validate = new Ajv({ allErrors: true, strict: false }).compile(await readJson(path.join(ROOT, "schemas/entretien-question.schema.json")));
  const ids = new Set();
  let nCalc = 0, nTex = 0;
  // Pour chercher un résultat dans le texte : espaces simples, séparateurs KaTeX retirés.
  const plain = s => s.replace(/\{,\}/g, ",").replace(/\\,/g, " ").replace(/[\u00a0\u202f]/g, " ").replace(/\$-/g, "$−").replace(/([=&(≈] ?|\\approx )-/g, "$1−");
  for (const f of files) {
    const list = await readJson(path.join(dir, "questions", f));
    if (!validate(list)) { validate.errors.forEach(e => fail(`entretiens/${f}`, `schéma ${e.instancePath || "/"} ${e.message}`)); continue; }
    for (const q of list) {
      const w = `entretiens ${q.id}`;
      if (ids.has(q.id)) fail(w, "identifiant en double");
      ids.add(q.id);
      if (!themes[q.theme]) fail(w, `thème inconnu ${q.theme}`);
      q.metiers.forEach(m => { if (!metiers.some(x => x.id === m)) fail(w, `métier inconnu ${m}`); });
      if (q.aVerifier) warn(w, `à vérifier : ${q.aVerifier}`);
      for (const r of q.revoir) {
        if (!["cfa", "frm"].includes(r.section)) continue;
        const [mod, syn] = r.cible.split("/");
        const all = await Promise.all((await readdir(path.join(ROOT, r.section, "data"))).filter(x => x.endsWith(".json")).map(x => readJson(path.join(ROOT, r.section, "data", x))));
        if (!all.find(m => m.id === mod)?.syntheses.some(s => s.id === syn)) fail(w, `lien mort vers ${r.section}/${r.cible}`);
      }
      const texts = l => { const t = q[l]; return [t.enonce, ...t.donnees, t.reponse30, t.reponse90, ...t.etapes, t.piege, ...t.relances.flatMap(r => [r.q, r.r])]; };
      for (const l of ["fr", "en"]) {
        const words = s => s.split(/\s+/).filter(x => /[\p{L}\d]/u.test(x)).length;
        if (words(q[l].reponse30) < 40 || words(q[l].reponse30) > 95) fail(w, `${l} : réponse de 30 secondes à ${words(q[l].reponse30)} mots (40 à 95)`);
        if (words(q[l].reponse90) < 140 || words(q[l].reponse90) > 250) fail(w, `${l} : réponse de 90 secondes à ${words(q[l].reponse90)} mots (140 à 250)`);
        const all = plain(texts(l).join("\n"));
        for (const c of q.calculs) if (!new RegExp(`(^|[^\\d.,])${plain(c[l]).replace(/[.]/g, "\\.")}(?![\\d]|[.,]\\d)`, "m").test(all)) fail(w, `${l} : le résultat « ${c[l]} » (${c.libelle}) n'apparaît pas dans le texte`);
        for (const s of texts(l)) for (const m of s.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g)) {
          nTex++;
          try { katex.renderToString(m[1] ?? m[2], { throwOnError: true, strict: "error", displayMode: !!m[1] }); }
          catch (e) { fail(w, `${l} : KaTeX ${e.message.split("\n")[0]}`); }
        }
      }
      if (q.fr.relances.length !== q.en.relances.length || q.fr.etapes.length !== q.en.etapes.length || q.fr.donnees.length !== q.en.donnees.length) fail(w, "les versions française et anglaise n'ont pas les mêmes blocs");
      for (const c of q.calculs) {
        nCalc++;
        if (!/^[\d\s.+\-*/()e]|^Math\.sqrt/.test(c.expression) || /[a-df-zA-Z_]/.test(c.expression.replace(/Math\.(sqrt|log|exp)/g, ""))) { fail(w, `expression refusée : ${c.expression}`); continue; }
        const v = Function(`"use strict"; return (${c.expression})`)();
        const shown = l => Number(c[l].replace(/[\s\u00a0]/g, "").replace("−", "-").replace(...(l === "fr" ? [",", "."] : [/,/g, ""])));
        // Un demi-centième tombé juste au bord ne doit pas dépendre de l'arrondi binaire.
        for (const l of ["fr", "en"]) if (!(Math.abs(v - shown(l)) <= 0.5 * 10 ** -c.decimales + 1e-9)) fail(w, `${l} : ${c.libelle} vaut ${v}, le texte affiche ${c[l]}`);
      }
    }
  }
  const r = spawnSync(process.execPath, ["--test", "--test-reporter=tap", ...["moteur", "calcul"].map(t => `entretiens/tests/${t}.test.mjs`)], { cwd: ROOT, encoding: "utf8", timeout: 60000 });
  if (r.status !== 0) fail("entretiens", `tests du moteur en échec : ${(r.stdout || "").split("\n").filter(l => l.startsWith("not ok")).join(" ; ") || r.stderr}`);
  console.log(`  ${ids.size} questions en deux langues, ${nCalc} résultats recalculés, ${nTex} formules ; ${(r.stdout.match(/^# pass (\d+)/m) || [])[1]} tests, dont 300 tirages par type de calcul mental`);
}

async function checkEntretiensPage(page, vp, base, errs) {
  const at = async (hash, sel) => { await page.goto(`${base}entretiens/#${hash}`); await page.waitForSelector(sel, { timeout: 5000 }); };
  const wide = async where => { const w = await page.evaluate(() => document.documentElement.scrollWidth); if (w > vp.width + 1) errs.push(`${where} : débordement horizontal (${w} px)`); };
  await at("metier/asset-management", "#view-metiers .en-groupes summary"); await wide("métier");
  await at("questions", "#view-questions .en-groupes summary");
  if (await page.locator("#view-questions .en-quant a").count() !== 21) errs.push("les 21 renvois vers les modules Quant ne s'affichent pas");
  await page.locator("#view-questions summary").first().click(); await wide("questions, un groupe ouvert");
  await page.selectOption('[data-filtre="nature"]', "cas");
  if (await page.locator("#view-questions .en-job:visible").count() !== 3) errs.push("le filtre Cas pratique ne montre pas les trois cas");
  await page.selectOption('[data-filtre="nature"]', "");
  const ids = await page.$$eval("#view-questions [data-va]", l => l.map(b => b.dataset.va));
  for (const l of ["fr", "en"]) for (const id of ids) {
    await at(id, "#view-questions [data-corrige]");
    await page.click(`#view-questions [data-langue="${l}"]`);
    if (await page.getAttribute("#view-questions [data-corrige]", "aria-expanded") !== "true") await page.click("#view-questions [data-corrige]");
    await page.waitForSelector(`#view-questions .en-prose[lang="${l}"]`, { timeout: 5000 });
    const bad = await page.evaluate(() => ({ err: document.querySelectorAll("#view-questions .katex-error").length, cut: [...document.querySelectorAll("#view-questions .qt-math-block")].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.scrollWidth), small: [...document.querySelectorAll("#view-questions .mfrac")].filter(b => b.getBoundingClientRect().height < 12).length }));
    if (bad.err) errs.push(`${id} ${l} : formule en erreur`);
    if (bad.cut.length) errs.push(`${id} ${l} : formule coupée (${bad.cut} px)`);
    if (bad.small) errs.push(`${id} ${l} : fraction illisible`);
    await wide(`${id} ${l}`);
  }
  // Un oral complet au clavier : question, relance, corrigé, quatre notes, bilan.
  await page.click('#view-questions [data-langue="fr"]');
  await page.click("[data-oral-question]");
  await page.waitForSelector("#view-oral .en-clock");
  await page.waitForFunction(() => document.querySelector(".en-clock").textContent !== "0:00", null, { timeout: 4000 }).catch(() => errs.push("le chronomètre ne tourne pas"));
  await page.keyboard.press("Space"); await page.keyboard.press("Space");
  await page.waitForSelector("#view-oral .en-rate");
  for (const k of "1232") await page.keyboard.press(k);
  await wide("corrigé");
  await page.keyboard.press("Enter");
  if (!/Bilan/.test(await page.innerText("#view-oral h1"))) errs.push("le bilan ne s'affiche pas");
  const saved = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("fp_entretiens_v1")).evals)[0][0].n);
  if (JSON.stringify(saved) !== '{"justesse":1,"structure":2,"clarte":3,"relance":2}') errs.push("l'évaluation n'est pas enregistrée");

  // Calcul mental : une série de 20 au clavier, avec une erreur corrigée, puis le sprint.
  await at("calcul", "#view-calcul [data-lancer]"); await wide("calcul mental");
  await page.click('[data-mode="serie"]');
  await page.selectOption('[data-cm="theme"]', "pb"); await page.selectOption('[data-cm="niveau"]', "1");
  await page.click("#view-calcul [data-lancer]");
  await page.keyboard.type("999999"); await page.keyboard.press("Enter");
  await page.waitForSelector(".cm-correction"); await wide("correction du calcul");
  if (!/L'astuce/.test(await page.innerText(".cm-correction"))) errs.push("calcul mental : pas d'astuce après une erreur");
  await page.keyboard.press("Enter");
  for (let i = 1; i < 20; i++) {
    const n = (await page.innerText("#cm-q")).replace(/,/g, ".").match(/\d+(\.\d+)?/g).map(Number);
    const v = n.length === 1 ? n[0] / 100 : Math.round((n[1] - n[0]) * 100);
    await page.keyboard.type(String(v).replace(".", ",")); await page.keyboard.press("Enter");
  }
  const score = await page.innerText("#view-calcul h1");
  if (score !== "19 sur 20") errs.push(`calcul mental : bilan « ${score} » au lieu de « 19 sur 20 »`);
  const essais = await page.evaluate(() => JSON.parse(localStorage.getItem("fp_entretiens_v1")).calcul.essais.pb);
  if (essais.length !== 20 || essais.filter(e => e[1]).length !== 19) errs.push("calcul mental : essais mal enregistrés");
  await wide("bilan du calcul");
  await page.click("[data-reglages]"); await page.click('[data-mode="sprint"]'); await page.click("#view-calcul [data-lancer]");
  await page.waitForFunction(() => /^1:5/.test(document.querySelector("#view-calcul .en-clock").textContent), null, { timeout: 4000 }).catch(() => errs.push("le sprint ne décompte pas"));
  await wide("sprint");
}

async function checkGestionPage(page, vp, errs) {
  const width = async where => { const w = await page.evaluate(() => document.documentElement.scrollWidth); if (w > vp.width + 1) errs.push(`${where} : débordement horizontal (${w} px)`); };
  const view = v => page.locator(`[data-view="${v}"]:visible`).first().click();
  await page.click('[data-profile="equilibre"]');
  await width("tableau de bord");
  for (const key of ["valeur", "performance", "var", "mandat"]) {
    await page.click(`#view-tableau [data-explain="${key}"]`);
    if ((await page.locator("#ge-explain").innerText()).length < 150) errs.push(`explication ${key} presque vide`);
    if (await page.locator("#ge-explain .katex-error").count()) errs.push(`explication ${key} : formule KaTeX en erreur`);
    await page.keyboard.press("Escape");
  }
  // Achat en trois actions, annulation, puis avance du temps.
  await view("marche");
  await width("marché");
  await page.locator('tr[data-id="ANT"] [data-buy]').click();
  await page.click("#ge-whatif [data-send]");
  if (!(await page.locator("#ge-strip").innerText()).includes("Acheté")) errs.push("l'achat n'est pas confirmé");
  await page.click("[data-undo]");
  if (!(await page.locator("#ge-strip").innerText()).includes("annulé")) errs.push("l'annulation n'est pas confirmée");
  if (await page.locator("[data-undo]").count()) errs.push("le bandeau propose d'annuler encore un ordre après une annulation");
  for (const sub of ["marche/ANT", "marche/G37", "marche/FMON", "marche/OR", "portefeuille/actions", "portefeuille/actions/technologie", "portefeuille/liquidites", "portefeuille"]) {
    await page.evaluate(h => { location.hash = h; }, sub);
    await page.waitForTimeout(80);
    await width(sub);
  }
  // Performance et Risque : chaque chiffre s'explique, la somme des causes donne l'écart.
  for (const v of ["performance", "risque"]) {
    await view(v);
    await page.waitForSelector(`#view-${v} .ge-plot svg`, { timeout: 5000 });
    await width(v);
    const why = page.locator(`#view-${v} :is([data-signed], [data-explain], [data-risk])`);
    for (let i = 0; i < await why.count(); i++) {
      await why.nth(i).click();
      const text = await page.locator("#ge-explain").innerText();
      if (text.length < 150 || /NaN|undefined|Infinity/.test(text) || await page.locator("#ge-explain .katex-error").count()) errs.push(`${v} : explication ${i + 1} incorrecte`);
      await page.keyboard.press("Escape");
    }
  }
  await page.click('[data-level="0.99"]');
  await page.click('[data-horizon="10"]');
  if (!(await page.locator("#view-risque [data-loss]").innerText()).includes("cent périodes de dix jours")) errs.push("risque : le seuil et l'horizon ne changent pas la perte affichée");
  if ((await page.locator('[data-m="simulee"]').innerText()).includes("…")) { await page.waitForFunction(() => !document.querySelector('[data-m="simulee"]').innerText.includes("…"), null, { timeout: 8000 }).catch(() => errs.push("risque : la simulation ne rend pas de résultat")); }
  // Causes, scénarios, couverture, construction, mandat : chaque chiffre s'explique.
  const visit = async (hash, ready) => {
    await page.evaluate(h => { location.hash = h; }, hash);
    await page.waitForSelector(ready, { timeout: 15000 });
    await width(hash);
    const root = `#view-${hash.split("/")[0]}`, why = page.locator(`${root} :is([data-signed], [data-explain], [data-risk]):visible`);
    for (let i = 0; i < await why.count(); i++) {
      await why.nth(i).click();
      const text = await page.locator("#ge-explain").innerText();
      if (text.length < 150 || /NaN|undefined|Infinity/.test(text) || await page.locator("#ge-explain .katex-error").count()) errs.push(`${hash} : explication ${i + 1} incorrecte`);
      await page.keyboard.press("Escape");
    }
    if (/NaN|undefined|Infinity/.test(await page.locator(root).innerText())) errs.push(`${hash} : valeur manquante`);
  };
  await visit("risque/causes", "#view-risque [data-said]");
  await visit("risque/scenarios/krach", "#view-risque [data-lines] button");
  const euros = async sel => (await page.locator(sel).first().innerText()).replace(/\s/g, "");
  const before = await euros("#view-risque [data-out] .ge-kpi-value");
  await visit("risque/couverture", '#view-risque [data-new="put"]');
  await page.click('[data-new="put"]');
  await width("essai d'une couverture");
  await page.fill("[data-reason]", "Je veux dormir tranquille");
  await page.click("#ge-whatif [data-send]");
  if (!(await page.locator("#ge-strip").innerText()).includes("Couverture en place")) errs.push("la couverture n'est pas confirmée");
  await visit("risque/scenarios/krach", "#view-risque [data-lines] button");
  if (await euros("#view-risque [data-out] .ge-kpi-value") === before) errs.push("le put ne change pas l'effet d'un krach");
  await visit("mandat/journal", "[data-entry]");
  if (!(await page.locator("[data-note]").first().inputValue()).includes("dormir")) errs.push("la raison n'arrive pas dans le journal");
  await visit("mandat/rapport", ".ge-report");
  await visit("mandat", "#view-mandat [data-l-key]");
  await page.click("[data-undo]");
  if (await page.evaluate(() => JSON.parse(localStorage.getItem("fp_gestion_v1")).portfolios[0].hedges.length)) errs.push("l'annulation laisse la couverture en place");
  await visit("construction", "#view-construction [data-test]");
  for (const r of ["variance", "parite", "egal", "bl"]) { await page.click(`[data-recipe="${r}"]`); await page.waitForSelector("#view-construction [data-test]", { timeout: 15000 }); await width(`construction, ${r}`); }
  await page.selectOption("[data-add-view]", "NVDA");
  await visit("construction", "#view-construction [data-test]");
  await page.click("#view-construction [data-test]");
  if (!(await page.locator("#ge-whatif").innerText()).includes("En clair")) errs.push("« Tester ces poids » n'ouvre pas « Et si ? »");
  await page.click("#ge-whatif [data-cancel]");
  // Partie Calculs : chaque calcul donne un résultat, et chaque exercice une solution.
  await view("calculs");
  await width("calculs");
  await page.waitForSelector("#view-calculs [data-calc]", { timeout: 5000 });
  const calcs = await page.$$eval("#view-calculs [data-calc]", a => a.map(b => b.dataset.calc));
  if (calcs.length < 20) errs.push(`calculs : ${calcs.length} calcul(s) seulement`);
  for (const id of calcs) {
    await page.evaluate(h => { location.hash = h; }, `calculs/${id}`);
    await page.waitForSelector(`[data-one="${id}"] [data-result]`, { timeout: 5000 });
    await width(`calculs/${id}`);
    const mine = await page.locator("#view-calculs").innerText();
    await page.click('[data-mode="exercice"]');
    await page.click("[data-reveal]");
    if (/NaN|undefined|Infinity|n'a pas de résultat/.test(mine + await page.locator("#view-calculs").innerText())) errs.push(`calculs/${id} : résultat manquant`);
    if (await page.locator("#view-calculs .katex-error").count()) errs.push(`calculs/${id} : formule KaTeX en erreur`);
    await page.click('[data-mode="mien"]');
  }
  await page.evaluate(() => { location.hash = "calculs/hpr"; });
  await page.waitForSelector('[data-one="hpr"]', { timeout: 5000 });
  await page.fill('[data-in="start"]', "1000"); await page.fill('[data-in="end"]', "1 080"); await page.fill('[data-in="income"]', "30");
  if (!(await page.locator("#view-calculs [data-result]").innerText()).includes("11,00")) errs.push("calculs/hpr : le résultat ne suit pas la saisie");
  await view("portefeuille");
  for (const tab of ["cibles", "ordres"]) { await page.click(`[data-tab="${tab}"]`); await width(tab); }
  await page.click('[data-step="mois"]');
  const saved = await page.evaluate(() => localStorage.getItem("fp_gestion_v1"));
  if (!saved || JSON.parse(saved).day < 19) errs.push("la date du jeu n'est pas enregistrée");
  if (saved && saved.length > 20000) errs.push("la sauvegarde est trop lourde : elle ne doit pas contenir les cours");
  await page.reload({ waitUntil: "networkidle" });
  if (await page.locator("[data-profile]:visible").count()) errs.push("le portefeuille n'est pas retrouvé après rechargement");
}

/* ---------- Exécution ---------- */
const { programme, mods } = await loadQuantModules();
checkSchema(programme, mods);
checkIdsAndLinks(programme, mods);
const projects = opt.file ? [] : await loadProjects(programme, mods);
checkKatex([...mods, ...projects]);
if (!opt.file) {
  await checkSyntheses({ name: "CFA", folder: "cfa/data", pattern: /^t\d+.*\.json$/, english: true });
  await checkSyntheses({ name: "FRM", folder: "frm/data", pattern: /\.json$/, inlineQcm: true });
  checkGestion();
  await checkEntretiens();
  const allFiles = await walk(ROOT);
  checkForbiddenFiles(allFiles);
}
if (opt.python) { await checkCode([...mods, ...projects]); await checkProjectCode(projects); }
if (opt.browser && !opt.file) await checkPages();

if (warnings.length) { console.log(`\n${warnings.length} avertissement(s) :`); warnings.forEach(w => console.log(`  ⚠ ${w}`)); }
if (errors.length) {
  console.error(`\n✗ ${errors.length} erreur(s) :`);
  errors.forEach(e => console.error(`  ✗ ${e}`));
  process.exit(1);
}
console.log("\n✓ npm run check : tout est vert.");
process.exit(0); // la session R garde un fil d'exécution ouvert
