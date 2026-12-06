## 1.4.1. Valeurs et vecteurs propres

Pour une matrice carrée `A`, un vecteur non nul `v` est un vecteur propre associé à la valeur propre `λ` lorsque `Av = λv`.

On cherche les valeurs propres en résolvant `det(A - λI) = 0`, puis les vecteurs propres en résolvant `(A - λI)v = 0`.

:::exemple Une matrice symétrique 2 × 2
Pour `A = [[2, 1], [1, 2]]`, le vecteur `(1, 1)` est associé à la valeur propre 3, car `A(1, 1) = 3(1, 1)`. Le vecteur `(1, -1)` est associé à la valeur propre 1.
:::

## 1.4.2. Diagonalisation

Une matrice `A` est diagonalisable si elle possède une base de vecteurs propres. En plaçant ces vecteurs en colonnes d'une matrice `P`, et les valeurs propres correspondantes dans une matrice diagonale `D`, on obtient `A = PDP⁻¹`.

L'ordre des colonnes de `P` doit correspondre à l'ordre des valeurs propres dans `D`. Pour une matrice réelle symétrique, on peut choisir une base orthonormale de vecteurs propres.

## 1.4.3. Formes quadratiques

Une forme quadratique réelle s'écrit `q(x) = xᵀAx`, où `A` peut être choisie symétrique. Si `A` est diagonalisée dans une base orthonormale, le changement de coordonnées transforme `q` en une somme de carrés pondérés par les valeurs propres.

:::exemple Réduire une forme quadratique
Pour `q(x, y) = 2x² + 2xy + 2y²`, la matrice symétrique est `A = [[2, 1], [1, 2]]`. Dans la base orthonormale portée par `(1, 1)` et `(1, -1)`, les valeurs propres sont 3 et 1 : `q = 3u² + v²`, avec `u = (x + y)/√2` et `v = (x - y)/√2`.
:::

:::attention Vecteur propre non nul
Le vecteur nul vérifie `A0 = λ0` pour toute valeur de `λ`, mais il n'est jamais considéré comme vecteur propre.
:::

:::retenir Contrôles rapides
Vérifie `Av = λv` pour chaque couple proposé. Pour une diagonalisation, contrôle que les vecteurs propres sont indépendants et que `A = PDP⁻¹` respecte le même ordre de vecteurs et de valeurs propres.
:::
