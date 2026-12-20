// PostToolUse (Edit|Write) : valide un fichier modifié dans quant/data/ (schéma, liens, KaTeX).
import path from "node:path";
import { spawnSync } from "node:child_process";
import { readHookInput, block, isInside, PROJECT_DIR } from "./_lib.mjs";

const input = await readHookInput();
const target = (input.tool_input || {}).file_path;
if (!target) process.exit(0);
const abs = path.isAbsolute(target) ? target : path.resolve(input.cwd || PROJECT_DIR, target);
if (!isInside(abs, path.join(PROJECT_DIR, "quant", "data")) || !abs.toLowerCase().endsWith(".json")) process.exit(0);

const isProgramme = path.basename(abs) === "programme.json";
const args = ["scripts/check.mjs", "--no-browser", "--no-python", ...(isProgramme ? [] : ["--file", abs])];
const r = spawnSync(process.execPath, args, { cwd: PROJECT_DIR, encoding: "utf8" });
if (r.status !== 0) {
  block(`Validation échouée pour ${path.relative(PROJECT_DIR, abs)} :\n${(r.stderr || r.stdout).trim().split("\n").slice(-25).join("\n")}`);
}
process.exit(0);
