## 1.2.1. Lire, calculer et afficher

Dans le pseudo-code du module, `Lire(x)` récupère une donnée, `Ecrire(x)` affiche un résultat et `x ← expression` affecte une nouvelle valeur à `x`. Ces trois instructions suffisent à écrire un premier algorithme : **entrée → traitement → sortie**.

L'affectation n'est pas une égalité mathématique : `somme ← somme + x` signifie que l'on calcule une nouvelle valeur de `somme` à partir de l'ancienne. À gauche de la flèche se trouve toujours **une variable** ; à droite, **une expression** évaluée d'abord.

:::exemple Calculer une moyenne
```text
Lire(note1, note2, note3)
moyenne ← (note1 + note2 + note3) / 3
Ecrire(moyenne)
```
:::

Quand l'algorithme interagit avec un utilisateur, affiche un message avant de lire : `Ecrire("Entre ton âge : ")` puis `Lire(age)`. Un affichage peut mélanger texte et valeurs : `Ecrire("Moyenne = ", moyenne)`.

## 1.2.2. Opérateurs et expressions

Les opérateurs arithmétiques sont `+`, `-`, `*` et `/`. Pour des entiers, `a DIV b` donne le quotient entier et `a MOD b` donne le reste de la division. Le diviseur doit être non nul.

Une expression est évaluée selon des **priorités** : d'abord les parenthèses, puis `*`, `/`, `DIV`, `MOD`, enfin `+` et `-`. À priorité égale, on évalue de gauche à droite. Ajoute des parenthèses dès qu'un doute existe : `(a + b) / 2` n'est pas `a + b / 2`.

| Expression | Valeur |
|---|---|
| `17 DIV 5` | `3` |
| `17 MOD 5` | `2` |
| `2 + 3 * 4` | `14` |
| `(2 + 3) * 4` | `20` |
| `7 / 2` | `3,5` |
| `7 DIV 2` | `3` |

`DIV` et `MOD` servent partout :

- parité : `n MOD 2 = 0` signifie « n est pair » ;
- multiple : `n MOD 5 = 0` signifie « n est multiple de 5 » ;
- dernier chiffre : `n MOD 10` ; nombre sans son dernier chiffre : `n DIV 10` ;
- conversion d'unités, tour d'horloge (`(h + 5) MOD 24`).

:::exemple Heures, minutes et secondes
Pour convertir `n` secondes en heures, minutes et secondes :
```text
heures ← n DIV 3600
reste ← n MOD 3600
minutes ← reste DIV 60
secondes ← reste MOD 60
```
Avec `n = 3725` : `heures = 1`, `reste = 125`, `minutes = 2`, `secondes = 5`.
:::

## 1.2.3. Tracer un algorithme

Un traçage manuel consiste à suivre chaque instruction dans l'ordre et à noter les valeurs des variables après chaque affectation. Il aide à repérer une erreur de calcul, une mauvaise mise à jour ou une condition incorrecte. Présente-le dans un tableau : une colonne par variable, une ligne par instruction.

:::exemple Trace d'une suite d'affectations
```text
a ← 5
b ← a * 2
a ← a + b
b ← a - b
```
| Instruction | `a` | `b` |
|---|---|---|
| `a ← 5` | 5 | ? |
| `b ← a * 2` | 5 | 10 |
| `a ← a + b` | 15 | 10 |
| `b ← a - b` | 15 | 5 |
:::

Teste au moins un cas ordinaire et les cas limites : zéro, une valeur minimale ou maximale, et les entrées qui changent le résultat d'une condition.

## 1.2.4. Permuter deux valeurs et autres schémas

Avec `a ← b` puis `b ← a`, l'ancienne valeur de `a` est perdue : les deux variables contiennent `b`. Pour permuter, sauvegarde d'abord une valeur dans une variable temporaire.

```text
temp ← a
a ← b
b ← temp
```

Il existe une permutation sans variable supplémentaire pour deux entiers : `a ← a + b ; b ← a - b ; a ← a - b`. Elle est élégante mais moins lisible et peut dépasser la capacité d'un entier : préfère la variable temporaire.

:::attention Ordre des affectations
Chaque affectation écrase l'ancienne valeur. Écris les instructions dans l'ordre où les valeurs sont encore disponibles et vérifie par un traçage.
:::

## 1.2.5. Erreurs fréquentes

- lire une variable avant de l'avoir initialisée ;
- écrire `x + 1 ← x` (la cible de l'affectation est une variable) ;
- confondre `=` (comparaison) et `←` (affectation) ;
- oublier les parenthèses : `somme / 3` n'est pas `(a + b + c) / 3` si `somme` n'a pas été calculée avant ;
- diviser par une valeur qui peut valoir zéro.

:::retenir Vérifier un calcul
Vérifie les unités, les types, les parenthèses et l'ordre des instructions. Pour `DIV` et `MOD`, confirme que tu utilises des entiers et un diviseur non nul. Termine toujours par un traçage sur un exemple.
:::
