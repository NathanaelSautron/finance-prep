# Synthèses CFA et FRM : une page par chapitre

La section FRM (`frm/data/*.json`) utilise le même format, sans version anglaise et avec ses QCM dans le même fichier (`qcm[]`).

Chaque synthèse a sa propre page et son adresse : `cfa/#synthese/<topic>/<chapitre>`, par exemple `cfa/#synthese/t02-quant/r05`. Moteur : `shared/js/synthesis-engine.js`. Styles et couleurs des figures : `shared/css/synthesis.css`.

## Deux formats dans `syntheses`

- **Riche** (topic refondu, comme T2) : `id`, `title`, `titleEn`, `summary`, `minutes`, `qcmSub`, `key[]`, `sections[{ id, title, blocks[] }]`.
- **Simple** (autres topics) : `title`, `summary`, `points[]`, `example`. La page s'ouvre aussi, avec un contenu plus court.

`qcmSub` est le nom exact du sous-thème dans `cfa/data/qcm/<topic>.json`.

## Blocs d'une section

| `k` | Champs | Rendu |
|---|---|---|
| `p`, `h` | `x` | paragraphe, sous-titre |
| `ul` | `x[]` | liste |
| `table` | `head[]`, `rows[][]` | tableau |
| `box` | `v` (`ex` ou `piege`), `title`, `blocks[]` | encadré |
| `fig` | `id`, `title`, `caption`, `x`, `y`, `series[]`, et au choix `marks`, `vlines`, `ghosts` | graphique SVG avec survol et tableau des données |
| `link` | `x`, `href` | lien interne contrôlé : `../quant/#module/<id>`, `../cfa/#synthese/<topic>/<chapitre>` ou `#synthese/<domaine>/<chapitre>` ; seul lien externe admis : le code de conduite de GARP |

Texte riche : `$…$`, `$$…$$`, `**gras**`, `*italique*`. Le gras ne contient pas de formule. Dans une formule, la virgule décimale s'écrit `{,}`.

## Version anglaise

Chaque synthèse riche existe aussi en anglais, à la même adresse suivie de `/en` : `cfa/#synthese/t02-quant/r05/en`. Le choix FR / EN du lecteur est gardé dans `synthLang` (`fp_cfa_v1`).

Les textes sont dans `cfa/data/en/<topic>.json`, chargé seulement quand le lecteur choisit l'anglais. Ils ont la même structure que le français : mêmes sections, mêmes blocs, mêmes données de figure. `npm run check` le contrôle et signale les synthèses dont le français a changé depuis la traduction (champ `src`).

Pour une petite retouche, corrige les deux fichiers à la main, puis mets `src` à jour avec la valeur de `sourceHash` (`scripts/traduction.mjs`). Pour traduire un nouveau chapitre ou un chapitre refondu, `scripts/traduction.mjs` extrait les textes, contrôle la traduction et assemble le fichier ; `assembler` a besoin de tous les chapitres du topic. Traduis notre français, jamais un livre ni une fiche.

## Rattachement aux chapitres

Dans un topic riche, chaque flashcard, calcul, étude de cas (`cases`), formule et carte mentale porte `group`, égal à l'`id` d'une synthèse. La page affiche alors ses formules et ses boutons d'entraînement.

`npm run check` contrôle ces règles, compile les formules et ouvre chaque synthèse de T2 dans un navigateur.

Une formule peut porter `variants`, une liste de `{ "label", "latex" }` : formes équivalentes ou proches, affichées sous la formule principale. Les libellés, variables, hypothèses, exemples et pièges sont en texte brut, sans LaTeX.

Tant qu'un topic n'a pas ses synthèses, `formulaChapters`, une liste de `{ "id", "title" }`, donne les chapitres de ses formules. Les identifiants suivent les readings (`r51`…) : une synthèse du même identifiant prend ensuite la place du titre.
