## 1.7.1. Chercher un élément : la recherche séquentielle

Chercher une valeur `x` dans un tableau `T` de `n` éléments consiste à examiner les cases une par une. Dès que l'on a trouvé, il est inutile de continuer : on s'arrête **de façon anticipée**.

```text
FONCTION Rechercher(T : Tableau, n : Entier, x : Entier) : Entier
    // retourne l'indice de x, ou 0 s'il est absent
    i ← 1
    TANT QUE i <= n ET T[i] ≠ x FAIRE
        i ← i + 1
    FINTANTQUE
    SI i <= n ALORS
        RETOURNER i
    SINON
        RETOURNER 0
    FINSI
FINFONCTION
```

L'ordre des conditions compte : `i <= n` est testé **avant** `T[i] ≠ x`, sinon on lirait `T[n + 1]`, hors du tableau. Au pire (élément absent ou en dernière position), on fait `n` comparaisons ; en moyenne, environ `n / 2` si l'élément est présent.

:::attention Distinguer « absent » de « premier indice »
Retourner `0` pour « absent » n'est possible que si les indices commencent à 1. En indexant à partir de 0, on retourne plutôt `-1`. Un algorithme doit toujours dire clairement ce que signifie sa valeur de retour.
:::

## 1.7.2. Minimum, maximum et deuxième maximum

On parcourt une fois le tableau en conservant la meilleure valeur rencontrée (ou son indice). Pour le **deuxième plus grand**, deux variables suffisent : `max1` et `max2`.

```text
max1 ← T[1]
max2 ← -∞            // ou T[2] après comparaison
POUR i DE 2 À n FAIRE
    SI T[i] > max1 ALORS
        max2 ← max1
        max1 ← T[i]
    SINON SI T[i] > max2 ALORS
        max2 ← T[i]
    FINSI
FINPOUR
```

Le décalage `max2 ← max1` doit précéder `max1 ← T[i]`, sinon l'ancien maximum est perdu. Sur `[4, 9, 7, 9, 2]`, on obtient `max1 = 9` et `max2 = 9` si les doublons comptent, ou `7` si l'on demande une valeur **distincte** : précise toujours l'énoncé.

## 1.7.3. Recherche dans un tableau trié : la dichotomie

Si le tableau est **trié**, on peut éliminer la moitié des candidats à chaque étape. On compare `x` à l'élément du milieu : s'il est égal, c'est fini ; s'il est plus petit que `x`, on continue à droite ; sinon, à gauche.

```text
FONCTION Dichotomie(T : Tableau, n : Entier, x : Entier) : Entier
    gauche ← 1
    droite ← n
    TANT QUE gauche <= droite FAIRE
        milieu ← (gauche + droite) DIV 2
        SI T[milieu] = x ALORS
            RETOURNER milieu
        SINON SI T[milieu] < x ALORS
            gauche ← milieu + 1
        SINON
            droite ← milieu - 1
        FINSI
    FINTANTQUE
    RETOURNER 0
FINFONCTION
```

:::exemple Trace de la recherche de 25 puis de 10
Tableau trié : `3  8  12  17  21  25  30  42` (indices 1 à 8).

Recherche de **25** :
| `gauche` | `droite` | `milieu` | `T[milieu]` | décision |
|---|---|---|---|---|
| 1 | 8 | 4 | 17 | 17 < 25 : `gauche ← 5` |
| 5 | 8 | 6 | 25 | trouvé à l'indice 6 |

Recherche de **10** (absent) :
| `gauche` | `droite` | `milieu` | `T[milieu]` | décision |
|---|---|---|---|---|
| 1 | 8 | 4 | 17 | 17 > 10 : `droite ← 3` |
| 1 | 3 | 2 | 8 | 8 < 10 : `gauche ← 3` |
| 3 | 3 | 3 | 12 | 12 > 10 : `droite ← 2` |
| 3 | 2 | – | – | `gauche > droite` : absent |
:::

La taille de la zone de recherche est divisée par 2 à chaque passage : pour `n` éléments, on fait au plus `⌊log₂ n⌋ + 1` comparaisons. Avec `n = 1 000 000`, c'est **20 comparaisons au plus**, contre un million pour la recherche séquentielle.

:::attention Les trois pièges de la dichotomie
1. appliquer la dichotomie à un tableau **non trié** ; 2. écrire `gauche ← milieu` au lieu de `milieu + 1` (la boucle peut ne jamais s'arrêter) ; 3. tester `gauche < droite` au lieu de `gauche <= droite` (on oublie le dernier candidat).
:::

## 1.7.4. Quelle recherche choisir ?

| Situation | Choix |
|---|---|
| Tableau non trié, recherche unique | séquentielle |
| Tableau trié, recherches nombreuses | dichotomie |
| Tableau modifié souvent | séquentielle, ou insertion en gardant l'ordre |

Trier un tableau coûte cher : cela ne devient rentable que si l'on cherche de nombreuses fois. C'est l'objet du chapitre suivant.

## 1.7.5. Autres parcours à connaître

- **compter les occurrences** de `x` : parcours complet avec un compteur ;
- **position de la dernière occurrence** : parcours complet en mémorisant l'indice (ou parcours à rebours avec arrêt) ;
- **élément majoritaire** : compter les occurrences de chaque valeur (boucles imbriquées) ;
- **fusion de deux tableaux triés** : deux indices `i` et `j`, on copie à chaque pas le plus petit des deux éléments courants, puis ce qui reste de l'un des deux tableaux.

:::exemple Fusion de deux tableaux triés
```text
i ← 1 ; j ← 1 ; k ← 1
TANT QUE i <= n ET j <= m FAIRE
    SI A[i] <= B[j] ALORS C[k] ← A[i] ; i ← i + 1
    SINON C[k] ← B[j] ; j ← j + 1 FINSI
    k ← k + 1
FINTANTQUE
TANT QUE i <= n FAIRE C[k] ← A[i] ; i ← i + 1 ; k ← k + 1 FINTANTQUE
TANT QUE j <= m FAIRE C[k] ← B[j] ; j ← j + 1 ; k ← k + 1 FINTANTQUE
```
La fusion coûte `n + m` opérations : elle est la brique du **tri fusion** (chapitre 1.9).
:::

:::retenir Chercher efficacement
Arrête-toi dès que tu as trouvé, teste les bornes avant l'accès au tableau, retourne une valeur dont le sens est clair. Sur un tableau trié, la dichotomie divise le travail par deux à chaque étape : `⌊log₂ n⌋ + 1` comparaisons au plus.
:::
