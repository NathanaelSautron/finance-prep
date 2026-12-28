# Format des données de la section Finance quantitative

Schéma de validation : `schemas/quant-module.schema.json` (JSON Schema draft-07, `additionalProperties: false` partout). Contrôle : `npm run check`, ou `node scripts/check.mjs --file quant/data/mNN-<slug>.json --no-python` pour un seul module.

## Trois types de fichiers

- `quant/data/programme.json` : la carte du programme. Elle contient `order` (ordre d'affichage par difficulté, en numéros de modules), `tracks` (trois parcours, avec un ordre conseillé `order` en numéros de modules) et `modules` (21 entrées, M0 à M20).
  - **Un nouveau module s'ajoute toujours à la fin de `modules`**, quel que soit son numéro : la progression enregistrée (`qcmByMod`) dépend de sa position. `displayOrder` (`shared/js/utils.js`) affiche les modules selon `order` : niveaux croissants, prérequis avant le module (contrôlé). Un module absent de `order` s'affiche en dernier ; ajoute son numéro au bon endroit.
  - Chaque entrée a `number`, `id`, `name`, `level`, `prerequisites`, `tracks`, `summary`, `cfa` et `status` (`a-venir`, `pilote`, `publie`).
  - Seul un module publié a un champ `file`. Sans `file`, la carte s'affiche « À venir ».
- `quant/data/mNN-<slug>.json` : un module complet. Son `id`, son `number`, son `level`, ses `tracks` et ses `prerequisites` doivent correspondre à son entrée dans `programme.json` (contrôlé).
- `quant/data/projets/pN-<slug>.json` : un projet de synthèse, listé dans `projects` de `programme.json` (sans `file`, il s'affiche « À venir »). Schéma : `schemas/quant-project.schema.json`.

## Projets de synthèse

- Le code vit dans `quant/projets/<dossier>/`. La page, l'archive .zip et les exercices lisent ces mêmes fichiers : `folder` donne le dossier, `files` la liste à charger. Tout fichier de code (`.py`, `.hpp`, `.cpp`) du dossier doit y figurer. `run` donne les commandes affichées dans l'onglet « Code » et une note.
- Chaque étape a les champs d'une étape de module, plus `modules` (renvois « À revoir ») et `exercise`. L'exercice importe librement les fichiers du projet.
- `exercise.module` nomme le fichier d'où viennent les fonctions du corrigé. Elles doivent être identiques au fichier, à la lettre (contrôlé) : modifie les deux ensemble. Dans la solution, sépare chaque fonction par deux lignes vides.
- Les identifiants d'étape (`s1-p1-…`) et d'exercice sont uniques dans toute la section, car la progression (`stepChecks`, `pyDone`) est commune.
- **Projet en C++** : `exercise.language` vaut `cpp` et l'identifiant commence par `cpp`. L'exercice inclut les fichiers `.hpp` du projet, sauf celui de `module`, qui contient déjà ses fonctions. Chaque bloc du corrigé, hors `#include` et `main`, doit être identique au fichier. Le dossier contient `tests.cpp` et `rapport.cpp`.
- Les fichiers publiés d'un projet C++ viennent du Clang de la page : `node scripts/projet-cpp.mjs quant/projets/moteur-pricing`. `npm run check` les compare à l'octet près et lance `tests.cpp`. `node scripts/fautes-pricing.mjs` glisse 54 fautes dans le moteur, une à la fois, et vérifie que les tests les refusent.
- `rapport.py` écrit `resultats.json` et `rapport.md` ; `graphiques.js` en tire la page « Résultats ». Après un changement du code, relance `python rapport.py`, puis relis tous les chiffres cités dans le texte : ils ne se mettent pas à jour seuls.
- `npm run check` lance les tests du projet et `python rapport.py --verifier`, qui compare tous les résultats aux fichiers publiés.

## Texte riche et texte simple

- **Champs riches** : rendus par `course-engine`. Ils acceptent `$…$` (KaTeX en ligne), `$$…$$` (bloc), `**gras**`, `*italique*` et `` `code` ``. Une ligne vide sépare deux paragraphes ; un paragraphe dont chaque ligne commence par `- ` devient une liste ; un bloc de code s'écrit entre deux lignes ```` ``` ```` (la première peut porter le langage).
  - Champs concernés : `why.text`, `objective`, les champs des étapes, `check.q/o/e/oe`, et `context`, `hints` et `explain` des exercices Python.
- **Champs simples** : affichés par les moteurs existants (formules, calculs, QCM, flashcards), qui échappent le HTML.
  - Pas de LaTeX : écris en Unicode (β̂, σ², ≠, √). Le contrôle rejette un `$` ou une commande `\…` dans ces champs.
  - Exceptions : `latex`, les variables `vars[][0]`, `example.latex` et `steps[].latex` des calculs. Ils sont en LaTeX pur sans `$` et compilés en mode strict.

## Champs d'un module

| Champ | Contenu | Règles |
|---|---|---|
| `id`, `number`, `shortCode` | `m03-econometrie`, 3, `M3` | motifs `^m[0-9]{2}-…`, `^M[0-9]{1,2}$` |
| `name`, `level`, `duration` | nom, `Socle` / `Intermédiaire` / `Avancé`, durée indicative | |
| `prerequisites`, `tracks` | identifiants de modules ; `gestion-actifs`, `derives`, `data-ml` | |
| `status` | `brouillon`, `pilote`, `publie` | |
| `summary`, `objective` | résumé d'une ligne ; objectif (riche) | |
| `sourcesNote` | d'où vient le contenu, et si les livres ont été consultés | obligatoire |
| `why` | `{question, text}` : « Pourquoi c'est utile » | |
| `cfaLink` | `{text, href, label}` : renvoi vers le CFA niveau 1 | facultatif |
| `steps[]` | étapes du cours, au moins 3 | voir ci-dessous |
| `labs[]` | `{id, type, title, description, dataNote, takeaway?}` | `type` existe dans `lab-engine` ; `dataNote` contient « simul » ou « fictiv » |
| `python[]` | exercices à trous, en Python, SQL, R, C ou C++ | voir ci-dessous |
| `calculations[]` | calculs pas à pas (`calc-engine`) | id `quant-mNN-calcK` |
| `formulas[]` | fiches (`formula-engine`) | id `quant-fm-…`, `qcmIds` existants |
| `flashcards[]` | `{id, question, expectation, clues, bullets, hasNum}` | id `quant-mNN-fcK` |
| `qcm[]` | 15 à 25 questions | voir ci-dessous |
| `interview[]` | `{question, expected[], followups[]}` | |
| `furtherReading[]` | `{author, title, edition, chapter, note?}` | référence de mémoire → `TODO-review.md` |

### Étape (`steps[]`)

`{id, title, intuition, example?, statement, assumptions?, proof?, limits?, check}`. L'identifiant suit le motif `s1-mco`.

`check` vaut `{q, o[2..5], a, e, oe}` :
- `a` est l'indice de la bonne option (les options sont mélangées à l'affichage) ;
- `e` explique la bonne réponse ;
- `oe[i]` explique pourquoi l'option `i` est fausse. Une chaîne vide est permise pour la bonne option seulement.

### Exercice Python (`python[]`)

`{id, title, context, dataNote, packages[], starter, solution, tests, hints[], explain?}`.

- `starter` contient au moins un trou `___` ; `solution` n'en contient aucun.
- `tests` contient des `assert` exécutés après le code, dans le même espace de noms.
- `npm run check` exécute `solution + tests` (doit réussir) et `starter + tests` (doit échouer) avec Python local.
- `language` (facultatif) : `python` par défaut, `sql`, `r`, `c` ou `cpp`. L'identifiant commence par `py`, `sql`, `r`, `c` ou `cpp`. Dès qu'un module contient un autre langage que Python, son onglet s'appelle « Code ».
- `expected` (facultatif) : sortie attendue, affichée sous l'exercice et comparée à la sortie réelle par `npm run check`.
- Tests en R : `stopifnot(...)`, dans le même environnement que le code. Tests en C et C++ : un programme avec son propre `main` et des `assert` ; le `main` de l'élève est renommé (`shared/js/clang-build.js`).
- R, C et C++ sont exécutés par webR et Clang (WebAssembly), dans la page comme dans `npm run check`, aux versions fixées dans `package.json` et `shared/js/runtimes.js` : change les deux ensemble.
- **SQL** : `tables` est obligatoire, `[{name, columns, key?, rows}]`, avec des colonnes `"nom TYPE"`. Les tables s'affichent au-dessus de l'éditeur, et la solution est **une seule** requête, exécutée par SQLite. Les tests sont en Python et disposent de `colonnes`, `lignes` (liste de n-uplets) et `rejouer(sql)`, qui renvoie les lignes de la requête après une modification des tables : sers-t'en pour refuser une réponse écrite en dur. SQLite vaut 3.39 dans la page et peut être plus récent en local : n'utilise aucune fonction ajoutée depuis.
- **pytest** : `runner: "pytest"` (Python seulement) lance les fonctions `test_…` du code de l'élève et affiche le rapport ; `tests` s'exécute ensuite dans le même espace de noms.
- Ces deux cas sont transformés en programme Python par `shared/js/py-harness.js`, commun à la page et à `npm run check`.
- `packages` : modules chargés par Pyodide (`numpy`, `scipy`, `statsmodels`, `pandas`, `pytest`).

### QCM (`qcm[]`)

`{id, num, topicSub, q, o[], a, e, oe[]}`. L'identifiant suit le motif `quant-mNN-qKK`.

- `num` vaut `true` pour une question de calcul (carte « Questions de calcul »).
- `oe` a une entrée par option ; chaque option fausse a une explication non vide.
- `quiz-engine` mélange les options et affiche « Pourquoi … est faux » pour la mauvaise option choisie.

## Ce que `scripts/check.mjs` contrôle

1. Schéma, et cohérence avec `programme.json`.
2. Identifiants uniques ; une explication par option fausse ; `qcmIds` des formules existants (avertissement pour un QCM orphelin) ; types de labos connus.
3. KaTeX strict sur tout le LaTeX ; `$` non appariés ; LaTeX interdit dans les champs simples.
4. Aucune trace de l'ancienne section retirée (motifs et périmètre dans `scripts/check.mjs` et `scripts/check.config.json`).
5. Aucun PDF, EPUB ou autre livre, ni fichier de `finance-sources`, sur le disque ou dans Git.
6. Exécution réelle des exercices Python, SQL, R, C et C++, et comparaison à la sortie attendue. Les exercices R, C et C++ sont aussi lancés dans la page.
7. Chargement des pages dans Chromium à 1280 et 390 px.
   - Échec en cas d'erreur JavaScript, d'erreur console, de 404 local, d'onglet vide, de `.katex-error` ou de débordement horizontal.
