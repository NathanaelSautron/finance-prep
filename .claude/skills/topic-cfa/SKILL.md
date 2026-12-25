---
name: topic-cfa
description: Procédure et règles de rédaction pour refondre UN topic CFA niveau 1 de finance-prep (synthèses, cartes mentales, flashcards, calculs, formules, QCM), du cadrage à la livraison. À suivre dès qu'on crée ou modifie du contenu dans cfa/data/.
---

# Refondre un topic CFA

Un seul topic à la fois, un chapitre après l'autre. Modèle : T2 (`cfa/data/t02-quant.json`). Format : `docs/synthese-cfa.md`.

## 1. Cadrage

1. Lis `PROGRESS.md`, puis crée une branche `cfa-<topic>` depuis `main` à jour.
2. Si l'utilisateur a fourni ses fiches, confie-les à `lecteur-sources`. Elles restent **hors dépôt**.
3. Vérifie le programme et la pondération du millésime visé sur `cfainstitute.org`. Si la page est inaccessible, note-le dans `TODO-review.md`.
4. Propose à l'utilisateur la liste des chapitres et attends son accord avant de rédiger.

## 2. Contenu d'un chapitre (`auteur-cfa`)

| Élément | Attendu |
|---|---|
| Synthèse riche | l'essentiel en tête (`key`), sections courtes, un exemple chiffré par notion calculable, un encadré « piège » par confusion fréquente |
| Figure | seulement si elle montre une relation que le texte explique mal |
| Carte mentale | la structure du chapitre, pas un résumé complet |
| Flashcards | une idée par carte ; environ 8 à 12 par chapitre |
| Formules | variables, condition d'usage, exemple, erreur fréquente |
| Calculs guidés | étapes détaillées, saisie à la calculatrice financière si elle est utile |
| QCM (`redacteur-qcm`) | 15 à 20 questions originales par chapitre |

Les volumes sont des repères : préfère peu d'éléments justes à beaucoup de redites.

## 3. Rédaction

- Tutoiement, phrases courtes, une idée par phrase. Français, terme anglais à la première occurrence : l'examen est en anglais.
- Commence par l'intuition, puis la règle, puis l'exemple, puis le piège.
- Précise toujours la convention : base de jours, fréquence, IFRS ou US GAAP, population ou échantillon.
- Données fictives, étiquetées comme telles.
- Ne recopie pas les *Learning Outcome Statements* : décris l'objectif avec tes mots.
- Ne présente jamais le site comme affilié à CFA Institute ou approuvé par lui.

## 4. Vérification (l'auteur ne valide jamais son travail)

1. Produis hors dépôt une feuille **sans réponses** (QCM aux options mélangées, calculs, exemples), avec le corrigé dans un fichier séparé.
2. `verificateur-cfa` la résout. Compare par script ; tranche chaque écart par écrit dans `PROGRESS.md`.
3. `controleur-originalite` compare le topic aux fiches et livres fournis. Corrige les reprises, puis fais refaire un passage. Sans sources, écris que le contrôle n'a pas eu lieu.
4. `testeur-interface` ouvre chaque nouvelle page à 1280 et 390 px, en clair et en sombre.
5. Fais revérifier tout passage modifié après coup.

## 5. Terminé quand

- [ ] `npm run check` passe, AMF et Quant compris ;
- [ ] tous les écarts du vérificateur sont corrigés ou tranchés ;
- [ ] aucune remarque d'originalité grave ou moyenne ne reste ouverte ;
- [ ] les identifiants existants sont conservés ;
- [ ] `PROGRESS.md` et `TODO-review.md` sont à jour, doutes compris ;
- [ ] la branche est poussée ; la pull request n'est ouverte que si l'utilisateur la demande.
