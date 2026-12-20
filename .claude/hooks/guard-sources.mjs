// PreToolUse (Edit|Write|NotebookEdit) : interdit toute écriture dans ../finance-sources/.
import path from "node:path";
import { readHookInput, block, isInside, PROJECT_DIR, SOURCES_DIR } from "./_lib.mjs";

const input = await readHookInput();
const ti = input.tool_input || {};
const target = ti.file_path || ti.notebook_path || ti.path;
if (target) {
  const abs = path.isAbsolute(target) ? target : path.resolve(input.cwd || PROJECT_DIR, target);
  if (isInside(abs, SOURCES_DIR) || /[\\/]finance-sources([\\/]|$)/i.test(abs)) {
    block(`BLOQUÉ : ${abs} est dans finance-sources/, en lecture seule. Les livres ne se modifient pas et ne se copient pas.`);
  }
}
process.exit(0);
