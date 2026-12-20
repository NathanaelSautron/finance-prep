// SessionStart : affiche l'état de PROGRESS.md (ajouté au contexte de Claude).
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PROJECT_DIR } from "./_lib.mjs";

try {
  const text = await readFile(path.join(PROJECT_DIR, "PROGRESS.md"), "utf8");
  const lines = text.split("\n");
  const end = lines.findIndex((l, i) => i > 0 && /^## Journal/.test(l));
  const head = (end > 0 ? lines.slice(0, end) : lines.slice(0, 60)).join("\n").trim();
  process.stdout.write(`=== PROGRESS.md (état du projet) ===\n${head}\n=== Lis PROGRESS.md en entier avant de commencer, mets-le à jour en fin de session. ===\n`);
} catch {
  process.stdout.write("PROGRESS.md introuvable : crée-le avant toute autre tâche.\n");
}
