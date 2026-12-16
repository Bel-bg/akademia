### 5.5.1 Prolog, un langage de la programmation en logique

**Prolog** (PROgramming in LOGic) sert à écrire des connaissances sous forme logique et à laisser l'interpréteur en tirer des conséquences, plutôt que de décrire pas à pas un calcul comme en C, C++ ou Java. C'est un des langages historiques de l'IA, aux côtés de :

| Langage | Spécialité |
|---|---|
| **LISP** (LISt Programming) | manipulation de listes, programmation symbolique |
| **Python** | mêmes usages que LISP, syntaxe plus proche des langages courants |
| **Prolog** | programmation en logique : faits, règles, questions |

Quelques implémentations courantes : **SWI-Prolog**, **GNU Prolog**, **Sicstus Prolog**, **Visual Prolog**.

Prolog exécute en réalité une forme de **résolution** (chapitre 5.3) : chaque règle du programme est une **clause de Horn**, une clause qui n'a **qu'une seule conclusion**.

:::exemple D'une clause quelconque à une clause de Horn
`A v ~B v C v ~D v ~E` se réécrit `(~B v ~D v ~E) v (A v C)`, soit `~(B ^ D ^ E) v (A v C)`, soit encore `B ^ D ^ E => A v C`.

En limitant chaque clause à **une seule** conclusion, on obtient deux clauses de Horn distinctes :
- `B ^ D ^ E => A`, qui s'écrit en Prolog `A :- B, D, E.`
- `B ^ D ^ E => C`, qui s'écrit en Prolog `C :- B, D, E.`
:::

### 5.5.2 Les termes : variables, atomes, termes composés

Un programme Prolog est un ensemble de **clauses** ; une clause porte sur des **atomes logiques** (des relations) ; une relation porte sur des **termes** (les objets manipulés). Il existe trois sortes de termes.

| Sorte | Syntaxe | Exemples |
|---|---|---|
| **Variable** | chaîne commençant par une **majuscule** ou un `_` | `Var`, `X`, `Var_longue_2`, `_objet` |
| **Terme élémentaire** | nombre, identificateur (minuscule), ou chaîne entre guillemets | `42`, `toto`, `aX12`, `"Toto est ici"` |
| **Terme composé** | `foncteur(t1, ..., tn)`, foncteur en minuscule | `adresse("01 BP 42", Ville)` |

La **variable anonyme** `_` représente un objet dont on ne veut pas connaître la valeur. Le nombre d'arguments `n` d'un terme composé est son **arité** : `adresse/2` a pour arité 2.

:::attention Une variable Prolog n'est pas une variable informatique
Une variable Prolog s'apparente à une variable **mathématique** : elle représente toujours le **même** objet (inconnu) tout au long de sa durée de vie et ne peut **jamais changer de valeur** après avoir été unifiée.
:::

### 5.5.3 Les clauses : faits et règles

Une clause est une affirmation **inconditionnelle** (un **fait**) ou **conditionnelle** (une **règle**).

Un **fait** s'écrit `A.`, où `A` est vrai sans condition :

```prolog
pere(toto, paul).   /* la relation « toto est le père de paul » est vraie */
```

Une variable dans un fait est **quantifiée universellement** : `egal(X, X).` dit que « X est égal à X » est vrai pour **toute** valeur de X.

Une **règle** s'écrit `A0 :- A1, ..., An.` : `A0` (la **tête**) est vraie si `A1` et ... et `An` (le **corps**) sont vraies.

```prolog
meme_pere(X, Y) :- pere(P, X), pere(P, Y).
```

se lit *« pour tout X et pour tout Y, meme_pere(X,Y) est vrai s'il existe un P tel que pere(P,X) et pere(P,Y) soient vrais »*.

:::retenir Deux quantifications différentes dans une même règle
Une variable de la **tête** (et donc présente dans tout le corps) est **universelle** : elle vaut pour tout X, tout Y. Une variable **seulement dans le corps** (ici `P`) est **existentielle** : il **existe** un P qui convient. C'est exactement la distinction `∀`/`∃` du chapitre 5.4.
:::

Un programme regroupe ses clauses en **paquets** : toutes les clauses d'un même paquet définissent le **même prédicat** (même symbole, même arité), et sont reliées par un **ou logique**. L'ordre des clauses **à l'intérieur** d'un paquet est significatif ; l'ordre **entre paquets** ne l'est pas.

:::attention `=` et `is` ne jouent pas le même rôle
`=` sert exclusivement à **l'unification** de deux termes. Pour une opération arithmétique, il faut l'opérateur **`is`**, et les variables à droite du `is` doivent déjà être unifiées à une valeur : `N1 is N - 1.`
:::

### 5.5.4 Interroger un programme Prolog

On charge un programme avec `consult` : `?- consult('mon_programme.pro').` Exécuter un programme Prolog consiste alors à poser une **question** (ou **but**) : une suite d'atomes logiques séparés par des virgules.

```prolog
pere(stanislas, jean).
pere(edmond, eve).
pere(jean, anne).
pere(jean, ange).
mere(cecile, jean).
mere(jeanne, eve).
mere(eve, anne).
mere(eve, ange).
grandpere(A, B) :- pere(A, X), mere(X, B).
```

La réponse de Prolog est **yes** si la question est une conséquence logique du programme, **no** sinon. Une question peut contenir des variables (quantifiées existentiellement) : la réponse devient alors l'ensemble des valeurs qui la rendent vraie.

| Question | Lecture |
|---|---|
| `?- pere(jean, ange).` | jean est-il le père d'ange ? |
| `?- pere(jean, X).` | quels sont les enfants de jean ? |
| `?- grandpere(X, eve).` | qui est grand-père d'eve ? |
| `?- pere(X, ange), pere(X, anne).` | qui est père à la fois d'ange et d'anne ? |

La fonction **`setof`** renvoie la liste de **toutes** les solutions d'un prédicat :

```prolog
?- setof(X, habite(X, cotonou), R).
R = [adeline, lucie, nicolas]
```

### 5.5.5 La récursivité

En Prolog, la récursivité joue le rôle des **boucles** des langages impératifs. Une procédure récursive comporte en général deux clauses : une clause **non récursive** qui arrête la récursion, et une clause **récursive** qui la fait progresser — exactement la même logique que le **cas de base** d'un algorithme récursif (module d'algorithmique).

:::exemple La factorielle
`n! = 1` pour `n = 0`, et `n! = n × (n-1)!` pour `n > 0` :

```prolog
fact(0, 1).
fact(N, Nf) :- N > 0, M is N - 1, fact(M, Mf), Nf is N * Mf.
```
:::

### 5.5.6 Les listes

Une **liste** est une structure récursive : `[T|Q]` est composée d'une **tête** `T` et d'une **queue** `Q`, elle-même une liste. La liste vide se note `[]`.

| Liste | Motif | Correspondance |
|---|---|---|
| `[1,2,3]` | `[T\|Q]` | `T=1, Q=[2,3]` |
| `[1]` | `[T\|Q]` | `T=1, Q=[]` |
| `[1,2,3]` | `[T\|_]` | `T=1` (la queue ne nous intéresse pas) |

Une relation sur les listes se définit presque toujours par **deux clauses** : une clause récursive qui relie la relation sur `[T|Q]` à la relation sur `Q`, et une clause non récursive qui arrête la récursion (typiquement sur la liste vide).

:::exemple Longueur d'une liste
La longueur d'une liste vide est nulle ; la longueur d'une liste non vide est la longueur de sa queue, plus 1.

```prolog
longliste([], 0).
longliste([_|Q], N) :- longliste(Q, N1), N is N1 + 1.
```
:::

:::exemple Appartenance à une liste
Un élément appartient à une liste s'il est identique à sa tête, ou s'il appartient à sa queue.

```prolog
appartient(X, [X|_]).
appartient(X, [_|Q]) :- appartient(X, Q).
```
:::

Les listes jouent en Prolog le rôle que jouent les **tableaux** dans un langage impératif : c'est la structure de données de base pour regrouper des objets.
