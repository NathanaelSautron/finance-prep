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

## 3 bis. CFA T2 Quantitative Methods (25/12/2026)
- **Sources non citées sur le site** : les pages ne portent pas de rubrique « Pour aller plus loin », car aucun livre n'a été lu directement (seulement des fiches personnelles). À compléter si une référence est choisie.
- **Originalité** : comparer aux parties anglaises des fiches si l'on veut un contrôle complet.
- **Autres topics** : les anciennes synthèses de T1 et T3 à T10 gardent des traces d'extraction de PDF. À refaire topic par topic.

## 3 ter. CFA T2, entraînement : doutes (27/12/2026)
- **Touches BA II Plus** : contrôlées de mémoire par un relecteur, jamais essayées sur une vraie calculatrice. À essayer sur dix calculs (cfa-t02-calc1, 2, 5, 7, 8, 10, 16, 22, 25 et 26).
- **Niveau** : la loi logistique (r06-fc13), le jackknife (r07-fc17), le critère de Roy et le tirage corrélé de Monte-Carlo (calc37) viennent des synthèses ; leur place exacte dans le programme 2027 n'est pas confirmée.
- **Sources** : écrit à partir des synthèses et des formules du site, sans rouvrir les fiches de l'utilisateur. Seuls les chiffres des énoncés ont été comparés aux fiches, par script ; aucun énoncé commun trouvé.
- **Téléphone** : affichage testé dans Chromium à 390 px, pas sur un appareil réel.

## 4. Finance quantitative (section `quant/`, pilote)

### 4.1 Références du module M3 Économétrie (relues le 20/12/2026)
Vérifiées dans la bibliographie de B. E. Hansen, *Econometrics* (version PDF de l'auteur) : White (1980), Newey et West (1987), Staiger et Stock (1997), Stock et Yogo (2005), Moulton (1990), Nickell (1981), Hansen et Hodrick (1980), Angrist et Pischke (2009). Les sections de Hansen citées dans « Pour aller plus loin » ont été lues.

Restent citées **de mémoire**, à confronter à l'original :
- Wooldridge, *Introductory Econometrics: A Modern Approach*, Cengage, 2020. **Numéro d'édition en conflit** : la bibliographie de Hansen indique « Sixth Edition » (2020) ; de mémoire, la 6e édition date de 2016 et la 7e de 2020. Les chapitres cités (2 à 4, 8, 12, 13–14, 15) sont aussi de mémoire.
- Angrist et Pischke (2009) : chapitres 3, 4 et 8, de mémoire.
- Petersen (2009), *Review of Financial Studies*, 22(1) ; Fama et MacBeth (1973), *Journal of Political Economy*, 81(3) ; Lee, McCrary, Moreira et Porter (2022), *American Economic Review*, 112(10), avec le seuil F > 104,7. Aucun ne figure dans la bibliographie de Hansen.
- Le livre de Hansen est aussi publié par Princeton University Press (2022, de mémoire) ; la version utilisée est le PDF non daté de l'auteur.

### 4.2 Contrôle d'originalité et relecture avec les sources (20/12/2026)
- **Originalité** : contrôlée contre les six livres disponibles. Aucune copie ; trois rapprochements avec Hansen (facteur de Moulton, rendements chevauchants, mise en garde sur la valeur p) jugés sans conséquence. Contrôle par mots-clés, sans lecture intégrale des livres.
- **Anomalie probable chez Hansen, section 17.37, formule (17.86)** : elle ne redonne pas (17.85) à T = 3 (−2,25 au lieu de −0,75 pour α = 0,5). Ses exemples numériques, −0,15 (T = 30, α = 0,9) et −0,05 (T = 60), sont environ deux fois trop grands. Une simulation (N = 20 000, 5 répétitions) donne −0,080 et −0,036, conformes à la formule de Nickell (1981). Le module cite les valeurs simulées, pas celles du livre.
- **Gauss-Markov « BUE »** (Hansen, théorème 4.4) : le module mentionne cette version plus forte. De mémoire, sa portée a été discutée (Pötscher et Preinerstorfer) ; à relire avant d'en dire plus.
- Notions du module absentes de Hansen, donc non recoupées avec une source : Breusch-Pagan et sa version de Koenker, Durbin-Watson, Breusch-Godfrey, Fama-MacBeth, correction de Shanken, biais de Stambaugh, double clustering, règle 0,75 T^{1/3}.

### 4.5 Module M1 Boîte à outils mathématique (20/12/2026)
- **Références citées de mémoire, non relues** : H. Markowitz, « Portfolio Selection », *Journal of Finance*, 7(1), 1952 ; S. Boyd et L. Vandenberghe, *Convex Optimization*, Cambridge University Press, 2004, ch. 5 (dualité, KKT).
- **Notions absentes des livres disponibles**, donc non recoupées avec une source : allocation moyenne-variance w* = Σ⁻¹(μ − r_f 1)/γ, portefeuille de variance minimale, conditions KKT, contributions au risque (Euler), correction de Higham, approximation ln(1 + r) ≈ r − r²/2.
- **Anomalies relevées dans les livres** (à ne pas suivre) : Mariani-Florescu 1.5.2 (récurrence et échelle incohérentes, renvois erronés) et 9.11 (Cholesky n'utilise pas les valeurs propres) ; French 1.10 (coefficient a₃ au lieu de a₄, probablement une coquille).
- **Rees** : le fichier `financial-modeling-in-practice` contient *Principles of Financial Modelling* (Wiley, 2018), pas *Financial Modelling in Practice* (2008). À garder en tête pour le module M10.

### 4.6 Module M2 Probabilités et statistiques (20/12/2026)
- **Références citées de mémoire, non relues** :
  - B. Efron et R. J. Tibshirani, *An Introduction to the Bootstrap*, Chapman & Hall, 1993 ;
  - A. W. Lo, « The Statistics of Sharpe Ratios », *Financial Analysts Journal*, 58(4), 2002 ;
  - C. R. Harvey, Y. Liu et H. Zhu, « … and the Cross-Section of Expected Returns », *Review of Financial Studies*, 29(1), 2016.
- **Notions absentes des livres disponibles**, donc non recoupées : VaR paramétrique chiffrée, Student réduite à variance 1 et kurtosis 6/(ν − 4), diagramme quantile-quantile, maximum de vraisemblance de Bernoulli pas à pas, tests multiples au-delà de Bonferroni.
- **Anomalies relevées dans les livres** (à ne pas suivre, vérifiées sur l'image de la page) :
  - Hansen (5.20) : le terme de σ² de la matrice d'information est inversé ;
  - French p. 171 : la ligne numérique divise par 12, alors que la formule annonce n − 1 ; la valeur affichée correspond à 1/11 ;
  - Rees ch. 21 : corriger l'écart-type par √(n/(n − 1)) ne le rend pas sans biais ;
  - Beaumont p. 163-164 : 67/95/99 % pour ±1/2/3 écarts-types, au lieu d'environ 68,3/95,4/99,7 %.

### 4.7 Module M4 Séries temporelles (23/12/2026)
- **Livres non accessibles** : `../finance-sources/` n'était pas présent lors de la rédaction de M4 ; le module repose sur des connaissances établies et le contrôle d'originalité contre les livres reste à faire si les PDF sont fournis ultérieurement.
- **Références citées de mémoire, non relues** :
  - J. D. Hamilton, *Time Series Analysis*, Princeton University Press, 1994 (ch. 3, 11, 17, 19, 21) ;
  - R. S. Tsay, *Analysis of Financial Time Series*, Wiley, 3e éd., 2010 (ch. 2, 3, 8) ;
  - H. Lütkepohl, *New Introduction to Multiple Time Series Analysis*, Springer, 2005 (ch. 2, 6–8) ;
  - B. E. Hansen, *Econometrics* (version PDF de l'auteur) : numéros de chapitres (14, 15, 16) cités de mémoire, à confronter au PDF.

### 4.8 Module M5 Portefeuille et évaluation des actifs (24/12/2026)
- **Livres non accessibles** : `../finance-sources/` n'était pas présent lors de la rédaction de M5 ; le module repose sur des connaissances établies et le contrôle d'originalité contre les livres reste à faire si les PDF sont fournis ultérieurement.
- **Références citées de mémoire, non relues** :
  - H. Markowitz, « Portfolio Selection », *Journal of Finance*, 7(1), 1952 ;
  - W. F. Sharpe, « Capital Asset Prices: A Theory of Market Equilibrium under Conditions of Risk », *Journal of Finance*, 19(3), 1964 ;
  - E. F. Fama et K. R. French, « Common Risk Factors in the Returns on Stocks and Bonds » (*Journal of Financial Economics*, 33(1), 1993) et « A Five-Factor Asset Pricing Model » (*JFE*, 116(1), 2015) ;
  - F. Black et R. Litterman, « Global Portfolio Optimization », *Financial Analysts Journal*, 48(5), 1992 (et He et Litterman, 1999) ;
  - R. C. Grinold et R. N. Kahn, *Active Portfolio Management*, McGraw-Hill, 2e éd., 2000 (ch. 5, 6, 16) ;
  - O. Ledoit et M. Wolf, « Honey, I Shrunk the Sample Covariance Matrix », *Journal of Portfolio Management*, 30(4), 2004.

### 4.9 Module M6 Taux et obligations (25/12/2026)
- **Livres non accessibles** : `../finance-sources/` n'était pas présent lors de la rédaction de M6 ; le module repose sur des connaissances établies et le contrôle d'originalité contre les livres reste à faire si les PDF sont fournis ultérieurement.
- **Références citées de mémoire, non relues** :
  - B. Tuckman et A. Serrat, *Fixed Income Securities: Tools for Today's Markets*, Wiley, 3e ou 4e éd., 2012 / 2022 (ch. 1–5 et 7–9) ;
  - J. C. Hull, *Options, Futures, and Other Derivatives*, Pearson, 10e ou 11e éd., 2018 / 2022 (ch. 4, 7, 24–25, 31) ;
  - D. Brigo et F. Mercurio, *Interest Rate Models — Theory and Practice*, Springer, 2e éd., 2006 (ch. 1 et 3) ;
  - O. Vasicek, « An Equilibrium Characterization of the Term Structure », *Journal of Financial Economics*, 5(2), 1977 (et Cox, Ingersoll et Ross, *Econometrica*, 1985) ;
  - R. C. Merton, « On the Pricing of Corporate Debt: The Risk Structure of Interest Rates », *Journal of Finance*, 29(2), 1974 ;
  - F. J. Fabozzi, *Fixed Income Mathematics*, McGraw-Hill, 4e ou 5e éd.

### 4.10 Module M7 Dérivés (25/12/2026)
- **Livres non accessibles** : `../finance-sources/` n'était pas présent lors de la rédaction de M7 ; le module repose sur des connaissances établies et le contrôle d'originalité contre les livres reste à faire si les PDF sont fournis ultérieurement.
- **Références citées de mémoire, non relues** :
  - J. C. Hull, *Options, Futures, and Other Derivatives*, Pearson, 10e ou 11e éd., 2018 / 2022 (ch. 5, 11–15, 19–20, 26) ;
  - S. E. Shreve, *Stochastic Calculus for Finance I & II*, Springer, 2004 ;
  - T. Björk, *Arbitrage Theory in Continuous Time*, Oxford University Press, 4e éd., 2019 (ch. 4–10) ;
  - F. Black et M. Scholes, « The Pricing of Options and Corporate Liabilities », *Journal of Political Economy*, 81(3), 1973 (et R. C. Merton, *Bell Journal*, 1973) ;
  - J. Gatheral, *The Volatility Surface: A Practitioner's Guide*, Wiley, 2006 (ch. 1–3) ;
  - E. G. Haug, *The Complete Guide to Option Pricing Formulas*, McGraw-Hill, 2e éd., 2007.

### 4.11 Module M8 Méthodes numériques (25/12/2026)
- **Livres non accessibles** : `../finance-sources/` n'était pas présent lors de la rédaction de M8 ; le module repose sur des connaissances établies et le contrôle d'originalité contre les livres reste à faire si les PDF sont fournis ultérieurement.
- **Références citées de mémoire, non relues** :
  - P. Glasserman, *Monte Carlo Methods in Financial Engineering*, Springer, 2004 (ch. 1–2, 4–8) ;
  - D. Tavella et C. Randall, *Pricing Financial Instruments: The Finite Difference Method*, Wiley, 2000 (ch. 2–5) ;
  - F. A. Longstaff et E. S. Schwartz, « Valuing American Options by Simulation: A Simple Least-Squares Approach », *Review of Financial Studies*, 14(1), 2001 ;
  - P. Carr et D. B. Madan, « Option Valuation Using the Fast Fourier Transform », *Journal of Computational Finance*, 2(4), 1999 (et Fang et Oosterlee, *SIAM J. Sci. Comput.*, 2008) ;
  - P. E. Kloeden et E. Platen, *Numerical Solution of Stochastic Differential Equations*, Springer, 1992 (ch. 9–10) ;
  - R. Cont et P. Tankov, *Financial Modelling with Jump Processes*, Chapman & Hall / CRC, 2004 (ch. 11–13).

### 4.12 Module M9 Gestion des risques (25/12/2026)
- **Livres non accessibles** : `../finance-sources/` n'était pas présent lors de la rédaction de M9 ; le module repose sur des connaissances établies et le contrôle d'originalité contre les livres reste à faire si les PDF sont fournis ultérieurement.
- **Références citées de mémoire, non relues** :
  - A. J. McNeil, R. Frey et P. Embrechts, *Quantitative Risk Management: Concepts, Techniques and Tools*, Princeton University Press, 2e éd., 2015 (ch. 2, 5, 7) ;
  - P. Jorion, *Value at Risk: The New Benchmark for Managing Financial Risk*, McGraw-Hill, 3e éd., 2006 ;
  - P. Artzner, F. Delbaen, J.-M. Eber et D. Heath, « Coherent Measures of Risk », *Mathematical Finance*, 9(3), 1999 ;
  - P. F. Christoffersen, « Evaluating Interval Forecasts », *International Economic Review*, 39(4), 1998 (et P. H. Kupiec, *Journal of Derivatives*, 1995) ;
  - J. Gregory, *The xVA Challenge: Counterparty Credit Risk, Funding, Collateral, and Capital*, Wiley, 4e éd., 2020 ;
  - R. B. Nelsen, *An Introduction to Copulas*, Springer, 2e éd., 2006 (ch. 2, 4, 5).

### 4.13 Module M10 Modélisation financière (25/12/2026)
- **Livres non accessibles** : `../finance-sources/` n'était pas présent lors de la rédaction de M10 ; le module repose sur des connaissances établies et le contrôle d'originalité contre les livres (notamment Rees 2018) reste à faire si les PDF sont fournis ultérieurement.
- **Références citées de mémoire, non relues** :
  - J. Rosenbaum et J. Pearl, *Investment Banking: Valuation, LBOs, M&A, and IPOs*, Wiley, 3e éd., 2020 ;
  - T. Koller, M. Goedhart et D. Wessels (McKinsey & Company), *Valuation: Measuring and Managing the Value of Companies*, Wiley, 7e éd., 2020 ;
  - A. Damodaran, *Investment Valuation: Tools and Techniques for Determining the Value of Any Asset*, Wiley, 3e éd., 2012 ;
  - M. Rees, *Principles of Financial Modelling: Model Design and Best Practices using Excel and VBA*, Wiley, 2018 ;
  - S. Benninga, *Financial Modeling*, MIT Press, 4e éd., 2014.

### 4.14 Module M11 Stratégies quantitatives (25/12/2026)
- **Livres non accessibles** : `../finance-sources/` n'était pas présent lors de la rédaction de M11 ; le module repose sur des connaissances établies et le contrôle d'originalité contre les livres (notamment *Trading Decoded*) reste à faire si les PDF sont fournis ultérieurement.
- **Références citées de mémoire, non relues** :
  - R. C. Grinold et R. N. Kahn, *Active Portfolio Management*, McGraw-Hill, 2e éd., 1999 (et R. Clarke, H. de Silva et S. Thorley, *FAJ*, 2002) ;
  - M. López de Prado, *Advances in Financial Machine Learning*, Wiley, 2018 (ch. 7, 11–14) ;
  - D. H. Bailey et M. López de Prado, « The Deflated Sharpe Ratio », *Journal of Portfolio Management*, 40(5), 2014 ;
  - C. R. Harvey, Y. Liu et H. Zhu, « … and the Cross-Section of Expected Returns », *Review of Financial Studies*, 29(1), 2016 ;
  - A. W. Lo, « The Statistics of Sharpe Ratios », *Financial Analysts Journal*, 58(4), 2002 ;
  - K. Daniel et T. J. Moskowitz, « Momentum Crashes », *Journal of Financial Economics*, 122(2), 2016 ;
  - A. Kakkar, A. Sahni et R. Shanmugamani, *Trading Decoded*, 2020.

### 4.15 Formules CFA T2 (25/12/2026)
- **Livre non accessible** : l'originalité n'a été comparée qu'au formulaire fourni, pas au livre du programme.
- **Vérifiées à la lecture seulement**, sans exemple chiffré : valeurs d'indices ajustées du flottant ou avec dividendes, variantes intégrales, test F de deux variances, programme moyenne-variance.
- **Retouches après vérification** : énoncés, conditions et pièges reformulés à la demande du vérificateur, non revérifiés. Les nombres n'ont pas changé.
- **Coquilles du formulaire non reprises** : exposant de la seconde somme du modèle à deux phases, moments d'ordre 3 et 4 sans division par n, probabilité totale notée comme une espérance.

### 4.16 Formules CFA T7 (25/12/2026)
- **FCF du crédit d'entreprise (`cfa-fm-ficorpcf`)** : la définition du formulaire fourni part du résultat net, retranche les intérêts nets payés et ne réintègre pas les amortissements. Elle est reprise avec un avertissement ; à confirmer dans le livre du programme.
- **Convexité par les flux** : le formulaire signale un exposant −m dans le livre ; la fiche utilise (1 + r)², vérifié par dérivée seconde numérique.
- **Livre non accessible** : originalité comparée au formulaire seulement. Variantes, conditions et pièges relus sans calcul pour la plupart.

### 4.17 Formules CFA T3 (25/12/2026)
- **Programme** : à confirmer que le profit économique, l'inversion des cours bid/ask et le multiplicateur budgétaire cumulé sont bien attendus à l'examen ; ils figurent dans le formulaire fourni.
- **Livre non accessible** : originalité comparée au formulaire seulement. Résumés, conditions et pièges relus sans calcul.
- **Retouches finales** (piège HHI, piège et condition de deux fiches budgétaires, lettres S et D du commerce) : non relues par le vérificateur.

### 4.18 Formules CFA T4 (25/12/2026)
- **IFRS 18** : cette norme retire à la plupart des sociétés le choix de classement des intérêts et dividendes dans les flux de trésorerie. Les fiches `fcff` et `fscfperf` décrivent IAS 7. À confirmer : version retenue par le programme visé.
- **Livre non accessible** : originalité comparée au formulaire seulement. La plupart des variantes, conditions et pièges ont été relus sans calcul.
- **Retouches finales** de texte sur 9 fiches : non relues par le vérificateur.

### 4.19 Formules CFA T6 (25/12/2026)
- **Niveau** : plusieurs sujets du formulaire (résultat résiduel, multiples justifiés, PVGO, bêta sans dette, prime pays, jeunes entreprises) relevaient auparavant plutôt du niveau 2. Le formulaire les cite d'après le programme 2027 ; à confirmer sur la liste officielle.
- **`cfa-fm-margin`** : fiche d'origine conservée. Elle mêle appel de marge et valeur d'entreprise, et sa formule d'EV omet les intérêts minoritaires ; `eqev` les mentionne.
- **Livre non accessible** : originalité comparée au formulaire seulement. Une partie des variantes, conditions et pièges a été relue sans calcul.
- **Retouches finales** de texte sur 3 fiches (`eqfcfe`, `eqpcf`, `eqimplg`) : non relues par le vérificateur.

### 4.20 Formules CFA T10 (25/12/2026)
- **Niveau** : part risquée optimale (`pmopt`), rendement couvert (`pmhedge`), taux de couverture (`pmsurp`) et poids de la poche active (`pmir`) dépassent peut-être le niveau 1 ; à confirmer sur la liste officielle.
- **Écart avec le formulaire** : le coût de couverture du change y est retiré en entier du portefeuille ; `pmhedge` ne l'applique qu'à la poche étrangère.
- **Livre non accessible** : originalité comparée au formulaire seulement, et exemples réécrits non recomparés. Variantes, conditions et pièges relus, pour la plupart sans calcul.
- **Retouches finales** de texte sur 4 fiches (`pmbetap`, `pmfx`, `pmopt`, `pmir`) : non relues par le vérificateur.

### 4.21 Formules CFA T8 (25/12/2026)
- **`cfa-fm-dvfxval`** : la formule du formulaire n'est pas entièrement actualisée ; la fiche donne les deux versions. Écriture attendue à l'examen à confirmer.
- **Niveau** : la valorisation chiffrée d'un swap en cours de vie (`dvswapval`, `dvswapbond`) relève peut-être du niveau 2 ; `dvbase` et `dvnot` complètent le formulaire. À confirmer sur la liste officielle.
- **Livre non accessible** : originalité comparée au formulaire seulement, exemples réécrits non recomparés.
- **Retouches finales** de libellés sur 3 fiches (`dvfwdval`, `dvswapval`, `dvlever`) : non relues par le vérificateur.

### 4.22 Formules CFA T9 (25/12/2026)
- **`cfa-fm-hffee`** : l'exemple d'origine (100 M€, +20 %, « 2 et 20 ») partageait ses chiffres avec un exemple du formulaire ; il est remplacé. La question liée `cfa-t09-q1` n'a pas été touchée ni comparée.
- **Niveau** : le coût d'un financement privilégié (`alpref`) dépasse peut-être le niveau 1.
- **Retouches finales** de libellés sur 4 fiches (`alcfwd`, `alcatch`, `almoic`, `alwfall`) : non relues par le vérificateur.
- **Hors formulaire** : `albase`, `alroll` et `alexpo` complètent le programme. Le rendement de renouvellement est rapporté ici au prix du contrat proche ; d'autres sources divisent par le contrat suivant.
- **Livre non accessible** : originalité comparée au formulaire seulement.

### 4.23 Formules CFA T5 (25/12/2026)
- **`cfa-fm-cfcffo`** : le formulaire ajoute les intérêts bruts au flux disponible ; la fiche le signale comme version simplifiée et donne aussi la formule après impôt. Version attendue à l'examen à confirmer.
- **Variantes** : sensibilité du résultat aux ventes et EBIT / (EBIT − intérêts) à confirmer sur la liste officielle.
- **Livre non accessible** : le formulaire renvoie à des exemples du livre sans en donner les chiffres. Une ressemblance de scénario reste possible (`cfroe`, `cfopt`, `cfmm1`, `cfmm2`, `cfoplev`, `cfliqd`, `cftax`, `cfindir`).
- **Retouches finales** de texte sur 3 fiches (`cfprob`, `wacc`, `cfcffo`) : non relues par le vérificateur.

### 4.24 Module M12 Machine learning en finance (26/12/2026)
- **Livres non accessibles** : le module repose sur des connaissances établies ; le contrôle d'originalité contre les livres (notamment *Trading Decoded*, prévu pour M11 à M13 et ni lu ni cité ici) reste à faire si les PDF sont fournis.
- **Références citées de mémoire, non relues** (numéros de chapitres compris) :
  - T. Hastie, R. Tibshirani et J. Friedman, *The Elements of Statistical Learning*, Springer, 2e éd., 2009 (ch. 3, 7, 9, 10, 15) ;
  - M. López de Prado, *Advances in Financial Machine Learning*, Wiley, 2018 (ch. 4, 7, 8) ;
  - S. Gu, B. Kelly et D. Xiu, « Empirical Asset Pricing via Machine Learning », *Review of Financial Studies*, 33(5), 2020 ;
  - J. Y. Campbell et S. B. Thompson, « Predicting Excess Stock Returns Out of Sample », *Review of Financial Studies*, 21(4), 2008 ;
  - L. Breiman, « Random Forests », *Machine Learning*, 45(1), 2001 ;
  - S. M. Lundberg et S.-I. Lee, « A Unified Approach to Interpreting Model Predictions », NeurIPS, 2017.
- **Convention d'embargo** : compté ici après les dates purgées ; d'autres auteurs le comptent dès la fin du bloc de test. À comparer au livre de López de Prado.
- **Corrections de rigueur** : appliquées après la relecture indépendante, sans second passage du vérificateur.

### 4.25 Module M13 Méthode de recherche (26/12/2026)
- **Livres non accessibles** : connaissances établies ; contrôle d'originalité à faire si les PDF sont fournis (*Trading Decoded*, prévu pour M11 à M13, ni lu ni cité ici).
- **Références dont l'existence, la revue et le numéro ont été vus dans une recherche en ligne, articles non lus** : Harvey, Liu et Zhu (RFS 29(1), 2016) ; Hou, Xue et Zhang (RFS 33(5), 2020) ; McLean et Pontiff (JF 71(1), 2016) ; Oster (JBES 37(2), 2019).
- **Existence vue en ligne, volume et numéro cités de mémoire** : Jensen, Kelly et Pedersen (JF 78(5), 2023) ; Gelman et Carlin (*Perspectives on Psychological Science* 9(6), 2014).
- **Citées de mémoire, non vérifiées** : Benjamini et Hochberg (JRSS B 57(1), 1995) ; Angrist et Pischke, *Mostly Harmless Econometrics* (2009, ch. 3).
- **Formule d'Oster** (étape 7) et usage de R_max = 1,3·R̃ : de mémoire, à comparer à l'article ; présentés comme une approximation.
- **Débat sur la réplication en finance** (étape 5, limites) : résumé qualitatif, sans chiffre, à confronter aux articles.
- **Corrections de rigueur** : appliquées après la relecture indépendante, sans second passage du vérificateur.

### 4.26 Module M0 Programmation (26/12/2026)
- **CDN testé le 26/12/2026** : les cinq exercices ont tourné dans Chromium avec les outils chargés depuis `cdn.jsdelivr.net` (Pyodide 314.0.8, webR 0.6.1, Clang), sortie identique à la sortie attendue ; KaTeX aussi. Constaté aussi sur le site publié le 27/12/2026.
- **Téléphone réel** : non testé. La mise en page a été vérifiée à 390 px ; Clang demande environ 100 Mo de mémoire.
- **Dernières corrections** : appliquées après la seconde relecture du vérificateur, sans troisième passage ; exercices, tests et fautes injectées ont été relancés par l'auteur.
- **McKinney (2e éd., 2017)** : chapitres 2 à 4 lus pour le périmètre des étapes 1 à 3 ; exemples du livre listés et évités. Pas de comparaison phrase par phrase du texte final avec le livre.
- **Références citées de mémoire, non relues** : *The Python Tutorial*, *An Introduction to R*, Kernighan et Ritchie (2e éd., ch. 5), Glasserman (2003, ch. 1). Édition et année de Stroustrup, *A Tour of C++* (3e éd., 2022) : vues en ligne, livre non lu.
- **De mémoire, non exécuté** : taille de `long` sous Windows, disponibilité des outils `-fsanitize` selon le système, `pytest`, comparaisons de vitesse entre C++ et NumPy.

### 4.27 Module M14 Données et outils du quant (27/12/2026)
- **Dernières corrections** : appliquées après la seconde relecture du vérificateur, sans troisième passage ; exercices, exemples et fautes injectées ont été relancés par l'auteur.
- **McKinney (2e éd., 2017)** : table des matières et passages des chapitres 5 à 8, 10 et 11 consultés pour le périmètre, pas lus en entier ; exemples du livre évités. Pas de comparaison phrase par phrase.
- **Références vues dans une recherche en ligne, pages non lues** : SQLite, *Window Functions* ; documentation de pytest ; *Pro Git* (2e éd. ; éditeur et année cités de mémoire). Notes de version de pandas 3.0.0 : lues en partie.
- **Affirmations non exécutées** : codes HTTP et `Retry-After`, lenteur de `groupby.apply`, comportement de pandas 1 et 2, délais de publication réels, appels à une vraie API.
- **Versions** : SQLite 3.39 et pandas 3.0.2 dans la page, versions plus récentes en local. Les exercices ont tourné avec les deux.
- **Téléphone réel** : non testé ; mise en page vérifiée à 390 px.

### 4.28 Module M15 Microstructure et exécution (27/12/2026)
- **Consultés en ligne, par extraits ou résumés automatiques, pas lus en entier** : Almgren, Thum, Hauptmann et Li (2005) ; Sato et Kanazawa (arXiv:2411.13965) ; Roll (1984) ; Glosten et Milgrom (1985) ; Amihud (2002) ; manuel d'Euronext de novembre 2022 ; ESMA sur le plafond de volume (2025).
- **Non consultés, cités de mémoire ou d'après d'autres pages** : Almgren et Chriss, *Journal of Risk* 3(2) (l'année varie selon les sources, 2000 ou 2001) ; Perold (1988) ; Kyle (1985), dont seul un document de cours en ligne sur le modèle à une période a été vu.
- **Hull (8e éd.)** : seule la section 2.8 a été consultée. Exemples du livre non repris ; pas de comparaison phrase par phrase.
- **Règles susceptibles de changer** : plafond européen de 7 % (prix de référence) et suspension de trois mois, critères d'enchère d'Euronext. À revérifier de temps en temps.
- **De mémoire** : « le recalcul en route redonne le même plan » a été vérifié par le calcul ; l'existence de plans meilleurs quand ils réagissent au cours (Lorenz et Almgren) n'est pas développée dans le module.
- **Téléphone réel** : non testé ; mise en page vérifiée à 390 px.

### 4.29 Module M16 Calcul stochastique (27/12/2026)
- **Shreve II (Springer, 2004) et Hull (8e éd.)** : seules les tables des matières et les pages de droits ont été consultées. La page de droits de Shreve II interdit l'« adaptation électronique » : rien d'autre n'en a été utilisé. Pas de comparaison phrase par phrase.
- **De mémoire** : Björk, *Arbitrage Theory in Continuous Time* (chapitres à préciser) ; Margrabe (1978), *Journal of Finance*.
- **Notation** : le paiement s'appelle $H_T$ dans M7 et $G$ dans M16, où $H$ est une position.
- **Exercices** : les cinq ont tourné dans la page (Chromium, Pyodide et Clang depuis `cdn.jsdelivr.net`), sorties identiques à celles annoncées.
- **Téléphone réel** : non testé ; mise en page vérifiée à 390 px.

### 4.30 Module M17 Crédit et produits structurés (27/12/2026)
- **Hull (8e éd.)** : table des matières et débuts des chapitres 8 et 24 consultés. Découpages et chiffres du livre évités ; pas de comparaison phrase par phrase.
- **Consultés en ligne, par extraits** : rapport du Pôle commun AMF-ACPR de juin 2026 (frais d'entrée de 5,83 %, 60 produits, données déclaratives) ; exemples de contrats normalisés de cdsmodel.com ; note du Conseil de l'UE du 16 décembre 2026 sur la titrisation.
- **À revérifier** : le règlement (UE) 2017/2402 est en cours de révision ; le texte de compromis lève la rétention de 5 % dans certains cas de garantie publique. Mettre l'étape 7 à jour après publication au Journal officiel.
- **De mémoire** : la rétention de 5 % (article 6) et l'interdiction des CDS souverains non couverts (règlement (UE) 236/2012, article 14, dont seul l'intitulé a été vu) ; faits de 2008 (bases négatives, Lehman, retitrisation) ; Merton (1974), Vasicek (2002), Li (2000).
- **Simplifications assumées** : CDS à primes annuelles sans prime courue ; risque de l'émetteur traité comme une marge d'actualisation ; volatilité unique pour l'autocall.
- **Téléphone réel** : non testé ; mise en page vérifiée à 390 px.

### 4.31 Module M18 Macro, change et matières premières (27/12/2026)
- **Hull (8e éd.)** : chapitres 5 et 33 parcourus par recherche de mots, pour le périmètre. Pas de comparaison phrase par phrase.
- **Consultés en ligne, par extraits ou résumés** : Du, Tepper et Verdelhan (version de 2016) ; Bussière et al. (2022) ; Brunnermeier, Nagel et Pedersen ; Koijen et al. ; Moskowitz, Ooi et Pedersen ; Gorton et Rouwenhorst (NBER 10595, note 7 sur le roulement) ; Rogoff (1996) ; Réserve fédérale (règles de politique monétaire) ; BRI (enquête d'avril 2025, bulletin 90) ; communiqué de la CFTC sur le 20 avril 2020. Lecture assistée, à confronter aux originaux.
- **De mémoire** : Fama (1984) et Taylor (1993), dont les articles n'ont pas été ouverts ; effet Balassa-Samuelson ; backwardation normale de Keynes ; baisse conjointe des actions et des obligations en 2022.
- **Simplifications assumées** : labo de portage sans tendance du change hors krach ; pente de la courbe à terme constante ; coûts du backtest limités aux changements de poids.
- **Téléphone réel** : non testé ; mise en page vérifiée à 390 px.

### 4.32 Module M19 NLP et LLM en finance (27/12/2026)
- **Livres** : aucun des livres fournis ne couvre ce sujet.
- **Consultés en ligne, par extraits ou résumés, avec lecture assistée** : Loughran et McDonald (2011) et la page de leur dictionnaire (licence) ; Cohen, Malloy et Nguyen (NBER 25084) ; Lopez-Lira, Tang et Zhu ; Gao, Jiang et Yan ; Finance Agent Benchmark ; déclaration de l'ESMA du 30 mai 2024 ; annexe III du règlement sur l'IA ; rapport de l'AMF de février 2026 (90 %, « dans les 12 mois ») ; fiche OWASP LLM06.
- **À revérifier au Journal officiel** : le règlement (UE) 2026/1744, qui reporte au 2 décembre 2027 les obligations des systèmes à haut risque de l'annexe III, connu ici par une note de cabinet d'avocats (White & Case). Le vérificateur n'a pas pu le confirmer.
- **De mémoire ou non lus** : Vaswani et al. (2017) ; Araci (2019) et Lewis et al. (2020), dont seule la référence a été vérifiée ; date initiale du 2 août 2026 pour ces obligations ; biais des LLM utilisés comme juges ; mots « passif », « impôt », « charge » donnés comme exemples français.
- **Contenu à péremption rapide** : résultats des modèles, cadre européen, réglages proposés par les services. À relire au moins une fois par an.
- **Simplifications assumées** : une réponse vaut un token dans le labo 1 ; paris indépendants et mémoire uniforme dans le labo 2 ; prix des modèles fictifs.
- **Téléphone réel** : non testé ; mise en page vérifiée à 390 px.

### 4.33 Module M20 Gestion alternative (27/12/2026)
- **Livres** : aucun ne traite ce sujet. De Hull (8e éd.), seule la table des matières a été parcourue.
- **Consultés en ligne, par résumé ou extraits, avec lecture assistée** : Goetzmann, Ingersoll et Ross ; Mitchell et Pulvino (2001) ; Mitchell, Pedersen et Pulvino (NBER 12877 : écart médian de 2,7 % en mai 2005) ; Getmansky, Lo et Makarov ; Fung et Hsieh (2001 et 2004) ; Hasanhodzic et Lo ; Bruder et Roncalli ; Asness, Frazzini et Pedersen ; Karnosky et Singer ; orientations de l'ESMA sur les commissions ; note de la BCE de novembre 2022 ; résumé du rapport OIG-509 de la SEC. À confronter aux originaux.
- **À revérifier** : l'étude de l'ESMA (levier médian de 646 %, 80 fonds) se contredit sur la date des données (fin 2023 ou fin 2024) ; le cours n'en donne pas.
- **Formule de Carino** : lue dans un brevet qui la décrit, pas dans l'article de 1999 ; démonstration refaite et contrôlée par calcul.
- **De mémoire** : baisse conjointe des actions et des obligations en 2022, liée à l'inflation ; méthodes brute et par engagements de la directive AIFM.
- **Simplifications assumées** : hurdle appliqué au plus haut sans cumul ; frais de gestion annuels ; labo 2 à volatilités constantes ; graine de l'exercice R choisie pour un effet net (vérifié sur 1 000 graines par le vérificateur).
- **Téléphone réel** : non testé ; mise en page vérifiée à 390 px.

### 4.34 Projet P1 Backtest factoriel avec coûts (27/12/2026)
- **Références** : Novy-Marx et Velikov (2016), Frazzini, Israel et Moskowitz (2012) et Shumway (1997) lus par leur résumé seulement, avec lecture assistée ; Bailey et López de Prado (2014) cité de mémoire.
- **Hypothèses non étalonnées** : primes, volatilités, taux de faillite, demi-fourchette, Y = 1, coûts d'emprunt. Elles sont plausibles, mais ne viennent d'aucune mesure.
- **Simplifications assumées** : ordres passés à la clôture qui sert au signal, taille des ordres non limitée, volatilité quotidienne connue, ni dividendes ni émissions d'actions.
- **Chiffres cités dans le texte** : recopiés de `resultats.json`, sans contrôle automatique. À relire après tout changement du code.
- **Windows** : le projet téléchargé n'a été lancé que sous Linux.
- **Téléphone réel** : non testé ; mise en page vérifiée à 390 px.

### 4.35 Projet P2 Moteur de pricing avec grecques (28/12/2026)
- **Références** : Broadie, Glasserman et Kou (1997), Giles et Glasserman (2006) lus par leur résumé, avec lecture assistée ; Boyle et Emanuel (1980) vérifié en ligne sans résumé ; Glasserman (2004) et Rannacher (1984) cités de mémoire. Hull : table des matières seulement.
- **Windows** : aucune compilation avec Visual Studio. Commandes `cl` et mode d'emploi à essayer. GCC et Clang essayés sous Linux.
- **Refus d'entrée** (`exiger`) : non couverts par `tests.cpp`, car ils arrêtent le programme ; plusieurs ont été essayés à la main.
- **Chiffres cités dans le texte** : recopiés de `resultats.json`, sans contrôle automatique.
- **Téléphone réel** : non testé ; mise en page vérifiée à 390 px.

### 4.36 Projet P3 Signal NLP à validation temporelle (28/12/2026)
- **Références** : Kapoor et Narayanan (2023) lu par extraits ; Tetlock (2011) et Tetlock, Saar-Tsechansky et Macskassy (2008) lus par leur résumé, avec lecture assistée ; López de Prado (2018) : table des matières seulement, définitions de la purge et de l'embargo rédigées de mémoire.
- **Hypothèses non étalonnées** : saut, dérive, fréquence des nouvelles et des reprises, part de mots trompeurs, coût de 0,05 %, emprunt à 1 %. Elles ne viennent d'aucune mesure.
- **Avantage du dictionnaire** : il contient les mots de ton de la simulation. Sa victoire sur la régression ne dit rien d'un vrai corpus.
- **Chiffres cités dans le texte** : recopiés de `resultats.json`, sans contrôle automatique.
- **Windows** et **téléphone réel** : non testés.

### 4.3 Points techniques non vérifiés dans l'environnement de développement
- **Pyodide** (v314.0.8, `cdn.jsdelivr.net`) : le CDN était bloqué dans l'environnement cloud. Les trois exercices ont été exécutés avec CPython 3.13 (numpy, statsmodels 0.15), pas dans Pyodide. À tester dans un navigateur : premier clic sur « Exécuter » de chaque exercice.
- **KaTeX par CDN** : même blocage ; les tests de page servent KaTeX depuis `node_modules`. Vérifier en ligne que les formules s'affichent.
- **Chapeaux Unicode combinants** (β̂, û) dans les champs simples : rendu correct mais parfois décalé selon la police. À regarder sur mobile.
- **`.mcp.json`** : la configuration Playwright (`npx -y @playwright/mcp@0.0.88`) n'est pas donnée telle quelle par la documentation officielle de Claude Code. À tester au premier lancement ; sous Windows, voir la note de `CLAUDE.md`.

### 4.4 Contenu FRM à recycler (section retirée, conservée dans la branche `archive-frm` ; à revérifier avant réutilisation)
- Exemple de test de Kupiec : la statistique annoncée (14,1) est fausse ; le recalcul donne **12,96**.
- Exemple CAPM : l'énoncé « données » est tronqué.
- Tout contenu FRM recyclé (GARCH, VaR, Merton, Black-Scholes) repasse par `verificateur-quant`.

## 5. CFA T3 Economics : doutes (25/12/2026)

- **Cournot et Stackelberg** : présentés en quantités, forme standard ; les notes les racontent en prix. À confronter au programme officiel.
- **Mesure du cycle** : les notes disent que le cycle du taux de croissance est la mesure préférée ; la page officielle consultée ne le précise pas.
- **Classement des soutiens budgétaires** : l'ordre des deux derniers varie selon les études ; la fiche le dit.
- **Faits cités de mémoire, non relus à la source** : cible de 2 % de la Fed depuis janvier 2012, union douanière UE-Turquie, entrée en vigueur de l'ACEUM (USMCA) en 2020.
- **Dernières retouches** de texte (R12 à R19) : non relues par un second vérificateur.
- **KaTeX par CDN** : testé avec une copie locale seulement ; à regarder en ligne.

## 5 bis. CFA T3, entraînement : doutes (30/12/2026)

- **Programme** : seule la liste officielle des objectifs 2027 a été lue (version résumée par l'outil), pas le texte du cours. À confirmer : duopole de Cournot chiffré (calc7) et arbitrage triangulaire (calc42), signalés « pour aller plus loin » ; avantage comparatif chiffré (calc30) ; excédent hors intérêts (calc17).
- **Phases du cycle** : creux, expansion, sommet, contraction, comme dans la synthèse R13. Le découpage reprise, expansion, ralentissement, contraction est cité de mémoire (calc12, r13-fc1).
- **Mélange de politiques** (calc25) : production en hausse avec un budget expansionniste et une monnaie restrictive, selon le tableau de la synthèse R15 ; la théorie est moins nette.
- **Real money accounts** (r18-fc6) : « en général » sans dérivés, plus prudent que la synthèse R18.
- **Dernières retouches non relues par un second vérificateur** : fc1 (question), r12-fc2 (réponse), r16-fc5 (indice).
- **Sources** : écrit à partir des synthèses et des formules du site, et du plan des notes de l'utilisateur. Comparaison par script avec ses notes : quelques suites de huit mots communes dans sept éléments, toutes des expressions ou définitions courantes.
- **Téléphone** : affichage testé dans Chromium à 390 px, pas sur un appareil réel.

## 6. CFA T5 Corporate Finance, synthèses : doutes (25/12/2026)

- **Programme** : liste officielle non consultée. À confirmer : nombre de types d'options réelles (quatre ou cinq), capital investi du ROIC (dette courte ou non), découpage des activités de Porter attendu à l'examen.
- **Faits cités de mémoire, non relus à la source** : position critique de CFA Institute sur les actions à votes multiples, plafonds de déduction des intérêts, règles américaines des LLP, cotations directes avec émission d'actions nouvelles.
- **Livre non accessible** : originalité comparée aux notes de l'utilisateur seulement.
- **Dernières retouches** de texte (R20 à R26) : non relues par un second vérificateur.

## 6 bis. CFA T5, entraînement : doutes (30/12/2026)

- **Programme** : seule la liste officielle des objectifs 2027 a été lue (version résumée par l'outil), pas le texte du cours. Signalés « pour aller plus loin » : pilule empoisonnée chiffrée (calc15), option d'abandon (calc33), coût d'acquisition d'un client (calc45), vente ou location (calc46). À confirmer : amortissement et fonds de roulement dans les flux d'un projet (calc30), flux réels et nominaux (calc32).
- **SPAC** (calc7) : « apporte de l'argent neuf, en partie » ; l'énoncé d'examen peut simplifier.
- **Frein ou ponction** (calc25, r23-fc10) : une ligne de crédit réduite est une ponction, comme dans la synthèse R23 ; un resserrement général du crédit est parfois rangé parmi les freins.
- **LLP** (r20-fc5) : l'étendue de la protection varie selon les pays, citée de mémoire.
- **Dernières retouches non relues par un second vérificateur** : calc33 (étape 4 et réponse), calc43 et calc46 (énoncés).
- **Sources** : écrit à partir des synthèses et des formules du site. Comparaison par script avec les notes de l'utilisateur : quelques suites de sept mots communes dans trois éléments (calc3, calc42, r20-fc6), toutes des expressions courantes ou des termes imposés.
- **Calculatrice et téléphone** : touches BA II Plus jamais essayées sur l'appareil ; affichage testé dans Chromium à 390 px, pas sur un téléphone réel.

## 7. CFA T4 Financial Statement Analysis, synthèses : doutes (25/12/2026)

- **Programme** : liste officielle 2027 non consultée. À confirmer : IAS 7 ou IFRS 18 pour le classement des intérêts et dividendes ; dettes de location exclues de la dette totale (R37) ; niveau de détail attendu sur les retraites, le bailleur et les notes annexes (R34).
- **Règles citées de mémoire, non relues dans les normes** : charges par secteur aux États-Unis (R27), seuil d'audit du contrôle interne (R27), plafonnement de l'actif net de retraite en IFRS (R34), scissions et activités abandonnées (R33), formulaires SEC secondaires (R27).
- **Seuils indicatifs** (ratios, secteurs) : ordres de grandeur pédagogiques, sans source chiffrée.
- **Vocabulaire** : « conservatisme » et « ancrage » de l'analyste rapprochés dans R38.
- **Livre non accessible** : originalité comparée aux notes de l'utilisateur seulement.
- **Dernières retouches** (R28, R29, R31, R32, R35, R36) : non relues par un second vérificateur ; les réécritures du second passage n'ont pas été recomparées aux notes.

## 7 bis. CFA T4, entraînement : doutes (30/12/2026)

- **IAS 7 ou IFRS 18** : IFRS 18 s'applique à partir du 1er janvier 2027 (dividendes et intérêts versés en financement, reçus en investissement, pour la plupart des sociétés). Ni le plan officiel 2027 ni l'errata 2027 ne la citent ; le texte du cours officiel n'a pas pu être lu. Les calculs suivent IAS 7.
- **Programme, détail non confirmé** : coûts des régimes à prestations définies (calc28), modèle de réévaluation (r33-fc9), FCFF en IFRS (calc17).
- **Simplification** : méthode du rachat avec le seul prix d'exercice, sans la charge restant à étaler (calc29).
- **Touches BA II Plus** : calc10 et calc26, relues à la main, jamais essayées sur une vraie calculatrice.
- **Dernières retouches non relues par un second vérificateur** : fc5, fc7, r33-fc9, carte R27 (titre d'une branche), mise en forme d'une étape de calc23 et de calc30.
- **Sources** : écrit à partir des synthèses et des formules du site, et du plan des notes de l'utilisateur. Les chiffres des énoncés ont été comparés à ses notes par script : aucun énoncé commun trouvé.
- **Téléphone** : affichage testé dans Chromium à 390 px, pas sur un appareil réel.

## 8. CFA T6 Equity Investments, synthèses : doutes (25/12/2026)

- **Programme** : liste officielle 2027 non consultée. Résultat résiduel (R43), multiples justifiés et régression (R45), PVGO (R45) relèvent peut-être plutôt du niveau 2.
- **Conventions à confirmer** : intérêts dans le FCFF selon IAS 7, avant IFRS 18 (R44) ; EV sans les minoritaires (R43) ; prime de risque pays multipliée par le bêta, avec un ratio de volatilités actions/obligations du même pays (R50) ; émission secondaire d'une société cotée rangée ou non dans le marché primaire (R41) ; taux de réinvestissement net des amortissements (R46).
- **Dates de dividende** (R42) : l'écart entre détachement et enregistrement dépend du pays et du délai de règlement.
- **Cité de mémoire** : seuil HHI de 1 800, révision annuelle des classifications GICS, ICB et TRBC, nom du propriétaire de TRBC (R47) ; détails des stratégies de Porter (R48).
- **Livre non accessible** : originalité comparée aux notes de l'utilisateur seulement. Les réécritures du second passage n'ont pas été recomparées aux notes.
- **Dernières retouches** (R43, R46 à R49) : non relues par un second vérificateur.

## 8 bis. CFA T6, entraînement : doutes (30/12/2026)

- **Programme** : le plan officiel 2027 (cfainstitute.org) liste les douze chapitres et cite, entre autres, le résultat résiduel, les multiples justifiés et les modèles à plusieurs facteurs. Le détail (méthode du capital-risque, prime de risque pays, bénéfice normalisé) vient des notes de l'utilisateur, non du plan officiel.
- **Touches BA II Plus** : calc12, calc15 et calc21, relues à la main, jamais essayées sur une vraie calculatrice.
- **Conventions** : EV sans les minoritaires (calc13, fc6) ; prime de risque pays multipliée par le bêta (calc39, autre convention signalée) ; dette supposée de bêta nul (calc38) ; levier opérationnel (DOL) nommé dans calc32 mais pas dans la synthèse R48.
- **Compléments** hors des notes 2027 : achat sur marge (calc9), pondération des indices (calc8), vente à découvert (r41-fc9).
- **Sources** : écrit à partir des synthèses et des formules du site, et du plan des notes de l'utilisateur. Les chiffres des énoncés ont été comparés à ses notes par script : aucun énoncé commun trouvé.
- **Téléphone** : affichage testé dans Chromium à 390 px, pas sur un appareil réel.

## 9. CFA T7 Fixed Income, synthèses : doutes (25/12/2026)

- **Programme** : liste officielle 2027 non consultée.
- **Conventions à confirmer** : FCF = CFO − investissements + intérêts nets (R66, et formule `cfa-fm-ficorpcf`, dont l'exemple a été corrigé) ; sigles CFR et CCR (R66) ; portée de la *negative pledge* (R51) ; *sustainability-linked bonds* distinguées des *green bonds* (R51 à R53).
- **Coquille probable de la source** : convexité d'un flux calculée avec t(t+1)/(1+r)², et non t(t+2) (R62).
- **Peut-être daté** : une ligne de crédit de moins d'un an demande moins de fonds propres à la banque (R54) ; les règles de Bâle III finalisées seraient plus uniformes.
- **À confirmer** : accès au marché des émetteurs risqués (R53) ; coupons des CMBS surtout fixes aux États-Unis et variables en Europe (R69).
- **Livre non ouvert** : originalité comparée aux notes de l'utilisateur seulement. Les réécritures du second passage n'ont pas été recomparées à toutes les notes.
- **Dernières retouches** (R54, R56, R57, R59, R60, R63, R66, R68, R69) : non relues par un second vérificateur.

## 9 bis. CFA T7, entraînement : doutes (29/12/2026)
- **Touches BA II Plus** : suivies à la main par un relecteur, jamais essayées sur une vraie calculatrice (cfa-t07-calc5, 10, 11, 12, 13, 14, 16, 20, 24 et 35).
- **À confronter au programme** : marge de variation d'un repo calculée sur le prêt et ses intérêts courus (calc8) ; définition du FCF avec intérêts nets rajoutés (r66-fc3) ; hard-bullet, soft-bullet et conditional pass-through (r68-fc6). Ces points viennent des synthèses du site.
- **Sources** : écrit à partir des synthèses et des formules du site, sans rouvrir les fiches de l'utilisateur. Seuls les chiffres des énoncés ont été comparés à ses fiches Fixed Income, par script ; aucun énoncé commun trouvé.
- **Téléphone** : affichage testé dans Chromium à 390 px, pas sur un appareil réel.

## 10. CFA T8 Derivatives, synthèses : doutes (26/12/2026)

- **Programme** : liste officielle 2027 non consultée. La valeur d'un swap en cours de vie (R76) relève peut-être du niveau 2.
- **Valeur d'exercice avant l'échéance** (R77) : les notes utilisent X, la fiche de formules `cfa-fm-dvexval` utilise X actualisé. De mémoire, le programme officiel actualise. La synthèse montre les deux ; à trancher.
- **Cité de mémoire** : grandes places de dérivés (R70) ; passage par l'OCI des couvertures de flux et d'investissement net (R72) ; base de jours et SOFR composé (R71, R74).
- **Livre non ouvert** : originalité comparée aux notes de l'utilisateur seulement.
- **Dernières retouches** (R70 à R72, R74 à R77, R79) : non relues par un second vérificateur.

## 10 bis. CFA T8, entraînement : doutes (30/12/2026)

- **Programme, détail non confirmé** : valeur chiffrée d'un swap en cours de vie (calc33), arbitrage dans le modèle binomial (calc44) et put américain (calc37), signalés « pour aller plus loin » ; couverture croisée chiffrée (calc14), peut-être au-delà du niveau 1. Le texte du cours officiel n'a pas été lu, seulement la liste officielle des objectifs 2027.
- **Conventions choisies** : valeur d'exercice avec X actualisé, comme dans la synthèse R77 (calc35, fc4) ; plafond d'un put européen égal à X actualisé, le plus serré, X restant un plafond moins précis (calc36) ; change à terme entièrement actualisé (calc24).
- **Comptabilité de couverture** (calc16, r72-fc10) : couverture d'une dette à taux fixe classée en juste valeur, sans détail des normes.
- **Touches BA II Plus** : calc21 et calc39, jamais essayées sur une vraie calculatrice.
- **Dernières retouches non relues par un second vérificateur** : calc3 (étape 3) et calc31 (étape 5), une phrase chacun.
- **Sources** : écrit à partir des synthèses et des formules du site, et du plan des notes de l'utilisateur. Comparaison par script avec la partie française de ses notes : quatre suites de huit mots communes, toutes des expressions courantes (« la plupart des swaps sont des engagements fermes »…).
- **Téléphone** : affichage testé dans Chromium à 390 px, pas sur un appareil réel.

## 11. CFA T9 Alternative Investments, synthèses : doutes (26/12/2026)

- **Programme** : liste officielle 2027 non consultée.
- **Cascade européenne** (R80) : un exemple des notes paie le gérant dès la première année, avant remboursement du capital. La synthèse suit la définition stricte ; à vérifier dans le livre.
- **Rendement passé des matières premières** (R84) : supérieur à celui des actions selon les notes. Un vérificateur en doute ; la synthèse l'attribue au programme et le nuance.
- **« 1 et 30 » ou « 1 ou 30 »** (R85) : libellé du programme à confirmer. La synthèse montre les deux.
- **Affirmations du programme jugées datées** (R86) : proof of work le plus répandu, stablecoins non remboursables. La synthèse le signale.
- **Cité de mémoire** : règles sur les stablecoins (UE, États-Unis), régime fiscal des REIT, premier hedge fund dans les années 1940. Passage d'Ethereum au proof of stake (septembre 2022) et produits Bitcoin au comptant (janvier 2024) : confirmés seulement par des titres de résultats de recherche.
- **Livre non ouvert** : originalité comparée aux notes de l'utilisateur seulement.

## 11 bis. CFA T9, entraînement : doutes (30/12/2026)

- **Programme** : seule la liste officielle des objectifs 2027 a été lue (version résumée par l'outil), pas le texte du cours. Seul R81 demande explicitement de calculer. Signalés « pour aller plus loin » : probabilité de succès d'une fusion (calc35), arbitrage de convertible (calc36), rendement exigé d'une cryptomonnaie (calc42). Peut-être aussi au-dessus du niveau 1, sans mention : bons de souscription (calc18), coupe de bois (calc31), couverture en bêta (calc34).
- **Infrastructures** (calc27) : classement par stade. Un projet à construire payé à la disponibilité (C) peut être jugé plus sûr qu'un actif existant à agrandir (E).
- **Immobilier** (calc26) : la limite entre value-add et opportunistic dépend de l'ampleur des travaux.
- **Biais des indices** (calc39) : la part de chaque biais dépend de l'ordre des corrections, donné dans l'énoncé.
- **Proof of stake** (calc44) : « une part dominante des garanties » ; le seuil exact varie selon les protocoles.
- **Dernières retouches non relues par un second vérificateur** : calc24, 26, 27, 28, 29 et 42, r82-fc14, r85-fc3, carte 83.
- **Sources** : écrit à partir des synthèses et des formules du site. Comparaison par script avec les notes de l'utilisateur : trois suites de sept mots communes (calc7, calc43, carte 85), toutes des expressions courantes ou des listes de termes imposés.
- **Calculatrice et téléphone** : touches BA II Plus jamais essayées sur l'appareil ; affichage testé dans Chromium à 390 px, pas sur un téléphone réel.

## 12. CFA T10 Portfolio, synthèses : doutes (26/12/2026)

- **Programme** : liste officielle 2027 non consultée.
- **À confirmer dans le livre** : *smart beta* classé avec la gestion passive, part du passif d'environ un cinquième des encours (R89, sans doute datée) ; liste des éléments du cadre de gestion des risques et place de la tolérance (R92) ; VaR et fonds propres des banques, alors que Bâle III finalisé retient l'*expected shortfall* pour le risque de marché (R92).
- **Laissé de côté** : les notes disent les rendements réels « bien plus stables » que les nominaux (R87). Un relecteur en doute pour les actions ; la synthèse n'en parle pas.
- **Cité de mémoire ou d'après les notes** : rendements américains 1926-2017 (R87) ; études sur le nombre de titres, sans auteur (R88) ; Fama et French (1992), Camerer et al. (1997), Thaler et Sunstein (2008) (R91).
- **Remèdes ajoutés** : les notes n'en donnent pas pour tous les biais (R91). Ceux du statu quo, du regret, de la rétrospection, de la disponibilité, de l'illusion de contrôle et de la surconfiance viennent du rédacteur.
- **Livre non ouvert** : originalité comparée aux notes de l'utilisateur seulement.
- **Dernières retouches** (R87, R88, R90 à R92) : non relues par un second vérificateur.

## 12 bis. CFA T10, entraînement : doutes (30/12/2026)

- **Programme, détail non confirmé** : rangement fiscal chiffré sur dix ans (calc26) et combinaison de VaR par la corrélation (calc37), peut-être au-delà du niveau 1 ; les énoncés donnent toutes les règles utiles. Le texte du cours officiel n'a pas été lu, seulement la liste officielle des objectifs 2027.
- **Classements suivis « selon le programme »** : surconfiance parmi les biais émotionnels, solvabilité et règlement-livraison parmi les risques non financiers, smart beta avec le passif. Repris des synthèses du site.
- **Conventions choisies** : CVaR historique, moyenne des pires mois avec celui de la VaR (calc36) ; sélection mesurée avec les poids réels (calc25) ; volatilité en euros sans le terme croisé (calc10).
- **Touches BA II Plus** : calc17, jamais essayées sur une vraie calculatrice.
- **Dernières retouches non relues par un second vérificateur** : calc26, 35, 36 et 39 (quelques phrases), r87-fc5, r88-fc5, carte générale (biais émotionnels).
- **Sources** : écrit à partir des synthèses et des formules du site, et du plan des notes de l'utilisateur. Comparaison par script avec ses notes : aucune suite de huit mots commune.
- **Téléphone** : affichage testé dans Chromium à 390 px, pas sur un appareil réel.

## 13. CFA T1 Ethics, synthèses : doutes (26/12/2026)

- **Programme** : liste officielle 2027 des chapitres non consultée. Poids de 10 à 15 % repris d'un site tiers. Présence des GIPS au programme 2027 non confirmée (complément dans R97).
- **Procédure disciplinaire** (R94) : pas de suspension pendant l'enquête ordinaire, d'après les notes ; le site du CFA Institute mentionne une suspension immédiate dans certains cas graves. À confirmer dans les *Rules of Procedure*.
- **Relectures faites de mémoire** : le vérificateur n'avait pas le *Standards of Practice Handbook* (12e édition). À confronter : sens de « sciemment » (R95), projections dispensées de citation (R95), activité bénévole et accord de l'employeur (R98), détails des GIPS (R97).
- **Cité de mémoire** : règlement européen sur les indices de référence (2016) après l'affaire du Libor (R93).
- **Ancien contenu** : les liens directs `t01-ethics/s01` à `s03` ne mènent plus à une synthèse.
- **Dernières retouches** (R93, R95 à R100, R102) : non relues par un second vérificateur.
- **Livre non ouvert** : originalité comparée aux notes de l'utilisateur seulement.

## 13 bis. CFA T1, entraînement : doutes (29/12/2026)

- **Programme** : le plan officiel 2027 du niveau I (cfainstitute.org) liste les dix chapitres et ne cite pas les GIPS ; la page de l'examen les cite encore. Aucune flashcard sur les GIPS. Poids de 10 à 15 % confirmé sur cette page.
- **Non confronté au guide officiel** : II(B) et le produit à barrière (case12), III(D) et la pondération du composite (case17), VI(B) et l'ordre familial groupé (case26), VI(C) et l'échange de clients (case27). Verdicts retrouvés à l'aveugle, de mémoire.
- **Proximité avec le guide officiel** : case29 (cotisation impayée) et case28 (contenu de l'examen) traitent des situations courantes, sans doute proches d'exemples officiels ; rédaction propre au site.
- **Équilibre** : 7 cas sur 33 sont entièrement conformes et un est mixte.
- **Téléphone** : affichage testé dans Chromium à 390 px, pas sur un appareil réel.

## 14. CFA, compléments 2024 aux synthèses T2, T4 et T6 : doutes (26/12/2026)

- **Programme** : liste officielle 2027 non consultée. Les notions reprises de l'édition 2024 (moyenne harmonique, Roy, espérance totale, vente à découvert, ordres stop, organisation des marchés, anomalies) sont peut-être hors programme 2027 ; la plupart des ajouts le signalent sur la page.
- **Comparaison** : faite par mots-clés et lecture ciblée, pas par relecture intégrale des 51 synthèses.
- **Conventions** : DPO calculé sur le coût des ventes et non sur les achats (R46).
- **Cité de mémoire** : anomalies (janvier, taille, valeur, momentum, surprises de résultats), sans étude citée (R43).

## 15. CFA, versions anglaises des synthèses : doutes (26/12/2026)

- **Corrections de relecture** : les 225 entrées retouchées n'ont pas été relues une seconde fois, seulement contrôlées par script (nombres, formules, affichage).
- **Texte officiel d'Ethics** : l'anglais vient de notre français, mais n'a pas été comparé au *Code and Standards* ni au *Handbook*. Des ressemblances ponctuelles sont possibles sur les règles très courtes.
- **Style** : « US » et « U.S. » coexistent, ainsi que la virgule avant « and ».
- **Points du français relevés pendant la traduction, non corrigés** :
  - R40 : dans le texte, `k` est le nombre d'actions par certificat ; dans la formule de fin de page (`cfa-fm-eqadr`), le nombre de certificats par action. Chaque formule est juste avec sa définition, mais la page ne donne pas la seconde.
  - R12 : un avion de ligne est cité comme « service » différencié (corrigé en anglais seulement).
  - R23 : la formule écrit DIO, le texte DOH ; le fonds de roulement net de la formule ne cite pas les titres négociables.
  - R28 : contrat long, le critère est l'absence d'autre usage pour le vendeur, pas « pour personne d'autre ».
  - R63 : convexité effective d'une obligation *putable* quand les taux montent, à vérifier.
  - R88 : « trois fois plus de risque systématique » vaut pour l'écart-type ; c'est neuf fois en variance.
  - R14 : la formule du multiplicateur de budget équilibré (1) suppose un taux d'impôt nul, à préciser.

## 16. CFA, 92 QCM traduits en anglais : doutes (28/12/2026)

Défauts déjà présents dans le français, signalés par le relecteur ; les deux premiers sont corrigés depuis :

- **`cfa-t06-q4`** (réécrite le 29/12/2026, bonne réponse changée) : deux options se défendent. Sur un marché efficient au sens semi-fort, la gestion indicielle passive ne donne pas non plus un rendement ajusté du risque supérieur.
- **`cfa-t07-q10`** (réécrite le 29/12/2026) : l'énoncé porte sur la fréquence des coupons, la réponse sur un taux de coupon supérieur au YTM.
- **`cfa-t04-q2`** : intérêts payés en CFO ou CFF, juste sous IAS 7 actuel ; à revoir selon la place d'IFRS 18 au programme 2027.
- **Vocabulaire du CFA Institute** : relu de mémoire, sans consulter le texte officiel.
- Les 15 retouches faites après la relecture (mots seulement) n'ont pas été relues une seconde fois.

## 17. FRM Part I, Valuation and Risk Models : doutes (28/12/2026)

- **Poids des domaines** : 20/20/30/30, lus le 29/12/2026 dans le guide officiel 2026 de GARP. Le guide 2027 est derrière un formulaire : non lu, à confronter.
- **Quatre propositions par QCM** : nombre non trouvé sur garp.org.
- **Périmètre** : découpage en dix chapitres fait de mémoire, à confronter aux *Learning Objectives* 2027.
- **Faits réglementaires cités de mémoire** : barème et multiplicateur de l'approche standard du risque opérationnel, ES à 97,5 %, IRB à 99,9 % et ajustement de maturité, définition du risque opérationnel.
- **Exposant 0,23** (taille des banques et pertes opérationnelles) : cité de mémoire, sans l'étude d'origine.
- **ES en simulation historique** : la convention attendue à l'examen reste à vérifier dans les livres de GARP.
- Aucun livre n'a été ouvert pour ce domaine.

## 18. Simulateur de gestion de portefeuille : simplifications et doutes (28/12/2026)

- **Vraies sociétés, cours simulés** : 94 noms réels, choisis à la main. Les cours, volatilités et événements sont tirés au hasard et ne décrivent pas ces sociétés. Les capitalisations sont des ordres de grandeur de décembre 2026 (classements en ligne), qui ne servent qu'aux poids de l'indice et au tri. Une partie des codes de cotation européens et britanniques est citée de mémoire.
- **Historique simulé avant cotation** : Anthropic (cotée depuis le 19/11/2026) et SpaceX (juin 2026) ont un passé simulé depuis 2017, signalé sur leur fiche. Aucune société suisse ni coréenne : ni le franc suisse ni le won ne sont simulés.
- **Calculs** : l'inflation (2 %), le rendement attendu du marché (6 %) et les hypothèses de frais sont des valeurs d'exemple, modifiables. Avec les chiffres du portefeuille, TWR et MWR utilisent un versement imaginaire de 50 000 €, car le simulateur n'a pas encore de versements.
- **Attribution** : méthode de Brinson et Fachler citée de mémoire ; l'interaction est comptée dans le choix, et les effets passés suivent l'indice (choix de présentation). L'or et les liquidités n'ont qu'un effet de poids. L'effet du change ignore le contenu en devises du fonds Actions monde.
- **VaR à 10 jours** : passage par la racine du temps, y compris pour la méthode historique. ES à 99 % appuyée sur six jours seulement.
- **Téléphone réel** : essayé seulement dans Chromium à 390 px, avec tactile simulé.
- **Marché** : trois régimes, queues épaisses, taux et spreads simulés. Paramètres choisis pour être plausibles, non estimés sur des données réelles. Aucun défaut d'émetteur ; dividendes supposés réinvestis dans le cours.
- **Exécution** : au cours de clôture, plus un demi-écart et des frais ; aucun impact de marché, ni vente à découvert, ni levier.
- **Risque** : calculé avec les poids d'aujourd'hui sur les 504 dernières séances, pas avec le portefeuille réellement détenu. VaR historique à un jour, seuil 95 %.
- **Indice** : rééquilibré chaque jour, sans frais ni liquidités.
- **Mandat** : « hors euro » regarde la devise de cotation, donc le fonds Actions monde n'y entre pas ; deux titres d'un même émetteur comptent séparément.
- **Couvertures** : la volatilité du put vaut 1,1 fois celle des 60 derniers jours, sans sourire de volatilité ; elle ne monte pas dans un scénario. Taux court de la livre et du yen pris égal à celui de l'euro. Une perte sur contrat à terme peut rendre les liquidités négatives, sans appel de marge.
- **Scénarios** : chocs inventés, bêtas et durations constants. La VaR tendue rapproche toutes les corrélations de 1, y compris celles des obligations refuges.
- **Construction** : covariances historiques sur 504 séances, sans réduction du bruit (shrinkage). τ = 0,05 et confiance convertie en variance : choix usuels, cités de mémoire. « Respecter mon mandat » couvre le poids d'un titre et la part d'actions, pas les titres hors euro ni la perte dans un krach : « Et si ? » les contrôle ensuite.
- **« Réduire mon risque de 20 % »** peut faire passer la part d'actions sous le minimum du mandat ; « Et si ? » le signale, sans le corriger.
- **Monte-Carlo** : 40 000 tirages, loi de Student à 6 degrés de liberté choisie, non estimée. Tous les titres subissent des chocs de même forme.
- **Rapport** : mise en page vue dans un PDF produit par Chromium, jamais imprimée ni essayée sur un autre navigateur.
- **Taux** : l'effet d'une hausse de 1 point est une approximation (duration et convexité), courbes déplacées en parallèle, spreads inchangés, actions non touchées.

## 19. FRM Part I, Foundations of Risk Management : doutes (29/12/2026)

- **Programme** : découpage en onze chapitres selon le guide officiel 2026 de GARP. Celui de 2027 n'a pas été lu.
- **Lus en ligne** : code de conduite de GARP ; caisses d'épargne américaines, LTCM, Barings, Enron, Volkswagen (590 000 véhicules aux États-Unis), London Whale, Banque du Bangladesh, dates de Northern Rock ; BCBS 239. Enron, Bangladesh et BCBS 239 seulement sur Wikipédia.
- **Cités de mémoire** : ratios et dates de Bâle I à III, Dodd-Frank et règle Volcker, seuils relevés en 2018, conservation de 5 %, CCAR sur neuf trimestres, chronologie fine de 2007 à 2009, Niederhoffer, Sachsen, Bankers Trust et Procter & Gamble, AIG, levier de LTCM (25 à 30), environ 11 millions de véhicules Volkswagen dans le monde.
- **Stress tests américains** : le *stress capital buffer* et DFAST ne sont pas traités.
- **Exemples** : les banques, sociétés et portefeuilles des calculs et des QCM sont fictifs.

## 20. FRM Part I, Quantitative Analysis : doutes (29/12/2026)

- **Programme** : découpage en quinze chapitres selon le guide officiel 2026 de GARP. Celui de 2027 n'a pas été lu.
- **Cités de mémoire** : valeurs critiques du test ADF (−2,86 et −3,41 à 5 %, grand échantillon), seuil de 10 pour le VIF, seuil de 1 pour la distance de Cook, repère de 10 pour l'approximation normale de la binomiale, taille de bloc proche de la racine de n pour le bootstrap.
- **Conventions à confronter aux livres de GARP** : racines du polynôme AR (à l'extérieur du cercle unité avec l'écriture choisie), entropie en base 2, Jarque-Bera avec n ou n − 1, sigles ESS et RSS.
- **Non traités** : score de silhouette, détail du calcul d'un gradient.
- Aucun livre n'a été ouvert pour ce domaine.

## 21. FRM Part I, Financial Markets and Products : doutes (29/12/2026)

- **Programme** : découpage en vingt chapitres selon le guide officiel 2026 de GARP. Celui de 2027 n'a pas été lu. Aucun livre n'a été ouvert pour ce domaine.
- **Vérifiés en ligne le 29/12/2026** : ordre de la cascade d'une chambre de compensation (EMIR, article 45), marge initiale de 99,5 % pour les dérivés de gré à gré (règlement 153/2013, article 24), volume des changes (BRI, avril 2025), FRTB dans l'Union européenne au 1er janvier 2027 (date déjà repoussée plusieurs fois : à revoir), marges FINRA 4210, cotation du future SOFR, Equitable Life.
- **Lus seulement dans des résultats de recherche** : échéance livrable du contrat T-bond du CME (15 à 25 ans), calendrier 2016-2022 des marges non compensées.
- **Cités de mémoire** : marge de 99 % sur cinq jours aux États-Unis, MCR de 25 à 45 % du SCR, Metallgesellschaft, ajustement de convexité, usage de l'EURIBOR dans les swaps en euros.
- **À confronter aux livres de GARP** : ordre de la cascade, seuils de marge d'une vente à découvert, règlement d'un FRA (en début ou en fin de période), sens des mots *backwardation* et *normal backwardation*.
- **Approximations assumées** : rendement attendu d'une obligation sur un an, coût de l'option égal au Z-spread moins l'OAS.

## 22. FRM Part I, compléments à Valuation and Risk Models : doutes (29/12/2026)

- **Programme** : chapitres choisis d'après le guide GARP 2026 et les fiches de l'utilisateur (notions seulement). Celui de 2027 n'a pas été lu.
- **Lus en ligne le 29/12/2026** : principes de stress test de Bâle (2018, remplacent ceux de 2009), 32 banques et neuf trimestres pour le test 2026 de la Réserve fédérale, coefficients de l'approche standardisée de Bâle II (12, 15 et 18 %). La Fed a gardé en 2026 les coussins de capital de stress existants jusqu'en 2027 et revoit ses règles : à relire l'an prochain.
- **CDS souverains à découvert** : règlement 236/2012, article 14. Seul l'intitulé de l'article a pu être lu, sur la version britannique ; l'interdiction et l'exception des teneurs de marché sont citées de mémoire.
- **Cités de mémoire** : coussin de capital de stress d'au moins 2,5 %, SA-CCR (facteur 1,4), indicateur de base de 15 %, AMA à 99,9 %, projet de 2016, IFRS 9, seuils du Z-score d'Altman, échelles à court terme, seuil de défaut de KMV, probabilité de défaut de 0,03 % pour AA, perte de la Société Générale (4,9 Md€), défauts de l'Argentine, du Liban et du Sri Lanka, assurance de portefeuille en 1987.
- **À confronter aux livres de GARP** : ES d'une simulation pondérée (queue remplie exactement, ou moyenne des pertes strictement pires), erreur type d'une volatilité (m ou m − 1), hypothèse par défaut du carry roll-down, base du theta (252 ou 365 jours).
- **Approximations assumées** : intensité de défaut égale au spread divisé par la LGD, chargements de l'ACP arrondis.

## Entretiens, lot 1 : doutes (31/12/2026)

- **Cités de mémoire** : loi fondamentale de la gestion active, argument des investisseurs actifs pris ensemble, momentum sur douze mois sans le dernier, explications des primes de facteurs, comportement du dollar en période de crise.
- **Jugé d'expérience générale, sans source** : journée type et missions du stagiaire (`entretiens/data/metiers.json`), questions réellement posées en entretien.
- **Approximations assumées** : erreur type d'un Sharpe annuel proche de 1 sur un an ; seuil de t = 2, avec celui de Student à côté ; bêta de 1 du titre face à son secteur ; DV01 du contrat à terme fixée à 85 €, hypothèse annoncée dans la réponse.
- **Non testé** : durée réelle des réponses lues à voix haute (estimée au nombre de mots, plusieurs réponses françaises « 90 secondes » dépassent 200 mots), téléphone réel, relecture par une personne de langue maternelle anglaise.

## Entretiens, lot 2 (calcul mental) : doutes (31/12/2026)

- **Clavier du téléphone** : le champ reste ouvert d'une question à l'autre et un bouton « ± » remplace le signe moins absent de certains claviers ; vérifié en émulation seulement, pas sur un vrai téléphone.
- **Choix assumés** : le chronomètre s'arrête pendant un corrigé, sprint compris ; un thème est « faible » sous 80 % de réussite après cinq essais ; « Je ne sais pas » compte comme une erreur ; seuls les 60 derniers essais par thème sont gardés.
- **Marge large** : à 5 %, une erreur type proche de la réponse peut être acceptée. L'écran le signale alors, sans la compter fausse.

## Entretiens, lot 3 (tronc commun, asset management) : doutes (31/12/2026)

- **Droit, cité de mémoire** (signalé dans la question) : `tc-abus-marche` (définition de l'information privilégiée, interdiction de la divulguer), `tc-blanchiment` (Tracfin : site illisible depuis l'outil). Relus sur le règlement en ligne de l'ESMA : articles 23, 25 et 27 de MiFID II, pour `tc-conflits-interets`, `tc-adequation` et `tc-meilleure-execution`.
- **Daté** : `tc-banques-centrales` cite les décisions de décembre 2026, lues dans les communiqués de la Fed, de la BCE et de la BNS le 31/12/2026. Alerte affichée après 30 jours.
- **Généralités de mémoire, sans chiffre** : inversions de courbe et ralentissements, portage des devises, volatilité implicite souvent supérieure à la réalisée, dollar valeur refuge, test de Christoffersen, plafonnement des rachats et ajustement de la valeur liquidative.
- **Hypothèses choisies** : impact en racine carrée (`am-capacite`), DV01 arrondies (`tc-aplatissement`), put à barrière donné à 68 € sans modèle (`tc-reverse-convertible`), coûts du capital à 60 % de dette donnés par l'énoncé (`tc-cmpc`), allocation présentée comme un exemple (`am-cas-fondation`).
- **Non testé** : durée réelle à voix haute, téléphone réel, relecture par une personne de langue maternelle anglaise.
