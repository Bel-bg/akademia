## 1.2.1. Dérivée et tangente

La dérivée `f'(a)` mesure le taux de variation instantané de `f` en `a`. Si `f` est dérivable, l'équation de la tangente à sa courbe au point d'abscisse `a` est :

`y = f(a) + f'(a)(x - a)`.

## 1.2.2. Règles usuelles

- `(u + v)' = u' + v'`
- `(uv)' = u'v + uv'`
- `(u/v)' = (u'v - uv')/v²`, lorsque `v ≠ 0`
- `(u∘v)' = (u'∘v) × v'`
- `(xⁿ)' = n xⁿ⁻¹`
- `(eˣ)' = eˣ` et `(ln x)' = 1/x` pour `x > 0`

Il faut connaître le domaine des fonctions avant d'appliquer les règles.

:::exemple Dériver puis étudier les variations
Soit `f(x) = x² - 4x + 1`. Alors `f'(x) = 2x - 4`. La dérivée est négative pour `x < 2` et positive pour `x > 2` : `f` décroît jusqu'à 2, puis croît. Son minimum vaut `f(2) = -3`.
:::

## 1.2.3. Points critiques et extrema

Un point critique est un point du domaine où la dérivée s'annule ou n'existe pas. Pour établir un maximum ou un minimum local, étudie le signe de la dérivée de part et d'autre du point : un changement de signe de `+` vers `-` indique un maximum, et de `-` vers `+` un minimum.

:::attention Une dérivée nulle ne suffit pas
`f'(a) = 0` ne garantit pas un extremum. Par exemple, la fonction `f(x) = x³` a une dérivée nulle en 0 mais continue d'augmenter de part et d'autre.
:::

:::retenir Réflexe d'étude
Précise le domaine, calcule `f'`, résous `f'(x)=0`, dresse le signe de la dérivée et relie ce signe aux variations.
:::
