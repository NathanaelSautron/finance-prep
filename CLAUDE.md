# finance-prep : consignes pour Claude Code

Site statique publié sur GitHub Pages depuis `main`. Trois sections : `amf/`, `cfa/`, `quant/` (finance quantitative). L'ancienne section `frm/` est retirée : il n'en reste qu'une redirection `frm/index.html` vers `quant/` (sauvegarde : branche `archive-frm`). Langue du contenu : français, terme anglais entre parenthèses à la première occurrence.

**Au début de chaque session : lis `PROGRESS.md`. À la fin : mets-le à jour et termine par un bilan de cinq lignes maximum.**

Reprise par un autre agent : voir `HANDOFF.md` (et `AGENTS.md`).

## Architecture

- HTML, CSS et JavaScript natifs en modules ES. **Aucun build, aucun framework.** KaTeX et Pyodide par CDN (jsDelivr).
- Une section par dossier : `index.html`, `config.js`, `app.js`, `data/*.json`.
- Moteurs communs dans `shared/js/` :
  - existants : `app-shell`, `quiz-engine` (champ optionnel `oe` : une explication par proposition), `flashcard-engine`, `formula-engine` (champs optionnels `assumptions`, `pitfall`), `calc-engine`, `mindmap-engine`, `simulator-engine`, `storage`, `theme`, `fx`, `utils` ;
  - propres à quant : `course-engine` (cours par étapes, texte riche `$…$`, `**gras**`, `*italique*`), `lab-engine` (labos SVG natifs, données simulées à graine), `python-engine` (Pyodide chargé au premier clic sur « Exécuter »).
- Styles : `shared/css/base.css`, `course.css` (composants quant), un thème par section `theme-*.css`.
- Progression dans `localStorage` : `fp_amf_v2`, `fp_cfa_v1`, `fp_quant_v1`. **Ne jamais renommer ni vider `fp_amf_v2` et `fp_cfa_v1`.**
- Section quant : `quant/data/programme.json` (13 modules, 3 parcours) et un fichier par module publié, `quant/data/mNN-<slug>.json`. Schéma : `schemas/quant-module.schema.json`, documenté dans `docs/schema-quant.md`.

## Commandes

```bash
npm install          # une fois : ajv, katex, playwright (développement uniquement)
npx playwright install chromium   # une fois, si le navigateur manque
npm run serve        # http://localhost:8000/
npm run check        # tout : schéma, identifiants, liens, KaTeX strict, traces FRM, PDF/EPUB, Python, pages
npm run check:fast   # sans navigateur ni Python
node scripts/check.mjs --file quant/data/m03-econometrie.json --no-python   # un seul module
```

Python 3 avec `numpy scipy statsmodels` est requis pour `npm run check` (exécution réelle des exercices).

## Règles sur les droits (non négociables)

1. Les livres sont dans `../finance-sources/`, **hors dépôt, en lecture seule**. Un hook bloque toute écriture dedans, et tout commit contenant un PDF, un EPUB ou un fichier qui en vient.
2. Rien d'un livre n'entre dans le dépôt, l'historique Git ou le site : ni extrait, ni capture, ni figure, ni tableau, ni exercice, ni plan détaillé. Traduire ou reformuler phrase par phrase reste une copie.
3. Les livres fixent le périmètre, l'ordre, la rigueur et les notations. Explications, exemples, données, exercices et graphiques sont **originaux**. Les données sont fictives ou simulées, et étiquetées comme telles.
4. Chaque module finit par « Pour aller plus loin » : auteur, titre, édition, chapitre. N'attribue jamais à un livre ce que tu n'y as pas lu. Une référence citée de mémoire est signalée dans `TODO-review.md`.
5. Fichier protégé ou illisible : le dire, ne rien contourner. Formule mal extraite : regarder la page en image ; doute persistant : `TODO-review.md`. Ne jamais inventer.
6. Contenu existant suspect (voir l'audit dans `PROGRESS.md`) : ne pas l'étendre ; ne jamais réécrire l'historique Git sans accord explicite.

## Notations et rédaction

Voir le skill `redaction-quant` : notations unifiées ($n$ observations, $k$ régresseurs hors constante, $p = k + 1$, $X^\top$, $\hat u$ pour les résidus), ton, structure d'une étape, règles d'originalité.

## Organisation du travail

- **Un seul module à la fois.** Procédure complète : skill `module-quant`. Liste de contrôle : skill `audit-module`.
- Sous-agents (`.claude/agents/`) : `lecteur-sources` (lecture seule), `auteur-module`, `verificateur-quant` (reçoit les énoncés **sans** les réponses), `controleur-originalite` (lecture seule), `testeur-interface` (MCP Playwright).
- **L'auteur ne valide jamais son propre travail** : la vérification passe par `verificateur-quant` et `controleur-originalite`.
- Branche par étape, pull request par étape. **Ne jamais pousser sur `main`** : `main` met le site en ligne.
- Scripts et hooks en **Node** (l'utilisateur est sous Windows), jamais en bash.
- MCP : Playwright seulement (`.mcp.json`). Sous Windows natif, si le serveur ne démarre pas, remplacer `"command": "npx"` par `"command": "cmd"` et préfixer `args` par `"/c", "npx"`. N'ajoute aucun autre serveur sans l'expliquer à l'utilisateur.

## Hooks (`.claude/settings.json`, scripts dans `.claude/hooks/`)

- `SessionStart` : affiche l'état de `PROGRESS.md`.
- `PreToolUse` Edit|Write|NotebookEdit : bloque l'écriture dans `../finance-sources/`.
- `PreToolUse` Bash : bloque `git commit` si un livre ou un fichier de `finance-sources` serait commité.
- `PostToolUse` Edit|Write : valide un JSON de `quant/data/`.
- `Stop` : `npm run check` ; code 2 en cas d'échec ; anti-boucle (au plus 3 relances, rien à refaire si l'arbre n'a pas changé depuis le dernier succès).

## Définition de « terminé » pour un module

- `verificateur-quant` a retrouvé 100 % des résultats ; chaque écart a été corrigé ou tranché, et c'est écrit dans `PROGRESS.md`.
- `controleur-originalite` n'a plus de remarque (impossible sans accès aux livres : le noter).
- Le code Python s'exécute réellement (`npm run check` le fait) ; les codes à trous échouent aux tests.
- AMF et CFA fonctionnent toujours (test de chargement des pages).
- `npm run check` passe ; `PROGRESS.md` est à jour.
- **N'annonce jamais qu'un point est vérifié si tu ne l'as pas exécuté. S'il reste un doute, écris-le.**
