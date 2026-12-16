## 1.5.1. Qu'est-ce qu'une application linéaire ?

Une **application linéaire** `f : E → F` entre deux espaces vectoriels est une application qui respecte l'addition et la multiplication par un scalaire :

`f(u + v) = f(u) + f(v)` et `f(λu) = λf(u)`, pour tous vecteurs `u, v ∈ E` et tout scalaire `λ`.

Ces deux propriétés se résument en une seule : `f(λu + µv) = λf(u) + µf(v)` pour tous `u, v ∈ E` et tous scalaires `λ, µ` — l'image d'une combinaison linéaire est la combinaison linéaire des images.

:::exemple Reconnaître une application linéaire
`f : R² → R²` définie par `f(x, y) = (2x + y, x - y)` est linéaire : chaque coordonnée de l'image est une combinaison linéaire des coordonnées de départ, sans terme constant ni produit entre variables. En revanche, `g(x, y) = (x + 1, y)` n'est **pas** linéaire, car `g(0, 0) = (1, 0) ≠ (0, 0)` : toute application linéaire envoie nécessairement le vecteur nul sur le vecteur nul.
:::

:::attention f(0) = 0 est nécessaire, pas suffisant
Si `f(0) ≠ 0`, `f` n'est certainement pas linéaire. Mais l'inverse n'est pas vrai : `f(0) = 0` ne suffit pas à garantir la linéarité (il faut vérifier les deux propriétés pour tous les vecteurs, pas seulement au vecteur nul).
:::

## 1.5.2. Noyau et image

Pour une application linéaire `f : E → F` :

- le **noyau** de `f`, noté `ker(f)`, est l'ensemble des vecteurs de `E` envoyés sur le vecteur nul : `ker(f) = {u ∈ E | f(u) = 0}` ;
- l'**image** de `f`, notée `Im(f)`, est l'ensemble des valeurs effectivement atteintes : `Im(f) = {f(u) | u ∈ E}`.

Le noyau est toujours un sous-espace vectoriel de `E`, et l'image un sous-espace vectoriel de `F`.

:::exemple Calculer un noyau et une image
Pour `f(x, y, z) = (x + y, y + z)` de `R³` dans `R²` : `ker(f)` est l'ensemble des `(x, y, z)` tels que `x + y = 0` et `y + z = 0`, soit `y = -x` et `z = -y = x` : `ker(f) = {(x, -x, x) | x ∈ R} = Vect(1, -1, 1)`, une droite de `R³`.
:::

## 1.5.3. Injectivité, surjectivité et noyau

Le noyau donne un critère direct pour l'injectivité :

`f` est **injective** si et seulement si `ker(f) = {0}` (seul le vecteur nul a pour image le vecteur nul).

`f` est **surjective** si et seulement si `Im(f) = F` (tout élément de l'arrivée est atteint).

:::exemple Tester l'injectivité par le noyau
Reprenons `f(x, y, z) = (x + y, y + z)`. Comme `ker(f) = Vect(1, -1, 1) ≠ {0}` (il contient par exemple `(1, -1, 1) ≠ 0`), `f` n'est **pas injective** : deux vecteurs distincts, comme `(0,0,0)` et `(1,-1,1)`, ont la même image `(0,0)`.
:::

## 1.5.4. Théorème du rang

Le **rang** d'une application linéaire `f : E → F`, noté `rg(f)`, est la dimension de son image : `rg(f) = dim(Im(f))`. Lorsque `E` est de dimension finie, le **théorème du rang** relie dimension de départ, noyau et image :

`dim(E) = dim(ker(f)) + rg(f)`

:::exemple Appliquer le théorème du rang
Pour `f : R³ → R²` ci-dessus, `dim(ker(f)) = 1` (une droite) et `dim(E) = dim(R³) = 3`, donc `rg(f) = 3 - 1 = 2`. Comme `dim(F) = dim(R²) = 2` et `rg(f) = 2`, on a `Im(f) = R²` tout entier : `f` est surjective (mais pas injective, car `ker(f) ≠ {0}`).
:::

## 1.5.5. Matrice d'une application linéaire

Une fois des bases fixées au départ et à l'arrivée, toute application linéaire `f : E → F` (avec `E` et `F` de dimension finie) se représente par une **matrice** `A`, dont la `j`-ème colonne contient les coordonnées de l'image du `j`-ème vecteur de la base de départ, exprimées dans la base d'arrivée. Calculer `f(u)` revient alors à calculer le produit matriciel `A × [u]`, où `[u]` est le vecteur colonne des coordonnées de `u`.

:::exemple Écrire la matrice d'une application linéaire
Pour `f(x, y) = (2x + y, x - y)` de `R²` dans `R²`, avec les bases canoniques aux deux extrémités : `f(1, 0) = (2, 1)` et `f(0, 1) = (1, -1)`. La matrice de `f` est donc `A = [[2, 1], [1, -1]]`, ses colonnes étant les images des vecteurs de la base canonique de départ.
:::

:::retenir À retenir du chapitre
Une application linéaire respecte l'addition et la multiplication scalaire, donc envoie toujours `0` sur `0` ; son noyau et son image sont des sous-espaces vectoriels ; injective ⟺ noyau réduit à `{0}`, surjective ⟺ image égale à l'arrivée ; le théorème du rang relie `dim(E)`, `dim(ker f)` et `rg(f)` ; une fois des bases choisies, `f` se représente par une matrice dont les colonnes sont les images des vecteurs de base.
:::
