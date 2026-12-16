## 1.10.1. Mesurer un algorithme

Deux algorithmes peuvent résoudre le même problème et pourtant l'un se terminer en une seconde, l'autre en plusieurs années. Pour les comparer sans dépendre de la machine ni du langage, on compte les **opérations élémentaires** (comparaisons, affectations, calculs) en fonction de la **taille des données** `n`.

On distingue :

- la **complexité en temps** : nombre d'opérations ;
- la **complexité en espace** : mémoire supplémentaire utilisée ;
- le **meilleur cas**, le **pire cas** et le **cas moyen** : pour une recherche séquentielle, le meilleur cas est 1 comparaison (l'élément est en tête), le pire cas `n`.

Par défaut, on étudie le **pire cas** : c'est une garantie.

## 1.10.2. La notation O

La notation `O(f(n))` décrit l'**ordre de grandeur** du nombre d'opérations quand `n` devient grand. On ignore les constantes multiplicatives et les termes de moindre importance.

- `3n + 7` est en `O(n)` ;
- `n² + 100n + 5` est en `O(n²)` ;
- `5` ou `100000` (indépendant de `n`) est en `O(1)`.

Pourquoi ignorer les constantes ? Parce que, pour `n` grand, la forme de la croissance domine tout : un algorithme en `n²` finit toujours par perdre contre un algorithme en `n`, même si ce dernier a une grosse constante.

## 1.10.3. Les classes de complexité usuelles

| Complexité | Nom | Exemple | `n = 1 000` (opérations) |
|---|---|---|---|
| `O(1)` | constante | accès à `T[i]` | 1 |
| `O(log n)` | logarithmique | dichotomie | ≈ 10 |
| `O(n)` | linéaire | recherche séquentielle, somme | 1 000 |
| `O(n log n)` | quasi-linéaire | tri fusion | ≈ 10 000 |
| `O(n²)` | quadratique | tris simples, deux boucles imbriquées | 1 000 000 |
| `O(n³)` | cubique | produit de matrices | 10⁹ |
| `O(2ⁿ)` | exponentielle | Fibonacci naïf, Hanoï | ≈ 10³⁰¹ |

Avec un ordinateur qui exécute un milliard d'opérations par seconde et `n = 50` : un algorithme en `n²` prend 2,5 microsecondes, un algorithme en `2ⁿ` plus de 13 jours.

## 1.10.4. Calculer la complexité d'un algorithme

Règles pratiques :

1. une **instruction simple** compte pour `O(1)` ;
2. des instructions **en séquence** s'additionnent : on garde le terme dominant ;
3. une **boucle** qui s'exécute `k` fois multiplie le coût du corps par `k` ;
4. des **boucles imbriquées** multiplient leurs nombres de passages ;
5. un `SI` coûte le test plus le coût de la branche **la plus chère** (pire cas) ;
6. si la boucle **divise** la taille par 2 à chaque passage, elle s'exécute `log₂ n` fois.

:::exemple Trois boucles, trois complexités
```text
// A : O(n)
POUR i DE 1 À n FAIRE s ← s + T[i] FINPOUR

// B : O(n²) — n × n passages
POUR i DE 1 À n FAIRE
    POUR j DE 1 À n FAIRE c ← c + 1 FINPOUR
FINPOUR

// C : O(n²) — 1 + 2 + ... + n = n(n+1)/2 passages
POUR i DE 1 À n FAIRE
    POUR j DE 1 À i FAIRE c ← c + 1 FINPOUR
FINPOUR

// D : O(log n) — n est divisé par 2 à chaque passage
TANT QUE n > 1 FAIRE n ← n DIV 2 FINTANTQUE
```
La boucle C n'est pas en `n` : sa somme `n(n+1)/2` est en `O(n²)`.
:::

## 1.10.5. Complexité des algorithmes vus

| Algorithme | Pire cas | Meilleur cas | Espace |
|---|---|---|---|
| Recherche séquentielle | `O(n)` | `O(1)` | `O(1)` |
| Dichotomie | `O(log n)` | `O(1)` | `O(1)` |
| Tri sélection | `O(n²)` | `O(n²)` | `O(1)` |
| Tri insertion | `O(n²)` | `O(n)` | `O(1)` |
| Tri à bulles (avec drapeau) | `O(n²)` | `O(n)` | `O(1)` |
| Tri fusion | `O(n log n)` | `O(n log n)` | `O(n)` |
| Tri rapide | `O(n²)` | `O(n log n)` | `O(log n)` |
| Fibonacci récursif naïf | `O(2ⁿ)` | – | `O(n)` |
| Fibonacci itératif | `O(n)` | – | `O(1)` |
| Produit de deux matrices `n × n` | `O(n³)` | – | `O(n²)` |

## 1.10.6. Récurrences simples

Pour un algorithme récursif, on écrit une équation de récurrence sur le coût `T(n)` :

- `T(n) = T(n − 1) + 1` (factorielle) : `n` appels, `O(n)` ;
- `T(n) = T(n / 2) + 1` (dichotomie récursive) : `log₂ n` appels, `O(log n)` ;
- `T(n) = 2 T(n / 2) + n` (tri fusion) : `log₂ n` niveaux de coût `n`, soit `O(n log n)` ;
- `T(n) = 2 T(n − 1) + 1` (Hanoï) : `2ⁿ − 1` déplacements, `O(2ⁿ)` ;
- `T(n) = T(n − 1) + T(n − 2) + 1` (Fibonacci naïf) : exponentiel, de l'ordre de `1,618ⁿ`.

:::attention Le meilleur algorithme dépend du contexte
Sur 10 éléments, un tri par insertion peut battre un tri fusion à cause de ses faibles constantes. La complexité asymptotique guide le choix pour de **grandes** données, pas pour tous les cas. De même, une complexité `O(n)` en espace peut être inacceptable si la mémoire est limitée.
:::

:::retenir Complexité
Compte les opérations en fonction de `n`, garde le terme dominant, étudie le pire cas. Une boucle simple est linéaire, deux boucles imbriquées sont quadratiques, une division par 2 à chaque tour est logarithmique, un double appel récursif sur `n − 1` est exponentiel.
:::
