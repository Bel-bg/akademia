## 1.1.1. Comprendre une limite

La limite décrit le comportement de `f(x)` lorsque `x` se rapproche d'une valeur, sans nécessairement l'atteindre. On peut étudier une limite à gauche, à droite ou lorsque `x` tend vers l'infini.

Avant de conclure, vérifie le domaine de définition et substitue la valeur lorsque c'est possible. Une expression de la forme `0/0` est indéterminée : elle demande une transformation algébrique, pas une réponse immédiate.

:::exemple Lever une indétermination
Pour `f(x) = (x² - 1)/(x - 1)`, on factorise `x² - 1 = (x - 1)(x + 1)`. Pour `x ≠ 1`, `f(x) = x + 1`, donc `lim(x→1) f(x) = 2`.
:::

## 1.1.2. Règles de calcul

Si les limites existent, la limite d'une somme est la somme des limites et celle d'un produit est le produit des limites. Pour un quotient, la limite du dénominateur doit être non nulle. Ces règles s'appliquent aussi aux fonctions polynomiales et rationnelles sur leur domaine.

À l'infini, compare les termes dominants. Pour un quotient de polynômes, les degrés du numérateur et du dénominateur indiquent si la limite est nulle, finie non nulle ou infinie.

## 1.1.3. Continuité

Une fonction `f` est continue en `a` si `f(a)` est définie, si `lim(x→a) f(x)` existe et si cette limite vaut `f(a)`. Une fonction dérivable en un point y est aussi continue, mais une fonction continue n'est pas nécessairement dérivable.

Si une fonction présente un trou en `a` et possède une limite finie `L` en ce point, on peut parfois la prolonger par continuité en posant `f(a) = L`.

:::attention Ne confonds pas valeur et limite
La limite dépend des valeurs de la fonction près de `a`. La valeur `f(a)` dépend uniquement de la définition au point `a`. Elles peuvent être différentes.
:::

:::retenir Méthode pour une limite
Vérifie le domaine, teste la substitution, repère une éventuelle forme indéterminée, puis factorise ou simplifie avant de conclure.
:::
