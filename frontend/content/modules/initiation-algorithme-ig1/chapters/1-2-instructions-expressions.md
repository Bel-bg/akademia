## 1.2.1. Lire, calculer et afficher

Dans le pseudo-code du module, `Lire(x)` récupère une donnée, `Ecrire(x)` affiche un résultat et `x ← expression` affecte une nouvelle valeur à `x`.

L'affectation n'est pas une égalité mathématique : `somme ← somme + x` signifie que l'on calcule une nouvelle valeur de `somme` à partir de l'ancienne.

:::exemple Calculer une moyenne
```text
Lire(note1, note2, note3)
moyenne ← (note1 + note2 + note3) / 3
Ecrire(moyenne)
```
:::

## 1.2.2. Opérateurs et expressions

Les opérateurs usuels sont `+`, `-`, `*` et `/`. Pour des entiers, `a DIV b` donne le quotient entier et `a MOD b` donne le reste de la division. Le diviseur doit être non nul.

:::exemple Heures, minutes et secondes
Pour convertir `n` secondes en heures, minutes et secondes :
```text
heures ← n DIV 3600
reste ← n MOD 3600
minutes ← reste DIV 60
secondes ← reste MOD 60
```
:::

## 1.2.3. Tracer un algorithme

Un traçage manuel consiste à suivre chaque instruction dans l'ordre et à noter les valeurs des variables après chaque affectation. Il aide à repérer une erreur de calcul, une mauvaise mise à jour ou une condition incorrecte.

Teste au moins un cas ordinaire et les cas limites : zéro, une valeur minimale ou maximale, et les entrées qui changent le résultat d'une condition.

:::attention Ordre des affectations
Avec `a ← b` puis `b ← a`, l'ancienne valeur de `a` est perdue. Pour permuter deux variables, sauvegarde d'abord une valeur dans une variable temporaire.
:::

:::retenir Vérifier un calcul
Vérifie les unités, les types, les parenthèses et l'ordre des instructions. Pour `DIV` et `MOD`, confirme que tu utilises des entiers et un diviseur non nul.
:::
