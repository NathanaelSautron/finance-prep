# TODO-review — Points à relire et vérifier (finance-prep)

Ce fichier recense tout point de programme, de convention de calcul ou d'interprétation réglementaire nécessitant une relecture humaine avant diffusion large.

## 1. Programme CFA® Level I — Millésime 2027
- **Pondérations officielles 2027** (applicables à partir de la session de février 2027, vérifiées sur `cfainstitute.org`) :
  - Ethical and Professional Standards : `10–15 %` *(en baisse par rapport à `15–20 %` en 2026)*
  - Quantitative Methods : `11–14 %` *(en hausse par rapport à `6–9 %` en 2026, avec ajout data science / IA / simulation)*
  - Derivatives and Risk Management : `6–9 %` *(vs `5–8 %` en 2026)*
  - Alternative Investments : `6–9 %` *(vs `7–10 %` en 2026)*
  - **Action de relecture** : revérifier la page officielle [CFA® Program Level I exam](https://www.cfainstitute.org/programs/cfa-program/candidate-resources/level-i-exam) à l'ouverture des inscriptions 2028 au cas où de nouveaux ajustements seraient publiés.
- **GIPS® au Level I 2027** : les sources 2027 indiquent que la lecture GIPS® n'apparaît plus comme module autonome dans le Topic Outline Level I 2027. Nous avons donc concentré `t01-ethics.json` sur le Code of Ethics et les Standards I à VII. **À confirmer** sur le PDF officiel *2027 Level I Topic Outlines* une fois ton inscription ouverte.

## 2. Seuil de réussite (MPS — Minimum Passing Score)
- Le simulateur CFA® utilise un repère indicatif de **70 %** (`~126/180`), accompagné d'une mention explicite précisant que CFA Institute détermine le MPS officiel à chaque session via la méthode Angoff modifiée (et que 20 des 180 questions sont des items pilotes non notés).
- **Action de relecture** : vérifier que cette nuance reste bien visible pour les utilisateurs.

## 3. Conventions de calcul & formules (CFA® & AMF)
- **Fixed Income (`t07-fi.json`)** : la formule de *Modified Duration* en taux périodique utilise $ModDur = \frac{MacDur}{1 + r/m}$ (avec $m$ la fréquence de coupon). Vérifier les exemples semi-annuels ($m=2$) lors de la relecture.
- **Financial Statement Analysis (`t04-fsa.json`)** : les différences **IFRS vs US GAAP** (notamment LIFO interdit en IFRS, classement des intérêts/dividendes dans le tableau des flux de trésorerie, reprise de dépréciation d'actifs immobilisés) doivent être relues au regard des mises à jour IFRS 18 (présentation du compte de résultat applicable à partir de 2027).
- **AMF — Banque QCM (`amf/data/m02.json` à `m12.json`)** : les 214 QCM du Module 1 proviennent directement de la colonne D de la banque Excel fournie ; les 971 QCM issus de l'Excel sur M2–M12 avaient une colonne réponse vide et ont été validés par croisement avec les 38 cartes mentales et le cadre réglementaire AMF. Une relecture ponctuelle au fil des sessions d'entraînement reste recommandée.

## 4. Finance quantitative (section `quant/`, pilote)

### 4.1 Références citées de mémoire (module M3 Économétrie)
Les livres de `../finance-sources/` n'étaient pas accessibles pendant la rédaction du pilote. Chaque référence ci-dessous est à confronter à l'ouvrage ou à l'article réel (édition, année, chapitres, volume et numéro) :
- Wooldridge, *Introductory Econometrics: A Modern Approach*, 7e éd., Cengage, 2020 : chapitres 2 à 4, 8, 12, 13–14, 15.
- Angrist et Pischke, *Mostly Harmless Econometrics*, Princeton University Press, 2009 : chapitres 3, 4, 8.
- Petersen (2009), *Review of Financial Studies*, 22(1).
- White (1980), *Econometrica*, 48(4).
- Newey et West (1987), *Econometrica*, 55(3).
- Fama et MacBeth (1973), *Journal of Political Economy*, 81(3).
- Lee, McCrary, Moreira et Porter (2022), *American Economic Review*, 112(10) : seuil F > 104,7 pour un test t à 5 % valide.

### 4.2 Contrôle d'originalité
Le sous-agent `controleur-originalite` n'a pas pu comparer le module aux livres (inaccessibles). Le contenu, les données (simulées) et les exercices ont été écrits sans source sous les yeux. À refaire dès que les livres sont lisibles.

### 4.3 Points techniques non vérifiés dans l'environnement de développement
- **Pyodide** (v314.0.8, `cdn.jsdelivr.net`) : le CDN était bloqué dans l'environnement cloud. Les trois exercices ont été exécutés avec CPython 3.13 (numpy, statsmodels 0.15), pas dans Pyodide. À tester dans un navigateur : premier clic sur « Exécuter » de chaque exercice.
- **KaTeX par CDN** : même blocage ; les tests de page servent KaTeX depuis `node_modules`. Vérifier en ligne que les formules s'affichent.
- **Chapeaux Unicode combinants** (β̂, û) dans les champs simples : rendu correct mais parfois décalé selon la police. À regarder sur mobile.
- **`.mcp.json`** : la configuration Playwright (`npx -y @playwright/mcp@0.0.88`) n'est pas donnée telle quelle par la documentation officielle de Claude Code. À tester au premier lancement ; sous Windows, voir la note de `CLAUDE.md`.

### 4.4 Contenu FRM à recycler (section retirée, conservée dans la branche `archive-frm` ; à revérifier avant réutilisation)
- Exemple de test de Kupiec : la statistique annoncée (14,1) est fausse ; le recalcul donne **12,96**.
- Exemple CAPM : l'énoncé « données » est tronqué.
- Tout contenu FRM recyclé (GARCH, VaR, Merton, Black-Scholes) repasse par `verificateur-quant`.
