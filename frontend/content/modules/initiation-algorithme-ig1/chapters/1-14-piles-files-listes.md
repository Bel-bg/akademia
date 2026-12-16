## 1.14.1. Pourquoi des structures de données ?

Un tableau est pratique, mais il n'est pas adapté à tous les besoins. Selon l'ordre dans lequel on ajoute et retire les données, on utilise des **structures** différentes. Une structure de données se définit par ses **opérations** (le « quoi »), indépendamment de la manière dont on la réalise (le « comment »). On parle de **type abstrait**.

## 1.14.2. La pile (LIFO)

Une **pile** fonctionne comme une pile d'assiettes : le **dernier** élément ajouté est le **premier** retiré (*Last In, First Out*).

| Opération | Rôle |
|---|---|
| `Empiler(P, x)` | ajoute `x` au sommet |
| `Depiler(P)` | retire et retourne le sommet |
| `Sommet(P)` | lit le sommet sans le retirer |
| `EstVide(P)` | vrai si la pile est vide |

Réalisation avec un tableau `T` et un entier `sommet` (nombre d'éléments) :

```text
PROCEDURE Empiler(VAR T, VAR sommet, x)
    SI sommet = N_MAX ALORS Ecrire("Pile pleine")
    SINON
        sommet ← sommet + 1
        T[sommet] ← x
    FINSI
FINPROCEDURE

FONCTION Depiler(VAR T, VAR sommet) : Entier
    // précondition : sommet >= 1
    x ← T[sommet]
    sommet ← sommet - 1
    RETOURNER x
FINFONCTION
```

Toutes les opérations coûtent `O(1)`. Dépiler une pile **vide** est une erreur à toujours prévenir (`EstVide`).

:::exemple Parenthèses bien formées
Pour vérifier que `(a + [b * c])` est bien parenthésée : lire les caractères ; empiler chaque ouvrant `(` ou `[` ; pour chaque fermant, dépiler et vérifier qu'il correspond. À la fin, la pile doit être **vide**.

- `([)]` : au `)`, le sommet est `[` ≠ `(` → incorrect ;
- `(()` : à la fin, il reste un `(` dans la pile → incorrect ;
- `)(` : le premier fermant trouve une pile vide → incorrect.
:::

Autres usages : bouton « annuler » d'un éditeur, historique de navigation, évaluation d'une expression en notation postfixée, gestion des appels de fonctions (la pile d'exécution du chapitre 1.9).

:::exemple Évaluation postfixée
`3 4 + 2 *` s'évalue ainsi : empiler 3, empiler 4 ; à `+`, dépiler 4 et 3, empiler 7 ; empiler 2 ; à `*`, dépiler 2 et 7, empiler 14. Résultat : 14. L'opérande de droite est dépilée **en premier**.
:::

## 1.14.3. La file (FIFO)

Une **file** fonctionne comme une file d'attente : le **premier** élément arrivé est le **premier** servi (*First In, First Out*).

| Opération | Rôle |
|---|---|
| `Enfiler(F, x)` | ajoute `x` en queue |
| `Defiler(F)` | retire et retourne l'élément de tête |
| `Tete(F)` | lit la tête sans la retirer |
| `EstVide(F)` | vrai si la file est vide |

Avec un tableau, une réalisation naïve qui avance indéfiniment le début gaspille la place libérée. On utilise une **file circulaire** : les indices reviennent à 1 après `N_MAX` grâce à `MOD`.

```text
// queue ← (queue MOD N_MAX) + 1
// tete   ← (tete  MOD N_MAX) + 1
```

Usages : files d'impression, gestion des requêtes d'un serveur, parcours en largeur, simulation d'une file d'attente de clients.

## 1.14.4. La liste chaînée

Dans une **liste chaînée**, chaque élément (une **cellule**) contient une valeur et un **pointeur** vers la cellule suivante. Le dernier pointeur vaut `NIL` (rien).

```text
Type Cellule = Enregistrement
    valeur : Entier
    suivant : ^Cellule
FinEnregistrement
```

On garde un pointeur `debut` vers la première cellule. On **parcourt** la liste en suivant les pointeurs :

```text
p ← debut
TANT QUE p ≠ NIL FAIRE
    Ecrire(p^.valeur)
    p ← p^.suivant
FINTANTQUE
```

**Insertion en tête** : créer une cellule `c`, puis `c^.suivant ← debut` et `debut ← c`. Cela coûte `O(1)` et ne déplace aucun élément, alors qu'insérer au début d'un tableau coûte `O(n)`. En revanche, accéder à la `k`-ième cellule coûte `O(k)` (on ne peut pas sauter directement), alors qu'un tableau y accède en `O(1)`.

## 1.14.5. Comparer tableau et liste chaînée

| Opération | Tableau | Liste chaînée |
|---|---|---|
| Accès à l'élément `i` | `O(1)` | `O(i)` |
| Insertion en tête | `O(n)` | `O(1)` |
| Insertion en fin | `O(1)` si la place existe | `O(n)` sans pointeur de fin |
| Suppression au milieu (position connue) | `O(n)` (décalage) | `O(1)` après avoir atteint le prédécesseur |
| Mémoire | taille fixée à l'avance | une cellule par élément (+ un pointeur) |

:::attention Erreurs fréquentes
Dépiler une pile vide, enfiler dans une file pleine, perdre le début de la liste (`debut ← debut^.suivant` sans conserver l'ancien début pour libérer), déréférencer `NIL`, oublier de mettre à jour le pointeur `suivant` lors d'une insertion (l'ordre des deux affectations est essentiel).
:::

:::retenir Structures linéaires
Pile : dernier entré, premier sorti. File : premier entré, premier sorti. Liste chaînée : insertion rapide, accès séquentiel. Le choix dépend des opérations les plus fréquentes.
:::
