/* ============================================================
   finance-prep · shared/js/py-harness.js
   Deux sortes d'exercices s'exécutent grâce à Python sans être de
   simples scripts : une requête SQL (SQLite, fourni avec Python) et
   un fichier de tests lancé par pytest. Ce module fabrique le
   programme Python qui les fait tourner, dans la page
   (runtimes.js) comme dans scripts/check.mjs. Il installe aussi les
   fichiers d'un projet de synthèse, pour qu'un exercice les importe.
   ============================================================ */

const py = value => JSON.stringify(JSON.stringify(value)); // littéral Python contenant du JSON

const sqlValue = v => (v === null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

/** Script SQL qui crée et remplit les tables d'un exercice (champ `tables`). */
export function setupSql(tables) {
  return tables.map(t => {
    const cols = [...t.columns, ...(t.key ? [`PRIMARY KEY (${t.key})`] : [])].join(", ");
    const rows = t.rows.map(r => `(${r.map(sqlValue).join(", ")})`).join(",\n  ");
    return `CREATE TABLE ${t.name} (${cols});\n${rows ? `INSERT INTO ${t.name} VALUES\n  ${rows};` : ""}`;
  }).join("\n");
}

/* Dans les tests d'un exercice SQL : `colonnes`, `lignes`, et `rejouer(sql)`, qui relance la requête
   sur des tables neuves après avoir exécuté `sql` (d'autres lignes, par exemple). */
const sqlProgram = (code, tables) => `
import json as _json, sqlite3 as _sqlite3, time as _time
_REQUETE = _json.loads(${py(code)})
_TABLES = _json.loads(${py(setupSql(tables))})

def _executer(modification=""):
    base = _sqlite3.connect(":memory:")
    try:
        base.executescript(_TABLES + "\\n" + modification)
        fin = _time.monotonic() + 10
        base.set_progress_handler(lambda: int(_time.monotonic() > fin), 100000)
        curseur = base.execute(_REQUETE)
        if curseur.description is None:
            raise RuntimeError("La requête doit renvoyer un tableau : commence par SELECT ou WITH.")
        return [c[0] for c in curseur.description], curseur.fetchmany(500)
    except _sqlite3.Error as erreur:
        texte = str(erreur)
        if "one statement" in texte:
            texte = "une seule requête à la fois : garde un seul point-virgule, à la fin."
        elif "interrupted" in texte:
            texte = "requête arrêtée après 10 secondes."
        raise RuntimeError("SQL : " + texte) from None
    finally:
        base.close()

def rejouer(modification):
    return _executer(modification)[1]

colonnes, lignes = _executer()
def _texte(v):
    return "NULL" if v is None else str(v)
_larg = [max(len(_texte(x)) for x in col) for col in zip(colonnes, *lignes)]
for _l in [colonnes, *lignes]:
    print(" | ".join(_texte(x).ljust(n) for x, n in zip(_l, _larg)).rstrip())
_table_json = _json.dumps({"columns": colonnes, "rows": lignes})
`;

const pytestProgram = code => `
import contextlib as _ctx, io as _io, json as _json, os as _os, re as _re, sys as _sys, tempfile as _tmp
import pytest as _pytest
_SOURCE = _json.loads(${py(code)})
_sys.dont_write_bytecode = True
with _tmp.TemporaryDirectory() as _dossier:
    _fichier = _os.path.join(_dossier, "test_exercice.py")
    with open(_fichier, "w", encoding="utf-8") as _f:
        _f.write(_SOURCE)
    _sortie = _io.StringIO()
    with _ctx.redirect_stdout(_sortie):
        _code_pytest = int(_pytest.main(["-q", "--no-header", "--tb=short", "--color=no", "--import-mode=importlib",
                                         "-p", "no:cacheprovider", "--rootdir", _dossier, _fichier]))
_texte = _re.sub(r" in [0-9.]+s", "", _sortie.getvalue())
print(_re.sub(r" +\\[ *[0-9]+%\\]", "", _texte).strip())
exec(compile(_SOURCE, "exercice.py", "exec"), globals())
`;

/** Écrit les fichiers { nom: texte } dans un dossier temporaire et les rend importables. */
const filesProgram = sources => `
import importlib as _il, json as _json, os as _os, sys as _sys, tempfile as _tmp
_sys.dont_write_bytecode = True
_projet = _tmp.TemporaryDirectory()
for _nom, _texte in _json.loads(${py(sources)}).items():
    with open(_os.path.join(_projet.name, _nom), "w", encoding="utf-8") as _f:
        _f.write(_texte)
_sys.path.insert(0, _projet.name)
_il.invalidate_caches()
`;

/** Programme Python à lancer pour cet exercice : { setup, code, tests }. Un exercice Python ordinaire est rendu tel quel.
    `ex.sources` : fichiers d'un projet, installés par `setup` avant le code. */
export function pythonProgram(ex, code, tests = "") {
  if (ex.sources) return { setup: filesProgram(ex.sources), code, tests };
  if (ex.language === "sql") return { code: sqlProgram(code, ex.tables), tests };
  if (ex.runner === "pytest") return { code: pytestProgram(code), tests: `assert _code_pytest == 0, "au moins un test pytest échoue : lis le rapport ci-dessus"\n${tests}` };
  return { code, tests };
}
