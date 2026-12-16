## 1.6.1. Décomposer un problème

Une fonction ou une procédure isole une tâche réutilisable. La décomposition rend l'algorithme plus facile à comprendre, tester et corriger : on résout un gros problème en le découpant en petits problèmes indépendants (**approche descendante**).

Une fonction reçoit éventuellement des paramètres et **retourne une valeur** ; on l'utilise dans une expression. Une procédure **effectue une action** (affichage, modification de données) ; elle n'est pas appelée pour obtenir une valeur.

:::exemple Fonction cube
```text
FONCTION Cube(x : Réel) : Réel
    RETOURNER x * x * x
FINFONCTION
```
Appel : `v ← Cube(3)` donne `v = 27`.
:::

## 1.6.2. Paramètres et valeurs retournées

Les **paramètres formels** décrivent les données dont le sous-programme a besoin. L'appel fournit des **arguments** (paramètres effectifs) en même nombre, dans le même ordre et avec les types attendus. La valeur retournée peut être utilisée dans une expression ou affectée à une variable.

Deux modes de passage existent :

- **par valeur** : le sous-programme reçoit une copie ; modifier le paramètre ne change pas la variable de l'appelant ;
- **par référence** (ou en sortie, noté `VAR`) : le sous-programme travaille sur la variable elle-même ; il peut donc la modifier.

:::exemple Procédure d'échange (passage par référence)
```text
PROCEDURE Echanger(VAR a : Entier, VAR b : Entier)
    Variables temp : Entier
    temp ← a
    a ← b
    b ← temp
FINPROCEDURE
```
Avec un passage par valeur, `Echanger(x, y)` n'aurait aucun effet visible : seules des copies seraient permutées.
:::

## 1.6.3. Portée et effets de bord

Une variable déclarée dans un sous-programme est **locale** : elle n'existe que pendant son exécution et ne gêne pas les variables du même nom ailleurs. Une variable **globale** est visible partout, mais l'utiliser dans un sous-programme crée des dépendances cachées : il devient difficile de le tester seul.

Une bonne fonction est **pure** : son résultat dépend uniquement de ses paramètres et elle ne modifie rien d'extérieur. Évite les `Lire` et `Ecrire` dans une fonction de calcul : sépare le calcul (fonction) de l'interface (procédure ou algorithme principal).

:::attention Une fonction doit rendre sa valeur
Calculer une valeur dans une variable locale ne la retourne pas automatiquement. Utilise explicitement `RETOURNER` et vérifie que le type retourné correspond à la déclaration, et que **tous les chemins** d'exécution retournent une valeur.
:::

## 1.6.4. Spécification : préconditions et postconditions

Documente chaque sous-programme avec ce qu'il **exige** (précondition) et ce qu'il **garantit** (postcondition).

```text
FONCTION Factorielle(n : Entier) : Entier
    // Précondition : n >= 0
    // Postcondition : retourne n!
    f ← 1
    POUR i DE 2 À n FAIRE
        f ← f * i
    FINPOUR
    RETOURNER f
FINFONCTION
```

La factorielle vérifie `0! = 1` et, pour `n ≥ 1`, `n! = n × (n-1)!`. Pour calculer le nombre de choix de `k` éléments parmi `n`, on réutilise la fonction : `n! / (k! × (n-k)!)`, après avoir vérifié `0 ≤ k ≤ n`.

## 1.6.5. Fonctions utiles à écrire

- `EstPair(n)`, `EstPremier(n)`, `Maximum(a, b)` : retournent un booléen ou une valeur ;
- `Moyenne(T, n)`, `IndiceDuMax(T, n)`, `Compter(T, n, x)` : parcourent un tableau ;
- `AfficherTableau(T, n)`, `Saisir(T, n)` : procédures d'entrée-sortie ;
- `Echanger(a, b)` : procédure à paramètres par référence.

Une fonction booléenne bien écrite retourne directement la condition : `RETOURNER n MOD 2 = 0` plutôt qu'un `SI … RETOURNER VRAI SINON RETOURNER FAUX`.

:::exemple Décomposition d'un programme de notes
```text
Algorithme Notes
Début
    Saisir(notes, n)          // procédure
    m ← Moyenne(notes, n)     // fonction
    Ecrire("Moyenne : ", m)
    Ecrire("Admis : ", Compter(notes, n, 10))
Fin
```
Chaque ligne du programme principal se lit comme une phrase : c'est le but de la décomposition.
:::

Teste séparément chaque sous-programme avec des cas simples et des cas limites : `Cube(0)`, `Factorielle(0)`, `Maximum(a, a)` et des paramètres invalides.

:::retenir Sous-programme réutilisable
Donne à la fonction ou à la procédure un nom précis, déclare ses paramètres et types, limite-la à une tâche claire, documente pré/postconditions et teste-la indépendamment. Fonction pour calculer, procédure pour agir.
:::
