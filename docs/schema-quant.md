# Format des données de la section Finance quantitative

Schéma de validation : `schemas/quant-module.schema.json` (JSON Schema draft-07, `additionalProperties: false` partout). Contrôle : `npm run check`, ou `node scripts/check.mjs --file quant/data/mNN-<slug>.json --no-python` pour un seul module.

## Deux types de fichiers

- `quant/data/programme.json` : la carte du programme. Elle contient `tracks` (trois parcours, avec un ordre conseillé `order` en numéros de modules) et `modules` (13 entrées).
  - Chaque entrée a `number`, `id`, `name`, `level`, `prerequisites`, `tracks`, `summary`, `cfa` et `status` (`a-venir`, `pilote`, `publie`).
  - Seul un module publié a un champ `file`. Sans `file`, la carte s'affiche « À venir ».
- `quant/data/mNN-<slug>.json` : un module complet. Son `id`, son `number`, son `level`, ses `tracks` et ses `prerequisites` doivent correspondre à son entrée dans `programme.json` (contrôlé).

## Texte riche et texte simple

- **Champs riches** : rendus par `course-engine`. Ils acceptent `$…$` (KaTeX en ligne), `$$…$$` (bloc), `**gras**` et `*italique*`. Une ligne vide sépare deux paragraphes.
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
| `python[]` | exercices à trous | voir ci-dessous |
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
- `packages` : modules chargés par Pyodide (`numpy`, `scipy`, `statsmodels`, `pandas`).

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
6. Exécution réelle des exercices Python.
7. Chargement des pages dans Chromium à 1280 et 390 px.
   - Échec en cas d'erreur JavaScript, d'erreur console, de 404 local, d'onglet vide, de `.katex-error` ou de débordement horizontal.
