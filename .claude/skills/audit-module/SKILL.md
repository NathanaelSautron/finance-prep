---
name: audit-module
description: Liste de contrôle pour auditer un module quant de finance-prep (exactitude, pédagogie, originalité, interface) avant sa publication ou lors d'une relecture.
---

# Audit d'un module quant

Coche chaque point. Un point non vérifié s'écrit « non vérifié », jamais « OK ».

## Exactitude

- [ ] Chaque chiffre (exemples, calculs, formules, QCM, labos, explications d'exercices) a été recalculé par un script exécuté.
- [ ] Chaque énoncé précise ses hypothèses et dit s'il est exact, asymptotique ou une règle de pouce.
- [ ] Les notations suivent `redaction-quant` ($n$, $k$, $p = k + 1$, $X^\top$, $\hat u$).
- [ ] Les questions de contrôle et les QCM ont une seule bonne réponse défendable ; chaque option fausse a une explication `oe` juste.
- [ ] `verificateur-quant` a retrouvé 100 % des réponses sans voir le corrigé ; les écarts sont tranchés dans `PROGRESS.md`.

## Pédagogie

- [ ] Objectif, durée, prérequis, parcours, « Pourquoi c'est utile ».
- [ ] Chaque étape : intuition, exemple chiffré, énoncé, démonstration (si utile), limites, question de contrôle.
- [ ] Au moins un labo interactif avec paramètres ; la conclusion affichée correspond à ce que montre le labo.
- [ ] Exercices Python : indices progressifs, le code à trous échoue, la solution passe, données simulées étiquetées.
- [ ] Formules : variables, hypothèses, exemple, erreur fréquente, lien vers des QCM.
- [ ] Questions d'entretien : éléments attendus et relances.
- [ ] Pas de redite du CFA niveau 1 : renvoi par `cfaLink`.

## Droits et originalité

- [ ] Aucun extrait, figure, tableau, exercice ni plan détaillé tiré d'un livre ; pas de traduction phrase à phrase.
- [ ] Données fictives ou simulées, étiquetées.
- [ ] « Pour aller plus loin » complet ; les références citées de mémoire sont listées dans `TODO-review.md`.
- [ ] `controleur-originalite` n'a plus de remarque, ou l'impossibilité du contrôle est notée.

## Interface

- [ ] `npm run check` vert (schéma, identifiants, KaTeX strict, traces FRM, fichiers interdits, Python, pages).
- [ ] Page du module à 1280 et 390 px : pas de débordement horizontal, onglets accessibles au clavier, mode sombre lisible.
- [ ] Console sans erreur ; AMF et CFA se chargent toujours.
