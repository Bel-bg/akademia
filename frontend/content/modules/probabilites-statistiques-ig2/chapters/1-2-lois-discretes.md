## 1.2.1 Vue d'ensemble

| Loi | Situation | Paramètres | $E(X)$ | $V(X)$ |
|---|---|---|---|---|
| **Bernoulli** $B(p)$ | Une épreuve, succès ou échec | $p$ | $p$ | $pq$ |
| **Binomiale** $B(n,p)$ | $n$ épreuves indépendantes identiques | $n,\ p$ | $np$ | $npq$ |
| **Hypergéométrique** $H(N,K,n)$ | Tirage **sans remise** de $n$ éléments dans $N$ dont $K$ « succès » | $N,\ K,\ n$ | $n\frac{K}{N}$ | $n\frac KN\frac{N-K}{N}\frac{N-n}{N-1}$ |
| **Poisson** $P(\lambda)$ | Événements rares dans un intervalle de temps ou d'espace | $\lambda$ | $\lambda$ | $\lambda$ |

On note $q=1-p$.

## 1.2.2 La loi binomiale

On répète $n$ fois, de façon **indépendante**, une même épreuve de probabilité de succès $p$. Si $Y$ compte les succès :

$$P(Y=k)=\binom{n}{k}p^k q^{\,n-k},\qquad k=0,1,\dots,n$$

:::exemple Échantillon de 4 individus avec $p=0{,}5$
Une population contient une proportion $p=0{,}5$ d'individus ayant un caractère $C$. On prélève $4$ individus ; $Y$ suit $B(4;\,0{,}5)$.

| $k$ | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| $P(Y=k)$ | $0{,}0625$ | $0{,}25$ | $0{,}375$ | $0{,}25$ | $0{,}0625$ |

$P(Y\ge 2)=1-P(Y\le 1)=1-(0{,}0625+0{,}25)=0{,}6875$.
:::

## 1.2.3 La loi hypergéométrique : tirages sans remise

Dans un tirage **exhaustif** (sans remise), les épreuves ne sont plus indépendantes : on utilise des combinaisons.

$$P(X=k)=\frac{\binom{K}{k}\binom{N-K}{n-k}}{\binom{N}{n}}$$

:::exemple La main de poker
Dans un jeu de 52 cartes contenant 4 as, on distribue 5 cartes. Il y a $C(52,5)=2\,598\,960$ mains.

| Événement | Calcul | Probabilité |
|---|---|---|
| Exactement 2 as | $\dfrac{C(4,2)\,C(48,3)}{C(52,5)}=\dfrac{6\times 17\,296}{2\,598\,960}$ | $\approx 0{,}0399$ |
| Exactement 1 as | $\dfrac{4\times C(48,4)}{C(52,5)}=\dfrac{4\times 194\,580}{2\,598\,960}$ | $\approx 0{,}2995$ |
| Aucun as | $\dfrac{C(48,5)}{C(52,5)}=\dfrac{1\,712\,304}{2\,598\,960}$ | $\approx 0{,}6588$ |
| Au moins 1 as | $1-P(\text{aucun})$ | $\approx 0{,}3412$ |
:::

:::attention Les arrondis du corrigé
Le corrigé d'origine donne $0{,}6587$ et $0{,}3413$ ; avec les mêmes effectifs on trouve $0{,}65884$ et $0{,}34116$. L'écart vient d'un arrondi : l'important est la méthode (« au moins un » = $1-$ « aucun »).
:::

## 1.2.4 La loi de Poisson

Elle modélise le **nombre d'événements** qui se produisent dans un intervalle (temps, longueur, surface), lorsque :

- les événements sont **indépendants** ;
- leur **taux moyen est constant** ;
- ils sont **rares** par unité d'intervalle.

$$P(X=k)=e^{-\lambda}\,\frac{\lambda^k}{k!},\qquad k=0,1,2,\dots$$

:::retenir Adapter $\lambda$ à la durée
$\lambda$ est le nombre moyen d'événements **dans l'intervalle considéré**. Si le taux est de 108 appels par heure, alors $\lambda=1{,}8$ pour 1 minute et $\lambda=3{,}6$ pour 2 minutes : on **multiplie** le taux par la durée.
:::

:::exemple Le standard téléphonique (108 appels par heure)
1. Entre 11 h 51 et 11 h 52, au moins deux appels : $\lambda=1{,}8$ ; $P(X\ge2)=1-P(0)-P(1)=1-0{,}1653-0{,}2975=0{,}5372$.
2. Entre 10 h 32 et 10 h 34, moins de trois appels : $\lambda=3{,}6$ ; $P(X\le 2)=0{,}0273+0{,}0984+0{,}1771\approx 0{,}3027$.
:::

:::exemple Plus d'exemples
- Centre d'appels, 4 appels par minute en moyenne : $P(X=6)=e^{-4}\dfrac{4^6}{6!}\approx 0{,}1042$.
- Loi de Poisson $\lambda=3$ : $P(X=2)\approx 0{,}2240$, $P(X=1)\approx 0{,}1494$ et $P(X\ge2)=1-(0{,}0498+0{,}1494)\approx 0{,}8009$.
- Décorateur qui répond à 12 questions par heure, 3 questions ou plus en 10 minutes : $\lambda=2$, $P(X\ge3)=1-0{,}6767\approx 0{,}3233$.
:::

## 1.2.5 Approximation de la binomiale par Poisson

Quand $n$ est **grand** et $p$ **petit**, la binomiale $B(n,p)$ est très bien approchée par $P(\lambda=np)$. Les critères usuels du cours : $n>30$, $p<0{,}1$ (donc $q$ proche de 1).

:::exemple Le sérum
La probabilité d'une mauvaise réaction à un sérum est $p=0{,}001$. Sur $n=2\,000$ personnes vaccinées, quelle est la probabilité qu'**au plus trois** réagissent mal ?

$X\sim B(2000;\,0{,}001)$ est approchée par $P(\lambda=2)$ :

$P(X\le 3)=e^{-2}\left(1+2+2+\tfrac{4}{3}\right)\approx 0{,}8571$

Soit environ **86 chances sur 100**. (Le calcul exact avec la binomiale donne $0{,}8572$ : l'approximation est excellente.)
:::

:::attention Les erreurs fréquentes
- Écrire $P(X\ge2)=1-(P(0)-P(1))$ : c'est $1-(P(0)+P(1))$, on **additionne** les probabilités exclues.
- Oublier de convertir $\lambda$ quand la durée change.
- Utiliser la binomiale pour un tirage sans remise dans une petite population : il faut l'hypergéométrique.
:::

:::examen Question type
« Un événement se produit en moyenne 3 fois par minute. Probabilité d'en observer exactement 2 en une minute ? » → Poisson, $\lambda=3$, $P(X=2)=e^{-3}\frac{3^2}{2!}\approx 0{,}224$.
:::
