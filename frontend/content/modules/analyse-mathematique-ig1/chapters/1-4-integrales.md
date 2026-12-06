## 1.4.1. Primitive et intégrale définie

Une primitive `F` de `f` sur un intervalle vérifie `F'(x) = f(x)`. Pour calculer une intégrale définie, on cherche une primitive puis on applique :

`∫[a,b] f(x) dx = F(b) - F(a)`.

:::exemple Intégrale d'un polynôme
`∫[0,2] (3x² + 2x) dx = [x³ + x²]₀² = 12`.
:::

Une intégrale définie représente une aire algébrique : les contributions situées sous l'axe des abscisses sont négatives.

## 1.4.2. Intégrales impropres

Une intégrale est impropre lorsque son intervalle est infini ou que l'intégrande n'est pas borné à une extrémité. On la définit comme une limite d'intégrales sur des intervalles finis. Elle converge si cette limite est finie.

:::exemple Critère de Riemann à l'infini
`∫[1,+∞[ 1/xᵖ dx` converge exactement lorsque `p > 1`. Pour `p = 2`, une primitive est `-1/x` et l'intégrale vaut 1.
:::

Près de 0, `∫]0,1] 1/xᵖ dx` converge lorsque `p < 1`. Ces deux critères ont des seuils différents : vérifie toujours l'extrémité étudiée.

## 1.4.3. Choisir une méthode

Pour une intégrale impropre, repère d'abord l'extrémité problématique, remplace-la par une variable finie, puis calcule la limite. Pour une intégrale ordinaire, identifie une primitive et vérifie le résultat en dérivant celle-ci.

:::attention Calculer une primitive ne suffit pas
Une intégrale impropre ne se déclare convergente qu'après l'étude de la limite. Une primitive peut exister alors que l'intégrale diverge.
:::

:::retenir Avant de conclure
Distingue l'intégrale définie ordinaire de l'intégrale impropre, écris la limite qui la définit et compare le comportement à celui des intégrales de référence.
:::
