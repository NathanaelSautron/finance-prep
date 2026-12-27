# Backtest factoriel avec coûts

Une stratégie d'actions qui combine trois signaux (value, momentum, qualité), testée avec ses coûts sur un marché **simulé**.
Projet de synthèse du parcours Gestion d'actifs de [finance-prep](https://nathanaelsautron.github.io/finance-prep/quant/).

## Lancer le projet

Il faut Python 3.10 ou plus récent.

```
pip install -r requirements.txt
python rapport.py
python -m pytest -q
```

- `python rapport.py` recalcule tout, en une minute environ : `resultats.json` (les chiffres du site), `rapport.md` et quatre graphiques dans `figures/`.
- `python rapport.py --verifier` recalcule tout et compare aux fichiers fournis, sans rien écrire.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `donnees.py` | Simule le marché et contrôle les données |
| `signaux.py` | Calcule value, momentum et qualité, sans information future |
| `portefeuille.py` | Transforme le score en poids plafonnés |
| `couts.py` | Compte fourchette, impact et emprunt, puis lance le backtest |
| `performance.py` | Sharpe, perte maximale, régression de Newey-West |
| `robustesse.py` | 42 variantes, période de test, Sharpe corrigé du nombre d'essais |
| `strategie.py` | Assemble la stratégie et la base de survivants |
| `rapport.py` | Lance tout et écrit le rapport |
| `test_projet.py` | Vérifie chaque étape |

## Conventions

- Données mensuelles, calendrier fictif, rendements en excès du taux sans risque.
- Signaux calculés et ordres passés à la clôture du mois t ; gain mesuré sur le mois t + 1.
- Portefeuille long-short : +100 % et −100 % du capital, encours constant.
- Rotation : la moitié de la somme des variations absolues de poids.
- Coût d'un ordre : une demi-fourchette, plus un impact moyen égal aux deux tiers de Y × volatilité quotidienne × √(ordre / volume quotidien).

## Ce que le projet ne prouve pas

Les signaux rapportent parce que la simulation les récompense. Le projet montre une méthode, pas une stratégie à suivre.
Pour passer à de vraies données, il te faut une base qui garde les sociétés disparues et les dates de publication, et le droit de t'en servir.
