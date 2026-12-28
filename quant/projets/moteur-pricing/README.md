# Moteur de pricing avec grecques

Les mêmes options évaluées par une formule, un arbre, une grille et une simulation, en C++20, avec leurs grecques, leurs tests et une couverture en delta.
Projet de synthèse du parcours Dérivés de [finance-prep](https://nathanaelsautron.github.io/finance-prep/quant/). Paramètres de marché **fictifs**.

## Lancer le projet

Il faut un compilateur C++20 (GCC, Clang ou Visual Studio), et rien d'autre.

Linux et macOS :

```
g++ -std=c++20 -O2 tests.cpp -o tests
./tests
g++ -std=c++20 -O2 rapport.cpp -o rapport
./rapport
```

Windows, dans le « Developer Command Prompt » de Visual Studio (commandes non essayées) :

```
cl /std:c++20 /O2 /EHsc /utf-8 tests.cpp
tests.exe
cl /std:c++20 /O2 /EHsc /utf-8 rapport.cpp
rapport.exe
```

- `tests` lance les contrôles et renvoie 1 si l'un d'eux échoue.
- `rapport` recalcule tout en quelques secondes : `resultats.json` (les chiffres du site) et `rapport.md`.

Selon le compilateur, les toutes dernières décimales peuvent changer, surtout l'erreur du delta pour un décalage minuscule : elle ne contient que des arrondis.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `contrats.hpp` | Options, marché, gains, contrôle des entrées |
| `formules.hpp` | Black-Scholes, digitale, barrière, asiatique géométrique |
| `arbre.hpp` | Arbre binomial, options européennes et américaines |
| `differences.hpp` | Crank-Nicolson, options américaines et à barrière |
| `monte_carlo.hpp` | Tirages, trajectoires, estimation et erreur-type |
| `asiatique.hpp` | Call asiatique et sa variable de contrôle |
| `dual.hpp` | Nombres duaux : un prix et sa dérivée |
| `grecques.hpp` | Grecques exactes, et quatre deltas par simulation |
| `couverture.hpp` | Couverture en delta d'une option vendue |
| `tests.cpp` | Les contrôles |
| `rapport.cpp` | Lance tout et écrit le rapport |

## Conventions

- Durées en années, taux et dividende continus, volatilité annuelle : 3 % s'écrit `0.03`.
- Vega et rho pour une variation de 1,00, soit 100 points ; thêta par an.
- Digitale : verse 1 € à l'échéance.
- Asiatique : moyenne de cours régulièrement espacés, le dernier à l'échéance, sans le cours du jour.
- Couverture : résultat du vendeur, actualisé, sans frais.

## Ce que le moteur ne fait pas

Une seule volatilité, constante : ni smile, ni sauts, ni taux aléatoires. Pas de dividende versé à une date précise. Il montre une méthode ; il ne sert pas à traiter.
