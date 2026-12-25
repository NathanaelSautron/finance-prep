# PROGRESS : finance-prep

Dernière mise à jour : 25 décembre 2026, priorité CFA : consignes, agents et skill `topic-cfa`.

## Où en est-on

- **Phase 0 (cadrage)** : terminée. Rapport livré dans la conversation ; audit résumé ci-dessous.
- **Phase 1 (pilote)** et **Phase 2 (bascule)** : fusionnées dans `main` (PR #2 à #4).
- **Phase 3 (un module par session)** : M1 Boîte à outils mathématique et M2 Probabilités et statistiques publiés et fusionnés dans `main` (PR #5 et #6). M4 Séries temporelles rédigé, vérifié et publié sur la branche `quant-m04-series`.
- **Reprise par un autre agent** (demande de l'utilisateur du 20/12/2026) : tout est dans `HANDOFF.md`. Les procédures de `.claude/` sont réutilisables à la main ; `AGENTS.md` et `.agent/` donnent les consignes aux autres outils.
- **Priorité (25/12/2026)** : la partie CFA. Quant est en pause ; les modules M5 à M10 sont sur la branche `quant-m05-m10-main`, non fusionnée, originalité non comparée aux livres.

## Refonte CFA topic par topic (demande du 25/12/2026)

L'utilisateur fournit ses fiches ; on refait un topic à la fois : synthèses, cartes mentales, flashcards, calculs, formules. **Une synthèse n'est plus un menu déroulant, mais une page entière** avec son adresse (format et règles : `docs/synthese-cfa.md`).

| Topic | État |
|---|---|
| T2 Quantitative Methods | **refondu et fusionné** (PR #14) : 11 synthèses, 11 cartes mentales, 123 flashcards, 16 calculs, 43 formules, 9 figures |
| T1, T3 à T10 | anciennes synthèses, ouvertes aussi en page entière ; contenu à refaire |

- **Sources** : 11 fiches de révision fournies par l'utilisateur. Elles restent hors dépôt et ont seulement servi à fixer le périmètre, l'ordre et les pièges. Textes, exemples et chiffres sont originaux ; les données sont fictives ou simulées.
- **Remplacé** : les 21 anciennes synthèses de T2, issues d'une extraction de PDF abîmée. Les identifiants des 8 flashcards, 3 calculs et 5 formules d'origine sont conservés, donc la progression des visiteurs aussi.
- **verificateur-quant** (énoncés sans réponses) : 76 énoncés recalculés, puis 23 après réécriture des exemples ; aucun écart de calcul. Un énoncé de la première feuille était ambigu (taux effectif de 6 % affiché) ; il est confirmé dans la seconde. Les derniers ajustements (indice à quatre titres, T-bill à 120 jours) n'ont été recalculés que par script de l'auteur.
- **controleur-originalite** : premier passage non validé (12 reprises graves, une vingtaine de moyennes). Les 12 graves et la plupart des moyennes ont été réécrites. Second passage : 1 grave et 4 moyennes restantes, corrigées ensuite comme demandé, sans troisième passage. La partie anglaise des fiches n'a pas été comparée en détail.
- **Écarts assumés avec les fiches** : s² est sans biais, mais pas s ; 2y1y se lit « départ, puis durée » ; sous le modèle lognormal, exp(ln S₀ + (μ − σ²/2)T) est la médiane, pas la moyenne ; Cholesky est une factorisation, pas une copule ; le nombre de covariances croît comme le carré de n.
- **Technique** : `shared/js/synthesis-engine.js`, `shared/css/synthesis.css` ; champ `group` (chapitre) sur les cartes, calculs, formules et flashcards ; clé `synthRead` ajoutée dans `fp_cfa_v1` sans toucher au reste ; `npm run check` contrôle les données CFA et ouvre chaque page de T2.
- **Reste sur T2** : QCM originaux, et troisième passage d'originalité sur les derniers passages corrigés.
- **Prochaine étape** : topic choisi par l'utilisateur. Proposition : T7 Fixed Income.

### État mesuré de la partie CFA (25/12/2026)

« Suspects » : QCM contenant au moins un caractère parasite (comptage automatique, à confirmer à la lecture).

| Topic | Poids | Synthèses | Flashcards | Calculs | Formules | QCM | Suspects |
|---|---|---|---|---|---|---|---|
| T1 Ethical and Professional Standards | 10–15 % | 3 | 8 | 0 | 0 | 907 | 0 |
| T2 Quantitative Methods | 11–14 % | 11 | 123 | 16 | 43 | 998 | 217 |
| T3 Economics | 6–9 % | 15 | 6 | 2 | 3 | 727 | 37 |
| T4 Financial Statement Analysis | 11–14 % | 28 | 8 | 3 | 4 | 1071 | 31 |
| T5 Corporate Finance | 6–9 % | 12 | 6 | 2 | 3 | 636 | 30 |
| T6 Equities | 11–14 % | 20 | 8 | 3 | 4 | 1087 | 122 |
| T7 Fixed Income | 11–14 % | 3 | 8 | 3 | 4 | 1701 | 124 |
| T8 Derivatives and Risk Management | 6–9 % | 2 | 6 | 3 | 3 | 908 | 290 |
| T9 Alternative Investments | 6–9 % | 2 | 6 | 0 | 2 | 638 | 18 |
| T10 Portfolio Construction | 8–12 % | 2 | 8 | 2 | 4 | 547 | 56 |

Presque tous les QCM de `cfa/data/qcm/` sont en anglais, et leur origine reste à éclaircir (voir l'audit ci-dessous). Ne pas les réparer un par un : écrire des questions originales par chapitre, puis retirer les anciennes **avec l'accord de l'utilisateur**.

## État des modules

| # | Module | Niveau | État |
|---|---|---|---|
| M1 | Boîte à outils mathématique | Socle | **publié** : vérifié 32/32, originalité contrôlée (voir ci-dessous) |
| M2 | Probabilités et statistiques | Socle | **publié** : vérifié 32/32, corrections revérifiées, originalité contrôlée (voir ci-dessous) |
| M3 | Économétrie | Intermédiaire | **pilote** : vérifié, relu avec Hansen, originalité contrôlée (voir ci-dessous) |
| M4 | Séries temporelles | Intermédiaire | **publié** : vérifié 32/32, relecture de rigueur appliquée ; originalité non contrôlée (livres absents) |
| M5 à M13 | voir `quant/data/programme.json` | | à venir |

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

## Vérification du module M2

- **Contenu** : 8 étapes (moments, lois usuelles, queues épaisses, dépendance, estimation, maximum de vraisemblance, tests et tests multiples, bootstrap), 2 labos SVG nouveaux (`fat-tails`, `clt`), 3 exercices Python (NumPy, SciPy), 6 calculs, 15 formules, 24 QCM, 16 flashcards, 3 questions d'entretien. Toutes les données sont fictives ou simulées.
- **Sources** : croisé avec Hansen, French, Mariani-Florescu et Rees ; notions absentes des livres disponibles signalées dans `sourcesNote` et `TODO-review.md` 4.6 (avec trois références citées de mémoire : Efron-Tibshirani, Lo, Harvey-Liu-Zhu, et quatre anomalies relevées dans les livres).
- **verificateur-quant** (feuille sans réponses, options mélangées) : **32/32** bonnes réponses (24 QCM, 8 questions de contrôle), tous les chiffres des exemples, calculs, formules et exercices Python confirmés par exécution.
- **Erreur corrigée** : contradiction à l'étape 8 (`s8.intuition`), où la « perte maximale » figurait dans les usages du bootstrap simple alors que `s8.limits` indique qu'il échoue pour les extrêmes (retirée de `s8.intuition`, « quantiles modérés », et renvoi du drawdown au bootstrap par blocs dans `s8.limits`).
- **Originalité** (`controleur-originalite`, six livres) : aucune copie. Un passage de `s8` (`s8.example` et `s8.check`) trop proche de l'enchaînement de Hansen 10.6 a été reformulé autour de l'exemple propre au module (6 valeurs distinctes sur 8, probabilité $1 - (7/8)^8 \approx 65{,}6\,\%$, retrait de $1 - e^{-1}$, question de contrôle sur la moyenne 0,625 % sans remise). Trois libellés de références Hansen précisés (2.28, 4.11, ch. 5).
- **Autres corrections** (relecture de rigueur) :
  - `s1` : invariance de la kurtosis pour tout $a \neq 0$, signe de l'asymétrie pour $a < 0$, existence du moment d'ordre 3 pour symétrie $\Rightarrow$ asymétrie nulle ;
  - `s2` : variance infinie de la Student pour $1 < \nu \leq 2$ ;
  - `s3` : croisement des VaR Student réduite ($\nu = 5$) et normale vers 97,1 %, asymétrie négative des **indices** d'actions, kurtosis estimée qui croît sans limite pour $\nu \leq 4$ ;
  - `s4` : « presque sûrement » dans la preuve, « ne suffit pas à décrire » dans les limites ;
  - `s5` : moyenne **annualisée** ($T$ en années), rôle premier de l'asymétrie sur la vitesse du TCL ;
  - `s6` : condition $0 < k < n$ et concavité stricte $\ell'' < 0$ ;
  - `s7`, `quant-m02-calc6`, `quant-fm-t-sharpe`, `quant-m02-fc15` : $1 - (1-\alpha)^m \leq m\alpha$, test exact vs asymptotique, conservatisme de Bonferroni, distinction entre $t$ **attendu** de 2 à 16 ans (puissance $\approx 52\,\%$) et environ 31 ans pour 80 % de puissance ;
  - `s8`, `quant-fm-bootstrap` : hypothèse de moments finis, écart-type bootstrap idéal exact $\hat\sigma/\sqrt n = 1{,}02\,\%$, intervalle percentile exact par énumération complète $[-1{,}40\,\%\,;\,2{,}59\,\%]$ ;
  - `quant-fm-asym-kurt` renommée « Asymétrie et kurtosis en excès », `quant-m02-fc10` (somme des carrés des écarts), `py3-tests-bootstrap` (vrai Sharpe simulé 0,52 contre 0,68, intervalle excluant 0 de peu mais très large).
- **Re-vérification indépendante des passages modifiés** (`verificateur-quant` neuf, sans accès au dépôt ni au corrigé) : question de contrôle `s8.check` retrouvée, aucun nombre faux (croisement 97,08 %, puissance 51,6 % / 51,2 %, $T_{80\,\%} = 31{,}4$ ans, énumération exacte des $8^8$ tirages $[-1{,}40\,\%\,;\,2{,}59\,\%]$, simulation `py3` confirmée). Deux retouches de formulation appliquées : « soit environ 31 ans » (`s7.example`) et « corrélation nulle malgré une dépendance non linéaire » (`furtherReading`, Hansen 2.28).
- **Python** : les trois solutions passent leurs tests et les trois codes à trous échouent (CPython 3.12). **Pyodide non testé** (CDN).
- **Interface** : Chromium à 1280 et 390 px, les 9 onglets de M2, curseurs des deux labos (`fat-tails`, `clt`) poussés aux bornes, aucun NaN, aucune erreur KaTeX, console vide. Correction CSS pour mobile (`max-width: 100%` sur `.fp-select` dans `shared/css/base.css` et `minmax(0, 1fr)` sur `.qt-lab-grid` dans `shared/css/course.css`) supprimant tout débordement horizontal à 390 px.
- `npm run check` : vert, AMF et CFA compris.

## Vérification du module M4

- **Contenu** : 8 étapes (stationnarité et bruit blanc, AR(1) et AR(p), MA(q) et ARMA(p,q), racine unitaire et régression fallacieuse, cointégration et ECM, VAR et causalité de Granger, ARCH et GARCH(1,1), asymétrie de volatilité et évaluation hors échantillon), 2 labos SVG nouveaux (`ar1-acf`, `garch-vol`), 3 exercices Python (NumPy, SciPy, statsmodels), 6 calculs, 15 formules, 24 QCM, 16 flashcards, 3 questions d'entretien. Toutes les données sont fictives ou simulées.
- **Sources et originalité** : les livres de `../finance-sources/` n'étaient pas accessibles dans cet environnement. Le module a été rédigé à partir de connaissances établies ; c'est indiqué dans `sourcesNote`, les 4 références de « Pour aller plus loin » (Hamilton, Tsay, Lütkepohl, Hansen) sont listées comme citées de mémoire dans `TODO-review.md` 4.7, et le contrôle d'originalité par `controleur-originalite` n'a pas pu être effectué.
- **verificateur-quant** (Partie 1, feuille sans réponses générée par `scripts/feuille-verif.mjs --seed 19`, options mélangées) : **32/32** bonnes réponses (24 QCM, 8 questions de contrôle), 100 % des chiffres des 6 calculs, 15 exemples de formules, 8 exemples du cours et 3 sorties Python confirmés par exécution.
- **Relecture de rigueur** (`verificateur-quant`, Partie 2 sur `partie2.md`) : aucune erreur grave ; 1 remarque moyenne, 5 mineures et 1 coquille toutes appliquées :
  - labo `ar1-acf` (`lab-engine.js` et `m04-series.json`) : préciser $\phi > 0$ pour le biais vers le bas de $\hat\phi$, la demi-vie et la dérive loin de la moyenne ;
  - `s4` : normalisation par $T\sigma_\varepsilon^2$ dans la preuve, coquille « asymptotiquement » corrigée ;
  - `s5` : distinguer le système VECM du théorème de représentation de Granger ($j \ge 1$) de l'équation conditionnelle ECM de $Y_t$ ;
  - `s7` : ajouter $\alpha > 0$ pour $\kappa > 0$, distinguer convergence et normalité asymptotique ($\mathbb E[z_t^4] < \infty$) du QMV gaussien ;
  - formule `quant-fm-gjr` : rappeler les conditions de positivité ($\omega > 0, \alpha \ge 0, \alpha + \gamma \ge 0, \beta \ge 0$).
  - Remarque mineure conservée en note : dans `py2-cointegration`, `adfuller(u_co)` inclut par défaut une constante (`regression="c"`) sur un résidu déjà centré (vs `regression="n"` dans `coint`, qui donne $-6{,}86$ au lieu de $-6{,}84$, sans impact).
- **Python** : les trois solutions passent leurs tests et les trois codes à trous échouent (CPython 3.12). **Pyodide non testé** (CDN).
- **Interface** : Chromium à 1280 et 390 px, les 9 onglets de M4, curseurs des deux labos (`ar1-acf`, `garch-vol`) poussés aux bornes, bascule ACF testée, mode sombre activé, aucun NaN, aucune erreur KaTeX, aucun débordement, console vide.
- `npm run check` : vert (4 modules, 300 identifiants, 1 668 expressions KaTeX, 12/12 exercices Python, 10/10 pages Chromium, AMF et CFA compris).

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

- **23/12/2026, phase 3 (M4)** : module M4 Séries temporelles rédigé sur `quant-m04-series` ; deux labos (`ar1-acf`, `garch-vol`) ; trois exercices Python ; vérification indépendante 32/32 et relecture de rigueur (1 remarque moyenne, 5 mineures, 1 coquille corrigées) ; originalité non contrôlée faute d'accès à `../finance-sources/` ; `npm run check` vert ; statut passé à `publie`.
- **20/12/2026, phase 3 (fin de M2)** : corrections de rigueur et d'originalité (`s8`) appliquées sur M2, revérifiées indépendamment sans erreur grave ; deux corrections CSS mobile (`.fp-select`, `.qt-lab-grid`) ; statut passé à `publie` ; `npm run check` vert et PR #6 sortie du brouillon.
- **20/12/2026, phase 3 (suite)** : module M2 rédigé ; labos `fat-tails` et `clt` ; trois exercices Python ; vérification 32/32 ; originalité contrôlée ; travail arrêté à la demande de l'utilisateur avant les corrections. Script `scripts/feuille-verif.mjs` ajouté ; `HANDOFF.md`, `AGENTS.md` et `.agent/` préparés pour la reprise par un autre agent.
- **20/12/2026, phase 3** : module M1 ; deux labos (`taylor-bond`, `random-walk`) et le traceur `curveSvg` ; vérification 32/32, une erreur et une vingtaine de précisions corrigées ; originalité contrôlée ; données bibliographiques des livres relevées (le fichier « Financial Modeling in Practice » est en fait *Principles of Financial Modelling* de Rees).
- **20/12/2026, phase 2** : FRM retiré entièrement (redirection conservée), hub à trois cartes, README honnête sur l'origine du contenu, contrôle des traces étendu à tout le site ; `npm run check` vert.

- **20/12/2026, phase 1** : configuration Claude Code (CLAUDE.md, 3 skills, 5 agents, 5 hooks testés, `.mcp.json`) ; section `quant/`, moteurs cours, labo et Python ; module M3 ; schéma et `npm run check` ; vérification indépendante 34/34 et 12 précisions d'hypothèses.
- **Phase 0** : audit et rapport de cadrage ; branche `archive-frm`.
- 25/12/2026 : priorité donnée au CFA ; skill `topic-cfa` ; agents `auteur-cfa`, `redacteur-qcm`, `verificateur-cfa`, `concepteur-interface` ; trois agents communs étendus au CFA. Aucun contenu du site modifié.
- 25/12/2026 : refonte CFA T2 (synthèses en pages entières, cartes mentales, flashcards, calculs, formules), branche `cfa-quant-syntheses`.
