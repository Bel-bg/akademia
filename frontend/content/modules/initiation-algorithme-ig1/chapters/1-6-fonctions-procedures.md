## 1.6.1. Décomposer un problème

Une fonction ou une procédure isole une tâche réutilisable. La décomposition rend l'algorithme plus facile à comprendre, tester et corriger.

Une fonction reçoit éventuellement des paramètres et retourne une valeur. Une procédure effectue une action ; elle peut afficher un résultat ou modifier des données, mais n'est pas appelée pour obtenir une valeur de retour.

:::exemple Fonction cube
```text
FONCTION Cube(x : Réel) : Réel
    RETOURNER x * x * x
FINFONCTION
```
:::

## 1.6.2. Paramètres et valeurs retournées

Les paramètres décrivent les données dont le sous-programme a besoin. L'appel fournit des arguments, et la valeur retournée peut être utilisée dans une expression ou affectée à une variable.

:::exemple Produit par additions répétées
Pour deux entiers positifs `x` et `y`, une fonction peut calculer `x × y` en ajoutant `x`, `y` fois. Elle initialise `produit` à 0, répète l'addition dans une boucle puis retourne `produit`.
:::

## 1.6.3. Factoriser et tester

Une opération répétée, comme le calcul d'une factorielle, doit être écrite une seule fois dans une fonction réutilisable. La factorielle vérifie `0! = 1` et, pour `n ≥ 1`, `n! = n × (n-1)!`.

Pour calculer le nombre de choix de `k` éléments parmi `n`, on peut réutiliser la fonction factorielle dans `n! / (k! × (n-k)!)`. Il faut d'abord vérifier `0 ≤ k ≤ n` et traiter les limites numériques adaptées à l'implémentation.

Teste séparément chaque sous-programme avec des cas simples et des cas limites : `Cube(0)`, `Factorielle(0)` et des paramètres invalides.

:::attention Une fonction doit rendre sa valeur
Calculer une valeur dans une variable locale ne la retourne pas automatiquement. Utilise explicitement `RETOURNER` et vérifie que le type retourné correspond à la déclaration.
:::

:::retenir Sous-programme réutilisable
Donne à la fonction ou à la procédure un nom précis, déclare ses paramètres et types, limite-la à une tâche claire et teste-la indépendamment.
:::
