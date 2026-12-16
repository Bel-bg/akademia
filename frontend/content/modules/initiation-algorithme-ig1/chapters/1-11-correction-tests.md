## 1.11.1. Un algorithme juste : de quoi parle-t-on ?

Un algorithme est **correct** s'il produit, pour toutes les données qui respectent ses hypothèses, un résultat conforme à sa spécification, et s'il **s'arrête**. Tester montre la présence d'erreurs, jamais leur absence : pour être sûr, on **raisonne**.

Une **spécification** précise trois choses :

- la **précondition** : ce qui est supposé vrai au départ (par exemple « `n ≥ 1` », « `T` est trié ») ;
- la **postcondition** : ce qui sera vrai à la fin (par exemple « `max` est le plus grand élément de `T[1..n]` ») ;
- l'**effet** : ce que l'algorithme modifie (le tableau est-il changé ? une copie est-elle produite ?).

## 1.11.2. L'invariant de boucle

Un **invariant** est une propriété vraie **avant** la boucle, **conservée** à chaque passage et qui, à la sortie de la boucle, donne le résultat voulu. C'est l'outil principal pour prouver une boucle.

:::exemple Prouver le calcul du maximum
```text
max ← T[1]
POUR i DE 2 À n FAIRE
    SI T[i] > max ALORS max ← T[i] FINSI
FINPOUR
```
**Invariant** : avant le passage `i`, `max` est le plus grand élément de `T[1..i-1]`.

1. *Initialisation* : avant le premier passage (`i = 2`), `max = T[1]`, plus grand élément de `T[1..1]`. Vrai.
2. *Conservation* : si `max` est le plus grand de `T[1..i-1]`, alors après le passage, `max` est le plus grand de `T[1..i]` : soit `T[i]` est plus grand et devient `max`, soit `max` reste le plus grand.
3. *Terminaison* : à la sortie, `i = n + 1`, donc `max` est le plus grand de `T[1..n]`.
:::

Autres invariants utiles : pour une somme, « `s` = somme de `T[1..i-1]` » ; pour le tri par insertion, « `T[1..i-1]` est trié » ; pour la dichotomie, « si `x` est présent, il est dans `T[gauche..droite]` » ; pour le tri par sélection, « `T[1..i-1]` contient les `i-1` plus petits éléments, triés ».

## 1.11.3. Prouver la terminaison

On exhibe un **variant** : une quantité entière positive qui diminue strictement à chaque passage. Alors la boucle ne peut pas continuer indéfiniment.

- boucle `POUR` : le nombre de passages restants ;
- somme des chiffres : `n` décroît car `n DIV 10 < n` pour `n > 0` ;
- dichotomie : `droite − gauche` diminue strictement à chaque passage ;
- PGCD d'Euclide : `b` est remplacé par `a MOD b`, strictement plus petit que `b`.

:::attention Une boucle sans variant évident est suspecte
`TANT QUE x ≠ 1 FAIRE` avec `x ← x DIV 2` s'arrête pour `x ≥ 1`, mais boucle sans fin si `x = 0` ou si `x` est négatif : la précondition `x ≥ 1` est indispensable.
:::

## 1.11.4. Construire de bons jeux d'essai

Un jeu d'essai est un ensemble de données choisies pour **révéler** des erreurs. Prévois toujours :

- un **cas ordinaire** (le cas du sujet) ;
- les **cas limites** : valeur minimale, maximale, zéro, un seul élément, tableau vide si permis, tableau déjà trié ou trié à l'envers, tous les éléments égaux ;
- les **cas particuliers** de l'énoncé : bornes inclusives ou exclusives, doublons ;
- les **cas invalides** si l'algorithme doit les refuser.

| Algorithme | Tests indispensables |
|---|---|
| Maximum d'un tableau | maximum en première, en dernière position ; tous égaux ; `n = 1` |
| Moyenne | `n = 0` (division !) ; valeurs négatives |
| Année bissextile | 1900, 2000, 2023, 2024 |
| Dichotomie | élément en première position, en dernière, absent, plus petit/plus grand que tous |
| Somme des chiffres | `0`, `9`, `10`, nombre à plusieurs chiffres |

## 1.11.5. Déboguer méthodiquement

Quand le résultat est faux :

1. **reproduis** l'erreur avec une petite donnée ;
2. **trace** l'algorithme à la main, en notant les variables à chaque passage ;
3. **compare** chaque valeur à ce que tu attendais ; la première divergence localise l'erreur ;
4. **corrige** une cause à la fois, puis **reteste** tous les cas.

Les erreurs les plus courantes : borne décalée d'un cran (« off-by-one »), variable non initialisée, mauvais ordre des instructions, condition inversée, oubli de la mise à jour dans une boucle `TANT QUE`, division par zéro, accès hors du tableau.

## 1.11.6. Programmer défensivement

- **vérifier les préconditions** au début (taille valide, diviseur non nul) ;
- utiliser des **assertions** : `ASSERTION n >= 0` signale immédiatement une violation ;
- choisir des **noms clairs** et commenter l'intention, pas la mécanique ;
- écrire des **sous-programmes courts**, testables seuls ;
- relire en cherchant les 3 questions : « Que se passe-t-il si c'est vide ? Si c'est un seul élément ? Si tout est égal ? »

:::retenir Prouver, tester, déboguer
Précondition, postcondition, invariant, variant. Un jeu d'essai sérieux couvre le cas ordinaire, les limites et les cas invalides. Pour déboguer, trace à la main et cherche la première valeur qui s'écarte de l'attendu.
:::
