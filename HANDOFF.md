# HANDOFF : reprendre finance-prep avec un autre agent (Antigravity ou autre)

Ce document permet à un agent qui n'est pas Claude Code de reprendre le projet sans rien perdre. Il complète `CLAUDE.md` (les règles), `PROGRESS.md` (l'état) et `TODO-review.md` (les doutes). **Lis ces trois fichiers en entier avant toute action.**

État au 20 décembre 2026.

## 1. Règles qui ne changent pas

Elles sont dans `CLAUDE.md` et s'appliquent à tout agent. Les plus importantes :

1. **Droits.** Les livres sont dans `../finance-sources/`, hors du dépôt, en lecture seule. Rien d'un livre n'entre dans le dépôt, l'historique ou le site : ni extrait, ni figure, ni tableau, ni exercice, ni plan détaillé, ni traduction phrase par phrase. Les explications, exemples, données et exercices sont originaux, et les données sont fictives ou simulées.
2. **Livre exclu.** *Quantitative Finance: An Introduction to Investments, Asset Pricing, and Derivatives* (Princeton UP, 2026) interdit toute ingestion par une IA : ne pas l'ouvrir.
3. **Git.** Ne jamais pousser sur `main` : `main` met le site en ligne. Une branche et une pull request par étape. Ne jamais réécrire l'historique sans l'accord explicite de l'utilisateur.
4. **Progression des visiteurs.** Ne jamais renommer ni vider les clés `localStorage` `fp_amf_v2` et `fp_cfa_v1`.
5. **Validation.** L'auteur d'un module ne valide jamais son propre travail. N'annonce jamais qu'un point est vérifié si tu ne l'as pas exécuté.
6. **Un seul module à la fois.**
7. **Scripts** en Node, jamais en bash : l'utilisateur est sous Windows.

## 2. Ce qui ne fonctionne qu'avec Claude Code, et comment le remplacer

| Mécanisme Claude Code | Rôle | À faire à la main avec un autre agent |
|---|---|---|
| Hook `guard-sources` | bloque toute écriture dans `../finance-sources/` | ne jamais écrire dans ce dossier |
| Hook `guard-commit` | bloque un commit contenant un livre | `npm run check` repère les PDF et EPUB : le lancer avant chaque commit |
| Hook `validate-quant` | valide chaque JSON de `quant/data/` | après chaque modification : `node scripts/check.mjs --file quant/data/mNN-<slug>.json --no-python` |
| Hook `stop-check` | relance `npm run check` en fin de session | lancer `npm run check` avant de déclarer une étape terminée |
| Skills `.claude/skills/*/SKILL.md` | procédures | ce sont des fichiers Markdown ordinaires : les lire et les suivre (`module-quant` pour produire un module, `redaction-quant` pour le style et les notations, `audit-module` pour la liste de contrôle) |
| Sous-agents `.claude/agents/*.md` | rôles séparés (lecteur, auteur, vérificateur, contrôleur d'originalité, testeur) | ouvrir une **conversation d'agent séparée** par rôle, avec le contenu du fichier du rôle comme consigne |

## 3. Installation (Windows)

```bash
npm install
npx playwright install chromium
pip install numpy scipy statsmodels
npm run check
```

`npm run check` exige Python 3 avec numpy, scipy et statsmodels : il exécute réellement les exercices. Il vérifie que chaque solution passe ses tests et que chaque code à trous échoue. Pour un contrôle rapide sans navigateur ni Python : `npm run check:fast`. Pour voir le site : `npm run serve`, puis http://localhost:8000/.

Les six livres utilisables doivent être dans `../finance-sources/`, à côté du dossier du dépôt. Leurs références exactes sont dans `PROGRESS.md`, section « Livres reçus ». Le fichier nommé « Financial Modeling in Practice » contient en réalité *Principles of Financial Modelling* de M. Rees (Wiley, 2018).

## 4. Branches et pull requests

Les pull requests sont **empilées** : chacune part de la précédente. Elles se fusionnent dans l'ordre, après relecture par l'utilisateur.

| Ordre | Branche | Pull request | Contenu | État |
|---|---|---|---|---|
| 1 | `quant-pilote` | #2 | section quant, moteurs, module M3 | prête |
| 2 | `bascule-frm` | #3 | retrait de l'ancienne section, README | prête |
| 3 | `quant-m03-sources` | #4 | M3 relu avec les livres | prête |
| 4 | `quant-m01-outils` | #5 | module M1 | prête |
| 5 | `quant-m02-probas` | voir `PROGRESS.md` | module M2 | **brouillon : corrections à finir (section 5)** |

La branche `archive-frm` est une sauvegarde : ne pas la supprimer.

## 5. Reprendre M2 « Probabilités et statistiques »

Le fichier `quant/data/m02-probas.json` est complet et `npm run check` passe. La vérification indépendante a été faite :

- **32/32 bonnes réponses** sur une feuille sans corrigé ;
- tous les chiffres des exemples, des calculs, des formules et des exercices Python confirmés par exécution ;
- **aucune copie** des livres.

Il reste des corrections, puis une re-vérification. Le statut vaut `pilote` dans le module et dans `programme.json` ; le passer à `publie` seulement à la fin. Les numéros de section des livres sont des pages imprimées.

### 5.1 Erreur à corriger

- **s8, intuition** : la liste des usages du bootstrap cite la « perte maximale » et les quantiles. Or l'étape dit plus loin qu'il échoue pour les statistiques extrêmes. Retirer « perte maximale » et écrire « quantiles modérés ». Le drawdown relève du bootstrap par blocs.

### 5.2 Passage trop proche d'un livre (originalité)

- **s8, exemple et question de contrôle** : trois détails s'enchaînent dans le même ordre que chez Hansen, section 10.6. Ce sont les valeurs répétées ou absentes, la probabilité limite 1 − e⁻¹, et l'idée que le tirage sans remise ne fait que permuter les données. Il faut reformuler à partir de l'exemple propre au module :
  - l'échantillon bootstrap montré contient 6 valeurs distinctes sur 8 ;
  - pour n = 8, chaque observation figure dans un échantillon avec une probabilité 1 − (7/8)⁸ ≈ 65,6 %, soit environ 5,25 valeurs distinctes en moyenne ;
  - retirer la mention de 1 − e⁻¹ ;
  - question de contrôle : huit tirages sans remise parmi les huit rendements redonnent toujours la moyenne de 0,625 %, donc l'écart-type serait nul.

### 5.3 Imprécisions à corriger

- **s1, énoncé et preuve** : la kurtosis est invariante pour tout a ≠ 0. L'asymétrie est inchangée si a > 0 et change de signe si a < 0.
- **s1, limites** : « symétrie ⇒ asymétrie nulle » n'est vrai que si le moment d'ordre 3 existe.
- **s3, limites** :
  - pour ν ≤ 4, la kurtosis estimée croît sans limite avec la taille de l'échantillon ;
  - l'asymétrie négative concerne surtout les **indices** d'actions.
- **s3, exemple** (suggestion) : pour ν = 5, la VaR de la Student réduite et celle de la normale se croisent vers 97,1 %.
- **s5, limites** :
  - préciser que (ln P_T − ln P_0)/T est la moyenne **annualisée**, T en années ;
  - c'est surtout l'asymétrie qui ralentit la convergence du théorème central limite.
- **s6, preuve** : ajouter la condition 0 < k < n, et noter que ℓ'' < 0, donc il s'agit bien d'un maximum.
- **s7** :
  - **énoncé** : remplacer « peut atteindre mα ». La probabilité d'au moins un faux rejet vaut exactement 1 − (1 − α)^m si les tests sont indépendants, et reste toujours ≤ mα. Le risque de première espèce vaut α exactement pour un test exact, approximativement pour un test asymptotique.
  - **limites** : Bonferroni est toujours conservateur, et d'autant plus que les tests sont positivement corrélés.
- **s7, exemple, formule `quant-fm-t-sharpe` et calcul `quant-m02-calc6`** : « 16 ans pour t = 2 » est le t **attendu**. La puissance n'est alors que d'environ 52 %. Pour une puissance de 80 %, il faut environ 31 ans : ((1,96 + 0,84)/0,5)² = 31,4.
- **s8, hypothèses** : ajouter les moments finis. Il faut la variance pour la moyenne, et le moment d'ordre 4 pour la variance ou le ratio de Sharpe.
- **s8, exemple, et formule `quant-fm-bootstrap`** :
  - l'intervalle percentile exact, obtenu par énumération complète, vaut [−1,40 % ; 2,59 %] : écrire « environ [−1,4 % ; 2,6 %] » ;
  - l'écart-type bootstrap idéal vaut exactement σ̂/√n = 1,02 % (σ̂ divisé par n), et non « environ ».
- **Formule `quant-fm-asym-kurt`** : la renommer « Asymétrie et kurtosis en excès », par cohérence avec s1.
- **Exercice `py3-tests-bootstrap`, explication** : « dix ans ne suffisent pas à distinguer… » est trop fort. L'intervalle exclut 0, de peu, et reste très large. Le vrai Sharpe simulé vaut 0,52, contre une estimation de 0,68.
- **Suggestions** :
  - s4, limites : la corrélation « ne suffit pas à décrire » la dépendance dans les queues, plutôt que « ne dit rien » ;
  - s4, preuve : ajouter « presque sûrement » ;
  - s2 : la variance de la Student est infinie pour 1 < ν ≤ 2 ;
  - flashcard `quant-m02-fc10` : c'est la **somme** des carrés des écarts à x̄ qui est plus petite, pas chaque écart.
- **Références** (`furtherReading`, Hansen) :
  - 2.28 s'intitule « limites de la meilleure projection linéaire » ; c'est là que figure l'exemple de corrélation nulle sans dépendance linéaire ;
  - 4.11 traite la correction en n − k, et n − 1 en est le cas sans régresseur ;
  - le ch. 5 traite la vraisemblance dans le seul modèle de régression normale.
- **Facultatif** : la probabilité de perte calculée avec 6 % de rendement moyen coïncide avec un exercice de French (ch. 7). Changer de valeur demanderait de recalculer cinq champs.

### 5.4 Finir M2

1. Appliquer les corrections dans `quant/data/m02-probas.json`. Recalculer en Python tout chiffre modifié.
2. `node scripts/check.mjs --file quant/data/m02-probas.json --no-python`, puis `npm run check`.
3. **Re-vérification indépendante des passages modifiés** :
   - ouvrir une nouvelle conversation d'agent avec le rôle `.claude/agents/verificateur-quant.md` ;
   - lui donner seulement les passages modifiés, avant et après (`git diff`) ;
   - il ne doit lire ni le reste du dépôt ni le corrigé.
4. Mettre à jour `PROGRESS.md` :
   - créer une section « Vérification du module M2 », sur le modèle de M1 ;
   - y inscrire les résultats ci-dessus ;
   - passer le statut à `publie` dans le module et dans `programme.json`.
5. `TODO-review.md` 4.6 liste déjà les références citées de mémoire et les anomalies des livres : retirer la ligne « Corrections restantes » une fois M2 fini.
6. Commit sur `quant-m02-probas`, push, puis sortir la pull request du mode brouillon.

## 6. Procédure pour les modules suivants

Ordre conseillé : M4 Séries temporelles, M5 Portefeuille, puis M6 à M13 (voir `quant/data/programme.json`). Suis `.claude/skills/module-quant/SKILL.md` : sources, plan, rédaction, contrôle automatique, vérification indépendante, originalité, interface, puis pull request. Le module 10 doit fournir un **classeur Excel original**, avec des données fictives.

Vérification indépendante d'un module :

```bash
node scripts/feuille-verif.mjs quant/data/mNN-<slug>.json
```

Le script écrit hors du dépôt, dans `../finance-verif/<id>/`, trois fichiers :

| Fichier | Contenu | Qui le lit |
|---|---|---|
| `feuille.md` | énoncés sans réponses, options mélangées | le vérificateur, d'abord |
| `partie2.md` | texte du cours, pour la relecture de rigueur | le vérificateur, seulement après qu'il a écrit ses réponses |
| `cle.json` | corrigé privé | toi, pour comparer ; jamais le vérificateur |

Pour le contrôle d'originalité, ouvre une autre conversation avec le rôle `.claude/agents/controleur-originalite.md`. Elle compare le JSON du module aux livres, en lecture seule. Corrige chaque écart et note-le dans `PROGRESS.md`.

Rédaction : un générateur Python a servi à écrire les JSON, mais il n'est pas dans le dépôt. **Le JSON est la source de vérité** : on le modifie directement. Le schéma est dans `schemas/quant-module.schema.json`, documenté dans `docs/schema-quant.md`. Pour ajouter un labo, il faut un nouveau type dans `shared/js/lab-engine.js`, en SVG natif et avec des données simulées à graine.

## 7. Points non vérifiés et questions pour l'utilisateur

- **Pyodide et KaTeX par CDN** (`cdn.jsdelivr.net`) n'ont pas pu être testés : le CDN était bloqué dans l'environnement cloud. Il faut cliquer une fois sur « Exécuter » dans chaque exercice, sur le site en ligne ou avec `npm run serve`.
- Les questions encore ouvertes sont listées dans `PROGRESS.md`, section « Questions ouvertes pour l'utilisateur » : origine de certains contenus AMF et CFA, licence, etc.
