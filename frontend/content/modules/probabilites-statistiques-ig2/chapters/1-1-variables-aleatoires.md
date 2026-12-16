## 1.1.1 Pourquoi ce module ?

La **statistique inférentielle** cherche à tirer des conclusions sur toute une **population** à partir d'un **échantillon** seulement. Elle repose sur les **probabilités** : pour savoir à quel point un résultat d'échantillon est fiable, il faut savoir comment le hasard se comporte. Ce module suit donc un fil logique :

1. les **variables aléatoires** et leurs **lois usuelles** (discrètes, continues, normale) ;
2. l'**échantillonnage** : comment un échantillon fluctue autour de la population ;
3. l'**estimation** (intervalles de confiance) et les **tests d'hypothèses**.

:::retenir Le fil conducteur
Probabilités : on connaît la population, on prévoit l'échantillon. Statistique inférentielle : on observe l'échantillon, on remonte à la population.
:::

## 1.1.2 Variable aléatoire

Une **variable aléatoire** (v.a.) $X$ associe un **nombre** au résultat d'une expérience aléatoire (nombre d'appels reçus, durée de vie d'un composant, nombre de boules blanches tirées…).

| | **Discrète** | **Continue** |
|---|---|---|
| Valeurs | Isolées : $0, 1, 2, \dots$ | Tout un intervalle de réels |
| Loi décrite par | Les probabilités $P(X=k)$ | Une **densité** $f(x)$ |
| Probabilité d'un intervalle | $\sum P(X=k)$ | $P(a\le X\le b)=\int_a^b f(x)\,dx$ |
| $P(X=a)$ | Peut être non nulle | **Toujours nulle** |

Pour une v.a. continue, $f(x)\ge 0$ et l'aire totale sous la courbe vaut $1$. La **fonction de répartition** est $F(x)=P(X\le x)$ ; on en déduit $P(a<X\le b)=F(b)-F(a)$.

## 1.1.3 Espérance, variance, écart-type

| Grandeur | Cas discret | Cas continu |
|---|---|---|
| **Espérance** $E(X)$ (valeur moyenne) | $\sum x_i\,p_i$ | $\int x\,f(x)\,dx$ |
| **Variance** $V(X)$ (dispersion) | $E(X^2)-[E(X)]^2$ | $E(X^2)-[E(X)]^2$ |
| **Écart-type** $\sigma(X)$ | $\sqrt{V(X)}$ | $\sqrt{V(X)}$ |

Propriétés à connaître pour des constantes $a$ et $b$ :

$$E(aX+b)=aE(X)+b \qquad V(aX+b)=a^2V(X)$$

Et pour deux variables **indépendantes** : $E(X+Y)=E(X)+E(Y)$ et $V(X+Y)=V(X)+V(Y)$.

:::attention Les variances s'ajoutent, pas les écarts-types
Pour $X$ et $Y$ indépendantes, $\sigma(X+Y)=\sqrt{\sigma(X)^2+\sigma(Y)^2}$ et non $\sigma(X)+\sigma(Y)$. Cette confusion coûte des points à chaque examen.
:::

## 1.1.4 Rappel : les combinaisons

Le nombre de façons de choisir $k$ éléments parmi $n$ (sans ordre, sans répétition) est

$$C(n,k)=\binom{n}{k}=\frac{n!}{k!\,(n-k)!}$$

Par exemple $C(52,5)=2\,598\,960$ mains de 5 cartes possibles. Ces nombres servent à compter les cas favorables et les cas possibles quand les tirages sont équiprobables.

## 1.1.5 Exemple : loi, espérance et variance

Une urne contient 10 boules dont 6 blanches et 4 noires. On tire **trois boules d'un coup** et $Y$ est le nombre de boules blanches.

Pour chaque valeur $k$ de $0$ à $3$ : $P(Y=k)=\dfrac{C(6,k)\,C(4,3-k)}{C(10,3)}$ avec $C(10,3)=120$.

| $k$ | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| $P(Y=k)$ | $\frac{4}{120}\approx 0{,}033$ | $\frac{36}{120}=0{,}3$ | $\frac{60}{120}=0{,}5$ | $\frac{20}{120}\approx 0{,}167$ |

- $E(Y)=0\times\frac1{30}+1\times 0{,}3+2\times 0{,}5+3\times\frac16=1{,}8$ ;
- $E(Y^2)=0+0{,}3+2+1{,}5=3{,}8$, donc $V(Y)=3{,}8-1{,}8^2=0{,}56$.

:::retenir Contrôle systématique
La somme des probabilités d'une loi discrète vaut toujours $1$ : $0{,}033+0{,}3+0{,}5+0{,}167=1$. C'est le premier réflexe pour vérifier un tableau de loi.
:::

:::examen Question type
« Donner la loi de $Y$, puis $E(Y)$ et $V(Y)$. » Plan : valeurs possibles → formule de la loi → tableau → somme égale à 1 → $E$ puis $E(Y^2)$ puis $V$.
:::
