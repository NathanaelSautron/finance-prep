# finance-prep

Plateforme web gratuite et sans compte pour réviser la Certification AMF, le CFA® Level I et le FRM® Part I, et pour approfondir la finance quantitative.

> **⚠️ Contenu non original.** Une partie importante du contenu des sections **AMF** et **CFA®** n'est **pas une création originale** : elle provient de supports existants dont les droits appartiennent à leurs titulaires. Voir [Origine du contenu](#origine-du-contenu) ci-dessous.

- **Certification AMF** — 12 modules, 38 cartes mentales interactives (SVG + Active Recall), **Banque Excel complète (1 830 QCM & réponses par module)** + 1 336 QCM vérifiés, examen blanc officiel 120 QCM (2 h), 8 fiches formules KaTeX et simulateur double seuil (`≥ 27/33` A & `≥ 70/87` C).
- **CFA® Level I** *(programme officiel 2027)* — 10 topics en grille épurée avec onglets adaptés par matière (**103 synthèses, une page chacune, en français et en anglais**, cartes mentales, études de cas d'éthique, comparatif IFRS vs US GAAP, 384 exercices pas à pas (calculs et études de cas)), 1 111 flashcards, **11 353 QCM** (9 220 Easy/Medium/Hard + **2 133 QCM 2027 avec 341 annexes et 380 visuels HD**, support choix multiples & auto-évaluation) + Examen blanc 180 QCM (4 h 30), 484 fiches formules KaTeX imprimables en PDF et simulateur pondéré `/180`.
- **FRM® Part I** *(programme 2027)* — les quatre domaines de l'examen : **Foundations of Risk Management** (11 chapitres), **Quantitative Analysis** (15 chapitres), **Financial Markets and Products** (20 chapitres) et **Valuation and Risk Models** (16 chapitres). Au total : 62 synthèses, 62 cartes mentales, 525 flashcards, 200 calculs guidés, 234 formules, 321 QCM originaux en anglais. Contenu rédigé pour ce projet, données fictives. Projet indépendant, non affilié à GARP.
- **Finance quantitative** *(en construction)* — guide académique en 21 modules et 3 parcours (gestion d'actifs, dérivés, data et ML). Premier module publié : **économétrie** (cours par étapes, labos interactifs, exercices Python exécutés dans le navigateur, formules, QCM corrigés, questions d'entretien). Contenu rédigé pour ce projet, données simulées.
- **Gestion de portefeuille** *(simulateur, étape 1)* : un portefeuille fictif de 100 000 € sur un marché simulé : 94 grandes sociétés réelles (Nvidia, Anthropic, LVMH…), obligations et fonds, aux **cours entièrement simulés**. Tableau de bord, marché, portefeuille, performance expliquée, risque, 22 calculs essentiels (HPR, Sharpe, alpha…) avec ses chiffres ou en exercice, essai « Et si ? » avant chaque ordre, avance du temps. Outil pédagogique, sans conseil en investissement
- **Expérience interactive unifiée** — Curseur pixel-art personnalisé, effet score façon casino (rouleaux mécaniques + étincelles) en fin de QCM, effets légers au clic (désactivables via `✦`), QCM universel (pilules `1–4`, rayure `X`, doute `⚐`, 1-clic/2-clics) et mode clair/sombre synchronisé.

Site publié sur GitHub Pages : `https://nathanaelsautron.github.io/finance-prep/`

---

## Architecture du projet

Le code applicatif (`shared/`) est totalement séparé des données pédagogiques (un fichier `.json` léger et éditable par module ou topic) et des identités visuelles (`shared/css/theme-*.css`).

```text
finance-prep/
├── index.html                  # Hub d'accueil : AMF, CFA® Level I, FRM® Part I, Finance quantitative, Gestion de portefeuille
├── README.md                   # Documentation du projet
├── TODO-review.md              # Points de programme / formules / QCM à relire
├── shared/
│   ├── css/
│   │   ├── base.css            # Layout responsive, composants, KaTeX, curseur pixel-art, score casino & FX, @media print
│   │   ├── theme-hub.css       # Identité éditoriale du Hub d'accueil
│   │   ├── theme-amf.css       # Identité AMF (bleu cobalt, formes rondes, titres Figtree)
│   │   ├── theme-cfa.css       # Identité CFA® (Institutional Forest & Gold, géométrie nette)
│   │   ├── theme-quant.css     # Identité Finance quantitative (encre violette, signal orange, une figure par module)
│   │   ├── theme-frm.css       # Identité FRM® (rouge carmin, angles vifs, hachure)
│   │   └── course.css          # Composants des cours quant (étapes, labos, Python)
│   └── js/
│       ├── app-shell.js        # Sidebar, nav mobile, recherche globale (/ ou Ctrl+K), footer, toggle FX
│       ├── course-engine.js    # Cours quant par étapes (texte riche, KaTeX, questions de contrôle)
│       ├── lab-engine.js       # Labos interactifs SVG (données simulées à graine)
│       ├── python-engine.js    # Exercices Python via Pyodide (chargé au premier clic)
│       ├── calc-engine.js      # Exercices de calcul pas à pas, cas d'éthique, tableaux comparatifs
│       ├── flashcard-engine.js # Moteur flashcards (indices H, flip Espace, notation 1/2/3)
│       ├── formula-engine.js   # Rendu KaTeX, variables, exemples, QCM associés, récap PDF
│       ├── fx.js               # Curseur pixel-art personnalisé, ondes de clic, étincelles de réussite, halo cartes
│       ├── mindmap-engine.js   # Cartes mentales SVG (pan/zoom, pliage, Active Recall, arbre mobile)
│       ├── quiz-engine.js      # Moteur QCM universel + score casino animé + compartiments personnalisés
│       ├── simulator-engine.js # Simulateurs pondérés (AMF 33A/87C, CFA® 180 Q) + JSON
│       ├── storage.js          # localStorage isolé par section (fp_amf_v2, fp_cfa_v1, fp_quant_v1, fp_frm_v2, fp_gestion_v1, fp_entretiens_v1)
│       ├── theme.js            # Mode clair/sombre synchronisé entre plateformes
│       └── utils.js            # Utilitaires communs, sanitization, chargement JSON
├── amf/
│   ├── index.html, config.js, app.js
│   └── data/
│       ├── m01.json … m12.json # 12 modules AMF (cartes mentales, QCM vérifiés, formules)
│       └── excel-bank.json     # Banque Excel complète (1 830 QCM & réponses par module)
├── cfa/
│   ├── index.html, config.js, app.js
│   └── data/
│       ├── t01-ethics.json … t10-portfolio.json  # 10 topics CFA® (dont 103 synthèses) ; versions anglaises dans en/
│       ├── qcm/t01-ethics.json … t10-portfolio.json  # 9 220 QCM CFA®
│       ├── curriculum-qcm.json       # 2 133 QCM CFA® 2027 (unique, multiple, auto-éval)
│       ├── curriculum-annexes.json   # 341 annexes & contextes reliés
│       └── media/v001.webp … v380.webp  # 380 visuels HD (tableaux, graphiques, schémas)
├── quant/
│   ├── index.html, config.js, app.js
│   └── data/
│       ├── programme.json      # 21 modules, 3 parcours
│       ├── m00-….json … m20-….json  # 21 modules (schéma : schemas/quant-module.schema.json)
│       └── projets/            # Texte des projets de synthèse (schemas/quant-project.schema.json)
│   └── projets/                # Code des projets, téléchargeable : backtest-factoriel/, moteur-pricing/ (C++), signal-nlp/
├── gestion/
│   ├── index.html, config.js, app.js, gestion.css
│   ├── moteur/                 # Calculs purs, sans page : marché, obligations, ordres, risque, attribution, couvertures, scénarios,
│   │                           # construction, mandat, « Et si ? » ; calculs longs dans un Web Worker (ouvrier.js)
│   ├── ecrans/                 # Tableau de bord, marché, portefeuille, performance, risque, construction, mandat, calculs
│   └── tests/                  # node --test gestion/tests/moteur.test.mjs (comparé à NumPy et SciPy)
├── entretiens/
│   ├── index.html, config.js, app.js, entretiens.css
│   ├── ecrans/, moteur/        # Mode oral chronométré ; bilans, sans page
│   ├── data/                   # Fiches métiers et questions, en français et en anglais
│   └── tests/                  # node --test entretiens/tests/moteur.test.mjs
├── frm/
│   ├── index.html, config.js, app.js
│   └── data/                   # Un fichier par domaine (fnd.json, qua.json, vrm.json), QCM compris
├── schemas/, docs/             # Schéma JSON des modules quant et sa documentation
└── scripts/                    # serve.mjs, check.mjs (npm run check)
```

---

## Lancer le site en local

Les données étant chargées via `fetch()` depuis des fichiers `.json`, ouvrez le dépôt via un serveur HTTP local (et non en double-cliquant sur `index.html` en `file://`) :

```bash
npm run serve
```

(ou `python3 -m http.server 8000`). Pour développer : `npm install`, puis `npm run check` (schéma, KaTeX, Python, chargement des pages).

Puis ouvrez :
- Accueil : `http://localhost:8000/`
- AMF : `http://localhost:8000/amf/`
- CFA® Level I : `http://localhost:8000/cfa/`
- Finance quantitative : `http://localhost:8000/quant/`
- Gestion de portefeuille : `http://localhost:8000/gestion/`
- Entretiens : `http://localhost:8000/entretiens/`

---

## Comment enrichir ou ajouter un module

Chaque module/topic est un fichier JSON autonome dans `amf/data/` ou `cfa/data/`. Pour ajouter du contenu dans un module existant :

```json
{
  "id": "t07-fi",
  "index": 6,
  "number": 7,
  "name": "Fixed Income",
  "session": 2,
  "weightLabel": "11–14 %",
  "weightMid": 12.5,
  "tabs": ["calc", "formulas", "flashcards", "qcm"],
  "summary": "Résumé court du topic...",
  "los": ["Objectif pédagogique reformulé en mots originaux..."],
  "maps": [],
  "calculations": [
    {
      "id": "cfa-t07-calc4",
      "category": "Risque de taux",
      "title": "Titre de l'exercice",
      "prompt": "Énoncé...",
      "inputs": [{ "label": "Variable", "value": "Valeur" }],
      "steps": [{ "title": "Étape 1", "detail": "Explication...", "latex": "a + b = c" }],
      "answer": "Résultat final",
      "trap": "Piège classique d'examen"
    }
  ],
  "formulas": [
    {
      "id": "cfa-fm-exemple",
      "name": "Nom de la formule",
      "tag": "Thème",
      "summary": "Utilité en une phrase",
      "latex": "E(R) = R_f + \\beta (E(R_m) - R_f)",
      "vars": [{ "sym": "\\beta", "desc": "Sensibilité systématique" }],
      "example": { "given": "Données...", "calcLatex": "3\\% + 1{,}2(5\\%) = 9\\%", "result": "9,0 %" },
      "qcmIds": ["cfa-t07-q1"]
    }
  ],
  "flashcards": [
    {
      "id": "cfa-t07-fc9",
      "question": "Question au recto ?",
      "expectation": "Format de réponse attendu",
      "clues": ["Indice de réflexion"],
      "bullets": [{ "text": "Point clé de réponse", "depth": 0 }],
      "hasNum": false
    }
  ],
  "qcm": [
    {
      "id": "cfa-t07-q11",
      "num": true,
      "q": "Question type examen (formulation originale) ?",
      "o": ["Option A", "Option B", "Option C"],
      "a": 1,
      "e": "Explication pédagogique de la bonne réponse."
    }
  ]
}
```

Pour ajouter un **nouveau module** :
1. Créez le fichier `.json` dans `<plateforme>/data/`.
2. Ajoutez son nom dans `moduleFiles` dans `<plateforme>/config.js`.
3. Ajustez la taille initiale de `manualRates` dans `<plateforme>/app.js`.

---

## Comment ajouter un module de finance quantitative

Le format est décrit dans [`docs/schema-quant.md`](./docs/schema-quant.md) et validé par `npm run check`. Ajoutez le fichier `quant/data/mNN-<slug>.json`, renseignez `file` et `status` dans `quant/data/programme.json`, puis lancez `npm run check`.

---

## Déploiement GitHub Pages & renommage du dépôt

1. Sur GitHub (`https://github.com/NathanaelSautron/AMF/settings`), renommez le dépôt **`AMF`** en **`finance-prep`** *(ou exécutez `gh repo rename finance-prep` depuis un terminal authentifié)*.
2. Poussez et fusionnez la branche `refonte-finance-prep` dans `main` :
   ```bash
   git push -u origin refonte-finance-prep
   ```
3. Activez GitHub Pages sur la branche `main` (dossier `/ (root)`). Le site sera accessible à `https://nathanaelsautron.github.io/finance-prep/`.
4. **Attention** : GitHub Pages ne redirige pas automatiquement l'ancienne URL `/AMF/` vers `/finance-prep/`. Si d'anciens liens circulent déjà, créez un dépôt minimal nommé `AMF` contenant un `index.html` avec `<meta http-equiv="refresh" content="0; url=https://nathanaelsautron.github.io/finance-prep/amf/">`.

---

## Origine du contenu

Ce projet est d'abord un outil de révision personnel. Contrairement à ce qu'indiquait une version précédente de ce README, **tout n'y est pas original** :

- **CFA®** — les banques de QCM (`cfa/data/qcm/`, `cfa/data/curriculum-qcm.json`), les annexes (`cfa/data/curriculum-annexes.json`) et les visuels (`cfa/data/media/`) proviennent, au moins en partie, de supports existants, dont le curriculum officiel de CFA Institute (questions de pratique, études de cas, tableaux, figures). Ils ne sont pas une création originale.
- **AMF** — la banque `amf/data/excel-bank.json` (1 830 QCM) et les QCM du module 1 qui en sont issus viennent d'un fichier Excel tiers dont l'origine n'est pas documentée.
- **Reste des sections AMF et CFA®** (synthèses, cartes mentales, fiches, flashcards) : pas audité en détail ; il ne faut pas le présumer original.
- **Finance quantitative** (`quant/`) — contenu rédigé pour ce projet, sans copie de livres, avec des données fictives ou simulées. Les ouvrages de référence sont cités en fin de module.

Les droits sur les contenus repris appartiennent à leurs titulaires. Tout ayant droit peut demander leur retrait. Un fichier retiré du site reste présent dans l'historique Git du dépôt.

## Mentions légales & indépendance

- **CFA®** et **Chartered Financial Analyst®** sont des marques déposées de **CFA Institute**.
- **finance-prep** est un projet pédagogique indépendant : il n'est ni affilié, ni sponsorisé, ni approuvé par l'AMF ou par CFA Institute.
- Consultez [`TODO-review.md`](./TODO-review.md) pour la liste des points de programme et formules à relire.
