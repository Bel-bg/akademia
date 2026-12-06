## 1.1.1. Lire une matrice

Une matrice est un tableau rectangulaire de nombres. Une matrice qui possède `n` lignes et `p` colonnes est de taille `n × p`. Son coefficient de la ligne `i` et de la colonne `j` se note `aᵢⱼ`.

Deux matrices sont égales si elles ont la même taille et si leurs coefficients correspondants sont égaux.

:::exemple Une matrice de taille 2 × 3
`A = [[1, -2, 5], [0, 3, 7]]`

Cette matrice a deux lignes et trois colonnes. Son coefficient `a₂₃` vaut 7.
:::

## 1.1.2. Addition et multiplication par un scalaire

On additionne deux matrices seulement si elles ont la même taille. On additionne alors les coefficients qui occupent la même position. Multiplier une matrice par un nombre revient à multiplier chacun de ses coefficients par ce nombre.

:::exemple Addition
`[[1, 2], [3, 4]] + [[0, -1], [2, 1]] = [[1, 1], [5, 5]]`
:::

## 1.1.3. Produit matriciel

Le produit `AB` est défini lorsque le nombre de colonnes de `A` est égal au nombre de lignes de `B`. Si `A` est de taille `m × n` et `B` de taille `n × p`, alors `AB` est de taille `m × p`.

Chaque coefficient de `AB` est obtenu en multipliant une ligne de `A` par une colonne de `B`, puis en additionnant les produits.

:::exemple Calcul d'un produit
`[[1, 2], [0, 1]] × [[3, 0], [1, 4]] = [[5, 8], [1, 4]]`
:::

:::attention L'ordre compte
Le produit matriciel n'est généralement pas commutatif : `AB` et `BA` peuvent avoir des tailles différentes, ou être tous deux définis sans être égaux.
:::

## 1.1.4. Matrices particulières

- La matrice identité `Iₙ` possède des 1 sur sa diagonale et des 0 ailleurs ; `AIₙ = IₙA = A` lorsque les produits sont définis.
- La transposée `Aᵀ` s'obtient en échangeant les lignes et les colonnes.
- Une matrice carrée est triangulaire si ses coefficients sont nuls au-dessus ou au-dessous de sa diagonale.
- Une matrice carrée est symétrique lorsque `Aᵀ = A`.
- La trace d'une matrice carrée est la somme de ses coefficients diagonaux.

:::retenir Vérifier les dimensions avant de calculer
Pour `A (m × n)` et `B (r × p)`, le produit existe si et seulement si `n = r`. Le résultat est alors de taille `m × p`.
:::
