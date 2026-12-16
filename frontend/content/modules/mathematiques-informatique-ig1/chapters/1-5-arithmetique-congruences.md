## 1.5.1. Divisibilité et division euclidienne

Pour deux entiers $a$ et $b$ (avec $b \neq 0$), on dit que $b$ **divise** $a$ (noté $b \mid a$) s'il existe un entier $k$ tel que $a = b \times k$. On dit alors que $a$ est un **multiple** de $b$, et que $b$ est un **diviseur** de $a$.

La **division euclidienne** de $a$ par $b$ (avec $b > 0$) donne un unique couple $(q, r)$, le **quotient** et le **reste**, tels que :

$$a = b \times q + r, \qquad 0 \leq r < b$$

$b$ divise $a$ exactement quand le reste $r$ de cette division vaut 0.

:::exemple Effectuer une division euclidienne
La division euclidienne de $47$ par $6$ donne $47 = 6 \times 7 + 5$ : le quotient est $7$, le reste est $5$ (et $0 \leq 5 < 6$). Puisque le reste n'est pas nul, $6$ ne divise pas $47$.
:::

## 1.5.2. Nombres premiers

Un entier $p \geq 2$ est **premier** s'il n'admet que deux diviseurs positifs : $1$ et lui-même. Tout entier $n \geq 2$ se décompose de manière **unique** en produit de facteurs premiers (à l'ordre des facteurs près) : c'est la décomposition en facteurs premiers.

:::exemple Décomposer en facteurs premiers
$360 = 2^3 \times 3^2 \times 5$. On obtient ce résultat en divisant successivement par les plus petits nombres premiers possibles : $360 = 2\times180 = 2\times2\times90 = 2\times2\times2\times45 = 2^3\times3\times15 = 2^3\times3\times3\times5 = 2^3\times3^2\times5$.
:::

## 1.5.3. PGCD, PPCM et algorithme d'Euclide

Le **plus grand commun diviseur** (PGCD) de deux entiers $a$ et $b$ est le plus grand entier qui divise à la fois $a$ et $b$. Le **plus petit commun multiple** (PPCM) est le plus petit entier positif multiple à la fois de $a$ et de $b$. Ils sont liés par la relation :

$$\text{PGCD}(a,b) \times \text{PPCM}(a,b) = a \times b$$

L'**algorithme d'Euclide** calcule le PGCD de $a$ et $b$ (avec $a > b$) sans passer par la décomposition en facteurs premiers, en remplaçant répétitivement le couple $(a,b)$ par $(b, r)$ où $r$ est le reste de la division euclidienne de $a$ par $b$, jusqu'à obtenir un reste nul : le PGCD est alors le dernier reste non nul.

:::exemple Calculer un PGCD par l'algorithme d'Euclide
PGCD(252, 198) : $252 = 198\times1 + 54$ ; $198 = 54\times3 + 36$ ; $54 = 36\times1 + 18$ ; $36 = 18\times2 + 0$. Le dernier reste non nul est $18$ : $\text{PGCD}(252,198) = 18$.
:::

Deux entiers sont dits **premiers entre eux** si leur PGCD vaut 1 (ils n'ont aucun facteur premier en commun, même s'ils ne sont pas premiers eux-mêmes).

## 1.5.4. Congruences modulo n

Deux entiers $a$ et $b$ sont **congrus modulo $n$** (noté $a \equiv b \pmod{n}$) s'ils ont le même reste dans la division euclidienne par $n$, ce qui équivaut à dire que $n$ divise $a - b$.

La congruence modulo $n$ est une **relation d'équivalence** sur $\mathbb{Z}$ (réflexive, symétrique, transitive), qui partitionne les entiers en exactement $n$ classes, correspondant aux restes possibles $0, 1, \dots, n-1$.

Les congruences se comportent bien vis-à-vis de l'addition et de la multiplication : si $a \equiv b \pmod n$ et $c \equiv d \pmod n$, alors $a + c \equiv b + d \pmod n$ et $a \times c \equiv b \times d \pmod n$.

:::exemple Calculer avec les congruences
Quel est le reste de $7^{10}$ dans la division par 5 ? On remarque $7 \equiv 2 \pmod 5$, donc $7^{10} \equiv 2^{10} \pmod 5$. Or $2^4 = 16 \equiv 1 \pmod 5$, donc $2^{10} = 2^8 \times 2^2 \equiv 1 \times 4 = 4 \pmod 5$. Le reste cherché est $4$, obtenu sans calculer $7^{10}$ directement.
:::

:::attention Pourquoi les congruences intéressent l'informatique
Les congruences modulo $n$ sont la base de l'**arithmétique modulaire** utilisée en cryptographie (chiffrement RSA), dans les fonctions de hachage, le calcul de clés de contrôle (ISBN, numéro de sécurité sociale) et les tables de hachage en structures de données, où l'on calcule souvent `index = clé mod taille_table`.
:::

:::examen Utiliser l'algorithme d'Euclide dans une épreuve
Une épreuve demande souvent de dérouler explicitement toutes les étapes de l'algorithme d'Euclide (chaque division avec son quotient et son reste), et pas seulement le résultat final : la méthode compte autant que la réponse.
:::

:::retenir À retenir du chapitre
$b \mid a$ si le reste de la division euclidienne de $a$ par $b$ est nul ; tout entier $\geq 2$ se décompose en facteurs premiers ; l'algorithme d'Euclide calcule le PGCD par divisions successives, lié au PPCM par $\text{PGCD}\times\text{PPCM}=a\times b$ ; la congruence modulo $n$ est une relation d'équivalence compatible avec $+$ et $\times$, au cœur de la cryptographie et du hachage.
:::
