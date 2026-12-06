## 1.5.1. Déclarer et parcourir un tableau

Un tableau regroupe plusieurs valeurs de même type sous un seul nom. Dans ce module, les tableaux d'exemple sont indexés de 1 à `n` ; la borne utilisée pour les indices doit rester cohérente dans tout l'algorithme.

Pour un tableau de notes de capacité `N_MAX`, la taille effective `n` doit vérifier `1 ≤ n ≤ N_MAX`. La capacité réservée et le nombre de valeurs saisies sont deux notions différentes.

:::exemple Lire les notes
```text
POUR i DE 1 À n FAIRE
    Lire(notes[i])
FINPOUR
```
:::

## 1.5.2. Calculer des statistiques

Un parcours de tableau peut calculer une somme, une moyenne, un minimum, un maximum et un nombre d'éléments répondant à une condition.

Pour le minimum et le maximum, initialise-les avec la première valeur saisie, puis parcours les autres. Une initialisation à zéro serait incorrecte si toutes les notes sont positives ou toutes négatives selon la statistique calculée.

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

## 1.5.3. Validation et indices

Avant de remplir un tableau, valide sa taille. Pendant les parcours, assure-toi que chaque indice est dans les bornes. Une erreur de borne peut omettre une valeur ou accéder à un emplacement inexistant.

Pour plusieurs tableaux associés, conserve le même indice pour les données qui décrivent le même élément, par exemple `noms[i]` et `notes[i]` pour l'étudiant `i`.

:::retenir Checklist de parcours
Valide `n`, initialise les statistiques à partir d'une donnée réelle, parcours tous les indices prévus et divise par le nombre d'éléments seulement s'il est non nul.
:::
