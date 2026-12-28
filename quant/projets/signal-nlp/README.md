# Signal NLP à validation temporelle

Un signal d'actions tiré de dépêches, jugé sans regarder le futur, sur un univers **simulé**.
Projet de synthèse du parcours Data et ML de [finance-prep](https://nathanaelsautron.github.io/finance-prep/quant/).

## Lancer le projet

Il faut Python 3.10 ou plus récent.

```
pip install -r requirements.txt
python rapport.py
python -m pytest -q
```

- `python rapport.py` recalcule tout, en une à trois minutes : `resultats.json` (les chiffres du site), `rapport.md` et quatre graphiques dans `figures/`.
- `python rapport.py --verifier` recalcule tout et compare aux fichiers fournis, sans rien écrire.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `donnees.py` | Simule dépêches et cours, date chaque dépêche, contrôle les données |
| `texte.py` | Nettoie les textes, apprend le vocabulaire, calcule TF-IDF et ton |
| `decoupage.py` | Calcule la cible et sépare apprentissage et test |
| `modele.py` | Régression ridge et corrélation de rangs |
| `portefeuille.py` | Signal avec demi-vie, positions, backtest avec coûts |
| `performance.py` | Corrélation par mois, Sharpe, perte maximale |
| `robustesse.py` | Cours rendus à d'autres titres, valeur p |
| `rapport.py` | Lance tout et écrit le rapport |
| `test_projet.py` | Vérifie chaque étape |

## Conventions

- Données quotidiennes, calendrier fictif, rendements de clôture à clôture en excès du taux sans risque.
- Une dépêche publiée avant 17:00 sert à la clôture du jour même. À 17:00 ou plus tard, elle attend la séance suivante.
- Ordres à la clôture de la séance t, gain mesuré à partir de la séance t + 1.
- Cible : rendement cumulé des séances u + 1 à u + 5, moins la moyenne des titres.
- Années 1 et 2 : apprentissage seul. Années 3 à 6 : choix des réglages. Années 7 et 8 : scellées, aucun choix ne les utilise.
- Portefeuille long-short : +100 % et −100 % du capital. Coût de 0,05 % par euro échangé et emprunt à 1 % par an.

## Ce que le projet ne prouve pas

Le signal existe parce que la simulation l'a créé. Le projet montre une méthode, pas une stratégie à suivre.
Pour passer à de vraies dépêches, il te faut leur heure exacte de publication, les cours des sociétés disparues, et le droit de t'en servir.
