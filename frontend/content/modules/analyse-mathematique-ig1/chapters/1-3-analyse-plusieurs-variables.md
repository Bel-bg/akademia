## 1.3.1. Domaine d'une fonction à deux variables

Le domaine de `f(x, y)` est l'ensemble des couples pour lesquels son expression a un sens. Une racine carrée réelle impose un radicand positif ou nul ; un dénominateur impose d'exclure ses zéros ; un logarithme impose un argument strictement positif.

:::exemple Domaine circulaire
Pour `g(x, y) = √(4 - x² - y²)`, il faut `4 - x² - y² ≥ 0`. Le domaine est donc le disque fermé `x² + y² ≤ 4`.
:::

## 1.3.2. Dérivées partielles

La dérivée partielle par rapport à `x` mesure la variation en `x` en gardant `y` constant ; on la note `∂f/∂x`. La dérivée partielle par rapport à `y` se calcule de la même façon en gardant `x` constant.

:::exemple Calcul de dérivées partielles
Pour `f(x, y) = x²y + 3y`, on a `∂f/∂x = 2xy` et `∂f/∂y = x² + 3`. Au point `(1, 1)`, ces dérivées valent respectivement 2 et 4.
:::

Le gradient rassemble les dérivées partielles premières : `∇f = (∂f/∂x, ∂f/∂y)`. Il indique la direction de variation la plus rapide lorsque la fonction est différentiable.

## 1.3.3. Différentiabilité

Une fonction différentiable au point `(a, b)` est localement approchée par une fonction affine. Son approximation au premier ordre est :

`f(a + h, b + k) ≈ f(a, b) + (∂f/∂x)(a,b)h + (∂f/∂y)(a,b)k`.

Si les dérivées partielles existent et sont continues dans un voisinage du point, cette condition garantit la différentiabilité. L'existence des seules dérivées partielles au point n'est pas toujours suffisante.

:::retenir Domaines et différentiabilité
Commence par déterminer le domaine. Calcule ensuite les dérivées partielles en traitant les autres variables comme des constantes, puis vérifie les hypothèses du critère de différentiabilité utilisé.
:::
