## 1.2.1. Écrire un système sous forme matricielle

Un système linéaire de `m` équations à `n` inconnues peut s'écrire `AX = B`, où `A` contient les coefficients, `X` les inconnues et `B` les seconds membres.

La matrice augmentée `[A | B]` permet de travailler sur les équations sans recopier les inconnues à chaque étape.

## 1.2.2. Opérations élémentaires sur les lignes

Les opérations suivantes conservent l'ensemble des solutions :

1. échanger deux lignes ;
2. multiplier une ligne par un nombre non nul ;
3. ajouter à une ligne un multiple d'une autre ligne.

La méthode de Gauss utilise ces opérations pour obtenir une forme échelonnée, puis remonte les équations pour trouver les inconnues. Il faut appliquer chaque opération à toute la ligne, y compris au second membre.

:::exemple Résoudre un système
Résolvons `2x + y = 5` et `x - y = 1`. La matrice augmentée est
Le système est `2x + y = 5` et `x - y = 1`. Sa matrice augmentée est `[[2, 1 | 5], [1, -1 | 1]]`.

Échangeons les deux lignes, puis faisons `L₂ ← L₂ - 2L₁` : on obtient `[[1, -1 | 1], [0, 3 | 3]]`.

On obtient `y = 1`, puis `x - y = 1`, donc `x = 2`. La solution est `(x, y) = (2, 1)`.
:::

## 1.2.3. Forme échelonnée et nature des solutions

Une ligne de coefficients nuls avec un second membre non nul, par exemple `0 = 4`, correspond à une contradiction : le système n'a alors aucune solution. Si le système est compatible et que chaque inconnue possède un pivot, la solution est unique. Des variables sans pivot peuvent représenter des paramètres libres et donner plusieurs solutions lorsque le système est compatible.

## 1.2.4. Rang d'un système

Le **rang** d'un système (ou de sa matrice `A`) est le nombre de pivots obtenus après échelonnement, c'est-à-dire le nombre de lignes non nulles de la forme échelonnée. Il permet de trancher rapidement sur la nature des solutions, pour un système de `n` inconnues et de matrice augmentée `[A | B]` :

| Cas | Conclusion |
|---|---|
| `rg(A) = rg([A\|B]) = n` | solution unique |
| `rg(A) = rg([A\|B]) < n` | une infinité de solutions (paramètres libres) |
| `rg(A) < rg([A\|B])` | aucune solution (contradiction) |

:::exemple Lire le rang sur une forme échelonnée
Après échelonnement, `[[1, -1, 2 \| 1], [0, 3, 1 \| 3], [0, 0, 0 \| 0]]` a deux pivots (lignes 1 et 2) : `rg(A) = 2`. La troisième ligne, entièrement nulle (y compris le second membre), ne contredit rien : le système à 3 inconnues et rang 2 admet une infinité de solutions, avec un paramètre libre.
:::

## 1.2.5. Inverse d'une matrice carrée

Une matrice carrée `A` est inversible s'il existe une matrice `A⁻¹` telle que `AA⁻¹ = A⁻¹A = I`. Pour résoudre `AX = B` lorsque `A` est inversible, on peut écrire `X = A⁻¹B`.

La méthode de Gauss-Jordan cherche `A⁻¹` en transformant `[A | I]` en `[I | A⁻¹]`. Chaque opération sur une ligne doit être appliquée aux deux blocs.

:::retenir Réflexe de calcul
Choisis si possible un pivot simple, note les opérations de lignes effectuées et vérifie la solution en la remplaçant dans le système de départ.
:::
