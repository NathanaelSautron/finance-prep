# Synthèses CFA : une page par chapitre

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

Texte riche : `$…$`, `$$…$$`, `**gras**`, `*italique*`. Le gras ne contient pas de formule. Dans une formule, la virgule décimale s'écrit `{,}`.

## Rattachement aux chapitres

Dans un topic riche, chaque flashcard, calcul, formule et carte mentale porte `group`, égal à l'`id` d'une synthèse. La page affiche alors ses formules et ses boutons d'entraînement.

`npm run check` contrôle ces règles, compile les formules et ouvre chaque synthèse de T2 dans un navigateur.

Une formule peut porter `variants`, une liste de `{ "label", "latex" }` : formes équivalentes ou proches, affichées sous la formule principale. Les libellés, variables, hypothèses, exemples et pièges sont en texte brut, sans LaTeX.

Tant qu'un topic n'a pas ses synthèses, `formulaChapters`, une liste de `{ "id", "title" }`, donne les chapitres de ses formules. Les identifiants suivent les readings (`r51`…) : une synthèse du même identifiant prend ensuite la place du titre.
