## 1.8.1. Pourquoi trier ?

Trier, c'est ranger les éléments d'un tableau dans l'ordre croissant (ou décroissant). Un tableau trié permet la dichotomie, un calcul immédiat du minimum, du maximum et de la médiane, la détection facile des doublons et un affichage lisible. Les tris de ce chapitre sont **quadratiques** : ils conviennent aux petits tableaux et servent à comprendre les mécanismes. Les tris rapides sont présentés au chapitre suivant.

Nous trions le tableau `T = [5, 2, 9, 1, 6]` dans l'ordre croissant dans tous les exemples.

## 1.8.2. Tri par sélection

À chaque étape `i`, on cherche le **plus petit** élément parmi les positions `i` à `n`, puis on l'échange avec `T[i]`. Après l'étape `i`, les `i` premières cases sont définitivement à leur place.

```text
POUR i DE 1 À n - 1 FAIRE
    imin ← i
    POUR j DE i + 1 À n FAIRE
        SI T[j] < T[imin] ALORS imin ← j FINSI
    FINPOUR
    SI imin ≠ i ALORS Echanger(T[i], T[imin]) FINSI
FINPOUR
```

| Étape `i` | minimum trouvé | tableau après l'étape |
|---|---|---|
| 1 | `1` (position 4) | `1 2 9 5 6` |
| 2 | `2` (position 2) | `1 2 9 5 6` |
| 3 | `5` (position 4) | `1 2 5 9 6` |
| 4 | `6` (position 5) | `1 2 5 6 9` |

Le nombre de comparaisons est **toujours** `n(n − 1)/2` (10 pour `n = 5`), quel que soit l'ordre initial. Il y a au plus `n − 1` échanges, ce qui est utile quand écrire dans le tableau coûte cher.

## 1.8.3. Tri par insertion

On maintient un préfixe trié. À chaque étape `i`, on prend `T[i]` et on le **décale** vers la gauche jusqu'à sa place, comme on range des cartes dans sa main.

```text
POUR i DE 2 À n FAIRE
    x ← T[i]
    j ← i - 1
    TANT QUE j >= 1 ET T[j] > x FAIRE
        T[j + 1] ← T[j]
        j ← j - 1
    FINTANTQUE
    T[j + 1] ← x
FINPOUR
```

| Étape `i` | élément inséré | tableau après l'étape |
|---|---|---|
| 2 | `2` | `2 5 9 1 6` |
| 3 | `9` | `2 5 9 1 6` |
| 4 | `1` | `1 2 5 9 6` |
| 5 | `6` | `1 2 5 6 9` |

Sur un tableau **déjà trié**, la boucle interne ne s'exécute jamais : il ne reste que `n − 1` comparaisons (coût linéaire). Sur un tableau trié à l'envers, c'est le pire cas : environ `n(n − 1)/2` comparaisons. Le tri par insertion est **stable** (deux éléments égaux gardent leur ordre relatif) et excellent sur les tableaux presque triés.

## 1.8.4. Tri à bulles

On parcourt le tableau en comparant les **voisins** et en les échangeant s'ils sont mal ordonnés. À la fin de chaque passage, le plus grand élément restant est arrivé à sa place, comme une bulle qui remonte.

```text
REPETER
    echange ← FAUX
    POUR i DE 1 À n - 1 FAIRE
        SI T[i] > T[i + 1] ALORS
            Echanger(T[i], T[i + 1])
            echange ← VRAI
        FINSI
    FINPOUR
    n ← n - 1
JUSQU'À echange = FAUX
```

Le **drapeau** `echange` arrête le tri dès qu'un passage ne modifie plus rien. Sur `[5, 2, 9, 1, 6]` :

| Passage | tableau après le passage | échanges |
|---|---|---|
| 1 | `2 5 1 6 9` | 3 |
| 2 | `2 1 5 6 9` | 1 |
| 3 | `1 2 5 6 9` | 1 |
| 4 | `1 2 5 6 9` | 0 : arrêt |

Le nombre d'échanges du tri à bulles est égal au nombre d'**inversions** du tableau (paires `i < j` avec `T[i] > T[j]`). Ici, il y en a 5.

## 1.8.5. Comparer les trois tris

| Tri | Comparaisons (pire cas) | Échanges / décalages | Remarque |
|---|---|---|---|
| Sélection | `n(n−1)/2`, toujours | au plus `n − 1` | peu d'écritures, non stable |
| Insertion | `n(n−1)/2` | jusqu'à `n(n−1)/2` | linéaire si déjà trié, stable |
| Bulles | `n(n−1)/2` | jusqu'à `n(n−1)/2` | simple, avec drapeau : linéaire si déjà trié |

Tous trois sont en `O(n²)` dans le pire cas : doubler la taille multiplie le temps par 4. Pour `n = 10 000`, on atteint environ 50 millions de comparaisons.

## 1.8.6. Trier selon un critère et trier plusieurs tableaux

Pour trier des étudiants par note décroissante, change simplement la comparaison (`T[j] > T[imax]`). Si les données sont dans des **tableaux parallèles** (`noms` et `notes`), chaque échange doit permuter les éléments des deux tableaux. Avec un tableau d'enregistrements (chapitre 1.13), l'échange déplace un enregistrement entier.

Pour un tri en cas d'égalité, on compare d'abord le critère principal, puis le critère secondaire : « note décroissante, puis nom croissant ».

:::attention Pièges classiques
Échanger sans variable temporaire (les deux cases deviennent égales) ; parcourir `n` au lieu de `n - 1` dans le tri à bulles (accès hors tableau) ; oublier de décaler en partant de la droite dans le tri par insertion ; trier une copie alors que l'énoncé demande de conserver l'original.
:::

:::retenir Choisir un tri simple
Sélection : peu d'échanges. Insertion : tableau presque trié, stable, très utilisé. Bulles : à connaître pour les épreuves, avec drapeau d'arrêt. Tous trois sont quadratiques : pour de grands tableaux, il faut un tri en `n log n`.
:::
