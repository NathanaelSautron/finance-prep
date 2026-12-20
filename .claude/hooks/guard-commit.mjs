// PreToolUse (Bash) : bloque un « git commit » si un PDF, un EPUB ou un fichier de finance-sources est indexé.
import { spawnSync } from "node:child_process";
import { readHookInput, block, PROJECT_DIR, FORBIDDEN_EXT } from "./_lib.mjs";

const input = await readHookInput();
const cmd = String((input.tool_input || {}).command || "");
// Repère « git commit », y compris « git -C x commit » ou après && / ;.
if (!/(^|[;&|]\s*|\s)git(\s+-[cC]\s+\S+|\s+--[\w-]+(=\S+)?)*\s+commit\b/.test(cmd)) process.exit(0);

const cwd = input.cwd || PROJECT_DIR;
const git = args => spawnSync("git", args, { cwd, encoding: "utf8" });
const staged = git(["diff", "--cached", "--name-only"]).stdout.split("\n");
// « commit -a » indexe aussi les fichiers suivis modifiés.
const all = /\scommit\b[^;&|]*\s(-a\b|--all\b|-[a-zA-Z]*a[a-zA-Z]*\b)/.test(cmd) ? git(["diff", "--name-only"]).stdout.split("\n") : [];
// « git add … && git commit » dans la même commande : le hook passe avant l'ajout, on inspecte donc ce que « add » indexerait.
const pending = /\bgit\s+add\b/.test(cmd)
  ? [...git(["ls-files", "--others", "--exclude-standard"]).stdout.split("\n"), ...git(["diff", "--name-only"]).stdout.split("\n")]
  : [];
// Fichier interdit nommé explicitement (y compris « git add -f livre.pdf », qui contourne .gitignore).
const named = (cmd.match(/[^\s"']+\.(pdf|epub|mobi|azw3?|djvu|cbz)\b|[^\s"']*finance-sources[^\s"']*/gi) || []);
const bad = [...staged, ...all, ...pending, ...named].filter(f => f && (FORBIDDEN_EXT.test(f) || /finance-sources/i.test(f)));
if (bad.length) {
  block(`BLOQUÉ : commit refusé, fichiers interdits indexés :\n${bad.map(f => `  - ${f}`).join("\n")}\nRetire-les avec : git restore --staged <fichier>. Aucun livre ni extrait ne doit entrer dans l'historique.`);
}
process.exit(0);
