## 1.15.1. Choisir une stratégie

Face à un problème nouveau, on ne devine pas un algorithme : on choisit une **stratégie de conception**. Chacune convient à une famille de problèmes. Ce chapitre présente les cinq principales.

| Stratégie | Idée | Exemple type |
|---|---|---|
| Force brute | essayer toutes les possibilités | trouver deux nombres de somme donnée |
| Glouton | choisir le meilleur coup local | rendu de monnaie |
| Diviser pour régner | couper, résoudre, recombiner | tri fusion, puissance rapide |
| Programmation dynamique | mémoriser les sous-problèmes | Fibonacci, plus longue sous-suite |
| Retour sur trace | explorer et revenir en arrière | permutations, sudoku, `n` reines |

## 1.15.2. Force brute

On énumère **toutes** les solutions possibles et on garde la meilleure. C'est simple et sûr, mais souvent lent. Exemple : chercher deux éléments d'un tableau dont la somme vaut `S`.

```text
POUR i DE 1 À n - 1 FAIRE
    POUR j DE i + 1 À n FAIRE
        SI T[i] + T[j] = S ALORS Ecrire(T[i], " et ", T[j]) FINSI
    FINPOUR
FINPOUR
```
Il y a `n(n−1)/2` paires : `O(n²)`. Sur un tableau **trié**, deux indices qui se rapprochent (un en début, un en fin) résolvent le même problème en `O(n)`. Penser à la structure des données permet souvent d'éviter la force brute.

## 1.15.3. Algorithmes gloutons

Un algorithme **glouton** construit la solution étape par étape en faisant à chaque fois le choix qui semble le meilleur **sur le moment**, sans jamais revenir en arrière.

**Rendu de monnaie** avec des pièces de 500, 200, 100, 50, 25, 10, 5 : on rend toujours la plus grosse pièce possible.

```text
POUR chaque pièce p, de la plus grosse à la plus petite FAIRE
    TANT QUE reste >= p FAIRE
        Ecrire(p)
        reste ← reste - p
    FINTANTQUE
FINPOUR
```
Pour 285 : 200 + 50 + 25 + 10 = 285 (4 pièces).

:::attention Un glouton n'est pas toujours optimal
Avec les pièces `{1, 3, 4}`, pour rendre 6, le glouton choisit 4 + 1 + 1 (3 pièces), alors que 3 + 3 (2 pièces) est meilleur. La stratégie gloutonne est **valide** pour certains systèmes de pièces seulement : il faut le démontrer ou chercher un contre-exemple.
:::

**Sélection d'activités** : pour placer le maximum d'activités sans chevauchement, on trie par heure de **fin** croissante et on garde chaque activité compatible avec la dernière choisie. Trier par durée ou par heure de début ne marche pas toujours.

## 1.15.4. Diviser pour régner

On **divise** le problème en sous-problèmes indépendants plus petits, on les **résout** (souvent récursivement), puis on **combine** les résultats. Exemples : tri fusion, tri rapide, dichotomie.

**Puissance rapide** : `x^n` en `O(log n)` multiplications au lieu de `n`.

```text
FONCTION Puissance(x : Réel, n : Entier) : Réel
    SI n = 0 ALORS RETOURNER 1 FINSI
    y ← Puissance(x, n DIV 2)
    SI n MOD 2 = 0 ALORS RETOURNER y * y
    SINON RETOURNER x * y * y FINSI
FINFONCTION
```
Pour `2^10` : `y = 2^5`, lui-même `2 × (2^2)²`… il y a environ `log₂ 10 ≈ 4` niveaux. Pour `n = 1 000 000`, il suffit d'une vingtaine de niveaux.

## 1.15.5. Programmation dynamique

Quand un problème se décompose en sous-problèmes qui **se répètent** (comme Fibonacci), on calcule chaque sous-problème **une seule fois** et on mémorise sa solution dans un tableau.

```text
// Nombre de façons de monter n marches en faisant des pas de 1 ou 2
f[0] ← 1
f[1] ← 1
POUR i DE 2 À n FAIRE
    f[i] ← f[i - 1] + f[i - 2]
FINPOUR
```
`f[4] = 5` : les chemins de 4 marches sont 1111, 112, 121, 211, 22. Le coût passe de l'exponentiel à `O(n)`.

**Rendu de monnaie optimal** : `m[v]` = nombre minimal de pièces pour la valeur `v`. On a `m[0] = 0` et `m[v] = 1 + min m[v − p]` pour les pièces `p ≤ v`. Pour `{1, 3, 4}` et `v = 6`, on obtient bien 2 (3 + 3). On remplit le tableau de `0` à la valeur cible : coût `O(valeur × nombre de pièces)`.

**Plus grande somme d'un sous-tableau contigu** (algorithme de Kadane) : on garde la meilleure somme **se terminant** à la position `i`.

```text
courant ← T[1]
meilleur ← T[1]
POUR i DE 2 À n FAIRE
    courant ← MAX(T[i], courant + T[i])
    meilleur ← MAX(meilleur, courant)
FINPOUR
```
Sur `[−2, 1, −3, 4, −1, 2, 1, −5, 4]`, le meilleur sous-tableau est `[4, −1, 2, 1]` de somme 6. Une seule passe, `O(n)`, au lieu de `O(n²)` en force brute.

## 1.15.6. Retour sur trace

On construit une solution **pas à pas** ; si un choix mène à une impasse, on **revient en arrière** et on essaie un autre choix. Exemple : générer tous les sous-ensembles d'un ensemble ou résoudre le problème des `n` reines.

```text
PROCEDURE Sous_ensembles(i)
    SI i > n ALORS Afficher(choix)
    SINON
        choix[i] ← VRAI ; Sous_ensembles(i + 1)    // on prend l'élément i
        choix[i] ← FAUX ; Sous_ensembles(i + 1)    // on ne le prend pas
    FINSI
FINPROCEDURE
```
Il y a `2ⁿ` sous-ensembles : le coût est exponentiel, ce qui est inévitable pour ce problème. On **élague** l'exploration dès qu'un choix partiel viole une contrainte.

:::retenir Stratégies
Force brute pour les petites tailles, glouton quand le meilleur choix local est prouvé optimal, diviser pour régner pour couper en parties indépendantes, programmation dynamique pour les sous-problèmes répétés, retour sur trace pour les problèmes de recherche avec contraintes.
:::
