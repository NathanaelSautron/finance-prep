# Rapport de performance : stratégie factorielle avec coûts

Marché **simulé** (graine 2027), calendrier fictif, 240 mois. Fichier produit par `python rapport.py`. Ces chiffres ne disent rien d'un vrai marché.

## Résultat

| Mesure | Avant coûts | Après coûts |
|---|---:|---:|
| Rendement annuel moyen | 9,0 % | 3,1 % |
| Volatilité annuelle | 12,8 % | 12,7 % |
| Ratio de Sharpe | 0,70 | 0,25 |
| Erreur-type du Sharpe | 0,23 | 0,22 |
| Perte maximale | −23,2 % | −30,8 % |
| Mois positifs | 60 % | 55 % |

Espérance vraie avant coûts, connue car le marché est simulé : 9,0 % par an.

## Coûts annuels

| Poste | Coût |
|---|---:|
| Fourchette | 0,47 % |
| Impact de marché | 4,96 % |
| Emprunt de titres | 0,41 % |
| **Total** | **5,84 %** |

Encours : 100 M€. Rotation : 6,0 fois le capital par an.

| Encours (M€) | Sharpe net | Plus gros ordre, en jours de volume |
|---:|---:|---:|
| 10 | 0,51 | 0,07 |
| 30 | 0,42 | 0,22 |
| 100 | 0,25 | 0,75 |
| 300 | −0,04 | 2,24 |
| 1000 | −0,60 | 7,46 |

## Robustesse

- Meilleure des 42 variantes jusqu'à fin 2017 : qualité | 30% | tampon. Sharpe net 0,66 avant, 0,22 après.
- Meilleur Sharpe attendu du seul hasard : 0,75. PSR : 98,9 %. DSR : 38,6 %.
- Sur 100 autres marchés simulés avec les mêmes primes : Sharpe brut moyen 0,80, Sharpe net moyen 0,37, net négatif dans 6 % des cas.

## Limites

- Les signaux fonctionnent parce que la simulation les récompense. Sur un vrai marché, rien ne le garantit.
- Les ordres passent au cours de clôture qui sert à calculer les signaux : c'est un peu optimiste.
- L'encours, les fourchettes et la loi d'impact sont des hypothèses, pas des mesures. La taille des ordres n'est pas limitée : à partir de 300 M€, le calcul extrapole.
- Ni impôts, ni dividendes, ni frais de gestion, ni appels de marge.
