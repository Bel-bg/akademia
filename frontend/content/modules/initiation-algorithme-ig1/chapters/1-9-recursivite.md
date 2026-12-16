## 1.9.1. Le principe de la récursivité

Une fonction est **récursive** quand elle s'appelle elle-même pour résoudre un problème plus petit. Toute fonction récursive correcte contient :

1. un **cas de base** : une situation si simple qu'on répond directement, sans nouvel appel ;
2. un **appel récursif** sur un problème **strictement plus petit**, qui se rapproche du cas de base.

```text
FONCTION Factorielle(n : Entier) : Entier
    SI n = 0 ALORS
        RETOURNER 1
    SINON
        RETOURNER n * Factorielle(n - 1)
    FINSI
FINFONCTION
```

Sans cas de base, ou si l'appel ne se rapproche pas du cas de base, les appels ne s'arrêtent jamais : la mémoire réservée aux appels (la **pile d'exécution**) déborde.

:::exemple Dérouler Factorielle(4)
Les appels s'empilent jusqu'au cas de base, puis les résultats remontent :
```text
Factorielle(4) = 4 * Factorielle(3)
               = 4 * (3 * Factorielle(2))
               = 4 * (3 * (2 * Factorielle(1)))
               = 4 * (3 * (2 * (1 * Factorielle(0))))
               = 4 * 3 * 2 * 1 * 1 = 24
```
Il y a 5 appels : de `Factorielle(4)` à `Factorielle(0)`.
:::

## 1.9.2. Écrire une fonction récursive : méthode

Pour concevoir une fonction récursive :

1. **définir** le problème pour une taille `n` (ou pour une chaîne, un tableau, des indices) ;
2. **trouver le cas de base** (souvent `n = 0` ou `n = 1`) ;
3. **exprimer** la solution de taille `n` à partir de la solution de taille plus petite ;
4. **vérifier** que chaque appel se rapproche du cas de base (terminaison) ;
5. **tester** sur un petit exemple en dépliant les appels.

Quelques définitions récursives : `somme(n) = n + somme(n − 1)` avec `somme(0) = 0` ; `puissance(x, n) = x × puissance(x, n − 1)` avec `puissance(x, 0) = 1` ; `longueur(liste) = 1 + longueur(reste)`.

## 1.9.3. Exemples essentiels

**PGCD d'Euclide** : `pgcd(a, 0) = a` et `pgcd(a, b) = pgcd(b, a MOD b)`.

```text
FONCTION Pgcd(a : Entier, b : Entier) : Entier
    SI b = 0 ALORS RETOURNER a
    SINON RETOURNER Pgcd(b, a MOD b) FINSI
FINFONCTION
```
Avec `(48, 18)` : `Pgcd(48,18) → Pgcd(18,12) → Pgcd(12,6) → Pgcd(6,0) = 6`.

**Somme des chiffres** : `S(n) = n` si `n < 10`, sinon `(n MOD 10) + S(n DIV 10)`.

**Palindrome** : un mot est un palindrome s'il a au plus une lettre, ou si ses extrémités sont égales et que le mot intérieur est un palindrome.

**Fibonacci** : `F(0) = 0`, `F(1) = 1` et `F(n) = F(n − 1) + F(n − 2)`.

```text
FONCTION Fib(n : Entier) : Entier
    SI n <= 1 ALORS RETOURNER n
    SINON RETOURNER Fib(n - 1) + Fib(n - 2) FINSI
FINFONCTION
```

:::attention La version naïve de Fibonacci est très lente
`Fib(5)` fait 15 appels, `Fib(30)` en fait plus de 2,6 millions : les mêmes sous-problèmes sont recalculés sans cesse. La version itérative (deux variables `a` et `b` mises à jour dans une boucle) fait `n` étapes seulement. Une fonction récursive élégante n'est pas toujours efficace.
:::

## 1.9.4. Récursif ou itératif ?

| Critère | Itératif | Récursif |
|---|---|---|
| Lisibilité pour les structures récursives (arbres, partitions) | moyenne | excellente |
| Mémoire | constante | une pile d'appels de profondeur `n` |
| Vitesse | souvent meilleure | surcoût des appels |
| Risque | boucle infinie | débordement de pile |

Toute fonction récursive peut s'écrire sans récursivité (avec une pile), mais certains problèmes se résolvent bien plus clairement en récursif.

## 1.9.5. Diviser pour régner : tri fusion et tri rapide

**Tri fusion** : on coupe le tableau en deux moitiés, on trie chaque moitié (récursivement), puis on **fusionne** les deux moitiés triées (voir chapitre 1.7).

```text
PROCEDURE TriFusion(T, gauche, droite)
    SI gauche < droite ALORS
        milieu ← (gauche + droite) DIV 2
        TriFusion(T, gauche, milieu)
        TriFusion(T, milieu + 1, droite)
        Fusionner(T, gauche, milieu, droite)
    FINSI
FINPROCEDURE
```

La profondeur est `log₂ n` et chaque niveau coûte `n` opérations : le tri fusion est en `O(n log n)` dans tous les cas. Il nécessite un tableau auxiliaire.

**Tri rapide** : on choisit un **pivot**, on place à gauche les éléments plus petits et à droite les plus grands, puis on trie récursivement chaque côté. Il est en `O(n log n)` en moyenne, mais `O(n²)` si le pivot est systématiquement le plus petit ou le plus grand élément (tableau déjà trié, pivot en première position).

## 1.9.6. Les tours de Hanoï

Déplacer `n` disques d'un piquet `A` vers un piquet `C` en utilisant `B`, sans jamais poser un disque sur un plus petit :

```text
PROCEDURE Hanoi(n, depart, arrivee, aide)
    SI n > 0 ALORS
        Hanoi(n - 1, depart, aide, arrivee)
        Ecrire("Déplacer un disque de ", depart, " vers ", arrivee)
        Hanoi(n - 1, aide, arrivee, depart)
    FINSI
FINPROCEDURE
```

Le nombre de déplacements vérifie `H(n) = 2 × H(n − 1) + 1` avec `H(0) = 0`, soit `H(n) = 2ⁿ − 1` : 7 pour 3 disques, 1 023 pour 10 disques. Ce nombre croît **exponentiellement** : la récursivité est élégante, mais le problème est intrinsèquement coûteux.

:::retenir Récursivité
Cas de base + appel sur un problème strictement plus petit. Vérifie toujours la terminaison, déroule un petit exemple, et méfie-toi des sous-problèmes recalculés (Fibonacci) : dans ce cas, mémorise les résultats ou passe à une boucle.
:::
