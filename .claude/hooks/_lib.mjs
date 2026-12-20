// Utilitaires communs aux hooks (Node, compatibles Windows / macOS / Linux).
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PROJECT_DIR = path.resolve(process.env.CLAUDE_PROJECT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), "..", ".."));
export const SOURCES_DIR = path.resolve(PROJECT_DIR, "..", "finance-sources");

export async function readHookInput() {
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  try { return JSON.parse(raw || "{}"); } catch { return {}; }
}

/** Bloque l'action : le message part sur stderr et Claude le reçoit (code 2). */
export function block(message) {
  process.stderr.write(message.endsWith("\n") ? message : `${message}\n`);
  process.exit(2);
}

export const norm = p => path.resolve(p).replace(/\\/g, "/").toLowerCase();
export const isInside = (child, parent) => {
  const c = norm(child);
  const p = norm(parent);
  return c === p || c.startsWith(p.endsWith("/") ? p : `${p}/`);
};
export const FORBIDDEN_EXT = /\.(pdf|epub|mobi|azw3?|djvu|cbz)$/i;
