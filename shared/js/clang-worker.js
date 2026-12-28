/* ============================================================
   finance-prep · shared/js/clang-worker.js
   Worker : compile (action "build") ou exécute (action "run") un
   programme C/C++. L'exécution a lieu dans un worker jetable, que
   la page peut arrêter si le programme boucle sans fin.
   ============================================================ */

import { build } from "./clang-build.js";
import { runWasm } from "./wasi.js";

let clang = null;

self.addEventListener("message", async ({ data }) => {
  const { id, action } = data;
  try {
    if (action === "run") {
      self.postMessage({ id, result: await runWasm(data.wasm) });
      return;
    }
    if (!clang) clang = await import(data.url);
    const progress = (done, total) => self.postMessage({ id, progress: done / total });
    self.postMessage({ id, result: await build(clang.runClang, data.lang, data.source, progress, data.headers) });
  } catch (err) {
    self.postMessage({ id, error: String((err && err.message) || err) });
  }
});
