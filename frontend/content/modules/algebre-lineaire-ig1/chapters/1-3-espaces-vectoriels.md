## 1.3.1. Combinaisons linéaires et sous-espaces

Une combinaison linéaire de vecteurs `u₁, …, uₖ` est un vecteur de la forme `λ₁u₁ + … + λₖuₖ`, où les `λᵢ` sont des scalaires. L'ensemble des combinaisons linéaires d'une famille est le sous-espace qu'elle engendre.

Un sous-espace vectoriel est une partie qui contient le vecteur nul et qui reste stable par addition et multiplication par un scalaire. De façon équivalente, `F` est un sous-espace si `au + bv ∈ F` pour tous `u, v ∈ F` et tous scalaires `a, b`.

:::exemple Un plan passant par l'origine
Dans `R³`, l'ensemble `F = {(x, y, z) | x + y + z = 0}` est un sous-espace : la somme de deux vecteurs qui vérifient l'équation la vérifie encore, tout comme leur multiple par un scalaire.
:::

:::attention Un espace vectoriel n'est pas toujours fait de n-uplets
La notion d'espace vectoriel dépasse largement `Rⁿ`. L'ensemble des polynômes, l'ensemble des fonctions continues de `R` dans `R`, ou l'ensemble des matrices `Mₙ,ₚ(R)` sont eux aussi des espaces vectoriels (avec l'addition et la multiplication par un scalaire usuelles). Les mêmes notions (sous-espace, famille libre, base, dimension) s'y appliquent, même sans coordonnées numériques évidentes au départ.
:::

## 1.3.2. Familles libres et génératrices

Une famille est libre si la seule combinaison linéaire qui donne le vecteur nul est celle dont tous les coefficients sont nuls. Sinon, elle est liée : au moins un vecteur de la famille peut être exprimé à partir des autres.

Une famille est génératrice d'un espace si tout vecteur de cet espace est une combinaison linéaire de ses vecteurs.

## 1.3.3. Bases et dimension

Une base est une famille à la fois libre et génératrice. Dans un espace vectoriel de dimension finie, toutes les bases ont le même nombre de vecteurs ; ce nombre est la dimension de l'espace.

:::exemple Une base du plan `x + y + z = 0`
Chaque vecteur de `F` s'écrit `(x, y, -x-y) = x(1, 0, -1) + y(0, 1, -1)`. Les vecteurs `(1, 0, -1)` et `(0, 1, -1)` sont indépendants : ils forment donc une base de `F`, de dimension 2.
:::

## 1.3.4. Somme et intersection

Pour deux sous-espaces `E` et `F` de dimension finie :

`dim(E + F) = dim(E) + dim(F) - dim(E ∩ F)`.

L'intersection contient les vecteurs communs aux deux espaces ; la somme est l'ensemble des vecteurs `e + f`, avec `e ∈ E` et `f ∈ F`.

:::retenir Pour prouver qu'une famille est une base
Vérifie qu'elle engendre l'espace et qu'elle est libre. Dans `Rⁿ`, une famille de `n` vecteurs libres est une base ; une famille de `n` vecteurs génératrice est également une base.
:::
