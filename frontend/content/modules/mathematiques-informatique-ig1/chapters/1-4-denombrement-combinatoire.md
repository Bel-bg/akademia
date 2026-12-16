## 1.4.1. Principe additif et principe multiplicatif

Le **dénombrement** consiste à compter le nombre de façons de réaliser une situation, sans forcément lister tous les cas un par un.

- **Principe additif** : si une situation se décompose en $k$ cas **mutuellement exclusifs** (qui ne peuvent pas se produire en même temps), le nombre total de possibilités est la **somme** du nombre de possibilités de chaque cas.
- **Principe multiplicatif** : si une situation se décompose en $k$ étapes **successives et indépendantes**, où l'étape $i$ offre $n_i$ possibilités, le nombre total de possibilités est le **produit** $n_1 \times n_2 \times \dots \times n_k$.

:::exemple Appliquer le principe multiplicatif
Un mot de passe est composé de 2 lettres (parmi 26) suivies de 3 chiffres (parmi 10). Le nombre de mots de passe possibles est $26 \times 26 \times 10 \times 10 \times 10 = 676\,000$.
:::

:::attention Choisir entre additif et multiplicatif
Le principe multiplicatif s'applique à des étapes **successives** (on choisit d'abord ceci, *puis* cela) ; le principe additif s'applique à des cas **alternatifs** (on est dans ce cas, *ou* dans cet autre cas, jamais les deux). Confondre les deux est l'erreur la plus fréquente en dénombrement.
:::

## 1.4.2. Factorielle et permutations

Pour un entier $n \geq 1$, la **factorielle** de $n$, notée $n!$, est le produit des entiers de 1 à $n$ : $n! = 1 \times 2 \times \dots \times n$, avec par convention $0! = 1$.

Une **permutation** d'un ensemble de $n$ éléments distincts est un arrangement de **tous** ces éléments dans un ordre donné. Le nombre de permutations possibles de $n$ éléments est $n!$.

:::exemple Compter des permutations
Le nombre de façons de ranger 5 livres distincts sur une étagère est $5! = 5\times4\times3\times2\times1 = 120$.
:::

## 1.4.3. Arrangements

Un **arrangement** de $p$ éléments parmi $n$ (avec $p \leq n$) est un choix **ordonné** de $p$ éléments distincts parmi $n$, sans répétition. Le nombre d'arrangements est noté $A_n^p$ :

$$A_n^p = \dfrac{n!}{(n-p)!} = n \times (n-1) \times \dots \times (n-p+1)$$

:::exemple Compter des arrangements
Un bureau de classe (président, secrétaire, trésorier, 3 postes distincts) doit être choisi parmi 20 élèves, sans qu'un élève occupe deux postes. Le nombre de bureaux possibles est $A_{20}^3 = 20 \times 19 \times 18 = 6\,840$.
:::

## 1.4.4. Combinaisons

Une **combinaison** de $p$ éléments parmi $n$ est un choix de $p$ éléments **sans tenir compte de l'ordre**. Le nombre de combinaisons est noté $C_n^p$ (ou $\binom{n}{p}$) :

$$C_n^p = \dfrac{n!}{p!\,(n-p)!} = \dfrac{A_n^p}{p!}$$

La différence essentielle avec l'arrangement est que l'ordre ne compte pas : choisir $\{A, B\}$ est identique à choisir $\{B, A\}$.

:::exemple Compter des combinaisons
Un comité de 3 personnes doit être formé parmi 20 élèves, sans distinction de rôle entre les 3 membres. Le nombre de comités possibles est $C_{20}^3 = \dfrac{20!}{3!\,17!} = \dfrac{20 \times 19 \times 18}{3 \times 2 \times 1} = 1\,140$.
:::

:::attention Arrangement ou combinaison ?
La question à se poser est : « l'ordre (ou les rôles) compte-t-il ? ». Si oui (un président n'est pas interchangeable avec un trésorier) : arrangement. Si non (tous les membres ont le même rôle) : combinaison. $C_{20}^3$ est $3! = 6$ fois plus petit que $A_{20}^3$, car chaque groupe de 3 personnes peut être ordonné de $3!$ façons différentes.
:::

## 1.4.5. Triangle de Pascal et binôme de Newton

Les coefficients $C_n^p$ vérifient la **relation de Pascal** :

$$C_n^p = C_{n-1}^{p-1} + C_{n-1}^{p}$$

ce qui permet de les calculer de proche en proche dans le **triangle de Pascal**, où chaque valeur est la somme des deux valeurs juste au-dessus d'elle.

Ces coefficients interviennent dans le développement du **binôme de Newton** :

$$(a+b)^n = \sum_{p=0}^{n} C_n^p \, a^{n-p} \, b^p$$

:::exemple Développer avec le binôme de Newton
Pour $n=3$ : $(a+b)^3 = C_3^0 a^3 + C_3^1 a^2 b + C_3^2 a b^2 + C_3^3 b^3 = a^3 + 3a^2b + 3ab^2 + b^3$, en utilisant la ligne $1, 3, 3, 1$ du triangle de Pascal.
:::

:::retenir À retenir du chapitre
Principe additif pour des cas alternatifs, principe multiplicatif pour des étapes successives ; $n!$ compte les permutations ; $A_n^p$ compte les choix ordonnés, $C_n^p = A_n^p / p!$ les choix non ordonnés ; le triangle de Pascal construit les $C_n^p$ de proche en proche, utilisés dans le binôme de Newton.
:::
