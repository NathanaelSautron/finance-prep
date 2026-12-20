#!/usr/bin/env node
// finance-prep · npm run check
// Vérifications : schéma JSON, identifiants uniques, liens formules ↔ QCM,
// compilation KaTeX stricte, traces FRM, fichiers PDF/EPUB, exécution Python,
// chargement réel des pages dans Chromium.
// Options : --no-browser, --no-python, --file <chemin> (valide un seul module quant).

import { readFile, readdir, writeFile, mkdtemp, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = {
  browser: !args.includes("--no-browser"),
  python: !args.includes("--no-python"),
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
  console.log(`  ${mods.length} module(s) contrôlé(s)`);
}

/* ---------- 2. Identifiants et liens ---------- */
function checkIdsAndLinks(programme, mods) {
  section("Identifiants uniques et liens formules ↔ QCM");
  const seen = new Map();
  const add = (id, where) => {
    if (seen.has(id)) fail(where, `identifiant dupliqué « ${id} » (déjà dans ${seen.get(id)})`);
    else seen.set(id, where);
  };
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
    for (const { where, s } of richStrings(m)) {
      if (!s) continue;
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

/* ---------- 4. Traces FRM ---------- */
async function walk(dir, out = []) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if ([".git", "node_modules"].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p, out); else out.push(p);
  }
  return out;
}

async function checkFrmTraces(allFiles) {
  section(`Traces FRM / GARP (périmètre : ${config.frmTraces})`);
  const scope = config.frmTraces === "all"
    ? allFiles.filter(f => !rel(f).startsWith("frm/") && !/\.(webp|png|jpg|xlsx)$/i.test(f) && !rel(f).startsWith("scripts/") && !rel(f).startsWith(".claude/") && !["PROGRESS.md", "CLAUDE.md", "TODO-review.md"].includes(rel(f)))
    : allFiles.filter(f => /^(quant\/|shared\/js\/(course|lab|python)-engine\.js|shared\/css\/(theme-quant|course)\.css|schemas\/)/.test(rel(f)));
  const re = /\bFRM\b|\bGARP\b|fp_frm_v1|theme-frm/;
  let hits = 0;
  for (const f of scope) {
    const lines = (await readFile(f, "utf8")).split("\n");
    lines.forEach((l, i) => { if (re.test(l)) { hits++; fail(`${rel(f)}:${i + 1}`, `trace FRM : ${l.trim().slice(0, 80)}`); } });
  }
  console.log(`  ${scope.length} fichiers, ${hits} trace(s)`);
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

async function checkPython(mods) {
  section("Exécution réelle des exercices Python");
  const py = findPython();
  if (!py) { fail("python", "Python 3 introuvable : installe-le (avec numpy, scipy, statsmodels) ou lance npm run check:fast"); return; }
  const tmp = await mkdtemp(path.join(os.tmpdir(), "fp-py-"));
  try {
    for (const { file, data: m } of mods) for (const ex of m.python || []) {
      const run = async (code, name) => {
        const f = path.join(tmp, `${ex.id}-${name}.py`);
        await writeFile(f, code, "utf8");
        return spawnSync(py[0], [...py[1], "-I", f], { encoding: "utf8", timeout: 180000, env: { ...process.env, PYTHONIOENCODING: "utf-8" } });
      };
      const ok = await run(`${ex.solution}\n${ex.tests}`, "solution");
      if (ok.status !== 0) {
        const msg = (ok.stderr || "").trim().split("\n").slice(-2).join(" ");
        if (/ModuleNotFoundError/.test(msg)) fail(`${rel(file)} ${ex.id}`, `paquet manquant (${msg}) : pip install ${ex.packages.join(" ")}`);
        else fail(`${rel(file)} ${ex.id}`, `la solution échoue : ${msg}`);
        continue;
      }
      const starter = await run(`${ex.starter}\n${ex.tests}`, "starter");
      if (starter.status === 0) fail(`${rel(file)} ${ex.id}`, "le code à trous passe les tests : les tests ne vérifient rien");
      console.log(`  ✓ ${ex.id}`);
    }
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

/* ---------- 7. Pages dans Chromium ---------- */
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
      for (const p of config.pages) {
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
          const open = page.locator(".qt-open").first();
          if (await open.count()) {
            await open.click();
            for (const t of ["course", "lab", "python", "calc", "formulas", "flashcards", "qcm", "interview", "reading"]) {
              await page.click(`.qt-tab-btn[data-tab="${t}"]`);
              await page.waitForTimeout(80);
              if (!(await page.locator("#qt-panel").innerText()).trim()) errs.push(`onglet ${t} vide`);
            }
            if (await page.locator(".katex-error").count()) errs.push("formule KaTeX en erreur à l'affichage");
          }
        }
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

/* ---------- Exécution ---------- */
const { programme, mods } = await loadQuantModules();
checkSchema(programme, mods);
checkIdsAndLinks(programme, mods);
checkKatex(mods);
if (!opt.file) {
  const allFiles = await walk(ROOT);
  await checkFrmTraces(allFiles);
  checkForbiddenFiles(allFiles);
}
if (opt.python) await checkPython(mods);
if (opt.browser && !opt.file) await checkPages();

if (warnings.length) { console.log(`\n${warnings.length} avertissement(s) :`); warnings.forEach(w => console.log(`  ⚠ ${w}`)); }
if (errors.length) {
  console.error(`\n✗ ${errors.length} erreur(s) :`);
  errors.forEach(e => console.error(`  ✗ ${e}`));
  process.exit(1);
}
console.log("\n✓ npm run check : tout est vert.");
