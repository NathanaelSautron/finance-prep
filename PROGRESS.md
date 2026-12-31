# PROGRESS : finance-prep

Dernière mise à jour : 31 décembre 2026, onglet Entretiens (lots 1 à 3) ; auparavant, entraînement CFA T9 Alternative Investments (dernier topic) ; auparavant, entraînement CFA T5 Corporate Finance ; auparavant, entraînement CFA T3 Economics ; auparavant, entraînement CFA T8 Derivatives ; auparavant, entraînement CFA T10 Portfolio Management ; auparavant, entraînement CFA T4 Financial Statement Analysis ; auparavant, entraînement CFA T6 Equities ; auparavant, section FRM Part I (Valuation and Risk Models complété) ; auparavant, entraînement CFA T1 Ethics ; auparavant, entraînement CFA T7 Fixed Income ; auparavant, section FRM Part I (Financial Markets and Products, quatrième et dernier domaine) et simulateur de gestion de portefeuille, étapes 1 à 4.

## Où en est-on

- **Phase 0 (cadrage)** : terminée. Rapport livré dans la conversation ; audit résumé ci-dessous.
- **Phase 1 (pilote)** et **Phase 2 (bascule)** : fusionnées dans `main` (PR #2 à #4).
- **Phase 3 (un module par session)** : M1, M2 et M4 publiés et fusionnés dans `main` (PR #5 à #7). M5 à M10 fusionnés dans `main` (PR #15). M11 Stratégies quantitatives fusionné (PR #16). M12 Machine learning en finance rédigé et vérifié sur la branche `claude/project-thread-438stf` (PR #39). M13 Méthode de recherche rédigé et vérifié sur `claude/project-thread-lfj7w1`, qui part de la branche de M12 : à fusionner après la PR #39. Les 13 modules du programme sont écrits et fusionnés (PR #39 et #40) ; M3 reste en statut `pilote`. **M0 Programmation** (Python, R, C, C++) rédigé et vérifié sur `claude/project-thread-ia9uuh` (PR #41). **M14 Données et outils du quant** (SQL, pandas, API, tests, Git) rédigé et vérifié sur `claude/project-thread-40k83l`, qui part de la branche de M0 : à fusionner après la PR #41 (PR #42). **M15 Microstructure et exécution** rédigé et vérifié sur `claude/project-thread-dcku3m`, qui part de la branche de M14 : à fusionner après la PR #42. Ensuite, à la demande de l'utilisateur (27/12/2026) : retour au CFA, T2 d'abord (flashcards, calculs, cartes mentales). PR #41 à #44 fusionnées le 27/12/2026. **Le même jour, l'utilisateur redonne la priorité à la finance quantitative** : **M16 Calcul stochastique** fusionné (PR #45). **M17 Crédit et produits structurés** rédigé et vérifié sur `claude/project-thread-tipavz` (PR #46). **M18 Macro, change et matières premières** rédigé et vérifié sur `claude/project-thread-qlm7d1`, qui part de la branche de M17 : à fusionner après la PR #46 (PR #47). **M19 NLP et LLM en finance** rédigé et vérifié sur `claude/project-thread-0wiul4`, qui part de la branche de M18 : à fusionner après la PR #47. Module Quant restant, plan à valider avant de rédiger : M20 Gestion alternative, puis un projet de synthèse par parcours.
- **Reprise par un autre agent** (demande de l'utilisateur du 20/12/2026) : tout est dans `HANDOFF.md`. Les procédures de `.claude/` sont réutilisables à la main ; `AGENTS.md` et `.agent/` donnent les consignes aux autres outils.
- **Priorité (25/12/2026)** : la partie CFA, en commençant par T2 Quantitative Methods (QCM originaux). Quant a repris le 26/12/2026 à la demande de l'utilisateur, pour M12 puis M13, un module par pull request.
- **Ordre d'affichage par difficulté** (27/12/2026, branche `claude/project-thread-k7fjnj`) : le programme et les menus suivent `order` dans `programme.json` (M0, M1, M2, M14, M10, M6, M3, M13, M5, M4, M11, M15, M18, M12, M19, M16, M7, M8, M9, M17). Numéros, identifiants et position dans `modules` inchangés, donc la progression aussi. `npm run check` contrôle niveaux et prérequis. Les trois parcours gardent leur ordre ; M10, oublié dans Gestion d'actifs, y est ajouté après M14.

- **Identités visuelles** (28/12/2026, branche `claude/project-thread-xd65uq`) : chaque formation a sa couleur, sa police de titre, ses angles et son motif. CFA inchangé (vert sapin et or, Libre Baskerville, filets, hexagone). AMF : cobalt en aplat, formes rondes, Figtree, écusson. Quant : plaques d'encre violette, signal orange, IBM Plex Sans Condensed ; éventail de trajectoires réglable en tête du programme (`quant/hero.js`) et une figure par module (`quant/glyphs.js`, à compléter pour tout nouveau module). FRM : rouge carmin, angles vifs, Zilla Slab, hachure ; `shared/css/theme-frm.css` est prêt, la section se construit dans une autre branche. Dans ce thème, les erreurs sont en orange pour ne pas se confondre avec la couleur de la section. Accueil : une plaque illustrée par formation, et chiffres des cartes CFA et Quant remis à jour.
- **Section FRM Part I** (28/12/2026, branche `claude/project-thread-hxlrod`) : nouvelle section `frm/`, reconstruite de zéro. Premier domaine : Valuation and Risk Models, dix chapitres (PR #56, fusionnée). **Foundations of Risk Management** (29/12/2026, même nom de branche) : onze chapitres, `frm/data/fnd.json` (PR #60, fusionnée). **Quantitative Analysis** (29/12/2026, même nom de branche) : quinze chapitres rédigés et vérifiés, `frm/data/qua.json` (PR #61, fusionnée). **Financial Markets and Products** (29/12/2026, même nom de branche) : vingt chapitres rédigés et vérifiés, `frm/data/fmp.json` (PR #62, fusionnée). Les quatre domaines de la Part I sont écrits. **Valuation and Risk Models complété** (29/12/2026, même nom de branche) : six chapitres ajoutés à la suite (11 à 16), dix chapitres existants enrichis, 40 QCM de plus ; identifiants et ordre existants inchangés. Le contrôle des « traces FRM » est supprimé.
- **Simulateur `gestion/`** (28/12/2026, branche `claude/project-thread-d3lqql`) : cinquième section, demandée par l'utilisateur, avec sa propre identité (bleu pétrole et ocre). **Étape 1 validée par l'utilisateur le 28/12/2026, avec deux ajouts à sa demande : 94 vraies sociétés aux cours simulés, et l'écran Calculs (22 calculs, avec ses chiffres ou en exercice)** : marché simulé, tableau de bord, Marché, Portefeuille, « Et si ? », avance du temps. Suite : 2 (Performance, Risque), 3 (Construction, scénarios, couverture), 4 (Mandat, journal, rapport, prise en main), un commit par étape.
  - **Étape 2** (branche `claude/project-thread-d3lqql-etape2`, partie de celle de la PR #57) : écran Performance (`moteur/attribution.js`, décomposition exacte de l'écart avec l'indice, au centime) et écran Risque (VaR et ES par trois méthodes, contributions, corrélations, réduction guidée du risque). `verificateur-quant` a recalculé sans le code l'attribution (22 valeurs), les pertes, les corrélations et les parts de risque : aucun écart ; ses remarques de texte sont appliquées. Deux essais à l'aveugle : 16 missions réussies sur 17, une partielle.
  - **Étapes 3 et 4** (29/12/2026, même branche) : scénarios de crise, couvertures (contrat à terme, put, change à terme), Construction (frontière efficiente, cinq méthodes dont Black-Litterman), Monte-Carlo, test de Kupiec, facteurs, ratios ; puis politique d'investissement modifiable, journal, rapport imprimable et prise en main en quatre étapes. Les compléments de l'étape 2 et les étapes 3 et 4 sont dans un même commit, faute de pouvoir séparer proprement des fichiers communs. Huit entrées de navigation : les sept prévues, plus Calculs, demandé ensuite.
    - Vérifié : 40 tests du moteur ; `verificateur-quant` a recalculé sans le code couvertures, scénarios, Kupiec, facteurs, Monte-Carlo, construction et ratios, puis les calculs modifiés : aucun écart de chiffre (Monte-Carlo : à l'erreur de tirage près). Trois relectures des textes, remarques graves et moyennes appliquées ; les six dernières retouches de phrase n'ont pas été relues. Non recalculés : plages de poids de la sensibilité et coûts de sortie.
    - Essais à l'aveugle : quatre (deux à 1280 px, deux à 390 px), 9 missions sur 9 à chaque fois. Les corrections du dernier essai n'ont pas été rejouées par un testeur.
  - Écran Calculs : `gestion/moteur/calculs.js` (fonctions pures) et `gestion/ecrans/calculs.js` (liste `CALCS`, à compléter pour ajouter un calcul). `verificateur-quant` a recalculé sans le code les 21 résultats du portefeuille Équilibré : aucun écart ; ses remarques de texte sont appliquées.
  - Vérifié : 25 tests du moteur, dont NumPy et SciPy ; `verificateur-quant` a recalculé sans le code ni les résultats 147 valeurs (comptabilité, risque, duration, mandat, essai), puis 21 (gains par ligne, effet d'une hausse des taux) : aucun écart, une fois ajoutée la convexité du fonds obligataire, absente de ses données. Sa fenêtre de gains par ligne ne contenait ni vente ni coupon : ce cas n'est couvert que par le test d'identité.
  - Essais à l'aveugle : quatre sur l'étape 1, puis quatre sur les vraies sociétés et l'écran Calculs (deux à 1280 px, deux à 390 px), 7 missions sur 7 réussies à chaque fois. Les petites corrections du dernier essai (étiquettes de la liste, énoncés plus plausibles) n'ont pas été rejouées par un testeur.
  - `npm run check` vert, lancé en deux parties (pages, puis Python et projets).
  - Simplifications et doutes : `TODO-review.md`, section 18.

- **Onglet Entretiens** (31/12/2026, branche `claude/project-thread-fqdn8x`) : sixième section, `entretiens/`, en sept lots ; arrêt et validation de l'utilisateur à la fin de chacun.
  - **Lot 1 validé par l'utilisateur le 31/12/2026** : structure, identité (graphite et jaune surligneur, réglette de parole), schéma des questions, fiche métier asset management, mode oral (énoncé, relance, corrigé, auto-évaluation), dix questions pilotes d'asset management, complètes en français et en anglais.
  - Vérifié : `verificateur-quant` a résolu les dix énoncés sans les réponses, puis les trois énoncés modifiés ; `verificateur-cfa` a relu tous les textes, puis les passages corrigés. Aucun écart de calcul, remarques moyennes appliquées. Les dernières retouches de phrase n'ont été contrôlées que par script.
  - **Lot 1** : PR #73, fusionnée.
  - **Lot 2 validé par l'utilisateur le 31/12/2026** (calcul mental) : 11 thèmes, 54 types d'exercices tirés au hasard, trois niveaux, français et anglais ; modes libre, série de 20 et sprint de 2 minutes ; marge de 1, 2 ou 5 % pour les questions « environ », explication des erreurs types, astuce après chaque erreur, statistiques par thème et tirage dans les thèmes faibles.
  - Vérifié : `verificateur-quant` a calculé sans les réponses 2 000 exercices, puis 1 080 après réécriture des énoncés : aucun écart. `verificateur-cfa` a relu astuces et diagnostics deux fois ; remarques appliquées, dernières retouches contrôlées par script seulement. 300 tirages par type dans les tests.
  - **Lot 3 validé par l'utilisateur le 31/12/2026** : 90 questions en français et en anglais, 100 au total. Tronc commun (60, champ `tronc`) sur neuf thèmes ; asset management (30), dont 3 cas pratiques et 3 questions de motivation (champ `genre`). Listes repliées par thème ou par type, filtre « Type », renvois vers les questions d'entretien des 21 modules Quant (`quant/#module/<id>/interview`), sans copie.
  - Vérifié : `verificateur-quant` a résolu les 90 énoncés sans les réponses (715 résultats comparés, aucune erreur de calcul ; les résultats propres aux relances ont été recalculés à la relecture). `verificateur-cfa` a relu tous les textes (85 défauts, corrigés), puis tous les passages modifiés (3 défauts, corrigés, contrôlés ensuite par script seulement).
  - **Banque élargie à la demande de l'utilisateur (31/12/2026)** : 340 questions complètes et 150 questions éclair, toutes originales. Chaque question de ses ressources a une question du site sur la même notion, jamais le même texte.
  - **Suite** : 4 technique élargie (dérivés, structurés, taux et crédit, change, marchés) et questions éclair ; 5 brain teasers (60) ; 6 banque privée et risques (30 chacun) ; 7 autres métiers et comportement ; 8 simulation, répétition espacée, tableau de bord.
  - Doutes : `TODO-review.md`, section « Entretiens ».

## Refonte CFA topic par topic (demande du 25/12/2026)

L'utilisateur fournit ses fiches ; on refait un topic à la fois : synthèses, cartes mentales, flashcards, calculs, formules. **Une synthèse n'est plus un menu déroulant, mais une page entière** avec son adresse (format et règles : `docs/synthese-cfa.md`).

| Topic | État |
|---|---|
| T2 Quantitative Methods | **refondu et fusionné** (PR #14) : 11 synthèses, 11 cartes mentales, 113 formules, 9 figures. **Entraînement complété** le 27/12/2026, branche `claude/project-thread-j8fniv` : 157 flashcards, 40 calculs |
| T3 Economics | **synthèses refaites et fusionnées** (PR #19) : 8 synthèses (R12 à R19), 9 figures ; QCM inchangés. **Entraînement complété** le 30/12/2026, branche `claude/project-thread-bytzbg` : 100 flashcards, 46 exercices (31 calculs, 15 mini-cas), 9 cartes mentales |
| T5 Corporate Finance | **synthèses refaites**, branche `claude/project-thread-d1dsm1` (formules T5 déjà fusionnées, PR #28) : 7 synthèses (R20 à R26), 7 figures ; QCM inchangés. **Entraînement complété** le 30/12/2026, branche `claude/project-thread-po4mao` : 105 flashcards, 49 exercices (33 calculs, 16 mini-cas), 8 cartes mentales |
| T4 Financial Statement Analysis | **synthèses refaites**, fusionnées (PR #30) : 13 synthèses (R27 à R38, plus R26b hors programme 2027) ; QCM inchangés. **Entraînement complété** le 30/12/2026, branche `claude/project-thread-2xqujz` : 118 flashcards, 42 calculs, 12 cartes mentales |
| T6 Equity Investments | **synthèses refaites**, fusionnées (PR #31) : 12 synthèses (R39 à R50), 5 figures ; QCM inchangés. **Entraînement complété** le 30/12/2026, branche `claude/project-thread-swoh0s` : 102 flashcards, 40 calculs, 12 cartes mentales |
| T7 Fixed Income | **synthèses refaites**, branche `claude/project-thread-uonc0y` (formules T7 déjà fusionnées) : 19 synthèses (R51 à R69), 12 figures ; QCM inchangés. **Entraînement complété** le 29/12/2026, branche `claude/project-thread-zhcba9` : 123 flashcards, 36 calculs, 19 cartes mentales |
| T8 Derivatives | **synthèses refaites**, branche `claude/project-thread-dpe1gb` (formules T8 déjà fusionnées) : 10 synthèses (R70 à R79), 3 figures ; QCM inchangés. **Entraînement complété** le 30/12/2026, branche `claude/project-thread-d0yzvy` : 102 flashcards, 46 exercices (39 calculs, 7 mini-cas), 10 cartes mentales |
| T9 Alternative Investments | **synthèses refaites**, branche `claude/project-thread-0zu02s` (part de celle de T8 ; formules T9 déjà fusionnées) : 7 synthèses (R80 à R86), 5 figures ; QCM inchangés. **Entraînement complété** le 30/12/2026, branche `claude/project-thread-lqw9pq` : 106 flashcards, 46 exercices (29 calculs, 17 mini-cas), 8 cartes mentales |
| T10 Portfolio | **synthèses refaites**, branche `claude/project-thread-52xsdm` (part de celle de T9 ; formules T10 déjà fusionnées) : 6 synthèses (R87 à R92), 6 figures ; QCM inchangés. **Entraînement complété** le 30/12/2026, branche `claude/project-thread-sqb3st` : 100 flashcards, 39 exercices (30 calculs, 9 mini-cas), 7 cartes mentales |
| T1 Ethics | **synthèses refaites**, branche `claude/project-thread-unyy9w` (part de celle de T10) : 10 synthèses (R93 à R102) ; QCM inchangés. **Entraînement complété** le 29/12/2026, branche `claude/project-thread-armtc8` : 98 flashcards, 33 études de cas, 10 cartes mentales |

- **Versions anglaises** (26/12/2026, branche `claude/project-thread-dtjrlt`) : les 103 synthèses et les 484 formules de leurs pages (nom et équation) existent en anglais, dans `cfa/data/en/`, avec un choix FR / EN sur chaque page et sur la liste. Traduites depuis notre français, sans ouvrir de source. Relues par d'autres agents que les traducteurs : 225 entrées corrigées, dont 6 contresens. `npm run check` vert. Flashcards, calculs guidés, cartes mentales et formulaire restent en français. Doutes : `TODO-review.md`, section 15.
- **Sources** : 11 fiches de révision fournies par l'utilisateur. Elles restent hors dépôt et ont seulement servi à fixer le périmètre, l'ordre et les pièges. Textes, exemples et chiffres sont originaux ; les données sont fictives ou simulées.
- **Remplacé** : les 21 anciennes synthèses de T2, issues d'une extraction de PDF abîmée. Les identifiants des 8 flashcards, 3 calculs et 5 formules d'origine sont conservés, donc la progression des visiteurs aussi.
- **verificateur-quant** (énoncés sans réponses) : 76 énoncés recalculés, puis 23 après réécriture des exemples ; aucun écart de calcul. Un énoncé de la première feuille était ambigu (taux effectif de 6 % affiché) ; il est confirmé dans la seconde. Les derniers ajustements (indice à quatre titres, T-bill à 120 jours) n'ont été recalculés que par script de l'auteur.
- **controleur-originalite** : premier passage non validé (12 reprises graves, une vingtaine de moyennes). Les 12 graves et la plupart des moyennes ont été réécrites. Second passage : 1 grave et 4 moyennes restantes, corrigées ensuite comme demandé, sans troisième passage. La partie anglaise des fiches n'a pas été comparée en détail.
- **Écarts assumés avec les fiches** : s² est sans biais, mais pas s ; 2y1y se lit « départ, puis durée » ; sous le modèle lognormal, exp(ln S₀ + (μ − σ²/2)T) est la médiane, pas la moyenne ; Cholesky est une factorisation, pas une copule ; le nombre de covariances croît comme le carré de n.
- **Technique** : `shared/js/synthesis-engine.js`, `shared/css/synthesis.css` ; champ `group` (chapitre) sur les cartes, calculs, formules et flashcards ; clé `synthRead` ajoutée dans `fp_cfa_v1` sans toucher au reste ; `npm run check` contrôle les données CFA et ouvre chaque page de T2.
- **Filtres des flashcards** (25/12/2026, branche `claude/project-thread-na9iqj`) : quatre filtres, À revoir, Chiffres & formules, Par topic (menu déroulant avec le nombre de cartes), Toutes. Le filtre Ethics (T1) est retiré, ses cartes sont dans le menu. « À revoir » vide affiche un message au lieu d'ouvrir un autre paquet. Moteur commun : options `menu` (paquet) et `reviewFallback`, utilisées par CFA seulement ; quant est inchangé.
- **Entraînement T2** (27/12/2026, branche `claude/project-thread-j8fniv`) : 24 calculs guidés et 34 flashcards ajoutés, 6 cartes mentales complétées (R1, R4, R6 à R9), touches BA II Plus sur 10 calculs, dont 7 anciens. `verificateur-cfa` a résolu les 24 calculs sans les réponses : 24 sur 24 concordent. Cinq énoncés ambigus précisés (calc24, 25, 30, 34, 37). Relecture du texte : 21 remarques, aucune grave, presque toutes appliquées ; retouches relues. Doutes : `TODO-review.md`, section 3 ter.
- **Reste sur T2** : QCM originaux, seulement sur demande de l'utilisateur.
- **Prochaine étape** : entraînement complété pour les dix topics ; suite au choix de l'utilisateur.

### État mesuré de la partie CFA (25/12/2026)

« Suspects » : QCM contenant au moins un caractère parasite (comptage automatique, à confirmer à la lecture).

| Topic | Poids | Synthèses | Flashcards | Calculs | Formules | QCM | Suspects |
|---|---|---|---|---|---|---|---|
| T1 Ethical and Professional Standards | 10–15 % | 10 | 98 | 0 | 0 | 907 | 0 |
| T2 Quantitative Methods | 11–14 % | 11 | 157 | 40 | 113 | 998 | 217 |
| T3 Economics | 6–9 % | 8 | 100 | 46 | 39 | 727 | 37 |
| T4 Financial Statement Analysis | 11–14 % | 13 | 118 | 42 | 89 | 1071 | 31 |
| T5 Corporate Finance | 6–9 % | 7 | 105 | 49 | 27 | 636 | 30 |
| T6 Equities | 11–14 % | 12 | 102 | 40 | 61 | 1087 | 122 |
| T7 Fixed Income | 11–14 % | 19 | 123 | 36 | 66 | 1701 | 124 |
| T8 Derivatives and Risk Management | 6–9 % | 10 | 102 | 46 | 36 | 908 | 290 |
| T9 Alternative Investments | 6–9 % | 7 | 106 | 46 | 19 | 638 | 18 |
| T10 Portfolio Construction | 8–12 % | 6 | 100 | 39 | 34 | 547 | 56 |

Tous les QCM de `cfa/data/qcm/` sont en anglais depuis le 28/12/2026, et leur origine reste à éclaircir (voir l'audit ci-dessous). Ne pas les réparer un par un : écrire des questions originales par chapitre, puis retirer les anciennes **avec l'accord de l'utilisateur**.

### QCM restés en français (28/12/2026)

Branche `claude/project-thread-t4xsve`, à la demande de l'utilisateur.

- **Fait** : les 92 QCM encore en français (q1 à q8 ou q10 de chaque topic) sont traduits : énoncés, options, explications. Identifiants, ordre des options, bonnes réponses et nombre de questions inchangés (contrôle par script). `cfa-t03-q5` : énoncé et options reformulés, l'option C étant incohérente.
- **verificateur-cfa** (feuille sans réponses, options mélangées) : 92/92 bonnes réponses, 28 questions chiffrées recalculées, aucun contresens. 15 retouches de mots appliquées.
- **Correction du 29/12/2026** : `cfa-t06-q4` et `cfa-t07-q10`, défectueuses dès l'origine, sont réécrites (identifiants conservés ; bonne réponse de `cfa-t06-q4` changée). verificateur-cfa : 2/2 sans le corrigé, aucune autre option défendable. Voir `TODO-review.md`, section 16.

### Compléments 2024 (26/12/2026)

Branche `claude/project-thread-7g2oy7`, qui part de celle de T1. Les fiches 2024 de l'utilisateur ont été comparées aux 51 synthèses de T2, T3, T5, T4 et T6.

- **Ajouts T2** : moyenne harmonique et primes d'un taux (R1), capitalisation infra-annuelle (R4), espérance totale (R6), jackknife et exemple de Spearman (R7), critère de Roy (R8).
- **Ajouts T4** : variante avant impôt du ROIC (R37).
- **Ajouts T6** : vente à découvert, consignes d'ordre, organisation des échanges, reconstitution et diviseur d'indice (R41), anomalies de marché (R43), P/CF (R45), fonds de roulement prévu en jours (R46).
- **T3 et T5** : aucun manque trouvé, fichiers inchangés. Aucune erreur avérée repérée par cette comparaison dans les cinq topics.
- **verificateur-cfa** : 12 énoncés recalculés sans les réponses, aucun écart ; quatre précisions demandées, ajoutées ou sans effet sur le texte. **Relecture indépendante** (notions, originalité, complétude) : aucune grave, 4 moyennes et 8 mineures, corrigées.
- Identifiants, QCM, cartes et formules inchangés.
- **Prochaine étape** : relecture par l'utilisateur, puis choix de la suite.

### T3 Economics (25/12/2026)

- **Fait** : 8 synthèses, une par reading, à la place des 15 anciennes, plus courtes. Les 6 flashcards, 2 calculs et 3 formules existants gardent leur identifiant et leur contenu ; ils ont seulement reçu un `group` (chapitre). Les QCM ne sont pas modifiés.
- **Sources** : notes fournies par l'utilisateur, hors dépôt, utilisées pour le périmètre seulement. Exemples et chiffres originaux, données fictives ou simulées.
- **verificateur-quant** : énoncés recalculés sans les réponses, aucun écart de calcul. Après réécriture, seconde relecture indépendante : aucune erreur de calcul, 4 remarques moyennes et une dizaine de mineures. Elles sont corrigées, sauf quelques proximités mineures (vocabulaire, chiffres attribués à la Banque mondiale) ; ces dernières retouches n'ont pas été relues par un tiers.
- **Originalité** : premier passage, 2 reprises graves et plusieurs moyennes, réécrites. Second passage : une moyenne, réécrite ensuite.
- **Écarts assumés avec les notes** : Cournot et Stackelberg présentés en quantités (la version en prix est signalée) ; cibles de la Fed et de la Banque du Japon à 2 % ; réserves obligatoires américaines à 0 % depuis mars 2020.
- **Technique** : `scripts/check.mjs` ouvre chaque synthèse de T2 et de T3 et accepte une carte mentale sans `group` (elle couvre tout le topic). Débordement sur téléphone corrigé dans `shared/css/synthesis.css` : la copie MathML d'une formule sortait des tableaux larges.
- **Entraînement T3** (30/12/2026, branche `claude/project-thread-bytzbg`, qui part de celle de T8 ; plan validé par l'utilisateur) : 44 exercices guidés (calc3 à calc46 : 29 calculs et 15 mini-cas), 94 flashcards et 8 cartes mentales ajoutés. Les 2 calculs, 6 flashcards et la carte générale d'origine gardent leur identifiant et leur place ; tous sont retouchés (tutoiement, vocabulaire, indices). La condition de Marshall-Lerner quitte la carte générale : elle n'est ni dans les objectifs officiels 2027, ni dans les synthèses. QCM non modifiés.
- **Vérification de l'entraînement** : `verificateur-cfa` a résolu les 44 exercices sans les réponses, 44 sur 44 concordent (dans calc12, il nomme les phases autrement ; les deux vocabulaires sont donnés). Six énoncés précisés ensuite (calc19, 20, 29, 32, 39, 44). Relecture du texte : aucune remarque grave, 11 moyennes et 24 mineures, presque toutes appliquées ; retouches relues, trois phrases corrigées ensuite sans nouvelle relecture (`TODO-review.md`, section 5 bis). Onglets ouverts à 1280 et 390 px, clair et sombre : aucun débordement, aucune erreur KaTeX.
- **Prochaine étape** : entraînement complété pour les dix topics ; suite au choix de l'utilisateur.

### T1 Ethics (26/12/2026)

- **Fait** : 10 synthèses, une par reading (R93 à R102), à la place des 3 anciennes. Les 8 flashcards gardent identifiant et contenu ; elles ont reçu un `group`. Carte mentale, cas pratiques et QCM non modifiés. Le contenu GIPS de l'ancienne synthèse est repris dans R97. Aucune figure.
- **Sources** : notes de l'utilisateur et ses fiches 2024, hors dépôt, utilisées pour le périmètre seulement. Personnages, cas et chiffres originaux et fictifs.
- **verificateur-cfa** : 137 cas, 119 résolus sans les réponses ; 4 écarts, aucun verdict faux. Relecture : aucune grave, 6 moyennes, corrigées. Seconde relecture, limitée aux passages réécrits : aucune grave, 7 moyennes, corrigées sans nouvelle relecture.
- **Complétude et originalité** (lecteur-sources) : premier passage, une trentaine de cas trop proches, surtout dans R102, réécrite en entier. Second passage : 1 grave et 4 moyennes, réécrites, sans troisième passage. Leçons manquantes rétablies avec des faits nouveaux.
- **Écarts tranchés** : I(D) limité à la vie professionnelle (confirmé sur le site du CFA Institute) ; « sciemment » inclut ce qu'on aurait dû savoir ; l'arrêt du compte propre est la règle, sauf s'il alerterait le marché.
- **Technique** : `scripts/check.mjs` ouvre aussi chaque synthèse de T1 ; le test de lien direct vise `t01-ethics/r101`, car les identifiants `s01` à `s03` n'existent plus.
- **Entraînement T1** (29/12/2026, branche `claude/project-thread-armtc8`, plan validé par l'utilisateur) : 30 études de cas (case4 à case33, au moins un cas par règle), 90 flashcards et 9 cartes mentales. Ni calcul ni formule : le programme n'en demande pas. L'onglet « Études de cas » a un filtre par chapitre et un lien depuis chaque synthèse ; le Standard ne s'affiche plus qu'avec le verdict. Identifiants conservés, QCM non modifiés.
- **Contenu ancien corrigé** : cadeau d'un émetteur (fc7), condition des sept ans (fc4 et carte 94), règle I(E) absente de la carte 94, questions des cas 1 à 3 qui nommaient le Standard, trois formulations des cas 1 à 3.
- **Vérification de l'entraînement** : `verificateur-cfa` a tranché les 30 cas sans les verdicts, puis les 10 cas réécrits ; aucun verdict contredit, calculs retrouvés. `lecteur-sources` : aucune reprise grave des notes ; 2 cas proches d'exemples officiels (case7, case20) et 3 proches des notes (case26, 27, 30) remplacés ou transformés. Points de fond confrontés au site du CFA Institute : I(B), III(C), IV(B), V(A), VII(B), usage de la marque. Les dernières retouches (case5, 12, 22, 25, 29, 31, 32 et cas 1 à 3) n'ont pas été relues par un tiers. Doutes : `TODO-review.md`, section 13 bis.
- **Prochaine étape** : compléments des topics déjà en ligne avec les fiches 2024.

### T10 Portfolio (26/12/2026)

- **Fait** : 6 synthèses, une par reading (R87 à R92), à la place des 2 anciennes. Les 8 flashcards et 2 calculs gardent identifiant et contenu ; ils ont reçu un `group`. `formulaChapters` est retiré : les 34 formules se rattachent aux synthèses. Carte mentale et QCM non modifiés.
- **Sources** : notes fournies par l'utilisateur et ses fiches 2024, hors dépôt, utilisées pour le périmètre seulement. Exemples et chiffres originaux, données fictives ou simulées.
- **verificateur-cfa** : 29 énoncés recalculés sans les réponses, un seul écart (arrondi d'une corrélation, R87), corrigé. Relecture des notions : 1 remarque grave (bêta impossible pour un fonds de R88) et 12 moyennes, traitées. Relecture après réécriture, tous les exemples recalculés : aucune grave, 3 moyennes, corrigées. Dernière relecture, limitée aux passages retouchés : aucune grave, 4 moyennes, corrigées sans nouvelle relecture.
- **Complétude et originalité** (lecteur-sources) : premier passage, 19 reprises graves et une quarantaine de moyennes, réécrites pour l'essentiel. Second passage : aucune grave, 9 moyennes, réécrites, sans troisième passage. Oublis relevés comblés, sauf un (voir `TODO-review.md`).
- **Écarts assumés avec les notes** : risque systématique et spécifique s'additionnent en variance, pas en écart-type (R88) ; corrélation nulle n'est pas indépendance (R87) ; c'est l'alpha M², pas le M², qui est positif au-dessus de la CML (R88).
- **Technique** : `scripts/check.mjs` ouvre aussi chaque synthèse de T10. Les 6 fiches ouvertes à 1280 px (clair) et 390 px (sombre) : aucun débordement, aucune erreur KaTeX.
- **Entraînement T10** (30/12/2026, branche `claude/project-thread-sqb3st`, qui part de celle de T4 ; plan validé par l'utilisateur) : 37 exercices guidés (calc3 à calc39 : 28 calculs et 9 mini-cas sur R90 à R92, dans l'onglet « Calculs pas à pas »), 92 flashcards et 6 cartes mentales ajoutés. Les 2 calculs, 8 flashcards et la carte générale d'origine gardent leur identifiant ; sont retouchés : calc1 et calc2 (tutoiement), les indices de fc1 à fc3 et fc5 à fc8 (ils donnaient la réponse), fc2 (SML : titres bien évalués), la carte générale (corrélation, familles de biais). QCM non modifiés.
- **Vérification de l'entraînement** : `verificateur-cfa` a résolu les 37 exercices sans les réponses, 37 sur 37 concordent. Énoncés précisés ensuite : calc10, 18, 21, 29, 34, 35, 36, 39. Relecture du texte : aucune remarque grave, 6 moyennes et 15 mineures, appliquées ; retouches relues, 1 moyenne et quelques détails corrigés ensuite sans nouvelle relecture (`TODO-review.md`, section 12 bis). Onglets ouverts à 1280 et 390 px, clair et sombre : aucun débordement, aucune erreur KaTeX.
- **Prochaine étape** : entraînement complété pour les dix topics ; suite au choix de l'utilisateur.

### T9 Alternative Investments (26/12/2026)

- **Fait** : 7 synthèses, une par reading (R80 à R86), à la place des 2 anciennes. Les 6 flashcards gardent identifiant et contenu ; elles ont reçu un `group`. `formulaChapters` est retiré : les 19 formules se rattachent aux synthèses. Carte mentale et QCM non modifiés.
- **Sources** : notes fournies par l'utilisateur et ses fiches 2024, hors dépôt, utilisées pour le périmètre seulement. Exemples et chiffres originaux, données fictives ou simulées.
- **verificateur-cfa** : 25 énoncés recalculés sans les réponses, aucun écart. Relecture des notions : 12 remarques moyennes, corrigées. Relecture des retouches : 1 moyenne (fusion renégociée, R85), corrigée. Dernière relecture de cinq fiches, limitée aux passages réécrits : aucune remarque grave ni moyenne.
- **Complétude et originalité** (lecteur-sources) : premier passage, 16 reprises graves et une quarantaine de moyennes, réécrites pour l'essentiel. Second passage : 1 grave et 13 moyennes, réécrites, sans troisième passage. Oublis relevés comblés, sauf statistiques datées (R82, R86), laissées de côté.
- **Écarts assumés avec les notes** : cascade européenne stricte, rien au gérant avant remboursement du capital (R80) ; la backwardation exige un convenience yield supérieur à financement plus stockage (R84) ; la sécurité du proof of stake vient de la garantie bloquée, pas du calcul (R86) ; biais de survie défini au sens large (R85).
- **Technique** : `scripts/check.mjs` ouvre aussi chaque synthèse de T9. Les 7 fiches ouvertes à 1280 px (clair) et 390 px (sombre) : aucun débordement, aucune erreur KaTeX.
- **Entraînement T9** (30/12/2026, branche `claude/project-thread-lqw9pq`, qui part de celle de T5 ; plan validé par l'utilisateur) : 46 exercices guidés (calc1 à calc46 : 29 calculs et 17 mini-cas), 100 flashcards et 7 cartes mentales ajoutés, onglets « Carte mentale » et « Calculs pas à pas » ouverts. Les 6 flashcards et la carte générale d'origine gardent leur identifiant et leur place ; toutes sont retouchées sauf le texte de fc1 et fc2 (indices seulement) ; les actifs numériques quittent la branche des hedge funds. QCM non modifiés.
- **Vérification de l'entraînement** : `verificateur-cfa` a résolu les 46 exercices sans les réponses, 46 sur 46 concordent (calc5 : partage de l'analyse formulé autrement, réponse précisée). Une vingtaine d'énoncés précisés ensuite. Relecture du texte : 1 remarque grave (calc27, classement discutable, énoncé réécrit), 12 moyennes et 28 mineures, presque toutes appliquées ; retouches relues, 2 moyennes et 6 mineures corrigées ensuite sans nouvelle relecture (`TODO-review.md`, section 11 bis). Onglets ouverts à 1280 et 390 px, clair et sombre : aucun débordement, aucune erreur KaTeX.
- **Prochaine étape** : T10 Portfolio (fait).

### T8 Derivatives (26/12/2026)

- **Fait** : 10 synthèses, une par reading (R70 à R79), à la place des 2 anciennes. Les 6 flashcards et 3 calculs gardent identifiant et contenu ; ils ont reçu un `group`. `formulaChapters` est retiré : les 36 formules se rattachent aux synthèses. QCM non modifiés.
- **Sources** : notes fournies par l'utilisateur et ses fiches 2024, hors dépôt, utilisées pour le périmètre seulement. Exemples et chiffres originaux, données fictives ou simulées.
- **verificateur-cfa** : 24 énoncés recalculés sans les réponses, aucun écart. Relecture des notions : 2 remarques graves et 9 moyennes, corrigées. Relecture des retouches : 3 moyennes et 10 mineures, corrigées ensuite sans nouvelle relecture.
- **Complétude et originalité** (lecteur-sources) : premier passage, 3 reprises graves et une vingtaine de moyennes, réécrites, et quelques oublis, comblés. Second passage : plus aucune reprise grave ni moyenne.
- **Écarts assumés avec les notes** : biais de convexité défavorable à l'acheteur du FRA (R75) ; coûts et revenus de détention agissent sur le call dans le même sens que sur le prix à terme (R77) ; un put européen peut valoir moins que X − S (R77) ; actions = actifs + put − dette sans risque (R78) ; un dividende versé en cours de vie est capitalisé (R73).
- **Technique** : `scripts/check.mjs` ouvre aussi chaque synthèse de T8. Les 10 fiches ouvertes à 1280 px (clair) et 390 px (sombre) : aucun débordement, aucune erreur KaTeX.
- **Entraînement T8** (30/12/2026, branche `claude/project-thread-d0yzvy`, plan validé par l'utilisateur) : 43 exercices guidés (calc4 à calc46 : 36 calculs et 7 mini-cas sur R70, R71, R72, R75 et R77), 96 flashcards et 10 cartes mentales ajoutés, onglet « Carte mentale » ouvert. Les 3 calculs et 6 flashcards d'origine gardent leur identifiant ; tous sont retouchés (tutoiement, vocabulaire, indices ; fc4 précise les deux définitions de la valeur d'exercice). QCM non modifiés.
- **Vérification de l'entraînement** : `verificateur-cfa` a résolu les 43 exercices sans les réponses, 43 sur 43 concordent. Dix-neuf énoncés précisés ensuite. Relecture du texte : aucune remarque grave, 6 moyennes et 19 mineures, appliquées ; retouches relues, deux phrases corrigées ensuite sans nouvelle relecture (`TODO-review.md`, section 10 bis). Onglets ouverts à 1280 et 390 px, clair et sombre : aucun débordement, aucune erreur KaTeX.
- **Prochaine étape** : T9 Alternative Investments (fait).

### T7 Fixed Income (25/12/2026)

- **Fait** : 19 synthèses, une par reading (R51 à R69), à la place des 3 anciennes. Les 8 flashcards et 3 calculs gardent identifiant et contenu ; ils ont reçu un `group`. `formulaChapters` est retiré : les 66 formules se rattachent aux synthèses. QCM non modifiés.
- **Sources** : notes de l'utilisateur (édition 2027) et ses fiches 2024 pour quelques compléments, hors dépôt, utilisées pour le périmètre seulement. Exemples et chiffres originaux, entités fictives. Aucun écart de fond repéré entre les deux éditions.
- **verificateur-cfa** : 46 énoncés recalculés sans les réponses ; un exemple faux (R66), remplacé, et un arrondi (R64), corrigé. Trois relectures : 1 grave et 7 moyennes, puis 8 moyennes sur les retouches, puis 1 moyenne ; toutes corrigées. Les toutes dernières corrections n'ont pas été relues par un tiers.
- **Complétude et originalité** (lecteur-sources) : premier passage, une douzaine de reprises graves, réécrites, et quelques oublis, comblés. Second passage : aucune grave, 12 moyennes, réécrites. Fiches 2024 comparées à part : 2 puces trop proches, réécrites.
- **Formule corrigée** : l'exemple de `cfa-fm-ficorpcf` (FCF) ajoute maintenant les intérêts nets, comme la définition des notes.
- **Technique** : `scripts/check.mjs` ouvre aussi chaque synthèse de T7. Les 19 fiches ouvertes à 1280 px (clair) et 390 px (sombre) : aucun débordement, aucune erreur KaTeX.
- **Entraînement T7** (29/12/2026, branche `claude/project-thread-zhcba9`, plan validé par l'utilisateur) : 33 calculs guidés (calc4 à calc36), 115 flashcards et 19 cartes mentales ajoutés, onglet « Carte mentale » ouvert. Les 3 calculs et 8 flashcards d'origine gardent leur identifiant ; seule la réponse de `cfa-t07-fc6`, inexacte, est corrigée. QCM non modifiés.
- **Vérification de l'entraînement** : `verificateur-cfa` a résolu les 33 calculs sans les réponses, 33 sur 33 concordent. Douze énoncés précisés (dont la marge de variation de calc8, le BEY à trois décimales de calc17, le spread au prix milieu de calc29, l'effet sur le CFO de calc31). Relecture du texte : 2 remarques moyennes et 11 mineures, appliquées ; retouches relues, un indice corrigé ensuite sans nouvelle relecture. Onglets ouverts à 1280 et 390 px, clair et sombre : aucun débordement, aucune erreur KaTeX. Doutes : `TODO-review.md`, section 9 bis.
- **Prochaine étape** : T1 Ethics (flashcards, calculs, cartes mentales), avec l'accord de l'utilisateur.

### T6 Equity Investments (25/12/2026)

- **Fait** : 12 synthèses, une par reading (R39 à R50), à la place des 20 anciennes, plus courtes. Les 8 flashcards et 3 calculs gardent identifiant et contenu ; ils ont reçu un `group`. `formulaChapters` est retiré : les 61 formules se rattachent aux synthèses. QCM non modifiés.
- **Sources** : notes fournies par l'utilisateur, hors dépôt, utilisées pour le périmètre seulement. Exemples et chiffres originaux, sociétés fictives.
- **verificateur-cfa** : 47 énoncés recalculés sans les réponses, aucun écart de calcul. Trois relectures : 1 grave et 27 moyennes, puis 3 moyennes, puis 5 moyennes sur les dernières retouches ; toutes corrigées. Les corrections de la dernière relecture n'ont pas été relues par un tiers.
- **Complétude et originalité** (lecteur-sources) : premier passage, une vingtaine de reprises graves, réécrites, et quelques oublis, comblés. Second passage : aucune grave, 24 moyennes, réécrites sans troisième comparaison aux notes.
- **Écarts assumés** : investissement net dans la croissance soutenable compté après amortissements, BFR compris ; compléments absents des notes (pondération des indices, achat sur marge, efficience), car des cartes et calculs existants s'y rapportent.
- **Technique** : `scripts/check.mjs` ouvre aussi chaque synthèse de T6. Les 12 fiches ouvertes à 1280 px (clair) et 390 px (sombre) : aucun débordement, aucune erreur KaTeX.
- **Entraînement T6** (30/12/2026, branche `claude/project-thread-swoh0s`, plan validé par l'utilisateur) : 37 calculs guidés (calc4 à calc40), 94 flashcards et 12 cartes mentales ajoutés, onglet « Carte mentale » ouvert. Les 3 calculs et 8 flashcards d'origine gardent leur identifiant ; six sont retouchés : calc1 (tutoiement), calc3 (hypothèse et piège), fc2, fc4, fc5 et fc6 (formulations trop fortes ou incomplètes). QCM non modifiés.
- **Vérification de l'entraînement** : `verificateur-cfa` a résolu les 37 calculs sans les réponses, 37 sur 37 concordent. Six énoncés précisés (calc7, 11, 22, 25, 36, 39). Relecture du texte : aucune remarque grave, 6 moyennes et 17 mineures, appliquées ; retouches relues, deux détails corrigés ensuite sans nouvelle relecture (calc3, carte R40). Onglets ouverts à 1280 et 390 px, clair et sombre : aucun débordement, aucune erreur KaTeX. Doutes : `TODO-review.md`, section 8 bis.
- **Prochaine étape** : entraînement complété pour les dix topics ; suite au choix de l'utilisateur.

### T4 Financial Statement Analysis (25/12/2026)

- **Fait** : 13 synthèses à la place des 28 anciennes, plus courtes : une par reading (R27 à R38), plus R26b (mécanique des comptes), ajoutée à la demande de l'utilisateur et signalée hors programme 2027. Les 8 flashcards et 3 calculs gardent identifiant et contenu ; ils ont reçu un `group`. `formulaChapters` est retiré : les 89 formules se rattachent aux synthèses.
- **Sources** : notes fournies par l'utilisateur, hors dépôt, utilisées pour le périmètre seulement. Exemples et chiffres originaux, données fictives.
- **verificateur-cfa** : 45 énoncés recalculés sans les réponses, aucun écart. Trois relectures : 10 corrections moyennes, puis 9, puis 1 erreur et 3 moyennes sur les dernières retouches ; toutes corrigées.
- **Complétude et originalité** (lecteur-sources) : premier passage, de nombreuses reprises graves, réécrites, et des oublis, comblés. Second passage : 4 graves et une dizaine de légères, réécrites, sans troisième comparaison aux sources.
- **Écarts assumés** : flux présentés selon IAS 7, avec avertissement sur IFRS 18 ; dette totale hors dettes de location, selon la présentation du programme ; ajustement IFRS du FCFF sous sa forme simple, l'économie d'impôt étant signalée.
- **Technique** : `scripts/check.mjs` ouvre aussi chaque synthèse de T4. Les 13 fiches ouvertes à 1280 px (clair) et 390 px (sombre) : aucun débordement, aucune erreur KaTeX.
- **Entraînement T4** (30/12/2026, branche `claude/project-thread-2xqujz`, qui part de celle de T6 ; plan validé par l'utilisateur) : 39 calculs guidés (calc4 à calc42), 110 flashcards et 12 cartes mentales ajoutés (R27 à R38), onglet « Carte mentale » ouvert. Rien pour R26b, hors programme 2027. Flux présentés selon IAS 7, classement des intérêts et dividendes donné dans l'énoncé, une flashcard sur IFRS 18. Les 3 calculs et 8 flashcards d'origine gardent leur identifiant ; huit sont retouchés : calc2 et calc3 (tutoiement), fc1, fc3, fc5, fc6, fc7 et fc8 (formulations). QCM non modifiés.
- **Vérification de l'entraînement** : `verificateur-cfa` a résolu les 39 calculs sans les réponses, 39 sur 39 concordent. Dix-sept énoncés précisés ensuite. Relecture du texte : aucune remarque grave, 9 moyennes et 22 mineures, presque toutes appliquées ; retouches relues, quelques détails corrigés ensuite sans nouvelle relecture (`TODO-review.md`, section 7 bis). Onglets ouverts à 1280 et 390 px, clair et sombre : aucun débordement, aucune erreur KaTeX.
- **Prochaine étape** : entraînement complété pour les dix topics ; suite au choix de l'utilisateur.

### T5 Corporate Finance (25/12/2026)

- **Fait** : 7 synthèses, une par reading, à la place des 12 anciennes, plus courtes. Les 6 flashcards et 2 calculs gardent identifiant et contenu ; ils ont reçu un `group`. `formulaChapters` est retiré : les 27 formules se rattachent aux synthèses.
- **Sources** : notes fournies par l'utilisateur, hors dépôt, utilisées pour le périmètre seulement. Exemples et chiffres originaux, données fictives ou simulées.
- **verificateur-cfa** : 31 énoncés, puis 8 après réécriture, recalculés sans les réponses ; aucun écart. Deux relectures des notions : 10 remarques moyennes, puis 3, toutes corrigées.
- **Complétude et originalité** (lecteur-sources) : premier passage, 19 reprises graves, réécrites, et 9 oublis importants, comblés. Second passage : aucune grave, 4 moyennes, réécrites ensuite. Les toutes dernières retouches n'ont pas été relues par un tiers.
- **Écarts assumés avec les notes** : le capital investi du ROIC n'est pas dit « hors fonds de roulement » ; coûts d'opportunité et coûts de financement ajoutés aux règles sur les flux ; chaîne de valeur découpée comme chez Porter ; poids du WACC en valeurs de marché.
- **Technique** : `scripts/check.mjs` ouvre aussi chaque synthèse de T5.
- **Entraînement T5** (30/12/2026, branche `claude/project-thread-po4mao`, qui part de celle de T3 ; plan validé par l'utilisateur) : 47 exercices guidés (calc3 à calc49 : 31 calculs et 16 mini-cas), 99 flashcards et 7 cartes mentales ajoutés. Le plan prévoyait 98 flashcards ; une carte sur l'offre groupée (bundling) s'y ajoute. Les 2 calculs, 6 flashcards et la carte générale d'origine gardent leur identifiant et leur place ; tous sont retouchés. QCM non modifiés.
- **Vérification de l'entraînement** : `verificateur-cfa` a résolu les 47 exercices sans les réponses, 47 sur 47 concordent. Énoncés précisés ensuite : calc10, 14, 17, 22, 25, 33, 43, 44, 46. Relecture du texte : aucune remarque grave, 12 moyennes et une trentaine de mineures, presque toutes appliquées ; retouches relues, quatre phrases corrigées ensuite sans nouvelle relecture (`TODO-review.md`, section 6 bis). Onglets ouverts à 1280 et 390 px, clair et sombre : aucun débordement, aucune erreur KaTeX.
- **Prochaine étape** : entraînement complété pour les dix topics ; suite au choix de l'utilisateur.

## Refonte des formules CFA (demande du 25/12/2026)

Plan validé par l'utilisateur : couvrir toutes les formules utiles de son formulaire (hors dépôt), en fiches regroupées (une notion et ses variantes sur la même fiche), avec explications et exemples originaux.

- **Page** (PR #20) : `shared/js/formula-sheet.js` et `shared/css/formulas.css`, chargés par `cfa/` seulement ; AMF et Quant gardent `formula-engine.js`. Menus topic et chapitre, recherche, détail repliable, impression compacte en deux colonnes. Champ optionnel `variants` (`label`, `latex`) sur une formule.
- **Contrôle** : `npm run check` compile les variantes, refuse le LaTeX dans les champs en texte brut et teste menus, recherche et détail à 1280 et 390 px.

| Topic | État des formules |
|---|---|
| T2 Quantitative Methods | **refait** (PR #20) : 113 fiches (70 nouvelles ; les 43 d'origine gardent leur identifiant) sur les 11 chapitres |
| T7 Fixed Income | **refait**, branche `claude/project-thread-dedihu-t7` (part de celle de T2) : 66 fiches (62 nouvelles) sur 18 chapitres ; R55 n'a pas de formule |
| T3 Economics | **refait**, branche `claude/project-thread-dedihu-t3` (part de celle de T7) : 39 fiches (36 nouvelles) sur 7 chapitres, reliées aux synthèses ; R16 n'a pas de formule |
| T4 Financial Statement Analysis | **refait**, branche `claude/project-thread-dedihu-t4` (part de celle de T3) : 89 fiches (85 nouvelles) sur les 12 chapitres, R27 à R38 |
| T6 Equities | **refait**, branche `claude/project-thread-dedihu-t6` (part de celle de T4) : 61 fiches (57 nouvelles) sur les 12 chapitres, R39 à R50 |
| T10 Portfolio Construction | **refait**, branche `claude/project-thread-dedihu-t10` (part de celle de T6) : 34 fiches (30 nouvelles) sur les 6 chapitres, R87 à R92 |
| T8 Derivatives | **refait**, branche `claude/project-thread-dedihu-t8` (part de celle de T10) : 36 fiches (33 nouvelles) sur les 10 chapitres, R70 à R79 |
| T9 Alternative Investments | **refait**, branche `claude/project-thread-dedihu-t9` (part de celle de T8) : 19 fiches (17 nouvelles) sur 6 chapitres, R80 à R85 ; R86 n'a pas de formule |
| T5 Corporate Finance | **refait**, branche `claude/project-thread-dedihu-t5` (part de celle de T9) : 27 fiches (24 nouvelles) sur les 7 chapitres, R20 à R26 |

- **verificateur-quant** (énoncés sans réponses) : 113 exemples recalculés, aucun écart avec le corrigé, aucune erreur trouvée dans les formules. 7 énoncés jugés incomplets et une vingtaine de remarques mineures, corrigés ; ces retouches de texte n'ont pas été revérifiées.
- **controleur-originalite** (feuille contre le formulaire fourni, pas contre le livre, absent) : rien de grave ni de moyen ; 5 définitions trop proches, réécrites.
- **T7, verificateur-quant** : 66 exemples recalculés sans les réponses, aucun écart. 7 remarques moyennes (énoncés incomplets ou données incohérentes) et une vingtaine de mineures, corrigées ; les 10 fiches les plus modifiées ont été recalculées une seconde fois.
- **T7, controleur-originalite** (contre le formulaire fourni) : rien de grave ; 5 notes trop proches et 2 coïncidences de chiffres, réécrites.
- **T3, verificateur-cfa** : 39 exemples recalculés sans les réponses, aucun écart, aucune formule fausse. 3 remarques moyennes et une dizaine de mineures, corrigées ; les 27 fiches modifiées ont été recalculées une seconde fois, sans écart.
- **T3, originalité** (contre le formulaire fourni) : aucun cas grave ; 8 rapprochements moyens réécrits, dont 3 exemples aux chiffres changés et une notation propre au commerce international.
- **T4, verificateur-cfa** : 89 exemples recalculés sans les réponses. Une erreur de calcul trouvée et corrigée (`fsdepdb`, dernière dotation du dégressif) et un énoncé trompeur (`fssbc`). 5 remarques moyennes et une vingtaine de mineures, corrigées ; les 37 fiches modifiées ont été recalculées, sans écart.
- **T4, originalité** (contre le formulaire fourni) : aucun cas grave ; 4 rapprochements moyens et 6 mineurs, réécrits.
- **T6, verificateur-cfa** : 61 exemples recalculés sans les réponses, aucun écart de calcul. Un piège faux corrigé (`eqadjbeta`) et un énoncé ambigu précisé (`eqimplg`), plus 5 remarques moyennes et une quinzaine de mineures ; les 24 fiches modifiées ont été recalculées, sans écart.
- **T6, originalité** (contre le formulaire fourni) : aucun cas grave ; 3 rapprochements moyens et 5 mineurs, réécrits.
- **T10, verificateur-cfa** : 34 exemples recalculés sans les réponses, aucun écart. Un piège faux corrigé (`pmtaa`), 3 autres remarques moyennes et 10 mineures ; les 21 fiches modifiées ont été recalculées, sans écart.
- **T10, originalité** (contre le formulaire fourni) : aucun cas grave ; le scénario international (3 fiches) était trop proche et a été refait, avec 4 autres exemples.
- **T8, verificateur-cfa** : 36 exemples recalculés sans les réponses, aucun écart, aucune formule fausse. 6 remarques moyennes et 8 mineures, corrigées pour l'essentiel ; les 15 fiches modifiées ont été recalculées, sans écart.
- **T8, originalité** (contre le formulaire fourni) : aucun cas grave ; 1 exemple trop proche (`dvlever`) refait, 1 autre éloigné (`dvswapcf`).
- **T9, verificateur-cfa** : 19 exemples recalculés sans les réponses, aucun écart. 4 remarques moyennes (dont une formule sans plancher, `aldeal`) et 6 mineures, corrigées ; les 13 fiches modifiées ont été recalculées, sans écart.
- **T9, originalité** (contre le formulaire fourni) : aucun cas grave ; 4 exemples trop proches refaits, dont celui de la fiche d'origine `hffee`, et 2 mineurs.
- **T5, verificateur-cfa** : 27 exemples recalculés sans les réponses, aucun écart, aucune formule fausse. 2 remarques moyennes et 10 mineures, traitées ; les 14 fiches modifiées ont été recalculées, sans écart. 3 précisions de texte ajoutées ensuite (`cfprob`, `wacc`, `cfcffo`) n'ont pas été relues.
- **T5, originalité** (contre le formulaire fourni, sans exemple chiffré pour ce topic) : aucun cas grave ; scénario de `cfprob` changé par précaution, non recomparé.
- **Technique** : `formulaChapters` donne les chapitres d'un topic qui n'a pas encore ses synthèses.
- **Écartés** : exemples chiffrés du formulaire et fonctions de tableur.

## État des modules

| # | Module | Niveau | État |
|---|---|---|---|
| M1 | Boîte à outils mathématique | Socle | **publié** : vérifié 32/32, originalité contrôlée (voir ci-dessous) |
| M2 | Probabilités et statistiques | Socle | **publié** : vérifié 32/32, corrections revérifiées, originalité contrôlée (voir ci-dessous) |
| M3 | Économétrie | Intermédiaire | **pilote** : vérifié, relu avec Hansen, originalité contrôlée (voir ci-dessous) |
| M4 | Séries temporelles | Intermédiaire | **publié** : vérifié 32/32, relecture de rigueur appliquée ; originalité non contrôlée (livres absents) |
| M5 | Portefeuille et évaluation des actifs | Intermédiaire | **publié** : vérifié 32/32, relecture de rigueur appliquée ; originalité non contrôlée (livres absents) |
| M6 | Taux et obligations | Intermédiaire | **publié** : vérifié 32/32, relecture de rigueur appliquée ; originalité non contrôlée (livres absents) |
| M7 | Dérivés | Avancé | **publié** : vérifié 32/32, relecture de rigueur appliquée ; originalité non contrôlée (livres absents) |
| M8 | Méthodes numériques | Avancé | **publié** : vérifié 32/32, relecture de rigueur appliquée ; originalité non contrôlée (livres absents) |
| M9 | Gestion des risques | Avancé | **publié** : vérifié 32/32, relecture de rigueur appliquée ; originalité non contrôlée (livres absents) |
| M10 | Modélisation financière | Avancé | **publié** : vérifié 32/32, relecture de rigueur appliquée ; originalité non contrôlée (livres absents) |
| M11 | Stratégies quantitatives | Avancé | **publié** : vérifié 32/32, relecture de rigueur appliquée ; originalité non contrôlée (livres absents) |
| M0 | Programmation : Python, R, C et C++ | Socle | **publié** : vérifié 34/34, relecture de rigueur appliquée ; exercices exécutés avec les outils du CDN |
| M12 | Machine learning en finance | Avancé | **publié** : vérifié 32/32, relecture de rigueur appliquée ; originalité non contrôlée (livres absents) |
| M13 | Méthode de recherche | Intermédiaire | **publié** : vérifié 32/32, relecture de rigueur appliquée ; originalité non contrôlée (livres absents) |
| M14 | Données et outils du quant | Socle | **publié** : 33/34 à l'aveugle, écart tranché ; relecture de rigueur appliquée ; exercices exécutés avec les outils du CDN |
| M15 | Microstructure et exécution | Avancé | **publié** : 34/34 à l'aveugle ; relecture de rigueur appliquée et passages modifiés relus ; exercices exécutés avec les outils du CDN |
| M16 | Calcul stochastique | Avancé | **publié** : 34/34 à l'aveugle ; relecture de rigueur appliquée et passages modifiés relus ; s'étudie avant M7 |
| M17 | Crédit et produits structurés | Avancé | **publié** : 34/34 à l'aveugle ; relecture de rigueur appliquée et passages modifiés relus ; s'étudie après M9 |
| M18 | Macro, change et matières premières | Avancé | **publié** : 34/34 à l'aveugle ; relecture de rigueur appliquée et passages modifiés relus ; exercices exécutés avec les outils du CDN |
| M19 | NLP et LLM en finance | Avancé | **publié** : 34/34 à l'aveugle ; relecture de rigueur appliquée et passages modifiés relus ; exercices exécutés avec les outils du CDN |
| M20 | Gestion alternative | Avancé | **publié** : 34/34 à l'aveugle ; relecture de rigueur appliquée et passages modifiés relus ; exercices exécutés avec les outils du CDN |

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

## Vérification du module M5

- **Contenu** : 8 étapes (Markowitz et frontière efficiente, MEDAF et SML, APT, Fama-French et facteurs, erreur d'estimation / rétrécissement / parité de risque ERC, Black-Litterman, mesure de performance et loi fondamentale, attribution de Brinson et coûts de transaction), 2 labos SVG nouveaux (`markowitz-frontier`, `bl-views`), 3 exercices Python (NumPy), 6 calculs, 15 formules, 24 QCM, 16 flashcards, 3 questions d'entretien. Toutes les données sont fictives ou simulées.
- **Sources et originalité** : les livres de `../finance-sources/` n'étaient pas accessibles dans cet environnement. Le module a été rédigé à partir de connaissances établies ; c'est indiqué dans `sourcesNote`, les 6 références de « Pour aller plus loin » (Markowitz, Sharpe, Fama-French, Black-Litterman, Grinold-Kahn, Ledoit-Wolf) sont listées comme citées de mémoire dans `TODO-review.md` 4.8, et le contrôle d'originalité par `controleur-originalite` n'a pas pu être effectué.
- **verificateur-quant** (Partie 1, feuille sans réponses générée par `scripts/feuille-verif.mjs --seed 29`, options mélangées) : **32/32** bonnes réponses (24 QCM, 8 questions de contrôle), 100 % des chiffres des 6 calculs, 15 exemples de formules, 8 exemples du cours et 3 sorties Python confirmés par exécution.
- **Relecture de rigueur** (`verificateur-quant`, Partie 2 sur `partie2.md`) : 1 erreur grave (contradiction interne), 1 remarque moyenne et 4 mineures toutes corrigées :
  - `s6-black-litterman` (grave) : supprimé « (ou corrélés) » sur l'ajustement des poids non contraints (seuls les actifs impliqués dans une vue changent de poids ; les actifs corrélés voient uniquement leur $\mu_{\text{BL}}$ ajusté) et précisé la convention analytique $w_{\text{BL}} = (\delta\Sigma)^{-1}\mu_{\text{BL}}$ avant prise en compte de la covariance d'estimation $M$ ;
  - `s1-markowitz` (moyenne) : supprimé « ou un portefeuille risqué dominant $r_f$ » dans la preuve, la positivité stricte du dénominateur de $w_{\text{tan}}$ étant exactement équivalente à $\mu_{\text{GMV}} > r_f$ ;
  - labo `markowitz-frontier` : précisé « Sans vente à découvert (poids positifs) » pour la monotonie de la courbure et du ratio de Sharpe en fonction de $\rho$ ;
  - `s3-apt` : ajouté « approximativement (à la limite $N \to \infty$) » en conclusion de la preuve ;
  - `s4-fama-french` : précisé « sur une constante et $\hat\beta_i$ » dans l'étape 2 de Fama-MacBeth ;
  - `py2-fama-french-alpha` : ajouté le calcul et l'affichage des statistiques $t$ ($1{,}27$ et $-0{,}71$) dans la solution Python pour correspondre au commentaire.
- **Python** : les trois solutions passent leurs tests et les trois codes à trous échouent (CPython 3.12). **Pyodide non testé** (CDN).
- **Interface** : Chromium à 1280 et 390 px, les 9 onglets de M5, curseurs des deux labos (`markowitz-frontier`, `bl-views`) poussés aux bornes, mode sombre activé, aucun NaN, aucune erreur KaTeX, aucun débordement, console vide.
- `npm run check` : vert (5 modules, 375 identifiants, 2 124 expressions KaTeX, 15/15 exercices Python, 10/10 pages Chromium, AMF et CFA compris).

## Vérification du module M6

- **Contenu** : 8 étapes (prix/rendement et conventions, courbe zéro-coupon / bootstrapping / forward, duration / DV01 / convexité, immunisation de Redington / KRD, swaps de taux et FRA, modèles de taux court Vasicek et CIR, risque de crédit / intensité / Merton, CDS et prime de risque), 2 labos SVG nouveaux (`yield-curve`, `vasicek-curve`), 3 exercices Python (NumPy), 6 calculs, 15 formules, 24 QCM, 16 flashcards, 3 questions d'entretien. Toutes les données sont fictives ou simulées.
- **Sources et originalité** : les livres de `../finance-sources/` n'étaient pas accessibles dans cet environnement. Le module a été rédigé à partir de connaissances établies ; c'est indiqué dans `sourcesNote`, les 6 références de « Pour aller plus loin » (Tuckman-Serrat, Hull, Brigo-Mercurio, Vasicek/CIR, Merton, Fabozzi) sont listées comme citées de mémoire dans `TODO-review.md` 4.9, et le contrôle d'originalité par `controleur-originalite` n'a pas pu être effectué.
- **verificateur-quant** (Partie 1, feuille sans réponses générée par `scripts/feuille-verif.mjs --seed 37`, options mélangées) : **32/32** bonnes réponses (24 QCM, 8 questions de contrôle), 100 % des chiffres des 6 calculs, 15 exemples de formules, 8 exemples du cours et 3 sorties Python confirmés par exécution.
- **Relecture de rigueur** (`verificateur-quant`, Partie 2 sur `partie2.md`) : aucune erreur grave ; 2 remarques moyennes et 5 mineures toutes appliquées :
  - `s2-courbe-taux` et `quant-fm-forward` (moyenne) : notation $z_c(T)$ explicite pour la formule en temps continu $f(0, T) = z_c(T) + T z_c'(T)$ ;
  - `s5-swaps-fra` et `quant-fm-fra` (moyenne) : précision du taux forward linéaire $f_{\text{simple}}(t_1, t_2) = (P(0,t_1)/P(0,t_2) - 1)/\delta$ dans le FRA ;
  - `s1-prix-rendement` : précision « à une date de détachement de coupon » et $C_{\text{pér}}$ pour le coupon de la période ;
  - `s4-immunisation-courbe` : précision « durations modifiées » dans la preuve et condition de courbe plate / fréquence identique pour l'équivalence avec Macaulay ;
  - `s7-risque-credit` et `quant-fm-merton` : ajout des expressions explicites de $d_1$ et $d_2$ ;
  - `s8-cds-titrisation` : distinction entre annuité risquée $A_{\text{risq}}$ et $\text{RPV01} = 10^{-4} A_{\text{risq}}$ ;
  - entretien Q2 : précision sur $L_i$ (taux forward Euribor) et échéanciers alignés dans la formule multicourbe.
- **Python** : les trois solutions passent leurs tests et les trois codes à trous échouent (CPython 3.12). **Pyodide non testé** (CDN).
- **Interface** : Chromium à 1280 et 390 px, les 9 onglets de M6, curseurs des deux labos (`yield-curve`, `vasicek-curve`) poussés aux bornes, mode sombre activé, aucun NaN, aucune erreur KaTeX, aucun débordement, console vide.
- `npm run check` : vert (6 modules, 450 identifiants, 2 575 expressions KaTeX, 18/18 exercices Python, 10/10 pages Chromium, AMF et CFA compris).

## Vérification du module M7

- **Contenu** : 8 étapes (non-arbitrage / forwards / parité call-put, arbre binomial et réplication, probabilité risque-neutre et théorèmes fondamentaux, mouvement brownien et lemme d'Itô, EDP et formule de Black-Scholes-Merton, grecques / delta-hedging / arbitrage gamma-thêta, volatilité implicite / smile / skew, options exotiques), 2 labos SVG nouveaux (`bs-payoff-price`, `bs-gamma`), 3 exercices Python (NumPy, SciPy), 6 calculs, 15 formules, 24 QCM, 16 flashcards, 3 questions d'entretien. Toutes les données sont fictives ou simulées.
- **Sources et originalité** : les livres de `../finance-sources/` n'étaient pas accessibles dans cet environnement. Le module a été rédigé à partir de connaissances établies ; c'est indiqué dans `sourcesNote`, les 6 références de « Pour aller plus loin » (Hull, Shreve, Björk, Black-Scholes-Merton, Gatheral, Haug) sont listées comme citées de mémoire dans `TODO-review.md` 4.10, et le contrôle d'originalité par `controleur-originalite` n'a pas pu être effectué.
- **verificateur-quant** (Partie 1, feuille sans réponses générée par `scripts/feuille-verif.mjs --seed 43`, options mélangées) : **32/32** bonnes réponses (24 QCM, 8 questions de contrôle), 100 % des chiffres des 6 calculs, 15 exemples de formules, 8 exemples du cours et 3 sorties Python confirmés par exécution.
- **Relecture de rigueur** (`verificateur-quant`, Partie 2 sur `partie2.md`) : 1 erreur grave (substitution algébrique dans la preuve `s6`), 3 remarques moyennes et 3 mineures toutes corrigées :
  - `s6-grecques-couverture` (grave + moyenne) : corrigé la substitution dans la preuve ($d\Pi \approx \Theta_\Pi dt + \frac{1}{2}\Gamma(\Delta S)^2$ avant retrait de $r\Pi dt$), précisé que la formule de P&L inclut le financement du portefeuille autofinancé et explicité l'écart ($+0{,}0121$ € hors intérêts vs $+0{,}0226$ € autofinancé) dans l'exemple ;
  - `s8-options-exotiques`, `quant-fm-digitale-asiatique`, `quant-m07-fc16` (moyenne) : harmonisé le facteur $M$ dans l'ajustement de skew ($-M\mathcal V \partial\sigma_{\text{imp}}/\partial K$) ;
  - entretien Q3 (moyenne) : précisé la comparaison à la formule Black-Scholes à volatilité plate $\sigma_{\text{imp}}(K)$ (sans skew) ;
  - `s8` (« sans rebate » au lieu de « sans rebond »), `s5` (portefeuille autofinancé / $\Delta_t$ figé), `s3` (martingale locale équivalente), `s6` ($q=0, r \ge 0$ pour le signe de $\Theta_C$).
- **Python** : les trois solutions passent leurs tests et les trois codes à trous échouent (CPython 3.12). **Pyodide non testé** (CDN).
- **Interface** : Chromium à 1280 et 390 px, les 9 onglets de M7, curseurs des deux labos (`bs-payoff-price`, `bs-gamma`) poussés aux bornes, mode sombre activé, aucun NaN, aucune erreur KaTeX, aucun débordement, console vide.
- `npm run check` : vert (7 modules, 525 identifiants, 2 979 expressions KaTeX, 21/21 exercices Python, 10/10 pages Chromium, AMF et CFA compris).

## Vérification du module M8

- **Contenu** : 8 étapes (Monte-Carlo et convergence $1/\sqrt N$, discrétisation d'EDS Euler-Maruyama et Milstein, réduction de variance antithétiques / variable de contrôle / importance sampling, Quasi-Monte-Carlo et grecques MC CRN / pathwise / LRM, Longstaff-Schwartz pour options américaines, différences finies explicite / implicite / Crank-Nicolson + Rannacher, méthodes de Fourier Carr-Madan / COS et recherche de racines, calibration pondérée par $1/\mathcal V^2$ et régularisation de Tikhonov), 2 labos SVG nouveaux (`mc-convergence`, `fd-stability`), 3 exercices Python (NumPy, SciPy), 6 calculs, 15 formules, 24 QCM, 16 flashcards, 3 questions d'entretien. Toutes les données sont fictives ou simulées.
- **Sources et originalité** : les livres de `../finance-sources/` n'étaient pas accessibles dans cet environnement. Le module a été rédigé à partir de connaissances établies ; c'est indiqué dans `sourcesNote`, les 6 références de « Pour aller plus loin » (Glasserman, Tavella-Randall, Longstaff-Schwartz, Carr-Madan/COS, Kloeden-Platen, Cont-Tankov) sont listées comme citées de mémoire dans `TODO-review.md` 4.11, et le contrôle d'originalité par `controleur-originalite` n'a pas pu être effectué.
- **verificateur-quant** (Partie 1, feuille sans réponses générée par `scripts/feuille-verif.mjs --seed 53`, options mélangées) : **32/32** bonnes réponses (24 QCM, 8 questions de contrôle), 100 % des calculs, formules et sorties Python confirmés par exécution.
- **Relecture de rigueur** (`verificateur-quant`, Parties 1 & 2 sur `feuille.md` et `partie2.md`) : aucune erreur grave ; 2 remarques moyennes et 7 mineures/cosmétiques toutes corrigées :
  - `s3-reduction-variance` (moyenne) : corrigé le seuil de corrélation ($R > 0{,}9995$, $R^2 > 0{,}999$ pour un gain de variance $> 1\,000\times$) ;
  - `s8-calibration` (moyenne) : précisé que sans pondération $1/\mathcal V^2$, ce sont les options à fort Vega (ATM et maturités longues) qui écrasent les ailes (OTM/ITM), et mentionné le plafonnement pratique de $1/\mathcal V^2$ ;
  - `s1` ($14{,}77 \to 970\,000$), `s4` (payoff lipschitzien pour pathwise), `s5` ($\max(h(S_0), \dots)$ sur grille uniforme, limite continue $6{,}09$ €), `py1` ($2N$ évaluations antithétiques, asymptotiquement sans biais), `py3` (limite $6{,}09$ € et remarque *in-sample*), `quant-fm-lsm` (borne $P$ vs strike $K$), `quant-fm-cn` (2 à 4 demi-pas Rannacher), `quant-m08-fc15` (vitesse superlinéaire de Brent).
- **Python** : les trois solutions passent leurs tests et les trois codes à trous échouent (CPython 3.12). **Pyodide non testé** (CDN).
- **Interface** : Chromium à 1280 et 390 px, les 9 onglets de M8, curseurs des deux labos (`mc-convergence`, `fd-stability`) poussés aux bornes, mode sombre activé, aucun NaN, aucune erreur KaTeX, aucun débordement, console vide.
- `npm run check` : vert (8 modules, 600 identifiants, 3 351 expressions KaTeX, 24/24 exercices Python, 10/10 pages Chromium, AMF et CFA compris).

## Vérification du module M9

- **Contenu** : 8 étapes (VaR et règle $\sqrt h$, Expected Shortfall et axiomes de cohérence d'Artzner, backtesting Kupiec et Christoffersen, VaR marginale / incrémentale / composante par Euler, théorie des valeurs extrêmes GEV et POT / GPD, copules / Sklar / dépendance de queue, stress tests / scénarios inversés / LVaR, risque de contrepartie CVA / netting / PFE), 2 labos SVG nouveaux (`var-es-tails`, `kupiec-backtest`), 3 exercices Python (NumPy, SciPy), 6 calculs, 15 formules, 24 QCM, 16 flashcards, 3 questions d'entretien. Toutes les données sont fictives ou simulées.
- **Sources et originalité** : les livres de `../finance-sources/` n'étaient pas accessibles dans cet environnement. Le module a été rédigé à partir de connaissances établies ; c'est indiqué dans `sourcesNote`, les 6 références de « Pour aller plus loin » (McNeil-Frey-Embrechts, Jorion, Artzner et al., Christoffersen/Kupiec, Gregory, Nelsen) sont listées comme citées de mémoire dans `TODO-review.md` 4.12, et le contrôle d'originalité par `controleur-originalite` n'a pas pu être effectué.
- **verificateur-quant** (Partie 1, feuille sans réponses générée par `scripts/feuille-verif.mjs --seed 61`, options mélangées) : **32/32** bonnes réponses (24 QCM, 8 questions de contrôle), 100 % des calculs, formules et sorties Python confirmés par exécution.
- **Relecture de rigueur** (`verificateur-quant`, Parties 1 & 2 sur `feuille.md` et `partie2.md`) : 1 erreur grave, 4 remarques moyennes et 3 mineures toutes corrigées :
  - `lab-kupiec-backtest` (grave) : corrigé la zone de non-rejet à 95 % sur $T = 250$ de `0 à 6` vers `1 à 6` exceptions ($x = 0$ est aussi rejeté par le test bilatéral avec $LR_{\text{uc}} = 5{,}03 > 3{,}84$) ;
  - `s3-backtesting` et `quant-fm-christoffersen` (moyenne) : corrigé l'énoncé combinatoire (« 4 consécutives, soit 3 transitions $1 \to 1$ » pour $n_{11} = 3$) ;
  - `s2-expected-shortfall` (moyenne) : harmonisé le signe de l'invariance par translation en convention de perte ($\rho(L - c) = \rho(L) - c$ lors d'un ajout de cash $c > 0$) ;
  - `s4-risque-marginal-composant` (moyenne + mineure) : remplacé $L_i$ par $l_i$ (perte par euro investi) dans la preuve de $\partial \text{ES}/\partial W_i$, et précisé « portefeuille total » + « gaussien centré » dans la question de contrôle ;
  - `quant-m09-fc04` (moyenne) : corrigé $H_0 : \mathbb P(I_t = 1) = p$ (au lieu de $\hat p = p$) ;
  - `quant-fm-coherence` (lois elliptiques pour $\alpha \ge 50\,\%$) et `s8` ($D(0, \tau) = e^{-\int_0^\tau r_s\,ds}$ dans la preuve CVA).
- **Python** : les trois solutions passent leurs tests et les trois codes à trous échouent (CPython 3.12). **Pyodide non testé** (CDN).
- **Interface** : Chromium à 1280 et 390 px, les 9 onglets de M9, curseurs des deux labos (`var-es-tails`, `kupiec-backtest`) poussés aux bornes, mode sombre activé, aucun NaN, aucune erreur KaTeX, aucun débordement, console vide.
- `npm run check` : vert (9 modules, 675 identifiants, 3 761 expressions KaTeX, 0 trace FRM/GARP, 27/27 exercices Python, 10/10 pages Chromium, AMF et CFA compris).

## Vérification du module M10

- **Contenu** : 8 étapes (architecture 3 états, FCFF/FCFE et BFR/CCC, WACC et Hamada, DCF et valeur terminale, multiples comparables, sensibilités et scénarios, LBO/MoIC/TRI et décomposition, bonnes pratiques de modélisation), 2 labos SVG nouveaux (`dcf-sensitivity`, `lbo-returns`), 3 exercices Python (modèle 3 états bouclé, DCF + WACC + grille 3×3, LBO + cash sweep + décomposition), 6 calculs, 15 formules, 24 QCM, 16 flashcards, 3 questions d'entretien. Toutes les données sont fictives ou simulées.
- **Sources** : `../finance-sources/` n'étant pas accessible dans l'environnement cloud, le module repose sur des connaissances établies ; c'est indiqué dans `sourcesNote`, les 5 références citées de mémoire (Rosenbaum-Pearl, Koller/McKinsey, Damodaran, Rees 2018, Benninga) figurent dans `TODO-review.md` 4.13, et le contrôle d'originalité contre les livres reste à faire si les PDF sont fournis ultérieurement.
- **verificateur-quant** (feuille sans réponses, options mélangées, `--seed 67`) : **32/32** bonnes réponses (24 QCM, 8 questions de contrôle) ; tous les chiffres des exemples, calculs, formules et exercices Python confirmés par exécution indépendante.
- **Corrections appliquées** (relecture de rigueur, Partie 2) :
  - `s5-multiples-comparables` (erreur) : échappement `\text` cassé en tabulation dans `limits` corrigé en `$\text{EV}/(\text{EBITDA} - \text{CapEx})$` ;
  - `labLboReturns` dans `shared/js/lab-engine.js` (erreur) : accumulation de la trésorerie excédentaire une fois la dette intégralement remboursée (`netDebt5 = debt - cash`), évitant une sous-estimation du TRI pouvant atteindre −3,3 pts aux bornes basses de levier, et alignement des valeurs par défaut sur l'exemple du cours (`8,5×`, `6 %`) ;
  - `s7-lbo-rendements` (imprécision) : précision sur le cumul de trésorerie en cas de remboursement intégral de la dette avant $T$ ($E_T = \text{EV}_T - D_T + \text{Cash}_T$) ;
  - `s1-trois-etats` (imprécision) : remplacement de « Actif net » par « Actif économique augmenté de la trésorerie » dans la preuve ;
  - `s4-dcf-valeur-terminale`, `calc3`, `calc6` (imprécision) : mention explicite des calculs sans arrondi intermédiaire ($100 \times 1{,}06^5 \approx 133{,}82$ M€) et retrait d'une donnée superflue dans `calc5` ;
  - `labDcfSensitivity` (défensif) : garde `wacc <= g` ajoutée ;
  - retouches mineures : uniformisation `=SI(Circ=1; moy; ouv)` et `CFF = ΔDette + ΔCapital − Dividendes` dans les flashcards, précision « EBT imposable positif suffisant » sur le bouclier fiscal D&A (`q02` et entretien 1).
- **Python** : les trois solutions passent leurs tests et les trois codes à trous échouent (CPython 3.12). **Pyodide non testé** (CDN).
- **Interface** : Chromium à 1280 et 390 px, les 9 onglets de M10, curseurs des deux labos (`dcf-sensitivity`, `lbo-returns`) poussés aux bornes, mode sombre activé, aucun NaN, aucune erreur KaTeX, aucun débordement, console vide.
- `npm run check` : vert (10 modules, 750 identifiants, 4 112 expressions KaTeX, 0 trace FRM/GARP, 30/30 exercices Python, 10/10 pages Chromium, AMF et CFA compris).

## Vérification du module M11

- **Contenu** : 8 étapes (loi fondamentale IR/IC/TC & règle d'alpha, facteurs cross-section & neutralité dollar/bêta/secteur, momentum 12-1 & retour à la moyenne Ornstein–Uhlenbeck, biais de backtest survie/anticipation/point-in-time, surapprentissage PSR/DSR & Purged K-Fold CV, coûts/turnover/impact racine carrée & capacité, critère de Kelly & volatility targeting, évaluation Lo 2002 / Sortino / Calmar & passage en live), 2 labos SVG nouveaux (`turnover-decay`, `kelly-growth`), 3 exercices Python (backtest biaisé vs honnête vs net, pairs trading OU & z-score causal 60 j, DSR & Kelly), 6 calculs, 15 formules, 24 QCM, 16 flashcards, 3 questions d'entretien. Toutes les données sont fictives ou simulées.
- **Sources** : `../finance-sources/` n'étant pas accessible dans l'environnement cloud, le module repose sur des connaissances établies ; c'est indiqué dans `sourcesNote`, les 7 références citées de mémoire (Grinold-Kahn, López de Prado, Bailey-López de Prado, Harvey-Liu-Zhu, Lo 2002, Daniel-Moskowitz, *Trading Decoded*) figurent dans `TODO-review.md` 4.14, et le contrôle d'originalité contre les livres reste à faire si les PDF sont fournis ultérieurement.
- **verificateur-quant** (feuille sans réponses, options mélangées, `--seed 71`) : **32/32** bonnes réponses (24 QCM, 8 questions de contrôle) ; tous les chiffres des exemples, calculs, formules et exercices Python confirmés par exécution indépendante.
- **Corrections appliquées** (relecture de rigueur, Parties 1 et 2) :
  - `labKellyGrowth` dans `shared/js/lab-engine.js` : branche dédiée au point exact `k = 1` (« Plein Kelly » au lieu de « Sous-Kelly ») et harmonisation de « croissance géométrique excédentaire » (`g_max − r_f`) ;
  - `labTurnoverDecay` & `s6` : précision « rendement excédentaire brut » ($r_f = 0$ ou portefeuille long-short autofinancé) ;
  - `s3` & `quant-fm-ou-halflife` : unité de temps $\Delta t$ explicitée dans $\tau_{1/2} = -\Delta t \ln 2 / \ln \phi$ ($\Delta t = 1$ en nombre de périodes) ;
  - `s5`, `quant-fm-psr` & `quant-fm-dsr` : précision sur la fréquence non annualisée de $\widehat{\text{SR}}$ et $\sigma_{\text{SR}}$ (mensuel), $N \ge 2$ essais centrés sous $H_0$ ;
  - `s1` ($|\text{IC}| \ll 1$), `s2` (plein rang colonne de $B$ et $\mathbf{1} \in \operatorname{Im}(B)$), `s7` (plafond $w_{\max}$ et « croissance géométrique excédentaire »), `s8` (rendements excédentaires additifs) ;
  - renommage de `quant-fm-calmar` en `quant-fm-calmar-mdd` pour unicité globale avec M5.
- **Python** : les trois solutions passent leurs tests et les trois codes à trous échouent (CPython 3.12). **Pyodide non testé** (CDN).
- **Interface** : Chromium à 1280 et 390 px, les 9 onglets de M11, curseurs des deux labos (`turnover-decay`, `kelly-growth`) poussés aux bornes, mode sombre activé, aucun NaN, aucune erreur KaTeX, aucun débordement, console vide.
- `npm run check` : vert (11 modules, 825 identifiants, 4 490 expressions KaTeX, 0 trace FRM/GARP, 33/33 exercices Python, 10/10 pages Chromium, AMF et CFA compris).

## Vérification du FRM, compléments à Valuation and Risk Models

- **Contenu** : le domaine passe de 10 à 16 synthèses et cartes mentales, 156 flashcards, 63 calculs, 72 formules, 80 QCM. Nouveaux chapitres : risque pays, modèles de crédit, rendement et carry, courbe non parallèle, Black-Scholes-Merton en pratique, grecques. Exemples et données fictifs.
- **Deux corrections de l'existant** : la variante de Black-Scholes-Merton avec dividende donnait le prix sans adapter d₁ ; le mot « spectrale » désignait à tort toute pondération des quantiles, VaR comprise.
- **À l'aveugle** : 107 nouveaux résultats sur 107 retrouvés (40 QCM, 33 calculs, 34 exemples de formules). Une vingtaine d'énoncés précisés ensuite.
- **Relecture de fond** par deux agents : aucune erreur grave, 18 points moyens et une cinquantaine de mineurs, presque tous appliqués. Les passages modifiés ont été relus par un autre agent (1 point moyen, 3 mineurs, corrigés) ; ces quatre dernières retouches n'ont pas eu de troisième relecture.
- **Non retenu** : plusieurs calculs guidés reprennent les chiffres de l'exemple du cours, comme dans le reste de la section.
- **Interface** : les seize pages et l'accueil ouverts à 1280 et 390 px, en clair et en sombre, sans débordement ni erreur ; captures regardées par sondage. Pas de test sur un vrai téléphone.

## Vérification du FRM, Valuation and Risk Models

- **À l'aveugle** : 121 résultats sur 121 retrouvés (40 QCM, 30 calculs, 38 exemples de formules, 13 nombres du cours).
- **Relecture de fond** par un second agent : 0 erreur grave, 8 moyennes, 17 mineures ; toutes corrigées. Les passages modifiés ont été relus : deux arrondis restants, corrigés.
- **Convention tranchée** : en simulation historique à 500 scénarios et 99 %, la VaR est la 5e pire perte et l'ES la moyenne des quatre pires. L'autre convention est expliquée dans la page.
- **Interface** : captures à 1280 et 390 px, en clair et en sombre, regardées par sondage ; aucun débordement. Pas de test sur un vrai téléphone.
- **Ajouts communs** : lien direct `quant/#module/<id>`, bloc `link` des synthèses.

## Vérification du FRM, Financial Markets and Products

- **Contenu** : 20 synthèses, 20 cartes mentales, 160 flashcards, 64 calculs, 74 formules, 100 QCM (56 calculatoires, 44 conceptuels). Exemples et données fictifs.
- **À l'aveugle** : 238 résultats sur 238 retrouvés (100 QCM, 64 calculs, 74 exemples de formules). Une quinzaine d'énoncés précisés ensuite (composition des taux, niveau de marge, sens du paiement).
- **Relecture de fond** par un second agent : 3 erreurs graves (sens de la couverture d'une exotique, taux variable des swaps en euros, obligation non livrable dans un exemple), une vingtaine de corrections moyennes ou mineures ; appliquées. Les nombres modifiés ont été recalculés à l'aveugle et les passages modifiés relus ; cinq retouches de mots ajoutées ensuite, sans troisième relecture.
- **QCM** : réponses réparties 24/31/25/20 ; la bonne réponse est la plus longue dans 12 des 44 questions conceptuelles.
- **Interface** : les vingt et une pages ouvertes à 1280 et 390 px, en clair et en sombre, sans débordement ni erreur ; captures regardées par sondage. Pas de test sur un vrai téléphone.

## Vérification du FRM, Quantitative Analysis

- **Contenu** : 15 synthèses, 15 cartes mentales, 120 flashcards, 49 calculs, 64 formules, 75 QCM (40 calculatoires, 35 conceptuels). Exemples et données fictifs ou simulés.
- **À l'aveugle** : 188 résultats sur 188 retrouvés (75 QCM, 49 calculs, 64 exemples de formules).
- **Relecture de fond** par un second agent : 0 erreur grave, 6 moyennes (dont une fausse alerte), une vingtaine de mineures ; corrigées. Les passages modifiés ont été relus : aucune erreur introduite. Trois précisions de mots ajoutées ensuite, sans troisième relecture.
- **QCM** : réponses réparties 19/19/19/18 ; la bonne réponse est la plus longue dans 11 des 35 questions conceptuelles.
- **Interface** : les seize pages ouvertes à 1280 et 390 px, en clair et en sombre, sans débordement ni erreur ; captures regardées par sondage. Pas de test sur un vrai téléphone.

## Vérification du FRM, Foundations of Risk Management

- **Contenu** : 11 synthèses, 11 cartes mentales, 89 flashcards, 24 calculs, 24 formules, 66 QCM (17 calculatoires, 49 conceptuels). Exemples et chiffres fictifs, sauf les affaires historiques.
- **À l'aveugle** : 121 résultats sur 121 retrouvés (66 QCM, 24 calculs, 24 exemples de formules, 7 nombres du cours).
- **Relecture de fond** par un second agent : 0 erreur grave, 6 moyennes, 15 mineures ; corrigées, sauf deux ajouts facultatifs (stress capital buffer, DFAST). Les passages modifiés ont été relus : aucune erreur introduite, deux retouches de forme.
- **QCM** : réponses réparties 17/17/16/16 ; la bonne réponse est la plus longue dans 13 des 49 questions conceptuelles.
- **Interface** : les douze pages ouvertes à 1280 et 390 px, en clair et en sombre, sans débordement ni erreur ; captures regardées par sondage. Pas de test sur un vrai téléphone.
- **Contrôles** : `npm run check` parcourt désormais les onglets des deux domaines, et vérifie les liens entre synthèses.

## Vérification du projet P3 Signal NLP à validation temporelle

- **Contenu** : 6 étapes, 6 exercices Python, 5 graphiques, 4 questions d'entretien, dossier `quant/projets/signal-nlp/` (8 fichiers Python et 32 tests). Dépêches et cours simulés, aucun LLM appelé. Branche `claude/project-thread-gqdwxh`, qui part de celle de P2 (PR #53).
- **Résultat** : corrélation de 0,320 en validation au hasard, 0,027 dans le temps ; le dictionnaire (0,077) bat la régression et sert au portefeuille. Sharpe net de 1,05 (choix) puis 1,48 (scellé, erreur-type 0,71).
- **verificateur-quant**, à partir des données et d'une description, sans code ni résultats : 6 questions sur 6 ; corrélations, 18 portefeuilles, coûts et délais recalculés avec son propre code, aucun écart à la précision affichée. Il n'a pas recalculé les autres univers.
- **Relecture de rigueur** : aucune remarque grave, 8 moyennes, 15 mineures. Les moyennes et presque toutes les mineures sont appliquées et relues ; trois mineures de la seconde passe, dont deux appliquées ensuite sans troisième relecture. Restent sans test : la dérive d'une nouvelle qui a des reprises.
- **Fautes injectées** : 47 sur 47 refusées par les tests, après l'ajout d'un test.
- **Exercices** : les six corrigés ont tourné dans la page (Chromium, Pyodide du CDN), sorties identiques à celles attendues.
- **Interface** : étapes et résultats à 1280 et 390 px, en clair et en sombre, sans débordement ni erreur KaTeX.

## Vérification du projet P2 Moteur de pricing avec grecques

- **Contenu** : 6 étapes, 6 exercices C++, 6 graphiques, 4 questions d'entretien, dossier `quant/projets/moteur-pricing/` (9 en-têtes, `tests.cpp` avec 226 contrôles, `rapport.cpp`). Paramètres fictifs. Branche `claude/project-thread-saq9hq`.
- **verificateur-quant**, énoncés sans réponses ni code : 6 questions sur 6 ; 12 calculs refaits avec son propre code, aucun écart avec le moteur au-delà du hasard des tirages. « Séances » était ambigu : remplacé par « réajustements ».
- **Relecture de rigueur** : 2 remarques graves (effet de la dérive sur la couverture, barrière à moins d'une maille du cours), 9 moyennes et 16 mineures. Graves et moyennes corrigées et relues ; restent assumées une approximation tolérée à l'exercice 2 et l'absence de test automatique des refus d'entrée. Sept mineures de la seconde passe appliquées ensuite, sauf ce dernier point, sans troisième relecture.
- **Fautes injectées** : 54 sur 54 refusées par `tests.cpp` (`scripts/fautes-pricing.mjs`), après l'ajout d'un test ; 36 mauvaises réponses sur 36 refusées par les exercices.
- **Cadre étendu** : exercices de projet en C++, champ `run`, contrôle des projets C++ dans `npm run check`.

## Vérification du projet P1 Backtest factoriel avec coûts

- **Contenu** : onglet « Projets » ; 6 étapes, 6 exercices Python, 5 graphiques, 4 questions d'entretien, dossier `quant/projets/backtest-factoriel/` (8 fichiers Python, 32 tests). Marché simulé : la page de Kenneth French interdit de redistribuer ses données.
- **verificateur-quant**, à partir d'une description sans code ni résultats : 6 questions sur 6 ; backtest réécrit de son côté. 620 valeurs comparées, aucun écart supérieur à 0,00001, après trois conventions précisées (arrondi du nombre de titres, tampon, dérive avant coûts). Des 100 autres marchés, il n'en a recalculé que trois.
- **Corrections tirées de sa relecture** : volatilité quotidienne totale dans l'impact, publication en cours de mois, rendement manquant refusé, réserves ajoutées dans le texte. Passages modifiés relus ; ses deux dernières remarques (accord, test de l'exercice 2) et la boucle bornée de `plafonner` ont été appliquées ensuite, sans nouvelle relecture.
- **Fautes injectées** : 31 sur 31 refusées par les tests du projet.
- **Exercices** : les six ont tourné dans la page (Chromium, Pyodide du CDN), sorties identiques à celles attendues.

## Vérification du module M20

- **Contenu** : 10 étapes, 2 labos (`fund-fees`, `parity-shift`), 5 exercices (3 Python, 1 R, 1 SQL), 6 calculs, 14 formules, 16 flashcards, 24 QCM, 4 questions d'entretien. Parcours Gestion d'actifs, entre M18 et M13. Aucun contenu déplacé : M5 (risk parity à deux actifs, Brinson sur une période) et M11 (biais de survie) sont cités en renvoi.
- **verificateur-quant**, énoncés sans réponses : 34 questions sur 34, 6 calculs et 14 formules retrouvés, aucun écart. Une remarque moyenne (q22, allocation non précisée) et une dizaine de mineures, appliquées.
- **Relecture de rigueur** par le même vérificateur : aucune grave, 4 moyennes et 11 mineures, toutes appliquées ; démonstrations refaites. Passages modifiés et explications des options fausses relus ; trois dernières retouches reprises dans ses termes.
- **Exercices** : les cinq ont tourné dans la page (Chromium, outils du CDN), tests réussis. 34 fautes plausibles injectées : 33 refusées. La dernière (racine négative dans la risk parity) donne les mêmes poids après normalisation : variante équivalente.

## Vérification du module M19

- **Contenu** : 10 étapes, 2 labos (`next-token`, `memory-cutoff`), 5 exercices (3 Python, 1 Python avec pytest, 1 SQL), 6 calculs, 14 formules, 16 flashcards, 24 QCM, 4 questions d'entretien. Parcours Data et ML, entre M12 et M13. Aucun LLM n'est appelé : textes et réponses fictifs.
- **verificateur-quant**, énoncés sans réponses : 34 questions sur 34, 6 calculs et 14 formules retrouvés, aucun écart. 5 remarques moyennes et 12 mineures, dont une dizaine d'énoncés précisés.
- **Relecture de rigueur** par le même vérificateur : aucune erreur grave, 7 moyennes et 15 mineures, traitées. Passages du cours modifiés relus ; une formulation de l'étape 4 reprise ensuite dans ses termes.
- **Exercices** : les cinq ont tourné dans la page (Chromium, outils du CDN), tests réussis. 25 fautes plausibles injectées dans les solutions : 23 refusées d'emblée ; un test ajouté dans l'exercice pytest et un autre dans l'exercice SQL pour refuser les deux dernières.

## Vérification du module M18

- **Contenu** : 10 étapes, 2 labos (`fx-carry`, `futures-curve`), 5 exercices (3 Python, 1 SQL, 1 R), 6 calculs, 14 formules, 16 flashcards, 24 QCM, 4 questions d'entretien. Parcours Gestion d'actifs, entre M9 et M13. Aucun contenu déplacé d'un autre module.
- **verificateur-quant**, énoncés sans réponses : 34 questions sur 34, 6 calculs et 14 formules retrouvés, aucun écart. Une dizaine d'énoncés précisés (sens de cotation, hypothèses, unités).
- **Relecture de rigueur** par le même vérificateur : 1 grave (symbole LaTeX cassé dans la fiche Taylor), 7 moyennes et 10 mineures, traitées. Démonstrations refaites. Passages modifiés relus ; deux dernières phrases de l'étape 3 (part couverte d'un portefeuille diversifié, bornes) reprises dans les termes du vérificateur, sans nouvelle relecture.
- **Exercices** : les cinq ont tourné dans la page (Chromium, outils du CDN), tests réussis. 15 fautes plausibles injectées dans les solutions Python, toutes refusées par les tests.

## Vérification du module M17

- **Contenu** : 10 étapes, 2 labos (`tranche-loss`, `autocall-paths`), 5 exercices (3 Python, 1 SQL, 1 C++), 6 calculs, 14 formules, 16 flashcards, 24 QCM, 4 questions d'entretien.
- **Déplacé depuis M6, identifiants conservés** : étapes `s7-risque-credit` (Merton) et `s8-cds-titrisation` (probabilités de marché et historiques), réécrites avec leur question de contrôle ; `quant-fm-merton`, `quant-fm-cds-triangle`, `quant-m06-q22`, `q24`, `quant-m06-fc15`, `fc16` et la question d'entretien sur Merton. M6 garde le spread et l'intensité dans une nouvelle étape `s7-spread-intensite`, avec une formule et une question d'entretien nouvelles ; `quant-m06-calc6` et `py3-vasicek-credit` sont allégés. M6 compte 7 étapes, 6 calculs, 14 formules, 22 QCM et 14 flashcards. Le score QCM déjà enregistré reste compté dans M6 (`qcmByMod`).
- **verificateur-quant**, énoncés sans réponses : 34 questions sur 34, 6 calculs, 14 formules et 10 exemples retrouvés. Quatre énoncés précisés (q06, q12, q18, calc4). Points modifiés de M6 vérifiés aussi.
- **Relecture de rigueur** par le même vérificateur : aucune grave, 4 moyennes et 11 mineures, toutes corrigées. Passages modifiés relus.
- **Autocall** : valeur de 94,85 obtenue par intégration numérique, retrouvée par simulation (C++ et labo).
- **Exercices** : les cinq ont tourné dans la page (Chromium, outils du CDN), tests réussis. 19 fautes plausibles injectées dans les solutions Python et C++, toutes refusées par les tests.

## Vérification du module M16

- **Contenu** : 10 étapes, 2 labos (`quad-variation`, `girsanov-tilt`), 5 exercices (4 Python, 1 C++), 6 calculs, 14 formules, 16 flashcards, 24 QCM, 4 questions d'entretien.
- **Déplacé depuis M7, identifiants conservés** : étape `s4-brownien-ito` (réécrite, question de contrôle inchangée), `quant-m07-calc3`, `quant-fm-ito`, `quant-fm-mbg`, `quant-m07-q09` à `q11`, `quant-m07-fc07` et `fc08`. Le changement de numéraire quitte l'étape 3 de M7. M7 garde 7 étapes, 5 calculs, 13 formules, 21 QCM, 14 flashcards et a M16 pour prérequis. Le score QCM déjà enregistré reste compté dans M7 (`qcmByMod`).
- **verificateur-quant**, énoncés sans réponses : 34 questions sur 34, 6 calculs et 14 formules retrouvés. Une option défendable (q05) et un titre trompeur (calc4) corrigés, hypothèses précisées.
- **Relecture de rigueur** par le même vérificateur : aucune grave, 9 moyennes, dont 4 dans M7 (EDP de Black-Scholes, premier théorème fondamental, formule de valorisation, introduction), toutes corrigées ; mineures appliquées, sauf la notation du flux ($H_T$ dans M7, $G$ dans M16). Passages modifiés relus, puis dernières retouches reprises de ses propositions.

## Vérification du module M15

- **Contenu** : 10 étapes, 2 labos, 5 exercices exécutables (3 Python, 1 SQL, 1 R), 6 calculs, 14 formules, 16 flashcards, 24 QCM, 4 questions d'entretien.
- **verificateur-quant**, énoncés sans réponses : 34 questions sur 34, 6 calculs et 14 formules retrouvés, aucun écart. Une dizaine d'énoncés précisés (unités, hypothèses).
- **Relecture de rigueur** par le même vérificateur : aucune grave, 4 moyennes, 8 mineures, toutes appliquées. Démonstrations refaites à la main et contrôlées par simulation. Les passages modifiés après chaque vérification ont été relus.
- **Tests des exercices** : fautes plausibles réinjectées, toutes détectées sauf deux variantes équivalentes (ordre d'arrivée déjà donné par la liste ; signe d'une quantité ensuite mise au carré).
- **Correction dans M11** : la loi d'impact en racine carrée y était attribuée à Almgren et ses coauteurs, dont l'article de 2005 trouve un exposant de 3/5 et rejette 1/2. Formulation corrigée (étape 6 et flashcard fc12) ; calculs et identifiants inchangés.

## Vérification du module M14

- **Contenu** : 10 étapes, 2 labos, 5 exercices exécutables (2 SQL, 2 pandas, 1 pytest), 6 calculs, 14 formules, 16 flashcards, 24 QCM, 4 questions d'entretien.
- **verificateur-quant**, énoncés sans réponses : 33 questions sur 34, 6 calculs et 14 formules retrouvés. L'écart, q02, venait d'un énoncé ambigu (date de publication ou date d'import) : énoncé précisé. Il n'a pas été reposé à l'aveugle.
- **Relecture de rigueur** par le même vérificateur : aucune grave, 6 moyennes, une vingtaine de mineures. Presque toutes appliquées, sans troisième passage. Non retenu : l'`ORDER BY` final de sql2, déjà fourni dans le code à trous.
- **Tests des exercices** : les fautes plausibles trouvées par l'auteur et le vérificateur ont été réinjectées ; toutes sont détectées, y compris des tests d'élève vidés de leurs assertions.
- **Technique** : `py-harness.js` transforme une requête SQL ou un fichier pytest en programme Python, pour la page comme pour `npm run check`. Éditeur SQL : tables affichées, résultat en tableau, arrêt après 10 secondes.
- **Labos** : le graphe Git suit les états obtenus avec Git 2.43 sur le même scénario ; le gain moyen de la jointure dans le temps a été mesuré sur 1 000 graines (33 % contre 0 %).

## Vérification du module M0

- **Contenu** : 10 étapes, 2 labos, 5 exercices exécutables (2 Python, R, C, C++), 6 calculs, 14 formules, 16 flashcards, 24 QCM, 4 questions d'entretien.
- **verificateur-quant**, énoncés sans réponses : 34 questions sur 34, 6 calculs et 14 formules retrouvés. Il a montré que les tests des exercices laissaient passer cinq fautes plausibles : tests renforcés, puis chaque faute réinjectée et détectée.
- **Relecture de rigueur** par le même vérificateur : aucune grave, 8 moyennes, 13 mineures, corrigées sans troisième passage.
- **Technique** : `runtimes.js` (Pyodide, webR, Clang), `r-run.js`, `clang-build.js`, `clang-worker.js`, `wasi.js` ; un programme R, C ou C++ est arrêté après 15 secondes. Le texte riche accepte le code et les listes, ce qui remet en forme les listes des autres modules Quant. M0 est chargé en dernier et affiché en premier.

## Vérification du module M12

- **Contenu** : 8 étapes (biais-variance, ridge et lasso, validation temporelle purgée, fuite de données, arbres, forêts et boosting, évaluation, interprétabilité), 2 labos SVG nouveaux (`ridge-penalty`, `leak-cv`), 3 exercices Python, 6 calculs, 15 formules, 24 QCM, 16 flashcards, 3 questions d'entretien. Données fictives ou simulées.
- **Sources** : `../finance-sources/` inaccessible ; connaissances établies, références citées de mémoire (`TODO-review.md` 4.24).
- **verificateur-quant** (feuille sans réponses, options mélangées, `--seed 83`) : **32/32** (24 QCM, 8 questions de contrôle) ; calculs, exemples de formules, exemples du cours et sorties Python retrouvés sans écart.
- **Relecture de rigueur** : 0 remarque grave ; 2 moyennes sur les énoncés et 4 sur le cours (portée du test par étiquettes permutées, XᵀX = I contre variables réduites, piège du gain CART, gain moyenne-variance qui n'est pas à risque égal), plus des mineures et cosmétiques. Toutes traitées par l'auteur, sans second passage du vérificateur sur les textes corrigés.
- **Python** : les trois solutions passent, les trois codes à trous échouent (CPython). **Pyodide non testé** (CDN).
- **Interface** : par script Chromium à 1280 et 390 px, clair et sombre : 9 onglets, curseurs des deux labos aux bornes ; aucun NaN, aucune erreur KaTeX, aucun débordement, console sans erreur. Le sous-agent `testeur-interface` n'a pas été utilisé.
- `npm run check` : vert (12 modules, 36/36 exercices Python, 10/10 pages Chromium, AMF et CFA compris) ; un avertissement sans effet : le QCM q24 n'est rattaché à aucune formule.

## Vérification du module M13

- **Contenu** : 8 étapes (lire un article, décoder un tableau, puissance, tests multiples, crédibilité, réplication, robustesse, présentation), 2 labos SVG nouveaux (`spec-search`, `publication-funnel`), 3 exercices Python, 6 calculs, 15 formules, 24 QCM, 16 flashcards, 3 questions d'entretien. Données fictives ou simulées.
- **Sources** : `../finance-sources/` inaccessible ; connaissances établies, état des références dans `TODO-review.md` 4.25.
- **verificateur-quant** (feuille sans réponses, options mélangées, `--seed 131`) : **32/32** (24 QCM, 8 questions de contrôle) ; calculs, formules et sorties Python retrouvés. Un écart d'arrondi dans un exemple (8,86 corrigé en 8,85).
- **Relecture de rigueur** : 0 remarque grave ; 4 moyennes sur les énoncés et 5 sur le cours (portée du test de permutation, conditions du terme d'interaction, entonnoir quand l'effet est nul, arrondi 1,12 corrigé en 1,13, plage des erreurs-types du labo), plus des mineures et cosmétiques. Les moyennes et l'essentiel des autres sont traitées par l'auteur, sans second passage du vérificateur sur les textes corrigés.
- **Python** : les trois solutions passent, les trois codes à trous échouent (CPython). **Pyodide non testé** (CDN).
- **Interface** : par script Chromium à 1280 et 390 px, clair et sombre : 9 onglets, curseurs des deux labos aux bornes ; aucun NaN, aucune erreur KaTeX, aucun débordement, console sans erreur. Le sous-agent `testeur-interface` n'a pas été utilisé.
- `npm run check` : vert (13 modules, 39/39 exercices Python, 10/10 pages Chromium, AMF et CFA compris) ; avertissements sans effet : q23 et q24 ne sont rattachés à aucune formule.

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

- **30/12/2026, CFA T9** : entraînement Alternative Investments (29 calculs, 17 mini-cas, 100 flashcards, 7 cartes mentales), plan validé, une seule pull request, à fusionner après celles de T3 (PR #70) et T5 (PR #71) ; PR #69 (T8) fusionnée. Les dix topics CFA ont leur entraînement. Prochaine étape : fusion par l'utilisateur, puis suite à son choix.
- **30/12/2026, CFA T5** : entraînement Corporate Finance (31 calculs, 16 mini-cas, 99 flashcards, 7 cartes mentales), plan validé, une seule pull request, à fusionner après celles de T8 (PR #69) et T3 (PR #70). Prochaine étape : fusion par l'utilisateur, puis T9 Alternative Investments avec son accord.
- **30/12/2026, CFA T3** : entraînement Economics (29 calculs, 15 mini-cas, 94 flashcards, 8 cartes mentales), plan validé, une seule pull request, à fusionner après celle de T8 (PR #69). Prochaine étape : fusion par l'utilisateur, puis T5 Corporate Finance avec son accord.
- **30/12/2026, CFA T8** : entraînement Derivatives (36 calculs, 7 mini-cas, 96 flashcards, 10 cartes mentales), plan validé, une seule pull request. PR #68 (T10) fusionnée. Prochaine étape : fusion par l'utilisateur, puis T3 Economics avec son accord.
- **30/12/2026, CFA T10** : entraînement Portfolio Management (28 calculs, 9 mini-cas, 92 flashcards, 6 cartes mentales), plan validé, une seule pull request (PR #68) ; celles de T6 et T4 (PR #66 et #67) sont fusionnées. Prochaine étape : fusion par l'utilisateur, puis T8 Derivatives avec son accord.
- **30/12/2026, CFA T4** : entraînement Financial Statement Analysis (39 calculs, 110 flashcards, 12 cartes mentales), plan validé, une seule pull request, à fusionner après celle de T6. Prochaine étape : fusion par l'utilisateur, puis T10 Portfolio avec son accord.
- **30/12/2026, CFA T6** : entraînement Equities (37 calculs, 94 flashcards, 12 cartes mentales), plan validé, une seule pull request. Prochaine étape : fusion par l'utilisateur, puis T4 Financial Statement Analysis avec son accord.
- **29/12/2026, FRM** : fiches de l'utilisateur comparées à Valuation and Risk Models ; plan de compléments validé (6 chapitres, ajouts aux 10 existants, 40 QCM, une seule pull request). Prochaine étape : fusion par l'utilisateur.
- **29/12/2026, CFA T1** : entraînement Ethics (30 études de cas, 90 flashcards, 9 cartes mentales), plan validé, une seule pull request. Prochaine étape : fusion par l'utilisateur, puis T6 Equities avec son accord.
- **29/12/2026, CFA T7** : entraînement Fixed Income (33 calculs, 115 flashcards, 19 cartes mentales), plan validé, une seule pull request. Prochaine étape : fusion par l'utilisateur, puis T1 Ethics avec son accord.
- **29/12/2026, FRM** : plan de Financial Markets and Products validé (20 chapitres, 100 QCM originaux, une seule pull request). La Part I est complète. Prochaine étape : fusion de la pull request, puis choix de l'utilisateur (entraînement CFA T7 en attente).
- **29/12/2026, FRM** : plan de Quantitative Analysis validé (15 chapitres, 75 QCM originaux, une seule pull request), avant Financial Markets and Products, dont le plan est prêt mais pas validé. Prochaine étape : fusion de la pull request, puis accord de l'utilisateur.
- **29/12/2026, FRM** : plan de Foundations of Risk Management validé (11 chapitres, 66 QCM originaux), avant Financial Markets and Products, dont le plan est prêt mais pas validé. Prochaine étape : fusion de la pull request, puis accord de l'utilisateur.
- **28/12/2026, FRM** : plan validé par l'utilisateur (Part I, Valuation and Risk Models d'abord, avec 40 QCM originaux). Prochaine étape : fusion de la pull request, avis de l'utilisateur, puis, avec son accord, Financial Markets and Products.
- **28/12/2026, projets de synthèse (P3)** : projet Signal NLP à validation temporelle construit sur `claude/project-thread-gqdwxh`, plan validé tel quel par l'utilisateur. C'est le dernier projet de synthèse du brief. Prochaine étape : fusion de sa pull request (PR #54 ; la #53 est fusionnée) ; ensuite, au choix de l'utilisateur (entraînement CFA T7 en attente).
- **27/12/2026, projets de synthèse (P1)** : projet Backtest factoriel avec coûts construit sur `claude/project-thread-hcdgq6`, plan validé par l'utilisateur ; part de `main` après la fusion des PR #49 et #50. Prochaine étape : fusion de sa pull request, puis, avec l'accord de l'utilisateur, plan de P2 Moteur de pricing.
- **27/12/2026, phase 3 (M20)** : module M20 Gestion alternative rédigé sur `claude/project-thread-k7ew65`, plan validé par l'utilisateur ; part de `main` après la fusion des PR #46 à #48. C'est le dernier module du brief. Prochaine étape : fusion de sa pull request, puis, avec l'accord de l'utilisateur, les trois projets de synthèse.
- **27/12/2026, phase 3 (M19)** : module M19 NLP et LLM en finance rédigé sur `claude/project-thread-0wiul4`, plan validé par l'utilisateur. Prochaine étape : fusion des PR #46, #47, puis de celle de M19 ; ensuite plan de M20.
- **27/12/2026, phase 3 (M18)** : module M18 Macro, change et matières premières rédigé sur `claude/project-thread-qlm7d1`, plan validé par l'utilisateur. Prochaine étape : fusion de la PR #46, puis de celle de M18 ; ensuite plan de M19.
- **27/12/2026, phase 3 (M17)** : module M17 Crédit et produits structurés rédigé sur `claude/project-thread-tipavz`, plan validé par l'utilisateur (Merton et les CDS quittent M6). Prochaine étape : fusion de sa pull request, puis plan de M18.
- **27/12/2026, phase 3 (M16)** : module M16 Calcul stochastique rédigé sur `claude/project-thread-qqhbwf`, plan validé par l'utilisateur (M16 étudié avant M7). Prochaine étape : fusion de sa pull request, puis plan de M17.
- **27/12/2026, phase 3 (M15)** : module M15 Microstructure et exécution rédigé sur `claude/project-thread-dcku3m`, plan validé par l'utilisateur. Prochaine étape : fusion des PR #41, #42, puis de celle de M15 ; ensuite CFA T2.
- **27/12/2026, phase 3 (M14)** : module M14 Données et outils du quant rédigé sur `claude/project-thread-40k83l`, plan validé par l'utilisateur ; éditeur SQL et pytest dans la page. Prochaine étape : fusion de la PR #41, puis de celle de M14 ; ensuite plan de M15.
- **26/12/2026, phase 3 (M0)** : module M0 Programmation rédigé sur `claude/project-thread-ia9uuh`, plan validé par l'utilisateur ; exécution de R, C et C++ dans la page. Prochaine étape : relecture par l'utilisateur, puis M14.
- **26/12/2026, phase 3 (M13)** : module M13 Méthode de recherche rédigé sur `claude/project-thread-lfj7w1` (part de la branche de M12) ; deux labos, trois exercices Python ; vérification indépendante 32/32, relecture de rigueur appliquée ; originalité non contrôlée faute de livres. Le programme Quant est complet. Prochaine étape : choix de l'utilisateur (statut de M3, contrôle d'originalité si les livres sont fournis, ou retour au CFA).
- **26/12/2026, phase 3 (M12)** : module M12 Machine learning en finance rédigé sur `claude/project-thread-438stf` ; deux labos, trois exercices Python ; vérification indépendante 32/32, relecture de rigueur appliquée ; originalité non contrôlée faute de livres. Prochaine étape : M13.
- **25/12/2026, phase 3 (M11)** : module M11 Stratégies quantitatives rédigé sur `quant-m11-strategies` ; deux labos (`turnover-decay`, `kelly-growth`) ; trois exercices Python ; vérification indépendante 32/32 et relecture de rigueur (0 erreur mathématique grave, 1 défaut d'affichage à `k = 1` dans `labKellyGrowth` et 7 imprécisions de formulation/hypothèses corrigées) ; originalité non contrôlée faute d'accès à `../finance-sources/` ; `npm run check` vert ; statut passé à `publie`.
- **25/12/2026, phase 3 (M10)** : module M10 Modélisation financière rédigé sur `quant-m10-modelisation` ; deux labos (`dcf-sensitivity`, `lbo-returns`) ; trois exercices Python ; vérification indépendante 32/32 et relecture de rigueur (2 erreurs corrigées dont la conservation de la trésorerie excédentaire dans `labLboReturns` et un échappement `\text` en `s5`, 4 imprécisions et 4 remarques mineures corrigées) ; originalité non contrôlée faute d'accès à `../finance-sources/` ; `npm run check` vert ; statut passé à `publie`.
- **25/12/2026, phase 3 (M9)** : module M9 Gestion des risques rédigé sur `quant-m09-risques` ; deux labos (`var-es-tails`, `kupiec-backtest`) ; trois exercices Python ; vérification indépendante 32/32 et relecture de rigueur (1 erreur grave sur la zone de non-rejet Kupiec `1 à 6`, 4 remarques moyennes et 3 mineures corrigées) ; originalité non contrôlée faute d'accès à `../finance-sources/` ; `npm run check` vert ; statut passé à `publie`.
- **25/12/2026, phase 3 (M8)** : module M8 Méthodes numériques rédigé sur `quant-m08-numerique` ; deux labos (`mc-convergence`, `fd-stability`) ; trois exercices Python ; vérification indépendante 32/32 et relecture de rigueur (0 erreur grave, 2 remarques moyennes et 7 mineures corrigées) ; originalité non contrôlée faute d'accès à `../finance-sources/` ; `npm run check` vert ; statut passé à `publie`.
- **25/12/2026, phase 3 (M7)** : module M7 Dérivés rédigé sur `quant-m07-derives` ; deux labos (`bs-payoff-price`, `bs-gamma`) ; trois exercices Python ; vérification indépendante 32/32 et relecture de rigueur (1 erreur algébrique en preuve `s6`, 3 remarques moyennes et 3 mineures corrigées) ; originalité non contrôlée faute d'accès à `../finance-sources/` ; `npm run check` vert ; statut passé à `publie`.
- **25/12/2026, phase 3 (M6)** : module M6 Taux et obligations rédigé sur `quant-m06-taux` ; deux labos (`yield-curve`, `vasicek-curve`) ; trois exercices Python ; vérification indépendante 32/32 et relecture de rigueur (0 erreur grave, 2 remarques moyennes et 5 mineures corrigées) ; originalité non contrôlée faute d'accès à `../finance-sources/` ; `npm run check` vert ; statut passé à `publie`.
- **24/12/2026, phase 3 (M5)** : module M5 Portefeuille et évaluation des actifs rédigé sur `quant-m05-portefeuille` ; deux labos (`markowitz-frontier`, `bl-views`) ; trois exercices Python ; vérification indépendante 32/32 et relecture de rigueur (1 contradiction interne, 1 remarque moyenne et 4 mineures corrigées) ; originalité non contrôlée faute d'accès à `../finance-sources/` ; `npm run check` vert ; statut passé à `publie`.
- **23/12/2026, phase 3 (M4)** : module M4 Séries temporelles rédigé sur `quant-m04-series` ; deux labos (`ar1-acf`, `garch-vol`) ; trois exercices Python ; vérification indépendante 32/32 et relecture de rigueur (1 remarque moyenne, 5 mineures, 1 coquille corrigées) ; originalité non contrôlée faute d'accès à `../finance-sources/` ; `npm run check` vert ; statut passé à `publie`.
- **20/12/2026, phase 3 (fin de M2)** : corrections de rigueur et d'originalité (`s8`) appliquées sur M2, revérifiées indépendamment sans erreur grave ; deux corrections CSS mobile (`.fp-select`, `.qt-lab-grid`) ; statut passé à `publie` ; `npm run check` vert et PR #6 sortie du brouillon.
- **20/12/2026, phase 3 (suite)** : module M2 rédigé ; labos `fat-tails` et `clt` ; trois exercices Python ; vérification 32/32 ; originalité contrôlée ; travail arrêté à la demande de l'utilisateur avant les corrections. Script `scripts/feuille-verif.mjs` ajouté ; `HANDOFF.md`, `AGENTS.md` et `.agent/` préparés pour la reprise par un autre agent.
- **20/12/2026, phase 3** : module M1 ; deux labos (`taylor-bond`, `random-walk`) et le traceur `curveSvg` ; vérification 32/32, une erreur et une vingtaine de précisions corrigées ; originalité contrôlée ; données bibliographiques des livres relevées (le fichier « Financial Modeling in Practice » est en fait *Principles of Financial Modelling* de Rees).
- **20/12/2026, phase 2** : FRM retiré entièrement (redirection conservée), hub à trois cartes, README honnête sur l'origine du contenu, contrôle des traces étendu à tout le site ; `npm run check` vert.

- **20/12/2026, phase 1** : configuration Claude Code (CLAUDE.md, 3 skills, 5 agents, 5 hooks testés, `.mcp.json`) ; section `quant/`, moteurs cours, labo et Python ; module M3 ; schéma et `npm run check` ; vérification indépendante 34/34 et 12 précisions d'hypothèses.
- **Phase 0** : audit et rapport de cadrage ; branche `archive-frm`.
- 25/12/2026 : priorité donnée au CFA ; skill `topic-cfa` ; agents `auteur-cfa`, `redacteur-qcm`, `verificateur-cfa`, `concepteur-interface` ; agents communs étendus au CFA. Agent `controleur-originalite` retiré à la demande de l'utilisateur ; les règles sur les droits restent en vigueur. Aucun contenu du site modifié.
- 25/12/2026 : refonte CFA T2 (synthèses en pages entières, cartes mentales, flashcards, calculs, formules), branche `cfa-quant-syntheses`.
- 25/12/2026 : filtres des flashcards CFA réduits à quatre, avec menu déroulant par topic ; testés à 1280 et 390 px, en clair et en sombre.
