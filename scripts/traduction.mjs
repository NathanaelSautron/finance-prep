#!/usr/bin/env node
/* ============================================================
   finance-prep · scripts/traduction.mjs
   Versions anglaises des synthèses CFA (cfa/data/en/).

   node scripts/traduction.mjs extraire <topic> <dossier>
     Écrit un fichier <chapitre>.fr.txt par synthèse : une entrée « @@ numéro »
     par texte à traduire, dans l'ordre de la page. Les textes sans mots (nombres, formules) sont
     convertis automatiquement et n'y figurent pas.
   node scripts/traduction.mjs controler <topic> <dossier> [chapitre]
     Compare <chapitre>.en.txt au français : clés, nombres, formules, reste de français.
   node scripts/traduction.mjs assembler <topic> <dossier>
     Reconstruit cfa/data/en/<topic>.json à partir des <chapitre>.en.txt.
   ============================================================ */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NOT_TEXT = new Set(["id", "k", "v", "kind", "pos", "group", "qcmSub", "titleEn"]);

/** Empreinte du français : signale une traduction plus ancienne que son original. */
export function sourceHash(s, formulas) {
  const own = formulas.filter(f => f.group === s.id).map(f => [f.id, f.name, f.latex]);
  return createHash("sha256").update(JSON.stringify([s.summary, s.key, s.sections, own])).digest("hex").slice(0, 12);
}

/** Parcourt les textes d'une synthèse ; fn(clé, texte) renvoie le texte de remplacement. */
function mapTexts(node, key, fn) {
  if (typeof node === "string") return fn(key, node);
  if (Array.isArray(node)) return node.map((x, i) => mapTexts(x, `${key}.${i}`, fn));
  if (node && typeof node === "object") {
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, NOT_TEXT.has(k) ? v : mapTexts(v, key ? `${key}.${k}` : k, fn)]));
  }
  return node;
}

const body = s => ({ summary: s.summary, key: s.key, sections: s.sections });

/** Textes sans mots (nombres, heures, formules) : écriture française vers écriture anglaise. */
export function convertNumbers(src) {
  return src
    .replace(/^N°$/, "No.")
    .replace(/^[ \u00a0\u202f]%$/, "%")
    .replace(/^(\d{1,2}) h(?: (\d\d))?$/, (_, h, m) => `${((h - 1) % 12) + 1}:${m || "00"} ${h < 12 ? "a.m." : "p.m."}`)
    .replace(/(?<![A-Za-z])TAE(?![A-Za-z])/g, "EAR")
    .replace(/(\d)\{,\}(\d)/g, "$1.$2")
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/(?<![\d.])(\d{1,3})((?:\\,\d{3})+)(?!\d)/g, (_, a, b) => a + b.replace(/\\,/g, "{,}"))
    .replace(/(?<![\d.,])(\d{1,3})((?:[ \u00a0\u202f]\d{3})+)(?!\d)/g, (_, a, b) => a + b.replace(/[ \u00a0\u202f]/g, ","))
    .replace(/(\d)[ \u00a0\u202f]%/g, "$1%")
    .replace(/([\d.,]*\d)[ \u00a0\u202f]€/g, "€$1");
}

/** Sigles français présents jusque dans les formules. */
const FR_SYMBOLS = /(?<![A-Za-z\\])(RN|CP|CA|BFR|VAN|TRI|BPA|FCP)(?![A-Za-z])/;
const hasFrenchMath = tex => /\\text|\\mathrm|\\operatorname/.test(tex) || FR_SYMBOLS.test(tex);

/** Vrai si le texte ne contient aucun mot à traduire. */
function isWordless(src) {
  if (/[Mkd]€|\$\s*€/.test(src) || hasFrenchMath(src)) return false;
  const bare = src.replace(/\$[^$]*\$/g, " ").replace(/\\[a-zA-Z]+/g, " ");
  return !/\p{L}{2,}/u.test(bare) && !/(?<!\p{L})[àyAa](?!\p{L})/u.test(bare);
}

/** Liste triée des nombres d'un texte, sans tenir compte de l'écriture. */
function numbers(src, lang) {
  let t = src.replace(/\\[,;!: ]/g, m => (m === "\\," ? "\u202f" : " ")).replace(/\\[a-zA-Z]+/g, " ");
  if (lang === "fr") {
    t = t.replace(/\{,\}/g, ".").replace(/(\d),(\d)/g, "$1.$2")
      .replace(/(?<![\d.])\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?!\d)/g, m => m.replace(/\D/g, ""));
  } else {
    t = t.replace(/\{,\}/g, ",").replace(/(?<![\d.])\d{1,3}(?:,\d{3})+(?!\d)/g, m => m.replace(/,/g, ""));
  }
  return (t.match(/\d+(?:\.\d+)?/g) || []).map(Number).sort((a, b) => a - b);
}

/** Formules sans leurs textes ni leurs nombres : ce qui ne doit pas bouger. */
function mathSkeleton(src) {
  return (src.match(/\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/g) || [])
    .map(m => m.replace(/\\(?:text|mathrm)\{[^{}]*\}/g, "T").replace(/\{,\}|\\[,;! ]|\\q?quad|[\s€$\d.,]/g, "")).sort().join(" | ");
}

const FRENCH = /(?<![\p{L}'’-])(le|les|des|une|du|est|sont|dans|avec|pour|sur|qui|que|au|aux|et|ou|donc|moins|taux|prix)(?![\p{L}'’-])|«|»/iu;

function parse(txt) {
  const out = new Map();
  for (const part of txt.replace(/\r/g, "").split(/^@@ /m).slice(1)) {
    const nl = part.indexOf("\n");
    out.set(part.slice(0, nl).trim(), part.slice(nl + 1).replace(/\s+$/, ""));
  }
  return out;
}

/** Associe les numéros d'un fichier traduit aux clés du français. */
function byKey(fr, numbered) {
  const keys = [...fr.keys()];
  return new Map([...numbered].map(([n, t]) => [keys[Number(n) - 1] ?? `n° ${n}`, t]));
}

/** Textes à traduire d'un chapitre : Map(clé, français). */
function entries(mod, s) {
  const list = new Map();
  mapTexts(body(s), "", (k, t) => { if (t.trim() && !isWordless(t)) list.set(k, t); return t; });
  (mod.formulas || []).filter(f => f.group === s.id).forEach(f => {
    list.set(`${f.id}.name`, f.name);
    if (hasFrenchMath(f.latex)) list.set(`${f.id}.latex`, f.latex);
  });
  return list;
}

function compare(fr, en) {
  const errors = [];
  const notes = [];
  for (const [n, [key, src]] of [...fr].entries()) {
    const t = en.get(key);
    const k = `@@ ${n + 1}`;
    if (!t) { errors.push(`${k} : absent ou vide`); continue; }
    const [a, b] = [numbers(src, "fr").join(" "), numbers(t, "en").join(" ")];
    if (a !== b) notes.push(`${k} : nombres différents\n    fr ${a}\n    en ${b}`);
    const wrap = x => (key.endsWith(".latex") ? `$${x}$` : x);
    const [ma, mb] = [mathSkeleton(wrap(src)), mathSkeleton(wrap(t))];
    if (ma !== mb) notes.push(`${k} : formule différente\n    fr ${ma}\n    en ${mb}`);
    const hit = t.replace(/\\text\{([^{}]*)\}/g, " $1 ").replace(/\\[a-zA-Z]+/g, " ").match(FRENCH);
    if (hit) notes.push(`${k} : reste de français ? « ${hit[0]} » dans ${t.slice(0, 90)}`);
    if (/\d\{,\}\d(?!\d\d)|\d\\,\d{3}|\d [%€]/.test(t)) notes.push(`${k} : nombre écrit à la française ? ${t.slice(0, 90)}`);
    if ((src.match(/\*\*/g) || []).length !== (t.match(/\*\*/g) || []).length) notes.push(`${k} : nombre de passages en gras différent`);
  }
  for (const k of en.keys()) if (!fr.has(k)) errors.push(`${k} : clé inconnue`);
  return { errors, notes };
}

async function main() {
  const [cmd, topic, dir, only] = process.argv.slice(2);
  if (!["extraire", "controler", "assembler"].includes(cmd) || !topic || !dir) {
    console.error("Usage : node scripts/traduction.mjs extraire|controler|assembler <topic> <dossier> [chapitre]");
    process.exit(1);
  }
  const mod = JSON.parse(await readFile(path.join(ROOT, "cfa/data", `${topic}.json`), "utf8"));
  const list = mod.syntheses.filter(s => Array.isArray(s.sections) && (!only || s.id === only));
  if (cmd === "extraire") {
    await mkdir(dir, { recursive: true });
    for (const s of list) {
      const e = entries(mod, s);
      const txt = [`# ${s.title} / ${s.titleEn}`, ...[...e.values()].map((t, i) => `@@ ${i + 1}\n${t}`)].join("\n");
      await writeFile(path.join(dir, `${s.id}.fr.txt`), `${txt}\n`);
      console.log(`${s.id} : ${e.size} textes, ${txt.length} caractères`);
    }
    return;
  }
  const out = { syntheses: [], formulas: {} };
  let failed = false;
  for (const s of list) {
    const file = path.join(dir, `${s.id}.en.txt`);
    if (!existsSync(file)) { console.log(`${s.id} : ${file} absent`); failed = true; continue; }
    const fr = entries(mod, s);
    const en = byKey(fr, parse(await readFile(file, "utf8")));
    const { errors, notes } = compare(fr, en);
    if (errors.length) failed = true;
    if (cmd === "controler" || errors.length) {
      console.log(`${s.id} : ${errors.length} erreur(s), ${notes.length} point(s) à regarder`);
      errors.forEach(e => console.log(`  ERREUR ${e}`));
      if (cmd === "controler") notes.forEach(n => console.log(`  ? ${n}`));
    }
    out.syntheses.push({ id: s.id, src: sourceHash(s, mod.formulas || []), title: s.titleEn, ...mapTexts(body(s), "", (k, t) => en.get(k) ?? convertNumbers(t)) });
    (mod.formulas || []).filter(f => f.group === s.id).forEach(f => {
      out.formulas[f.id] = { name: en.get(`${f.id}.name`), latex: en.get(`${f.id}.latex`) ?? convertNumbers(f.latex) };
    });
  }
  if (failed) { process.exitCode = 1; return; }
  if (cmd === "assembler") {
    const dest = path.join(ROOT, "cfa/data/en", `${topic}.json`);
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, `${JSON.stringify(out, null, 1)}\n`);
    console.log(`${path.relative(ROOT, dest)} : ${out.syntheses.length} synthèses, ${Object.keys(out.formulas).length} formules`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
