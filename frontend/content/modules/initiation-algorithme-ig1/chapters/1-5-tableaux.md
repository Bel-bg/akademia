## 1.5.1. Déclarer et parcourir un tableau

Un tableau regroupe plusieurs valeurs de **même type** sous un seul nom ; chaque valeur est repérée par son **indice**. Dans ce module, les tableaux sont indexés de 1 à `n`. La borne utilisée pour les indices doit rester cohérente dans tout l'algorithme.

```text
Constante N_MAX = 100
Variables
    notes : Tableau[1..N_MAX] de Réel
    n : Entier
```

La capacité réservée (`N_MAX`) et le nombre de valeurs effectivement saisies (`n`) sont deux notions différentes : `1 ≤ n ≤ N_MAX`. On parcourt toujours de 1 à `n`, jamais jusqu'à `N_MAX`.

:::exemple Lire les notes
```text
REPETER
    Lire(n)
JUSQU'À n >= 1 ET n <= N_MAX
POUR i DE 1 À n FAIRE
    Lire(notes[i])
FINPOUR
```
:::

## 1.5.2. Calculer des statistiques

Un parcours de tableau peut calculer une somme, une moyenne, un minimum, un maximum et un nombre d'éléments répondant à une condition.

Pour le minimum et le maximum, initialise-les avec la **première valeur**, puis parcours les autres. Une initialisation à zéro serait incorrecte si toutes les notes sont positives (pour le minimum) ou toutes négatives (pour le maximum).

:::exemple Statistiques d'une série
```text
somme ← 0
minimum ← notes[1]
maximum ← notes[1]
nombreAdmis ← 0
POUR i DE 1 À n FAIRE
    somme ← somme + notes[i]
    SI notes[i] < minimum ALORS minimum ← notes[i] FINSI
    SI notes[i] > maximum ALORS maximum ← notes[i] FINSI
    SI notes[i] >= 10 ALORS nombreAdmis ← nombreAdmis + 1 FINSI
FINPOUR
moyenne ← somme / n
```
:::

Pour retrouver **où** se trouve le maximum, mémorise l'indice plutôt que la valeur : `imax ← 1` puis, si `notes[i] > notes[imax]`, `imax ← i`. La valeur se lit ensuite avec `notes[imax]`.

## 1.5.3. Modifier un tableau : copie, inversion, décalages

- **copier** : `POUR i DE 1 À n FAIRE B[i] ← A[i]` (l'affectation `B ← A` ne copie pas toujours les valeurs) ;
- **inverser** : échanger `T[i]` et `T[n + 1 - i]` pour `i` de 1 à `n DIV 2` ;
- **insérer** `x` à la position `p` : décaler vers la droite les éléments de `n` à `p` (en partant de la **fin**), puis `T[p] ← x` et `n ← n + 1` ;
- **supprimer** la position `p` : décaler vers la gauche les éléments de `p + 1` à `n` (en partant du **début**), puis `n ← n - 1`.

:::exemple Insérer à la position p
```text
POUR i DE n À p PAS -1 FAIRE
    T[i + 1] ← T[i]
FINPOUR
T[p] ← x
n ← n + 1
```
Le décalage commence par la fin : en partant du début, chaque case écraserait la suivante avant d'avoir été copiée.
:::

## 1.5.4. Compter, chercher, vérifier

Les motifs suivants reviennent dans presque tous les exercices :

- **compter** les éléments qui vérifient une propriété : un compteur incrémenté dans un `SI` ;
- **vérifier** qu'une propriété est vraie pour **tous** les éléments : supposer `VRAI`, passer à `FAUX` dès qu'un contre-exemple apparaît ;
- **vérifier** qu'**au moins un** élément la vérifie : supposer `FAUX`, passer à `VRAI` dès qu'un exemple apparaît ;
- **détecter les doublons** : comparer chaque élément avec ceux qui le suivent (boucles imbriquées).

:::exemple Le tableau est-il trié par ordre croissant ?
```text
estTrie ← VRAI
POUR i DE 1 À n - 1 FAIRE
    SI T[i] > T[i + 1] ALORS estTrie ← FAUX FINSI
FINPOUR
```
On compare `n - 1` paires voisines. Écrire `POUR i DE 1 À n` ferait lire `T[n + 1]`, hors du tableau.
:::

## 1.5.5. Validation, indices et tableaux parallèles

Avant de remplir un tableau, valide sa taille. Pendant les parcours, assure-toi que chaque indice est dans les bornes. Une erreur de borne peut omettre une valeur ou accéder à un emplacement inexistant (erreur « off-by-one »).

Pour plusieurs tableaux associés, conserve le même indice pour les données qui décrivent le même élément, par exemple `noms[i]` et `notes[i]` pour l'étudiant `i`. Si l'on trie l'un des tableaux, il faut échanger les éléments des deux en même temps, sinon les associations sont brisées.

:::retenir Checklist de parcours
Valide `n`, initialise les statistiques à partir d'une donnée réelle, parcours tous les indices prévus (ni plus, ni moins) et divise par le nombre d'éléments seulement s'il est non nul. Pour les décalages, choisis le bon sens de parcours.
:::
