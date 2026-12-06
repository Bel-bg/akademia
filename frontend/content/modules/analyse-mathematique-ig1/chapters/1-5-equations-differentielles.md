## 1.5.1. Équation homogène du second ordre

Une équation différentielle linéaire homogène à coefficients constants s'écrit `y'' + ay' + by = 0`. On lui associe l'équation caractéristique `r² + ar + b = 0`.

- Deux racines réelles distinctes `r₁, r₂` donnent `y = C₁eʳ¹ᵗ + C₂eʳ²ᵗ`.
- Une racine réelle double `r` donne `y = (C₁ + C₂t)eʳᵗ`.
- Des racines complexes `α ± iβ` donnent `y = eᵅᵗ(C₁cos(βt) + C₂sin(βt))`.

:::exemple Oscillateur simple
Pour `y'' + 4y = 0`, l'équation caractéristique est `r² + 4 = 0`, de racines `±2i`. La solution générale est `y(t) = C₁cos(2t) + C₂sin(2t)`.
:::

## 1.5.2. Équation avec second membre

Pour `y'' + ay' + by = g(t)`, la solution générale est la somme d'une solution générale de l'équation homogène associée et d'une solution particulière de l'équation complète.

Si `g(t)` est un polynôme, on peut chercher une solution particulière polynomiale de degré approprié. En cas de recouvrement avec une solution homogène, il faut adapter l'essai en le multipliant par `t`.

:::exemple Chercher une solution particulière
Pour `y'' + 4y = t²`, essayons `yₚ = At² + Bt + C`. En identifiant les coefficients, on trouve `A = 1/4`, `B = 0`, `C = -1/8`. Une solution particulière est donc `yₚ(t) = t²/4 - 1/8`.
:::

## 1.5.3. Conditions initiales

Les constantes `C₁` et `C₂` sont déterminées à l'aide des conditions initiales, par exemple `y(0)` et `y'(0)`. Substitue ces valeurs dans la solution générale et résous le système obtenu.

:::retenir Méthode de résolution
Résous d'abord l'équation caractéristique, écris la forme de la solution homogène, cherche ensuite une solution particulière, puis impose les conditions initiales s'il y en a.
:::
