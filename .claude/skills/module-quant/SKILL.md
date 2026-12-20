---
name: module-quant
description: Procédure complète pour produire UN module de la section Finance quantitative de finance-prep, des sources à la pull request. À suivre dès qu'on crée, refond ou étend un fichier quant/data/mNN-*.json.
---

# Produire un module quant

Un seul module par session. Lis `PROGRESS.md` avant de commencer et mets-le à jour à la fin.

## 1. Cadrage

1. Repère le module dans `quant/data/programme.json` : numéro, niveau, prérequis, parcours, lien CFA.
2. Crée une branche `quant-mNN-<slug>` depuis `main` à jour. Ne pousse jamais sur `main`.
3. Si `../finance-sources/` est accessible, confie la lecture au sous-agent `lecteur-sources`. Il rend : périmètre, ordre conseillé, notations, pièges, références précises (auteur, titre, édition, chapitre). **Il ne recopie rien.**
4. Si les livres sont inaccessibles, protégés ou illisibles : dis-le, ne contourne rien. Rédige à partir de connaissances établies et indique-le dans `sourcesNote` et dans `PROGRESS.md`.

## 2. Plan

- Croise plusieurs sources : ne reproduis jamais le plan détaillé d'un livre.
- Ne répète pas le CFA niveau 1 : renvoie vers lui (`cfaLink`) et va plus loin.
- Six à dix étapes courtes. Chaque étape a une intuition, un exemple chiffré, un énoncé rigoureux avec ses hypothèses, une démonstration repliable si elle est utile, des limites et une question de contrôle.

## 3. Rédaction (sous-agent `auteur-module`)

- Applique le skill `redaction-quant` : notations, ton, champs riches et champs simples.
- Toutes les données sont fictives ou simulées, avec une graine, et étiquetées comme telles (`dataNote`).
- Chaque chiffre de l'exemple, des calculs, des formules et des QCM est recalculé en Python, et le script est conservé dans le bloc-notes de session (scratchpad), pas dans le dépôt.
- Exercices Python : le code à trous contient `___` et **doit échouer** aux tests ; la solution les réussit. Dépendances limitées à ce que Pyodide fournit (numpy, scipy, statsmodels, pandas).
- Labo : réutilise un type de `shared/js/lab-engine.js` ou ajoute-en un (SVG natif, données simulées à graine).
- 15 à 25 QCM, une explication `oe` pour chaque option fausse, au moins deux tiers de questions de compréhension.
- « Pour aller plus loin » : auteur, titre, édition, chapitre. Une référence citée de mémoire va dans `TODO-review.md`.

## 4. Contrôle automatique

```bash
node scripts/check.mjs --file quant/data/mNN-<slug>.json --no-python
npm run check
```

Le hook PostToolUse valide déjà chaque écriture dans `quant/data/`. Le hook Stop relance `npm run check`.

## 5. Vérification indépendante (l'auteur ne valide jamais son travail)

1. Produis dans le scratchpad une **feuille d'énoncés sans réponses** : QCM (options mélangées), questions de contrôle, calculs, exemples de formules. Garde le corrigé à part, hors de portée du vérificateur.
2. Envoie la feuille seule au sous-agent `verificateur-quant`. Il résout, recalcule en Python (SymPy, NumPy, statsmodels) et signale les ambiguïtés et les hypothèses manquantes.
3. Compare ses réponses au corrigé par script. Tout écart est corrigé ou tranché par écrit dans `PROGRESS.md`.
4. Le sous-agent `controleur-originalite` compare le module aux sources (lecture seule). Sans accès aux livres, note dans `PROGRESS.md` que ce contrôle n'a pas pu être fait.
5. Le sous-agent `testeur-interface` charge la page du module à 1280 et 390 px : onglets, labo, exercice Python, QCM, mode sombre, console sans erreur.

## 6. Livraison

1. `npm run check` vert. AMF et CFA se chargent toujours.
2. Mets à jour `PROGRESS.md` (état du module, écarts tranchés, doutes restants) et `TODO-review.md`.
3. Passe `status` à `publie` et renseigne `file` dans `programme.json`.
4. Commit sur la branche, push, pull request vers `main`. Le hook de commit bloque tout PDF, EPUB ou fichier venu de `finance-sources`.
5. Termine par un bilan de cinq lignes maximum. N'annonce comme vérifié que ce qui a été exécuté.
