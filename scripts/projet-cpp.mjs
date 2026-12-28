#!/usr/bin/env node
// Compile et lance un programme C++ d'un projet de synthèse avec le Clang de la page (WebAssembly).
// Le résultat ne dépend donc ni du système ni du compilateur installé.
// Usage : node scripts/projet-cpp.mjs quant/projets/moteur-pricing   (récrit resultats.json et rapport.md)

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "../shared/js/clang-build.js";
import { runWasm } from "../shared/js/wasi.js";

export const REPORTS = ["resultats.json", "rapport.md"];

/** Lance `name` (un .cpp du dossier). `edit(fichier, texte)` peut modifier les en-têtes au passage. Renvoie { ok, compiled, out }. */
export async function runProjectProgram(dir, name, edit = (_, text) => text) {
  const { runClang } = await import("@yowasp/clang");
  const read = f => readFileSync(path.join(dir, f), "utf8");
  const headers = Object.fromEntries(readdirSync(dir).filter(f => f.endsWith(".hpp")).map(f => [f, edit(f, read(f))]));
  const { wasm, log } = await build(runClang, "cpp", read(name), () => {}, headers);
  if (!wasm) return { ok: false, compiled: false, out: log };
  const r = await runWasm(wasm);
  return { ok: r.code === 0 && !log.trim(), compiled: true, out: `${log}${r.out}${r.trap || ""}` };
}

/** Le rapport affiche ses fichiers, faute de disque : on les sépare. */
export async function buildReports(dir) {
  const { ok, out } = await runProjectProgram(dir, "rapport.cpp");
  if (!ok) throw new Error(out.trim().split("\n").slice(-8).join("\n"));
  const parts = out.split(/^=== (.+) ===\n/m).slice(1);
  const files = Object.fromEntries(parts.flatMap((x, i) => (i % 2 ? [] : [[x, parts[i + 1]]])));
  const missing = REPORTS.filter(f => !files[f]);
  if (missing.length) throw new Error(`rapport.cpp n'a pas produit ${missing.join(", ")}`);
  return files;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2];
  if (!dir || !existsSync(path.join(dir, "rapport.cpp"))) {
    console.error("Usage : node scripts/projet-cpp.mjs quant/projets/<dossier>");
    process.exit(1);
  }
  for (const [f, text] of Object.entries(await buildReports(dir))) {
    writeFileSync(path.join(dir, f), text);
    console.log(`${f} écrit`);
  }
}
