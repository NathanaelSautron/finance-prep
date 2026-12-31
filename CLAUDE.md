# finance-prep : consignes pour Claude Code

Site statique publié sur GitHub Pages depuis `main`. Quatre sections de cours : `amf/`, `cfa/`, `frm/` (FRM Part I, reconstruite de zéro en 12/2026), `quant/` (finance quantitative), un simulateur de portefeuille, `gestion/`, et la préparation aux entretiens, `entretiens/`. Le contenu de l'ancienne section FRM (branche `archive-frm`) ne se recycle pas : erreurs connues, origine incertaine. Langue du contenu : français, terme anglais entre parenthèses à la première occurrence.

**Au début de chaque session : lis `PROGRESS.md`. À la fin : mets-le à jour et termine par un bilan de cinq lignes maximum.**

## Mission et priorité

Créer une plateforme d'apprentissage de la finance claire, exacte et originale, autour du **CFA niveau 1** et de la **finance quantitative**. Deux objectifs de même rang : la qualité du **contenu** et celle de la **forme** (lecture, navigation, entraînement, mobile).

**Priorité actuelle (27/12/2026) : la finance quantitative**, puis la suite du CFA. Un module ou un topic à la fois, plan à valider avant de rédiger. N'étends pas AMF sans demande explicite. Un correctif reste possible.

- Un topic à la fois, selon le skill `topic-cfa`. T2 Quantitative Methods sert de modèle.
- L'utilisateur choisit le topic suivant. À défaut, propose : Fixed Income, Ethics, Equities, FSA, Portfolio, Derivatives, Economics, Corporate Finance, Alternatives (poids à l'examen, puis retard du contenu).
- Une demande de forme passe par `concepteur-interface`, sur une branche distincte du contenu.
- Réponds en français, brièvement. Présente les choix qui engagent le projet avant de les appliquer.

Reprise par un autre agent : voir `HANDOFF.md` (et `AGENTS.md`).

## Architecture

- HTML, CSS et JavaScript natifs en modules ES. **Aucun build, aucun framework.** KaTeX et Pyodide par CDN (jsDelivr).
- Une section par dossier : `index.html`, `config.js`, `app.js`, `data/*.json`.
- Moteurs communs dans `shared/js/` :
  - existants : `app-shell`, `quiz-engine` (champ optionnel `oe` : une explication par proposition), `flashcard-engine`, `formula-engine` (champs optionnels `assumptions`, `pitfall`), `calc-engine`, `mindmap-engine`, `simulator-engine`, `storage`, `theme`, `fx`, `utils` ;
  - propres à quant : `course-engine` (cours par étapes, texte riche `$…$`, `**gras**`, `*italique*`), `lab-engine` (labos SVG natifs, données simulées à graine), `python-engine` (exercices de code) et `runtimes` (Pyodide, webR et Clang, chargés au premier clic sur « Exécuter »), `py-harness` (exercices SQL, pytest et projets), `project-engine`, `report-charts` et `zip` (projets de synthèse).
- Styles : `shared/css/base.css`, `course.css` (composants quant), un thème par section `theme-*.css`.
- Simulateur `gestion/` : calculs purs sans DOM dans `gestion/moteur/`, écrans dans `gestion/ecrans/`, tests dans `gestion/tests/` (`node --test gestion/tests/moteur.test.mjs`). Vraies sociétés mais cours simulés, tirés d'une graine : l'écran doit toujours le dire ; tout calcul reçoit une date `t` et ne lit rien au-delà. Conventions de calcul en tête de chaque fichier du moteur. Un calcul long passe par `ecrans/long.js` (Web Worker). Toute proposition (correction, couverture, poids) ouvre « Et si ? », jamais un ordre direct.
- Section `entretiens/` : questions dans `entretiens/data/questions/<thème>.json` (schéma : `schemas/entretien-question.schema.json`), chacune complète en français et en anglais ; chaque chiffre affiché figure dans `calculs`, que `npm run check` recalcule. Type : `tronc: true` (tronc commun), `genre` (`cas` ou `motivation`), sinon propre au métier. Les questions d'entretien Quant restent dans leur module : lien `quant/#module/<id>/interview`. Fiches métiers : `data/metiers.json`. Calcul mental : un type d'exercice est un gabarit de `moteur/gabarits.js` (nombres tirés par graine, réponse, calcul, astuce, erreurs types, FR et EN) ; `moteur/calcul.js` met en forme, lit la réponse et corrige. `moteur/` est sans DOM, tests : `node --test entretiens/tests/*.test.mjs`. Un taux ou un niveau de marché réel exige `verifieLe` et `sourceOfficielle`. Ressources de l'utilisateur : dossier `ressources/` ignoré par Git, jamais publié. Lots et validation : `PROGRESS.md`.
- Progression dans `localStorage` : `fp_amf_v2`, `fp_cfa_v1`, `fp_quant_v1`, `fp_gestion_v1` (graine, date, ordres et réglages, jamais les cours), `fp_entretiens_v1` (langue, auto-évaluations, essais de calcul mental), `fp_frm_v2` (`fp_frm_v1` appartient à l'ancienne section : ni lue ni effacée). **Ne jamais renommer ni vider `fp_amf_v2` et `fp_cfa_v1`.**
- Section quant : `quant/data/programme.json` (21 modules, M0 à M20, 3 parcours) et un fichier par module publié, `quant/data/mNN-<slug>.json`. Schéma : `schemas/quant-module.schema.json`, documenté dans `docs/schema-quant.md`.
- Section FRM : un fichier par domaine dans `frm/data/` (format des synthèses : `docs/synthese-cfa.md`), QCM compris (quatre propositions, `oe` obligatoire). Un nouveau domaine s'ajoute **à la fin** de `moduleFiles` : les scores sont enregistrés selon cette position.
- Projets de synthèse : texte dans `quant/data/projets/pN-<slug>.json`, code téléchargeable et testé dans `quant/projets/<dossier>/` (P1 et P3 en Python, P2 en C++).

## Commandes

```bash
npm install          # une fois : ajv, katex, playwright, webr, clang (développement uniquement)
npx playwright install chromium   # une fois, si le navigateur manque
npm run serve        # http://localhost:8000/
npm run check        # tout : schéma, identifiants, liens, KaTeX strict, synthèses CFA et FRM, PDF/EPUB, Python, pages
npm run check:fast   # sans navigateur ni Python
node scripts/check.mjs --file quant/data/m03-econometrie.json --no-python   # un seul module
node scripts/check.mjs --no-python --page entretiens/   # une seule page
```

Python 3 avec `numpy scipy statsmodels pandas pytest` est requis pour `npm run check` (exécution réelle des exercices).

## Règles sur les droits (non négociables)

1. Les livres sont dans `../finance-sources/`, **hors dépôt, en lecture seule**. Un hook bloque toute écriture dedans, et tout commit contenant un PDF, un EPUB ou un fichier qui en vient.
2. Rien d'un livre n'entre dans le dépôt, l'historique Git ou le site : ni extrait, ni capture, ni figure, ni tableau, ni exercice, ni plan détaillé. Traduire ou reformuler phrase par phrase reste une copie.
3. Les livres fixent le périmètre, l'ordre, la rigueur et les notations. Explications, exemples, données, exercices et graphiques sont **originaux**. Les données sont fictives ou simulées, et étiquetées comme telles.
4. Chaque module finit par « Pour aller plus loin » : auteur, titre, édition, chapitre. N'attribue jamais à un livre ce que tu n'y as pas lu. Une référence citée de mémoire est signalée dans `TODO-review.md`.
5. Fichier protégé ou illisible : le dire, ne rien contourner. Formule mal extraite : regarder la page en image ; doute persistant : `TODO-review.md`. Ne jamais inventer.
6. Les fiches fournies par l'utilisateur suivent les mêmes règles que les livres : hors dépôt, jamais recopiées. Ne publie jamais ses notes personnelles ni ses points faibles.
7. Contenu existant suspect (voir l'audit dans `PROGRESS.md`) : ne pas l'étendre ; ne jamais réécrire l'historique Git sans accord explicite.

## Notations et rédaction

Voir le skill `redaction-quant` : notations unifiées ($n$ observations, $k$ régresseurs hors constante, $p = k + 1$, $X^\top$, $\hat u$ pour les résidus), ton, structure d'une étape, règles d'originalité.

## Organisation du travail

- **Un seul topic CFA ou module Quant à la fois.** CFA : skill `topic-cfa`. Quant : skill `module-quant`, liste de contrôle `audit-module`.
- Sous-agents (`.claude/agents/`) :

| Rôle | CFA | Quant |
|---|---|---|
| Lire les sources, sans rien recopier | `lecteur-sources` | `lecteur-sources` |
| Rédiger | `auteur-cfa`, `redacteur-qcm` | `auteur-module` |
| Vérifier sans voir les réponses | `verificateur-cfa` | `verificateur-quant` |
| Améliorer l'interface | `concepteur-interface` | `concepteur-interface` |
| Tester l'interface | `testeur-interface` | `testeur-interface` |

- Délègue les lectures longues à un sous-agent, qui rend une synthèse. Lance en parallèle seulement des tâches qui ne modifient pas les mêmes fichiers.
- **L'auteur ne valide jamais son propre travail** : la vérification passe par le vérificateur de la section.
- Une branche par étape. Pull request vers `main` seulement quand l'utilisateur la demande. **Ne jamais pousser sur `main`** : `main` met le site en ligne.
- Scripts et hooks en **Node** (l'utilisateur est sous Windows), jamais en bash.
- MCP : Playwright seulement (`.mcp.json`). Sous Windows natif, si le serveur ne démarre pas, remplacer `"command": "npx"` par `"command": "cmd"` et préfixer `args` par `"/c", "npx"`. N'ajoute aucun autre serveur sans l'expliquer à l'utilisateur.

## Hooks (`.claude/settings.json`, scripts dans `.claude/hooks/`)

Les fils d'un projet Claude Code n'exécutent pas ces hooks et ne chargent pas `.mcp.json`. Dans ce cas, applique les mêmes règles à la main : aucun livre ni aucune fiche dans un commit, et `npm run check` avant de terminer.

- `SessionStart` : affiche l'état de `PROGRESS.md`.
- `PreToolUse` Edit|Write|NotebookEdit : bloque l'écriture dans `../finance-sources/`.
- `PreToolUse` Bash : bloque `git commit` si un livre ou un fichier de `finance-sources` serait commité.
- `PostToolUse` Edit|Write : valide un JSON de `quant/data/`.
- `Stop` : `npm run check` ; code 2 en cas d'échec ; anti-boucle (au plus 3 relances, rien à refaire si l'arbre n'a pas changé depuis le dernier succès).

## Définition de « terminé » pour un module Quant

Pour un topic CFA, voir la fin du skill `topic-cfa`.

- `verificateur-quant` a retrouvé 100 % des résultats ; chaque écart a été corrigé ou tranché, et c'est écrit dans `PROGRESS.md`.
- Le code Python s'exécute réellement (`npm run check` le fait) ; les codes à trous échouent aux tests.
- AMF et CFA fonctionnent toujours (test de chargement des pages).
- `npm run check` passe ; `PROGRESS.md` est à jour.
- **N'annonce jamais qu'un point est vérifié si tu ne l'as pas exécuté. S'il reste un doute, écris-le.**
