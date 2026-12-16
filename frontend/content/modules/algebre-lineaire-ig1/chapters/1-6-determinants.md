## 1.6.1. Déterminant en dimension 2 et 3

Pour une matrice carrée `2 × 2`, le **déterminant** se calcule directement :

`det([[a, b], [c, d]]) = ad - bc`

Pour une matrice `3 × 3`, la **règle de Sarrus** donne une formule équivalente, en recopiant les deux premières colonnes à droite de la matrice puis en sommant les produits des diagonales descendantes et en soustrayant ceux des diagonales montantes.

:::exemple Calculer un déterminant 2 × 2
`det([[3, 1], [2, 4]]) = 3×4 - 1×2 = 12 - 2 = 10`.
:::

:::exemple Calculer un déterminant 3 × 3 par Sarrus
Pour `A = [[1, 2, 0], [0, 1, 3], [2, 0, 1]]` : `det(A) = (1×1×1 + 2×3×2 + 0×0×0) - (0×1×2 + 1×3×0 + 1×2×0) = (1 + 12 + 0) - (0 + 0 + 0) = 13`.
:::

## 1.6.2. Développement par cofacteurs

Pour une matrice carrée de taille quelconque `n × n`, le déterminant se calcule par **développement par cofacteurs** le long d'une ligne ou d'une colonne. Le **cofacteur** `Cᵢⱼ` associé au coefficient `aᵢⱼ` vaut `(-1)^(i+j) × det(Aᵢⱼ)`, où `Aᵢⱼ` est la matrice obtenue en supprimant la ligne `i` et la colonne `j` de `A`. Le développement par rapport à la ligne `i` s'écrit :

`det(A) = aᵢ₁Cᵢ₁ + aᵢ₂Cᵢ₂ + ... + aᵢₙCᵢₙ`

:::attention Choisir la bonne ligne ou colonne
Le développement par cofacteurs donne toujours le même résultat, quelle que soit la ligne ou la colonne choisie. Il est donc avantageux de choisir celle qui contient le plus de zéros, pour réduire le nombre de calculs.
:::

## 1.6.3. Propriétés du déterminant

Le déterminant se comporte de façon prévisible vis-à-vis des opérations élémentaires sur les lignes (ou les colonnes) :

| Opération | Effet sur le déterminant |
|---|---|
| Échanger deux lignes (ou colonnes) | le déterminant change de signe |
| Multiplier une ligne (ou colonne) par `λ` | le déterminant est multiplié par `λ` |
| Ajouter à une ligne un multiple d'une autre | le déterminant est inchangé |

Ces règles permettent de simplifier une matrice par des opérations élémentaires avant de calculer son déterminant, plutôt que de développer directement par cofacteurs.

D'autres propriétés fondamentales, valables pour toutes matrices carrées `A` et `B` de même taille :

- `det(AB) = det(A) × det(B)` ;
- `det(Aᵀ) = det(A)` ;
- le déterminant d'une matrice triangulaire est le produit de ses coefficients diagonaux.

:::exemple Simplifier avant de calculer
Pour `A = [[0, 3, 2], [1, -6, 6], [5, 9, 1]]`, on échange `C₁` et `C₂` (le déterminant change de signe), ce qui place un pivot utile en première colonne, puis on élimine les autres coefficients de cette colonne par combinaisons de lignes (le déterminant est inchangé), jusqu'à obtenir une matrice triangulaire dont le déterminant se lit directement comme le produit de la diagonale.
:::

## 1.6.4. Déterminant et inversibilité

Le déterminant donne un critère immédiat pour savoir si une matrice carrée est inversible :

**`A` est inversible si et seulement si `det(A) ≠ 0`**, et dans ce cas `det(A⁻¹) = 1 / det(A)`.

:::exemple Décider de l'inversibilité
`det([[2, 4], [1, 2]]) = 2×2 - 4×1 = 0` : cette matrice n'est **pas** inversible (ses deux lignes sont proportionnelles, donc liées).
:::

## 1.6.5. Règle de Cramer

Pour un système `AX = B` de `n` équations à `n` inconnues avec `det(A) ≠ 0`, la **règle de Cramer** donne chaque inconnue `xᵢ` directement :

`xᵢ = det(Aᵢ) / det(A)`

où `Aᵢ` est la matrice `A` dont la `i`-ème colonne a été remplacée par le second membre `B`.

:::exemple Appliquer la règle de Cramer
Pour `2x + y = 5` et `x - y = 1` : `A = [[2, 1], [1, -1]]`, `det(A) = -2 - 1 = -3`. `A₁ = [[5, 1], [1, -1]]`, `det(A₁) = -5 - 1 = -6`, donc `x = -6 / -3 = 2`. `A₂ = [[2, 5], [1, 1]]`, `det(A₂) = 2 - 5 = -3`, donc `y = -3 / -3 = 1`. On retrouve `(x, y) = (2, 1)`, comme avec la méthode de Gauss.
:::

:::examen Gauss ou Cramer ?
La règle de Cramer est élégante pour un petit système (2 ou 3 inconnues) dont on connaît déjà qu'il admet une solution unique, mais devient vite coûteuse en calculs pour de plus grands systèmes : la méthode de Gauss reste la méthode de référence dans le cas général.
:::

:::retenir À retenir du chapitre
`det([[a,b],[c,d]]) = ad-bc` ; Sarrus pour un déterminant 3×3 ; le développement par cofacteurs généralise le calcul à toute taille ; échanger deux lignes change le signe, multiplier une ligne multiplie le déterminant, ajouter un multiple d'une ligne à une autre ne change rien ; `det(AB)=det(A)det(B)` et `det(Aᵀ)=det(A)` ; `A` est inversible si et seulement si `det(A) ≠ 0` ; la règle de Cramer résout directement un système `AX=B` de déterminant non nul.
:::
