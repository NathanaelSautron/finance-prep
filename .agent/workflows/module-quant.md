---
description: Produire ou terminer un module de la section Finance quantitative (quant/data/mNN-*.json), des sources à la pull request.
---

1. Lis `AGENTS.md`, `HANDOFF.md`, `CLAUDE.md` et `PROGRESS.md`. Si un module est en cours (voir `HANDOFF.md`, section 5), termine-le avant d'en commencer un autre.
2. Suis la procédure de `.claude/skills/module-quant/SKILL.md`, le style de `.claude/skills/redaction-quant/SKILL.md` et la liste de contrôle de `.claude/skills/audit-module/SKILL.md`.
3. Pour chaque rôle de `.claude/agents/` (lecteur-sources, verificateur-quant, controleur-originalite, testeur-interface), ouvre une conversation d'agent séparée avec le contenu du fichier du rôle comme consigne.
4. Après chaque modification d'un JSON de module : `node scripts/check.mjs --file quant/data/mNN-<slug>.json --no-python`.
5. Vérification indépendante : `node scripts/feuille-verif.mjs quant/data/mNN-<slug>.json`.
   - Donne `feuille.md` au vérificateur, puis `partie2.md` seulement après ses réponses.
   - Compare ses réponses à `cle.json`, qu'il ne doit jamais voir.
6. Lance `npm run check`, mets à jour `PROGRESS.md` et `TODO-review.md`, commite sur la branche du module, pousse, puis ouvre une pull request vers la branche précédente de la pile. Jamais vers `main` directement.
