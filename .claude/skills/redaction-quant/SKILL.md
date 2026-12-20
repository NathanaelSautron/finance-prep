---
name: redaction-quant
description: Règles de rédaction de la section Finance quantitative de finance-prep (notations unifiées, rigueur, ton, structure d'une étape, originalité). À appliquer à toute écriture ou relecture de contenu dans quant/data/.
---

# Rédaction : section Finance quantitative

## Public et ton

- Étudiant d'école de commerce, issu de prépa ECT, bases en Python et en statistiques, prépare le CFA niveau 1. Vise la gestion d'actifs et le machine learning.
- Tutoiement, phrases courtes, une idée par phrase. Ton de professeur exigeant mais bienveillant.
- Français ; terme anglais entre parenthèses et en italique à la première occurrence : « moindres carrés ordinaires (MCO, *ordinary least squares*) ».
- Pas de jargon non défini. Chaque sigle est développé à sa première apparition dans le module.

## Exactitude d'abord

- Une erreur mathématique ou financière est le pire défaut. Tout chiffre est recalculé avec Python avant publication.
- Tout énoncé précise ses hypothèses. Distinguer : exact / asymptotique / règle de pouce.
- Une affirmation incertaine se formule avec prudence et s'inscrit dans `TODO-review.md`.
- Jamais de chiffre « de mémoire » attribué à un article. Citer un résultat sans chiffre plutôt qu'avec un chiffre douteux.

## Notations unifiées (tous modules)

| Objet | Notation |
|---|---|
| Observations, dates | $n$ (coupe), $T$ (temps), indices $i$, $t$ |
| Régresseurs hors constante, paramètres | $k$, $p = k+1$ |
| Matrice des régresseurs, transposée | $X$ ($n \times p$), $X^\top$ |
| Erreur, résidu | $u$, $\hat u$ |
| Variance de l'erreur | $\sigma^2$, estimée par $\hat\sigma^2$ |
| Espérance, variance, covariance | $\mathbb E$, $\operatorname{Var}$, $\operatorname{Cov}$ |
| Limite en probabilité | $\text{plim}$ |
| Rendement, taux sans risque | $R$, $r_f$ ; excès de rendement $R - r_f$ |
| Loi normale, quantile | $\mathcal N(\mu, \sigma^2)$, $z_\alpha$ |

Nombres en notation française : virgule décimale (`0{,}25` en LaTeX), espace fine pour les milliers, « % » précédé d'une espace.

## Structure d'une étape du cours (`steps[]`)

1. `intuition` : l'idée sans formule, avec une image concrète tirée des marchés.
2. `example` : un exemple chiffré **fictif ou simulé**, signalé comme tel, faisable à la main.
3. `statement` : l'énoncé rigoureux ; `assumptions` : la liste des hypothèses.
4. `proof` : démonstration dépliable, seulement si elle éclaire.
5. `limits` : quand le résultat ne tient plus, et ce qu'on fait alors.
6. `check` : une question, des propositions plausibles, et **une explication pour chaque mauvaise réponse** (`oe`).

## Champs riches et champs bruts

- Riches (LaTeX `$…$`, `$$…$$`, `**gras**`, `*italique*`) : `why.text`, les champs des étapes, `check`, Python (`context`, `hints`, `explain`), `interview`.
- **Bruts** (texte Unicode, sans LaTeX) : QCM, calculs (`prompt`, `detail`, `answer`, `trap`), formules (`example.given`, `result`, `pitfall`, `vars[].desc`), labos. `npm run check` refuse le LaTeX dans ces champs.
- Pas de `«` ni de `»` dans une formule KaTeX : le mode strict les refuse.

## QCM (15 à 25 par module)

- Formulation originale ; une seule réponse défendable ; distracteurs construits sur **des erreurs réelles d'étudiant** (mauvais dénominateur, rapport inversé, confusion entre deux notions).
- `oe[i]` explique pourquoi la proposition i est fausse (vide pour la bonne réponse) ; `e` explique la bonne.
- Chaque formule renvoie à au moins un QCM (`qcmIds`).

## Originalité

- Ne jamais reprendre la formulation, la structure d'exercice, les données ou l'ordre détaillé d'un livre. Croiser plusieurs sources ; construire sa propre progression.
- Exemples, jeux de données et graphiques : inventés ou simulés avec une graine fixe.
- « Pour aller plus loin » : auteur, titre, édition, chapitre, et seulement des références réellement consultées. Sinon, le signaler.
