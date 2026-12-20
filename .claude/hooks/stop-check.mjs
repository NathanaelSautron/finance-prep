// Stop : lance « npm run check » ; en cas d'échec, renvoie le code 2 pour que Claude corrige.
// Anti-boucle : (1) stop_hook_active ; (2) au plus 3 relances consécutives ; (3) rien à revérifier si l'arbre n'a pas changé depuis le dernier succès.
import { spawnSync } from "node:child_process";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { readHookInput, block, PROJECT_DIR } from "./_lib.mjs";

const MAX_RETRIES = 3;
const stateDir = path.join(PROJECT_DIR, ".claude", "state");
const stateFile = path.join(stateDir, "stop-check.json");
const input = await readHookInput();
const state = JSON.parse(await readFile(stateFile, "utf8").catch(() => "{}"));
const save = s => mkdir(stateDir, { recursive: true }).then(() => writeFile(stateFile, JSON.stringify(s)));

const git = a => spawnSync("git", a, { cwd: PROJECT_DIR, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }).stdout || "";
// Empreinte de l'arbre : commit, modifications indexées et non indexées, et CONTENU des fichiers non suivis
// (git diff les ignore : sans eux, un module neuf cassé passerait pour inchangé).
const hash = crypto.createHash("sha1");
hash.update(git(["rev-parse", "HEAD"]) + git(["status", "--porcelain"]) + git(["diff"]) + git(["diff", "--cached"]));
for (const f of git(["ls-files", "--others", "--exclude-standard", "-z"]).split("\0").filter(Boolean).sort()) {
  hash.update(f + "\0");
  hash.update(await readFile(path.join(PROJECT_DIR, f)).catch(() => Buffer.alloc(0)));
}
const fingerprint = hash.digest("hex");

if (state.lastGreen === fingerprint) process.exit(0);
if (input.stop_hook_active && (state.failures || 0) >= MAX_RETRIES) {
  await save({ ...state, failures: 0 });
  process.stderr.write(`npm run check échoue encore après ${MAX_RETRIES} tentatives : arrêt pour éviter une boucle. Signale l'échec à l'utilisateur.\n`);
  process.exit(0);
}

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const r = spawnSync(npm, ["run", "check", "--silent"], { cwd: PROJECT_DIR, encoding: "utf8", shell: process.platform === "win32" });
if (r.status === 0) {
  await save({ lastGreen: fingerprint, failures: 0 });
  process.exit(0);
}
await save({ ...state, failures: (input.stop_hook_active ? (state.failures || 0) : 0) + 1 });
// Les erreurs de check.mjs sortent sur stderr : on les montre en priorité, sinon la fin de stdout.
const errText = (r.stderr || "").trim() || (r.stdout || "").trim().split("\n").slice(-30).join("\n");
block(`npm run check échoue. Corrige avant de terminer (ou explique pourquoi c'est impossible) :\n${errText.split("\n").slice(0, 40).join("\n")}`);
