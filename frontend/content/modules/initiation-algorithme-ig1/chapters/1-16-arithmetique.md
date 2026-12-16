## 1.16.1. PGCD et PPCM

Le **PGCD** de deux entiers est leur plus grand diviseur commun. L'algorithme d'**Euclide** repose sur `PGCD(a, b) = PGCD(b, a MOD b)` et `PGCD(a, 0) = a`.

```text
TANT QUE b ≠ 0 FAIRE
    r ← a MOD b
    a ← b
    b ← r
FINTANTQUE
// PGCD = a
```

:::exemple PGCD(252, 105)
| `a` | `b` | `a MOD b` |
|---|---|---|
| 252 | 105 | 42 |
| 105 | 42 | 21 |
| 42 | 21 | 0 |
| 21 | 0 | fin |

`PGCD(252, 105) = 21`. Le nombre d'étapes est logarithmique : Euclide est bien plus rapide que de tester tous les diviseurs.
:::

Le **PPCM** se déduit du PGCD : `PPCM(a, b) = (a × b) DIV PGCD(a, b)`. Pour 252 et 105, `PPCM = 26 460 / 21 = 1 260`. Pour limiter les débordements, calcule `(a DIV PGCD) × b`.

## 1.16.2. Nombres premiers

Un entier `n ≥ 2` est **premier** s'il n'a pas d'autre diviseur que 1 et lui-même. Il suffit de tester les diviseurs `d` tels que `d × d ≤ n` : si `n` a un diviseur supérieur à `√n`, il en a aussi un inférieur à `√n`.

```text
FONCTION EstPremier(n : Entier) : Booléen
    SI n < 2 ALORS RETOURNER FAUX FINSI
    d ← 2
    TANT QUE d * d <= n FAIRE
        SI n MOD d = 0 ALORS RETOURNER FAUX FINSI
        d ← d + 1
    FINTANTQUE
    RETOURNER VRAI
FINFONCTION
```

Pour `n = 97`, on teste `d = 2` à `9` (car `10 × 10 > 97`) : 8 tests au lieu de 95. La complexité est `O(√n)`. Cas limites : `0`, `1` et les nombres négatifs ne sont pas premiers ; `2` est le seul premier pair.

## 1.16.3. Le crible d'Ératosthène

Pour obtenir **tous** les nombres premiers jusqu'à `N`, on part d'un tableau de booléens `premier[2..N]` tous à `VRAI`. Pour chaque `p` encore à `VRAI` avec `p × p ≤ N`, on barre ses multiples à partir de `p × p`.

```text
POUR i DE 2 À N FAIRE premier[i] ← VRAI FINPOUR
p ← 2
TANT QUE p * p <= N FAIRE
    SI premier[p] ALORS
        POUR m DE p * p À N PAS p FAIRE premier[m] ← FAUX FINPOUR
    FINSI
    p ← p + 1
FINTANTQUE
```

Pour `N = 30`, les premiers sont `2, 3, 5, 7, 11, 13, 17, 19, 23, 29` : il y en a 10. La complexité est de l'ordre de `O(N log log N)`, quasi linéaire.

## 1.16.4. Décomposition en facteurs premiers

On divise `n` par `2`, puis par `3`, etc., tant que le diviseur divise `n`. On s'arrête quand `d × d > n` : ce qui reste (s'il est supérieur à 1) est lui-même premier.

```text
d ← 2
TANT QUE d * d <= n FAIRE
    TANT QUE n MOD d = 0 FAIRE
        Ecrire(d)
        n ← n DIV d
    FINTANTQUE
    d ← d + 1
FINTANTQUE
SI n > 1 ALORS Ecrire(n) FINSI
```

`360 = 2 × 2 × 2 × 3 × 3 × 5`, soit `2³ × 3² × 5`. Pour `n = 91`, on trouve `7 × 13`.

## 1.16.5. Changement de base

**Décimal → binaire** : on divise par 2 successivement et on lit les restes **en sens inverse**.

| `n` | quotient | reste |
|---|---|---|
| 45 | 22 | 1 |
| 22 | 11 | 0 |
| 11 | 5 | 1 |
| 5 | 2 | 1 |
| 2 | 1 | 0 |
| 1 | 0 | 1 |

On lit de bas en haut : `45 = 101101₂`.

**Binaire → décimal** par la méthode de Horner : on part de 0 et, pour chaque bit `b` de gauche à droite, `v ← v * 2 + b`. Pour `101101` : `1, 2, 5, 11, 22, 45`. La même méthode fonctionne pour toute base `B` (`v ← v * B + chiffre`) : pour l'hexadécimal, `2F₁₆ = 2 × 16 + 15 = 47`.

L'algorithme de conversion vers une base `B` est identique avec `B` à la place de 2 ; au-delà de 9, les chiffres sont `A` (10), `B` (11)… `F` (15).

## 1.16.6. Nombres remarquables

- **nombre parfait** : égal à la somme de ses diviseurs propres (`6 = 1 + 2 + 3`, `28 = 1 + 2 + 4 + 7 + 14`) ;
- **nombre d'Armstrong** à 3 chiffres : égal à la somme des cubes de ses chiffres (`153 = 1³ + 5³ + 3³`) ;
- **palindrome numérique** : égal à son inverse (`12321`) ;
- **suite de Syracuse** : `u ← u DIV 2` si `u` est pair, `u ← 3u + 1` sinon ; on conjecture qu'on atteint toujours 1. Depuis 6 : `6, 3, 10, 5, 16, 8, 4, 2, 1` (8 étapes) ;
- **triplets pythagoriciens** : `a² + b² = c²` (`3, 4, 5`).

## 1.16.7. Approximations numériques

**Racine carrée par la méthode de Newton** : pour approcher `√a`, on répète `x ← (x + a / x) / 2` jusqu'à ce que deux valeurs successives soient proches.

Pour `a = 2` et `x = 1` : `1,5`, puis `1,41667`, puis `1,41422`, puis `1,41421` : la précision double presque à chaque étape.

**Racine par dichotomie** : on encadre `√a` entre `bas = 0` et `haut = a` (si `a ≥ 1`), puis on remplace la borne qui ne convient plus par le milieu, jusqu'à obtenir la précision voulue. Elle est plus lente que Newton mais plus simple à justifier.

:::attention Précision et débordement
Compare deux réels avec une **tolérance** (`|a − b| < 0,000001`) et jamais avec `=`. Pour de grands entiers, `a × b` peut dépasser la capacité d'un entier : divise d'abord (`(a DIV pgcd) × b`) ou utilise des types plus larges.
:::

:::retenir Arithmétique algorithmique
Euclide pour le PGCD, essais jusqu'à `√n` pour la primalité, crible pour tous les premiers, divisions successives pour changer de base, Horner pour évaluer. Un bon algorithme arithmétique exploite une propriété mathématique pour éviter l'énumération exhaustive.
:::
