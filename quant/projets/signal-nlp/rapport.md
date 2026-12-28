# Rapport : un signal tiré de dépêches, validé dans le temps

Univers **simulé** (graine 2027), calendrier fictif : 120 titres, 2016 séances, 7161 dépêches. Fichier produit par `python rapport.py`. Ces chiffres ne disent rien d'un vrai marché.

## Le même type de modèle, jugé de deux façons

Corrélation de rangs entre prévision et rendement des cinq séances suivantes, années 3 à 6.

| Méthode | Corrélation |
|---|---:|
| Validation au hasard, meilleur réglage (pénalité 1, mots vus 2 fois) | 0,320 |
| Validation dans le temps, meilleur réglage (pénalité 300, mots vus 2 fois) | 0,027 |
| Dictionnaire, sans apprentissage | 0,077 |
| Force réelle de la nouvelle, inconnue en pratique | 0,110 |

## Portefeuille

Retenu sur les années 3 à 6 parmi 18 essais : dictionnaire, demi-vie de 2 séances, 100 % de l'écart à la cible comblé chaque jour.

| Mesure | Années 3 à 6 (choix) | Années 7 et 8 (scellées) |
|---|---:|---:|
| Sharpe avant coûts | 1,67 | 2,07 |
| Sharpe après coûts | 1,05 | 1,48 |
| Erreur-type du Sharpe | 0,50 | 0,71 |
| Rendement annuel net | 21,9 % | 32,4 % |
| Coûts annuels | 12,8 % | 12,9 % |
| Volatilité annuelle | 20,8 % | 21,9 % |
| Perte maximale | −19,5 % | −14,3 % |

Pour comparer, régression ridge : Sharpe net de −0,16, puis 1,21.

| Corrélation mensuelle moyenne (statistique t) | Années 3 à 6 | Années 7 et 8 |
|---|---:|---:|
| Régression ridge | 0,021 (1,4) | 0,108 (3,4) |
| Dictionnaire | 0,079 (4,5) | 0,131 (4,1) |

## Robustesse

- Cours rendus à d'autres titres, 200 mélanges : la validation au hasard trouve encore 0,308 en moyenne, la validation dans le temps −0,003. Valeur p : 0,109 pour la ridge dans le temps, 0,005 pour le dictionnaire.
- 20 univers sans rien à prévoir : 0,312 au hasard, −0,002 dans le temps.
- 40 autres univers avec signal : 0,344 au hasard, 0,071 dans le temps, 0,086 pour le dictionnaire.
- Dans ces univers, Sharpe net moyen sur six ans : 1,11 pour la ridge, 1,29 pour le dictionnaire. Les deux y utilisent la demi-vie et la vitesse retenues ci-dessus.
- Un ordre passé une séance plus tard : Sharpe net de 0,88 au lieu de 1,05.
- Si l'on ignore l'heure de publication, le Sharpe net affiché monte à 2,50. C'est une tricherie.

## Limites

- Le signal existe parce que la simulation l'a créé. Sur un vrai marché, rien ne le garantit.
- Le dictionnaire et les dépêches utilisent les mêmes mots de ton : le dictionnaire part donc avantagé.
- Les dépêches sont courtes et régulières. De vrais textes sont plus variés, avec des négations et de l'ironie.
- Le coût est le même pour tous les titres et ne dépend pas de la taille des ordres. Le taux d'emprunt aussi est supposé.
- Une reprise compte comme une nouvelle dépêche dans le signal.
