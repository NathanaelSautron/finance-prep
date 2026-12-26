/* ============================================================
   finance-prep · shared/js/r-run.js
   Exécute un exercice R puis ses tests dans une session webR.
   Partagé par la page (runtimes.js) et par npm run check.
   ============================================================ */

/** Lignes affichées et message d'erreur éventuel, à partir de la sortie de captureR. */
async function readOutput(output) {
  const lines = [];
  let error = null;
  for (const o of output) {
    if (typeof o.data === "string") { lines.push(o.data); continue; }
    const message = String(await (await o.data.get("message")).toString()).trim();
    if (o.type === "error") error = message;
    else lines.push(o.type === "warning" ? `Avertissement : ${message}` : message);
  }
  return { text: lines.join("\n"), error };
}

/**
 * `guard(promise)` permet à l'appelant de borner la durée. Les images sont des ImageBitmap (navigateur seulement).
 * Renvoie { ok, out, images, phase?, error? }.
 */
export async function runRExercise(webR, code, tests, { graphics = true, guard = p => p } = {}) {
  const shelter = await new webR.Shelter();
  let alive = true;
  try {
    // Environnement neuf à chaque exécution, commun au code et à ses tests.
    const env = await guard(shelter.evalR("new.env(parent = globalenv())"));
    const capture = async src => {
      const res = await guard(shelter.captureR(src, { env, throwJsException: false, captureGraphics: graphics ? { width: 480, height: 340 } : false }));
      return { ...(await readOutput(res.output)), images: res.images || [] };
    };
    const main = await capture(code);
    if (main.error) return { ok: false, out: main.text, images: main.images, phase: "code", error: main.error };
    const check = await capture(tests);
    if (check.error) return { ok: false, out: main.text, images: main.images, phase: "tests", error: check.error };
    return { ok: true, out: main.text, images: main.images };
  } catch (err) {
    // Erreur de syntaxe (levée avant l'évaluation) ou session arrêtée par `guard`.
    if (err && err.stopped) { alive = false; throw err; }
    return { ok: false, out: "", images: [], phase: "code", error: String((err && err.message) || err) };
  } finally {
    if (alive) await shelter.purge();
  }
}
