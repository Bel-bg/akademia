## 3.1.1 Comment utiliser ce chapitre

Les exercices ci-dessous reprennent les énoncés des **deux corrigés du cours** (lois usuelles, échantillonnage, estimation, lois dérivées), avec une solution vérifiée. Quand le corrigé d'origine contient une erreur de calcul ou de frappe, elle est signalée. Cherche toujours **avant** de lire la solution.

## 3.1.2 Lois discrètes

**Exercice 1 : le jeu de cartes.** Dans un jeu de 52 cartes (4 as), on distribue 5 cartes. Probabilité d'avoir : a) exactement deux as ; b) exactement un as ; c) aucun as ; d) au moins un as.

- a) $\dfrac{C(4,2)\,C(48,3)}{C(52,5)}=\dfrac{103\,776}{2\,598\,960}\approx 0{,}0399$ ;
- b) $\dfrac{4\,C(48,4)}{C(52,5)}=\dfrac{778\,320}{2\,598\,960}\approx 0{,}2995$ ;
- c) $\dfrac{C(48,5)}{C(52,5)}\approx 0{,}6588$ ;
- d) $1-0{,}6588\approx 0{,}3412$.

**Exercice 2 : l'urne.** 10 boules dont 6 blanches et 4 noires ; tirage simultané de 3 boules ; $Y$ = nombre de blanches. Loi, $E(Y)$, $V(Y)$.

| $k$ | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| $P(Y=k)$ | $\frac{1}{30}$ | $0{,}3$ | $0{,}5$ | $\frac16$ |

$E(Y)=1{,}8$ ; $E(Y^2)=3{,}8$ ; $V(Y)=3{,}8-3{,}24=0{,}56$.

**Exercice 3 : la binomiale.** Échantillon de 4 individus, $p=0{,}5$. Loi de $Y$ et $P(Y\ge2)$.
$Y\sim B(4;0{,}5)$ : $0{,}0625;\ 0{,}25;\ 0{,}375;\ 0{,}25;\ 0{,}0625$ et $P(Y\ge2)=0{,}6875$.

**Exercice 4 : Poisson, $\lambda=3$.** $f(2)\approx0{,}2240$ ; $f(1)\approx0{,}1494$ ; $P(X\ge2)=1-(0{,}0498+0{,}1494)\approx 0{,}8009$.

:::attention Coquille du corrigé
Le corrigé écrit $P(X\ge2)=1-(P(X=0)-P(X=1))$ ; c'est $1-(P(X=0)+P(X=1))$, comme le montre son propre calcul numérique.
:::

**Exercice 5 : le centre d'appels.** 4 appels par minute en moyenne ; $P(X=6)=e^{-4}\frac{4^6}{6!}\approx0{,}1042$.

**Exercice 6 : le décorateur.** 12 questions par heure ; au moins 3 en 10 minutes. $\lambda=2$ ; $P(X\ge3)=1-0{,}6767\approx0{,}3233$.

**Exercice 7 : le standard.** 108 appels par heure. 1) au moins 2 appels en 1 minute : $\lambda=1{,}8$, $P\approx0{,}5372$. 2) moins de 3 appels en 2 minutes : $\lambda=3{,}6$, $P\approx0{,}3027$.

**Exercice 8 : le sérum.** $p=0{,}001$, $n=2000$, au plus 3 réactions. Poisson $\lambda=2$ : $P(X\le3)\approx0{,}8571$.

## 3.1.3 Lois continues

**Exercice 9 : uniforme sur $[2,5]$.** $f=\frac13$ ; $P(3\le X\le4)=\frac13$ ; $E=3{,}5$ ; $V=0{,}75$.

**Exercice 10 : le composant électronique** (loi exponentielle, espérance 10 ans). $\lambda=0{,}1$ ; $f(x)=0{,}1e^{-0{,}1x}$ ; $F(x)=1-e^{-0{,}1x}$ ; $\sigma=10$.
$P(X>5)=0{,}6065$ ; $P(X>10)=0{,}3679$ ; $P(5<X<10)\approx0{,}2387$. Sachant qu'il fonctionne depuis 8 ans : $P(X>13\mid X>8)=0{,}6065$ et $P(X>18\mid X>8)=0{,}3679$, identiques aux valeurs initiales : propriété **sans mémoire**.

**Exercice 11 : normale centrée réduite.** $P(-1<T<2)\approx0{,}8186$ ; $P(-1\le T<1)\approx0{,}6827$ ; $h=1{,}96$ ; $P(|T|>t)=2(1-\Pi(t))$.

**Exercice 12 : THANRY SA.** $S\sim N(5000;\,250)$ et $P(S\le5200)=\Pi(0{,}8)\approx0{,}7881$.

## 3.1.4 Échantillonnage

**Exercice 13 : les billes.** $\mu=40$ mm, $\sigma=1$ mm, $n=100$. $\sigma(\bar X)=0{,}1$ ; $\bar X\sim N(40;\,0{,}1)$ ; $P(\bar X\ge40)=0{,}5$.

**Exercice 14 : les caisses de pièces.** $p=0{,}04$, $n=1000$ : $\hat p\sim N(0{,}04;\,0{,}0062)$ ; $P(\hat p>0{,}02)\approx0{,}9994$ ; $P(\hat p<0{,}05)\approx0{,}947$.

**Exercice 15 : cinq éléments A, B, C, D, E.** Dix échantillons de taille 2 (AB, AC, AD, AE, BC, BD, BE, CD, CE, DE), probabilité $\frac1{10}$ chacun. Chiffres `8 0 5 7 5 3 2` avec $1\to A,\dots,5\to E$ : on ignore 8, 0, 7 et la répétition de 5 ; on retient 5 (E) et 3 (C) → échantillon **{C, E}**.

:::attention L'étiquette « EASI » et la réponse « ECECEC »
Le titre du corrigé dit « population infinie », alors que la population de l'exemple est **finie** et que le tirage se fait **sans remise**. Et l'échantillon final « ECECEC » est une coquille de mise en forme : l'échantillon de taille 2 est {E, C}.
:::

## 3.1.5 Estimation

**Exercice 16 : intervalle pour une moyenne.** $n=100$, $\bar x=10$, $s^2=9{,}06$. Au seuil de 95 % : $s\approx3{,}01$, marge $0{,}59$, $IC=[9{,}41;\ 10{,}59]$.

**Exercice 17 : les brosses à dents.** $n=200$, $\hat p=0{,}38$. Risque 5 % : $[31{,}3\ \%;\ 44{,}7\ \%]$. Risque 10 % : $[32{,}4\ \%;\ 43{,}6\ \%]$.

**Exercice 18 : Student.** Notes 12, 15, 14, 10, 13, 14, 16, 11, 12, 15 : $\bar x=13{,}2$ ; $s\approx1{,}93$ ; $t_{0{,}025;9}=2{,}262$ ; $IC_{95\%}=[11{,}82;\ 14{,}58]$ (le corrigé indique $s\approx2{,}04$ et $[11{,}74;\ 14{,}66]$ : erreur de calcul).

## 3.1.6 Tests

**Exercice 19 : khi-deux.** Couleurs de fleurs (50, 30, 20, 10 observées contre 45, 35, 20, 10 attendues) : $\chi^2=1{,}27<7{,}815$ (ddl 3) : on ne rejette pas $H_0$.

**Exercice 20 : Fisher.** $n_1=10$, $s_1^2=20$ ; $n_2=15$, $s_2^2=10$ : $F=2<3{,}21$ (valeur critique bilatérale à 5 %, ddl 9 et 14) : on ne rejette pas $H_0$.
