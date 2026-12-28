# Rapport du moteur de pricing

Paramètres **fictifs** : cours 100 €, strike 100 €, un an, taux 3 %, dividende 2 %, volatilité 20 %. Modèle de Black-Scholes, tirages de graine 2028. Fichier produit par le programme `rapport`.

## Le même prix par plusieurs méthodes

| Contrat | Méthode | Prix | Erreur-type | Écart avec la formule |
|---|---|---:|---:|---:|
| Put européen | Formule | 7,2910 |  | 0,0000 |
| Put européen | Arbre, 2000 pas | 7,2900 |  | −0,0010 |
| Put européen | Différences finies | 7,2908 |  | −0,0002 |
| Put européen | Monte-Carlo | 7,2906 | 0,0156 | −0,0004 |
| Put américain | Arbre, 2000 pas | 7,4066 |  | pas de formule |
| Put américain | Différences finies | 7,4071 |  | pas de formule |
| Call à barrière 90 | Formule | 6,7400 |  | 0,0000 |
| Call à barrière 90 | Différences finies | 6,7399 |  | −0,0001 |
| Call asiatique | Monte-Carlo | 5,0265 | 0,0123 | pas de formule |
| Call asiatique | Monte-Carlo avec contrôle | 5,0292 | 0,0003 | pas de formule |

La variable de contrôle divise l'erreur-type du call asiatique par 37. Sans elle, il faudrait environ 1400 fois plus de tirages.

## Barrière à 90 : la fréquence de surveillance

| Observations par an | Prix | Erreur-type |
|---:|---:|---:|
| 4 | 7,827 | 0,042 |
| 12 | 7,466 | 0,041 |
| 52 | 7,195 | 0,041 |
| 252 | 6,940 | 0,041 |
| en continu (formule) | 6,740 | |

## Grecques du call

| Prix | Delta | Gamma | Vega (pour 1 point) | Thêta (par jour civil) | Rho (pour 1 point) |
|---:|---:|---:|---:|---:|---:|
| 8,2663 | 0,5485 | 0,0193 | 0,3867 | −0,0114 | 0,4659 |

## Delta par simulation

| Contrat | Méthode | Delta | Erreur-type | Valeur exacte |
|---|---|---:|---:|---:|
| Call | Décalage de 1 € | 0,54839 | 0,00091 | 0,54854 |
| Call | Décalage de 0,01 € | 0,54852 | 0,00092 | 0,54854 |
| Call | Dérivée des trajectoires | 0,54851 | 0,00092 | 0,54854 |
| Call | Vraisemblance | 0,54798 | 0,00210 | 0,54854 |
| Digitale | Décalage de 1 € | 0,01923 | 0,00015 | 0,01933 |
| Digitale | Décalage de 0,01 € | 0,01832 | 0,00149 | 0,01933 |
| Digitale | Dérivée des trajectoires | 0,00000 | 0,00000 | 0,01933 |
| Digitale | Vraisemblance | 0,01934 | 0,00004 | 0,01933 |

## Vendre le call et le couvrir en delta

Prime encaissée : 8,27 €.

| Réajustements par an | Volatilité réelle | Résultat moyen | Écart-type |
|---:|---:|---:|---:|
| 4 | 20 % | 0,01 | 3,13 |
| 12 | 20 % | 0,00 | 1,87 |
| 52 | 20 % | 0,00 | 0,93 |
| 252 | 20 % | 0,00 | 0,43 |
| 252 | 10 % | 3,87 | 0,98 |
| 252 | 15 % | 1,94 | 0,70 |
| 252 | 20 % | 0,00 | 0,43 |
| 252 | 25 % | −1,93 | 0,97 |
| 252 | 30 % | −3,85 | 1,87 |
