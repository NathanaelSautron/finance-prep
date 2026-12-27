#!/usr/bin/env node
// Prépare la vérification indépendante d'un module quant.
// Usage : node scripts/feuille-verif.mjs quant/data/mNN-<slug>.json [--out <dossier>] [--seed <entier>]
//
// Écrit trois fichiers HORS du dépôt (par défaut ../finance-verif/<id>/) :
//   feuille.md   énoncés SANS réponses, options mélangées : à donner au vérificateur (partie 1) ;
//   partie2.md   texte du cours (énoncés, hypothèses, preuves, limites…) pour la relecture de rigueur,
//                à ne donner qu'APRÈS que le vérificateur a rendu ses réponses de la partie 1 ;
//   cle.json     corrigé privé (lettres et résultats) : le vérificateur ne doit JAMAIS l'ouvrir.
// Le vérificateur travaille dans une conversation séparée, sans accès au dépôt ni à cle.json.
// L'auteur compare ensuite ses réponses à cle.json.

import { setupSql } from "../shared/js/py-harness.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const file = args.find(a => a.endsWith(".json"));
if (!file) {
  console.error("Usage : node scripts/feuille-verif.mjs quant/data/mNN-<slug>.json [--out <dossier>] [--seed <entier>]");
  process.exit(1);
}
const opt = (name, def) => (args.includes(name) ? args[args.indexOf(name) + 1] : def);
const mod = JSON.parse(fs.readFileSync(file, "utf8"));
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.resolve(opt("--out", path.join(ROOT, "..", "finance-verif", mod.id)));
if (out.startsWith(ROOT + path.sep)) {
  console.error("Le dossier de sortie doit être hors du dépôt : le corrigé ne doit jamais être commité.");
  process.exit(1);
}
fs.mkdirSync(out, { recursive: true });

// Mélange reproductible (mulberry32)
let a = Number(opt("--seed", "7")) >>> 0;
const rand = () => {
  a = (a + 0x6d2b79f5) >>> 0;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const shuffle = n => {
  const idx = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx;
};
const L = "ABCDE";

const key = {};
const sheet = [
  `# Feuille de vérification ${mod.shortCode} (sans réponses)`, "",
  "Pour chaque question : calcule ou raisonne toi-même, donne la lettre de la bonne réponse, et signale toute question ambiguë, sans bonne réponse ou avec plusieurs bonnes réponses.", ""
];
const item = (tag, q, o, ans) => {
  const idx = shuffle(o.length);
  key[tag] = L[idx.indexOf(ans)];
  sheet.push("", `**${tag}.** ${q}`, "", ...idx.map((j, i) => `- ${L[i]}. ${o[j]}`));
};
sheet.push("", "## A. Questions de contrôle du cours");
mod.steps.forEach(s => item(s.id, s.check.q, s.check.o, s.check.a));
sheet.push("", "## B. QCM");
mod.qcm.forEach(q => item(q.id, q.q, q.o, q.a));
sheet.push("", "## C. Calculs : donne le résultat final chiffré");
mod.calculations.forEach(c => {
  sheet.push("", `**${c.id}.** ${c.title} : ${c.prompt}`, "", ...c.inputs.map(i => `- ${i.label} : ${i.value}`));
  key[c.id] = c.answer;
});
sheet.push("", "## D. Formules : pour chaque exemple, recalcule le résultat");
mod.formulas.forEach(f => {
  sheet.push("", `**${f.id}.** ${f.name} : $${f.latex}$. Données : ${f.example.given}`);
  key[f.id] = f.example.result;
});
sheet.push("", "## E. Exemples du cours : recalcule chaque nombre annoncé");
mod.steps.forEach(s => sheet.push("", `**${s.id}** :`, "", s.example));
sheet.push("", "## F. Exercices de code : exécute la solution et compare chaque chiffre annoncé à la sortie réelle");
mod.python.forEach(p => sheet.push("", `### ${p.id}`, "", p.context, "", ...(p.tables ? ["Tables :", "", "```sql", setupSql(p.tables), "```", ""] : []), `\`\`\`${p.language || "python"}`, p.solution, "```", "", `Chiffres annoncés : ${p.explain}`, ...(p.expected ? ["", "Sortie annoncée :", "", "```", p.expected, "```"] : []), "", "Tests :", "", "```", p.tests, "```"));

const p2 = [`# Partie 2 : relecture de rigueur du cours ${mod.shortCode}`];
mod.steps.forEach(s => {
  p2.push("", `## ${s.id} — ${s.title}`, "", "### Intuition", s.intuition, "", "### Énoncé", s.statement, "", "### Hypothèses", ...s.assumptions.map(x => `- ${x}`));
  if (s.proof) p2.push("", "### Preuve", s.proof);
  p2.push("", "### Limites", s.limits);
});
p2.push("", "## Formules : hypothèses et pièges", ...mod.formulas.map(f => `- **${f.name}** $${f.latex}$ ; hypothèses : ${(f.assumptions || []).join(" ")} ; piège : ${f.pitfall || ""}`));
p2.push("", "## Labos", ...mod.labs.map(l => `- ${l.title} : ${l.description} À retenir : ${l.takeaway || ""}`));
p2.push("", "## Indices des exercices de code", ...mod.python.map(p => `- ${p.title} : ${p.hints.join(" | ")}`));
p2.push("", "## Flashcards", ...mod.flashcards.map(f => `- ${f.question} → ${f.bullets.map(b => b.text).join(" ; ")}`));
p2.push("", "## Entretien : éléments attendus", ...mod.interview.map(i => `- ${i.question}\n${i.expected.map(e => `  - ${e}`).join("\n")}`));

fs.writeFileSync(path.join(out, "feuille.md"), sheet.join("\n") + "\n");
fs.writeFileSync(path.join(out, "partie2.md"), p2.join("\n") + "\n");
fs.writeFileSync(path.join(out, "cle.json"), JSON.stringify(key, null, 1) + "\n");
console.log(`${Object.keys(key).length} entrées. Fichiers écrits dans ${out} : feuille.md, partie2.md, cle.json (corrigé privé).`);
