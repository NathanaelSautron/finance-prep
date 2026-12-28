/* ============================================================
   finance-prep · shared/js/clang-build.js
   Règles de compilation des exercices C et C++, communes à la
   page (clang-worker.js) et à npm run check.
   ============================================================ */

const LANG = {
  c: { file: "programme.c", args: ["clang", "-std=c17", "-O1", "-Wall"] },
  cpp: { file: "programme.cpp", args: ["clang++", "-std=c++20", "-O2", "-Wall", "-fno-exceptions"] }
};

/**
 * Programme de test : le `main` de l'élève est renommé, celui des tests prend sa place.
 * `#line` garde les numéros de ligne de l'élève dans les messages du compilateur.
 */
export function withTests(lang, code, tests) {
  return `#define main programme_eleve\n#line 1 "${LANG[lang].file}"\n${code}\n#undef main\n#line 1 "tests"\n${tests}\n`;
}

/** Compile `source`. `headers` : fichiers { nom: texte } qu'il peut inclure.
    Renvoie { wasm, log } ; `wasm` est null si la compilation échoue. */
export async function build(runClang, lang, source, onProgress, headers = {}) {
  const { file, args } = LANG[lang];
  const dec = new TextDecoder();
  let log = "";
  const collect = bytes => { if (bytes) log += dec.decode(bytes, { stream: true }); };
  try {
    const files = await runClang([...args, file, "-o", "programme.wasm"], { ...headers, [file]: source }, {
      stdout: collect,
      stderr: collect,
      ...(onProgress ? { fetchProgress: e => onProgress(e.doneLength, e.totalLength) } : {})
    });
    return { wasm: files["programme.wasm"], log };
  } catch (err) {
    if (err && err.files) return { wasm: null, log };
    throw err;
  }
}
