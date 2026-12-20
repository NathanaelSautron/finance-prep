# PROGRESS : section Finance quantitative

Dernière mise à jour : 20 décembre 2026, phase 3 (module M1).

## Où en est-on

- **Phase 0 (cadrage)** : terminée. Rapport livré dans la conversation ; audit résumé ci-dessous.
- **Phase 1 (pilote)** : en relecture. Configuration Claude Code, dossier `quant/`, module M3 Économétrie complet. Branche `quant-pilote`.
- **Phase 2 (bascule)** : suppression complète de FRM demandée par l'utilisateur le 20/12/2026, faite sur la branche `bascule-frm` (PR empilée sur le pilote). README corrigé : il indique que le contenu AMF et CFA n'est pas original.
- **Phase 3 (un module par session)** : M1 Boîte à outils mathématique rédigé, vérifié et publié sur la branche `quant-m01-outils` (PR empilée sur `quant-m03-sources`).
- **M2 Probabilités et statistiques** : rédigé et vérifié (32/32, chiffres confirmés, aucune copie) sur la branche `quant-m02-probas`, mais **pas terminé**. Une erreur, un passage trop proche de Hansen et une quinzaine d'imprécisions restent à corriger, puis une re-vérification est à faire. Le statut reste `pilote` en attendant.
- **Reprise par un autre agent** (demande de l'utilisateur du 20/12/2026) : tout est dans `HANDOFF.md`. Les procédures de `.claude/` sont réutilisables à la main ; `AGENTS.md` et `.agent/` donnent les consignes aux autres outils.
- **Prochaine étape** : finir M2 (`HANDOFF.md`, section 5), puis M4. Les PR #2 à #5 attendent la relecture de l'utilisateur ; elles sont empilées et se fusionnent dans l'ordre.

## État des modules

| # | Module | Niveau | État |
|---|---|---|---|
| M1 | Boîte à outils mathématique | Socle | **publié** : vérifié 32/32, originalité contrôlée (voir ci-dessous) |
| M2 | Probabilités et statistiques | Socle | **pilote, en cours** : vérifié 32/32 et originalité contrôlée ; corrections listées dans `HANDOFF.md` |
| M3 | Économétrie | Intermédiaire | **pilote** : vérifié, relu avec Hansen, originalité contrôlée (voir ci-dessous) |
| M4 à M13 | voir `quant/data/programme.json` | | à venir |

## Livres reçus (20/12/2026)

Sept PDF ont été transmis dans la conversation. Ils sont hors dépôt et n'existent que dans le conteneur de la session : il faudra les renvoyer dans une nouvelle session. Aucun n'est chiffré, et tous ont une couche texte (pas de scan). Les tailles vont de 3 à 27 Mo : aucune réduction n'est nécessaire, car la lecture se fait par plages de pages, sans copie de travail.

| Livre | Pages | Usage |
|---|---|---|
| B. E. Hansen, *Econometrics* (version PDF de l'auteur, pdfTeX) | 1 043 | M3 : vérifier notations, hypothèses et références |
| M. C. Mariani et I. Florescu, *Quantitative Finance*, Wiley, 2020 (Statistics in Practice) | 476 | M1, modules quant |
| D. French, *Derivatives: Mathematical Foundations for Finance Students*, Routledge, 2026 | 442 | M1, M6 à M8 |
| M. Rees, *Principles of Financial Modelling: Model Design and Best Practices using Excel and VBA*, Wiley, 2018. **Attention** : le fichier s'appelle `financial-modeling-in-practice`, mais ce n'est pas *Financial Modelling in Practice* (Rees, 2008). | 514 | M1, M10 |
| P. H. Beaumont, *Financial Engineering Principles*, Wiley, 2004 | 318 | M1 (duration), dérivés et produits |
| A. Kakkar, A. Sahni et R. Shanmugamani, *Trading Decoded*, 2020 | 244 | M11 à M13 |
| *Quantitative Finance: An Introduction to Investments, Asset Pricing, and Derivatives*, Princeton UP, 2026 | 481 | **écarté** : sa page de copyright interdit toute ingestion par une IA (« Ingestion of any PUP IP for any AI purposes is strictly prohibited »). Il n'est ni lu ni cité comme lu. |

Auteurs, éditeurs et années ont été relevés sur les pages de titre et de copyright le 20/12/2026. Hansen n'a ni éditeur ni année dans le PDF de l'auteur. *Trading Decoded* n'a pas de page de titre en texte : ses auteurs viennent des métadonnées.

## Décisions prises

1. **Livres inaccessibles** : aucun fichier de `../finance-sources/` n'a pu être lu dans l'environnement cloud. Le module M3 est rédigé à partir de connaissances établies ; c'est écrit dans `sourcesNote`, et les références citées de mémoire sont listées dans `TODO-review.md`.
2. **FRM retiré** (phase 2) : dossier `frm/`, thème, mode du simulateur, carte et textes du hub, mentions GARP. `frm/index.html` redirige vers `quant/`. Le contrôle des traces porte sur tout le site (`frmTraces: "all"`). La clé `fp_frm_v1` des visiteurs n'est ni lue ni effacée.
3. **Architecture inchangée** : modules ES natifs, aucun build. Ajouts : `course-engine`, `lab-engine`, `python-engine` ; champs optionnels `oe` (quiz) et `assumptions` / `pitfall` (formules), sans effet sur AMF et CFA.
4. **Branche `archive-frm`** créée et poussée avant toute suppression. Rappel : l'historique Git conserve les fichiers supprimés ; il ne sera jamais réécrit sans accord explicite.
5. Le générateur du module (script Python) reste hors dépôt : le JSON est la source de vérité.

## Vérification du module M3

- **verificateur-quant** a reçu une feuille d'énoncés sans réponses (options mélangées) : **34/34** bonnes réponses (25 QCM, 9 questions de contrôle). Tous les nombres des calculs et des formules ont été retrouvés. Ses simulations confirment :
  - la couverture du labo : classique 80,8 %, HC1 93,3 % ;
  - la taille des tests sur rendements chevauchants : classique 55,7 %, Newey-West 15,7 % ;
  - la limite en probabilité (plim) des MCO dans l'exercice VI : 2,568.
- **Remarques traitées** (précision des hypothèses) :
  - statistique t : loi exacte ou asymptotique selon les hypothèses et l'erreur-type ;
  - biais de variable omise : E[u | x₁, x₂] = 0 ;
  - F : normalité pour la loi exacte, modèles emboîtés ;
  - White : p = k + 1 et exogénéité ;
  - Breusch-Pagan : version nR² de Koenker ;
  - Hausman : k coefficients comparés, version robuste si les erreurs ne sont pas i.i.d. ;
  - Durbin-Watson : conditions des tables ;
  - Newey-West : max(h − 1, 0,75 T^{1/3}) retards, Hansen-Hodrick ;
  - couverture HC1 de 93 à 94 % ;
  - R² ajusté éventuellement négatif.
- **Remarque écartée** : la coquille « ≠ 0. ; » signalée dans la fiche VI venait de la mise en page de la feuille, pas du JSON (contrôlé par recherche).
- **Remarque cosmétique non traitée** : la notation des bruits de l'exercice VI ; le code tire déjà les deux bruits indépendamment.
- **controleur-originalite** (20/12/2026, six livres) : aucune copie ; trois rapprochements avec Hansen jugés sans conséquence.
- **Relecture avec Hansen** (20/12/2026) : table de correspondance des 9 étapes, et corrections appliquées :
  - q03 : l'option fausse est reformulée, et son explication, qui invoquait à tort la normalité, est corrigée ;
  - s2 : version BUE du théorème de Gauss-Markov ;
  - s4 : HC2 et HC3 ;
  - s5 : règle d'Andrews ;
  - s7 : seuils de Stock-Yogo ;
  - s8 : hypothèse des effets aléatoires, biais de Nickell (même à T grand), Hausman comme pré-test ;
  - s9 : hypothèses du facteur de Moulton, G comme taille effective.
  « Pour aller plus loin » : Hansen avec ses sections et 4 références vérifiées dans sa bibliographie. Les chiffres du biais de Nickell donnés par Hansen sont contredits par simulation (voir `TODO-review.md` 4.2) : le module utilise les valeurs simulées.
- **Re-vérification indépendante des passages modifiés** (feuille sans réponses) : QCM q03 retrouvé ; constante d'Andrews (1,387), facteur de Moulton (3,85) et biais de Nickell (−0,079 et −0,036) recalculés ; trois précisions appliquées (portée de la version BUE, hypothèses des effets aléatoires, valeurs exactes du biais). Les seuils de Stock-Yogo ont été lus dans Hansen (tableau 12.4) ; le vérificateur ne les connaît que de mémoire.
- **Python** : les trois solutions passent leurs tests et les trois codes à trous échouent (CPython 3.13). **Pyodide non testé** : le CDN était bloqué ici.
- **Interface** : Chromium à 1280 et 390 px. 13 cartes, filtres de parcours, formules KaTeX sans erreur, labo, questions de contrôle, QCM avec « Pourquoi … est faux ». Pas de débordement, console vide.
- `npm run check` : vert, AMF et CFA compris.

## Vérification du module M1

- **Contenu** : 8 étapes (vecteurs et matrices, systèmes linéaires, valeurs propres, gradient, Taylor, optimisation, lagrangien, marche aléatoire), 2 labos SVG nouveaux (`taylor-bond`, `random-walk`), 3 exercices Python (NumPy, SciPy), 6 calculs, 15 formules, 24 QCM, 16 flashcards, 3 questions d'entretien. Toutes les données sont fictives ou simulées.
- **Sources** : `lecteur-sources` a relevé les sections utiles de French, Hansen (annexe A), Mariani-Florescu, Rees et Beaumont. L'allocation moyenne-variance, le portefeuille de variance minimale et les conditions KKT ne figurent dans aucun livre disponible : ces passages reposent sur des connaissances établies, et c'est écrit dans `sourcesNote`.
- **verificateur-quant** (feuille sans réponses, options mélangées) : **32/32** bonnes réponses (24 QCM, 8 questions de contrôle). Il a aussi retrouvé les 6 calculs et les 15 exemples de formules, à une erreur près.
- **Erreur corrigée** : l'approximation d'ordre 2 de l'obligation valait −7,84 %, pas −7,85 %. Elle apparaissait dans 4 endroits : l'exemple de l'étape 5, q13, le calcul 4 et la fiche de formule.
- **Autres corrections** (relecture de rigueur) :
  - s2 : marché incomplet (pas de réplication hors de l'espace engendré, prix seulement encadré) ; conditionnement plutôt que déterminant ; facteurs bruts dans la condition d'absence d'arbitrage ;
  - s3 : « si et seulement si » ; correction d'une corrélation invalide (plancher positif ou Higham, pas zéro) ;
  - s4 : somme des contributions « aux arrondis près » ; σ_p > 0 ; le bêta retiré de la liste des dérivées ;
  - s5 : erreur en h³ si f est trois fois dérivable ; duration et convexité effectives ; ln(1 + r) ≤ r ;
  - s6 : conditions nécessaires et condition suffisante séparées ;
  - s7 : théorème de l'enveloppe ; le facteur 2 de λ* dépend de la forme de l'objectif ; confusion entre variance et volatilité ;
  - s8 : Donsker, dérive non nulle ;
  - labo : σ√n vient de l'additivité des variances, le TCL ne justifie que la bande ;
  - exercice 3 : valeur théorique de l'AR(1), 21,6 %.
  **Re-vérification indépendante des 28 passages modifiés** : aucun nombre faux (ordre 2 −7,8445 %, erreur 0,0152 point, AR(1) 21,60 %, plancher des valeurs propres testé). Six retouches de formulation appliquées : portefeuille de réplication, κ(A) comme borne, γ > 0 à l'étape 6, « presque sûrement » à l'étape 8, volatilité stationnaire dans l'exercice 3, « avant arrondi ».
- **Non vérifié par le vérificateur** : les chiffres des explications des exercices Python 1 et 2 (11,1 %, −24 %, 10,4 → 10,9 %), dont les données n'étaient pas dans sa feuille. Ils viennent de l'exécution réelle des solutions, et les tests en contrôlent une partie.
- **controleur-originalite** (six livres, sections relevées et recherche de tous les chiffres) : aucune copie. Trois libellés de références corrigés : Hansen A.15 et 8.15, et la remarque sur la duration de Macaulay, qui est de nous et non de French. Cinq rapprochements jugés anodins, avec des données différentes.
- **Python** : les trois solutions passent leurs tests et les trois codes à trous échouent (CPython). **Pyodide non testé** : le CDN est bloqué ici.
- **Interface** : Chromium à 1280 et 390 px, les 9 onglets du module, curseurs des deux labos poussés aux bornes, aucun NaN, console vide. Les bords de la bande du labo marche aléatoire sont tracés en tirets, sinon elle disparaît sous 200 trajectoires.
- `npm run check` : vert, AMF et CFA compris.

## Audit de phase 0 (droits) : en attente de décision

- `cfa/data/media/` : au moins un visuel est une capture de page de manuel (source Bloomberg citée).
- `cfa/data/curriculum-qcm.json` (2 133 items) et `curriculum-annexes.json` (341) : intitulés « Practice Problems », « Pre-test », études de cas nommées.
- `cfa/data/qcm/` (9 220 items) : titres officiels des Learning Modules, 506 artefacts de copier-coller.
- `amf/data/excel-bank.json` (1 830 items) : origine inconnue (« banque Excel fournie »).
- Le README affirmait une originalité inexacte : **corrigé en phase 2** (section « Origine du contenu »). Il n'y a pas de fichier LICENSE.
- **Ne pas étendre ce contenu.** Les questions à l'utilisateur sont listées plus bas.

## Questions ouvertes pour l'utilisateur

1. L'origine de `cfa/data/qcm/` et de la banque Excel AMF.
2. Quand retirer le contenu copié (phase 2 ou 4) ; faut-il réécrire l'historique (seulement avec ton accord) ?
3. La formulation du hub (trois propositions faites en phase 0).
4. Le contenu réglementaire FRM (Bâle, LCR, FRTB) : le supprimer, ou en faire un encadré dans M9 ?
5. Autoriser `cdn.jsdelivr.net` dans l'environnement cloud, pour tester Pyodide et KaTeX.
6. Le choix de la licence.

## Journal

- **20/12/2026, phase 3 (suite)** : module M2 rédigé ; labos `fat-tails` et `clt` ; trois exercices Python ; vérification 32/32 ; originalité contrôlée ; travail arrêté à la demande de l'utilisateur avant les corrections. Script `scripts/feuille-verif.mjs` ajouté ; `HANDOFF.md`, `AGENTS.md` et `.agent/` préparés pour la reprise par un autre agent.
- **20/12/2026, phase 3** : module M1 ; deux labos (`taylor-bond`, `random-walk`) et le traceur `curveSvg` ; vérification 32/32, une erreur et une vingtaine de précisions corrigées ; originalité contrôlée ; données bibliographiques des livres relevées (le fichier « Financial Modeling in Practice » est en fait *Principles of Financial Modelling* de Rees).
- **20/12/2026, phase 2** : FRM retiré entièrement (redirection conservée), hub à trois cartes, README honnête sur l'origine du contenu, contrôle des traces étendu à tout le site ; `npm run check` vert.

- **20/12/2026, phase 1** : configuration Claude Code (CLAUDE.md, 3 skills, 5 agents, 5 hooks testés, `.mcp.json`) ; section `quant/`, moteurs cours, labo et Python ; module M3 ; schéma et `npm run check` ; vérification indépendante 34/34 et 12 précisions d'hypothèses.
- **Phase 0** : audit et rapport de cadrage ; branche `archive-frm`.
