# AGENTS.md : consignes pour tout agent de code (Antigravity, Gemini, Codex, Cursor…)

Ce dépôt a été préparé avec Claude Code. Les consignes valent pour tout agent.

**Avant toute action, lis en entier, dans cet ordre :**

1. `HANDOFF.md` : comment reprendre le projet, ce qui reste à faire, et comment remplacer les mécanismes propres à Claude Code (hooks, sous-agents, skills).
2. `CLAUDE.md` : règles du projet (architecture, droits, notations, définition de « terminé »). Elles s'appliquent à toi exactement comme à Claude.
3. `PROGRESS.md` : état actuel. Mets-le à jour en fin de session et termine par un bilan de cinq lignes au plus.
4. `TODO-review.md` : doutes et références à vérifier.

## Règles non négociables (résumé ; le détail est dans `CLAUDE.md`)

- **Livres.** Les livres de `../finance-sources/` sont en lecture seule et ne doivent jamais entrer dans le dépôt, ni par extrait, ni par figure, ni par tableau, ni par exercice, ni par plan détaillé, ni par traduction. Contenu original ; données fictives ou simulées, étiquetées comme telles.
- **Livre exclu.** Le livre de Princeton University Press (2026) interdit l'ingestion par une IA : ne l'ouvre pas.
- **Git.** Ne pousse jamais sur `main`, qui publie le site. Une branche et une pull request par étape. Ne réécris jamais l'historique sans accord explicite.
- **Progression des visiteurs.** Ne touche pas aux clés `fp_amf_v2` et `fp_cfa_v1`.
- **Organisation.** Un module à la fois. L'auteur ne valide jamais son propre travail : la vérification se fait dans une conversation d'agent séparée, sans le corrigé (`node scripts/feuille-verif.mjs`).
- **Résultats.** N'annonce jamais un point comme vérifié sans l'avoir exécuté.
- **Avant de déclarer une étape terminée :** lance `npm run check`. Aucun hook ne le fera à ta place.
- **Scripts** en Node (utilisateur sous Windows), jamais en bash.
