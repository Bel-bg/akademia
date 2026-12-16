## 2.2.1 Estimer, c'est deviner avec une marge d'erreur

Un **estimateur** est une statistique utilisée pour estimer un paramètre inconnu. On distingue :

- l'**estimation ponctuelle** : une seule valeur (par exemple $\bar x=10$) ;
- l'**estimation par intervalle de confiance** : un intervalle qui contient le paramètre avec une probabilité fixée à l'avance, le **niveau de confiance** $1-\alpha$ (95 %, 90 %…). Le nombre $\alpha$ est le **risque** (5 %, 10 %…).

## 2.2.2 Les estimateurs usuels

| Paramètre | Estimateur | Remarque |
|---|---|---|
| Moyenne $\mu$ | $\bar x=\dfrac1n\sum x_i$ | Sans biais |
| Variance $\sigma^2$ | $s^2=\dfrac{1}{n-1}\sum (x_i-\bar x)^2$ | On divise par $n-1$ pour éviter un biais |
| Proportion $p$ | $\hat p=\dfrac{k}{n}$ | $k$ = nombre d'individus ayant le caractère |

:::attention $n$ ou $n-1$ ?
Pour **estimer** l'écart-type de la population à partir d'un échantillon, on divise par $n-1$ (touche $\sigma_{n-1}$ ou $s$ de la calculatrice). Diviser par $n$ donne l'écart-type de l'échantillon lui-même, un peu trop petit pour estimer la population.
:::

## 2.2.3 Intervalle de confiance d'une moyenne

**Cas 1 : grand échantillon ($n\ge30$) ou $\sigma$ connu.** On utilise la loi normale :

$$IC_{1-\alpha}(\mu)=\left[\bar x-z\,\frac{s}{\sqrt n},\ \ \bar x+z\,\frac{s}{\sqrt n}\right]\qquad z=z_{1-\alpha/2}$$

| Niveau de confiance | Risque $\alpha$ | $z_{1-\alpha/2}$ |
|---|---|---|
| 90 % | 10 % | $1{,}645$ |
| 95 % | 5 % | $1{,}96$ |
| 99 % | 1 % | $2{,}576$ |

:::exemple Estimer $m$ au seuil de confiance de 95 %
$n=100$ tirages, $\bar x=10$ et variance de l'échantillon $s^2=9{,}06$, donc $s\approx 3{,}01$.

- Erreur-type : $\dfrac{s}{\sqrt n}=\dfrac{3{,}01}{10}=0{,}301$ ;
- Marge d'erreur : $1{,}96\times 0{,}301\approx 0{,}59$ ;
- $IC_{95\%}(m)=[9{,}41;\ 10{,}59]$.

On peut affirmer, avec un niveau de confiance de 95 %, que la moyenne de la population est comprise entre 9,41 et 10,59.
:::

**Cas 2 : petit échantillon ($n<30$) d'une population normale, $\sigma$ inconnu.** On remplace $z$ par le quantile de la **loi de Student** à $n-1$ degrés de liberté :

$$IC_{1-\alpha}(\mu)=\left[\bar x-t_{\alpha/2;\,n-1}\frac{s}{\sqrt n},\ \ \bar x+t_{\alpha/2;\,n-1}\frac{s}{\sqrt n}\right]$$

:::exemple Dix notes d'examen
Notes : 12, 15, 14, 10, 13, 14, 16, 11, 12, 15 (supposées normales). Intervalle à 95 % pour la moyenne.

1. $\bar x=\dfrac{132}{10}=13{,}2$ ;
2. $\sum(x_i-\bar x)^2=33{,}6$, donc $s^2=\dfrac{33{,}6}{9}=3{,}733$ et $s\approx 1{,}93$ ;
3. Student à $n-1=9$ ddl : $t_{0{,}025;\,9}=2{,}262$ ;
4. Marge : $2{,}262\times\dfrac{1{,}93}{\sqrt{10}}\approx 1{,}38$ ;
5. $IC_{95\%}=[11{,}82;\ 14{,}58]$.
:::

:::attention Une erreur de calcul dans le corrigé d'origine
Le corrigé fournit $s\approx 2{,}04$ et l'intervalle $[11{,}74;\ 14{,}66]$. Or avec les dix notes ci-dessus, la somme des carrés des écarts est $33{,}6$ et $s=\sqrt{33{,}6/9}\approx 1{,}93$. Le bon intervalle est donc $[11{,}82;\ 14{,}58]$. La méthode du corrigé est la bonne ; seul le calcul de $s$ était erroné.
:::

## 2.2.4 Intervalle de confiance d'une proportion

$$IC_{1-\alpha}(p)=\left[\hat p-z\sqrt{\frac{\hat p(1-\hat p)}{n}},\ \ \hat p+z\sqrt{\frac{\hat p(1-\hat p)}{n}}\right]$$

(avec $n$ assez grand : $n\hat p\ge5$ et $n(1-\hat p)\ge5$).

:::exemple Le sondage sur les brosses à dents
Sur $n=200$ personnes, 38 % ne changent leur brosse qu'une fois par an : $\hat p=0{,}38$.

- Erreur-type : $\sqrt{\dfrac{0{,}38\times0{,}62}{200}}=\sqrt{0{,}001178}\approx0{,}0343$ ;
- **Risque 5 %** : marge $1{,}96\times0{,}0343\approx0{,}0673$, d'où $IC_{95\%}=[31{,}3\ \%;\ 44{,}7\ \%]$ ;
- **Risque 10 %** : marge $1{,}645\times0{,}0343\approx0{,}0564$, d'où $IC_{90\%}=[32{,}4\ \%;\ 43{,}6\ \%]$.

Un risque plus faible donne un intervalle **plus large** : on gagne en certitude, on perd en précision.
:::

## 2.2.5 Interpréter un intervalle de confiance

Le paramètre $\mu$ est un nombre fixe, mais inconnu. C'est **l'intervalle** qui change d'un échantillon à l'autre. « Niveau de confiance 95 % » signifie : si on répétait la procédure sur un grand nombre d'échantillons, environ 95 % des intervalles obtenus contiendraient la vraie valeur.

Trois leviers agissent sur la largeur de l'intervalle :

| Si on… | La largeur… |
|---|---|
| augmente le niveau de confiance | augmente |
| augmente la taille $n$ de l'échantillon | diminue (en $1/\sqrt n$) |
| a une population plus dispersée ($\sigma$ grand) | augmente |

## 2.2.6 Quelle taille d'échantillon choisir ?

Pour estimer une moyenne avec une marge d'erreur maximale $e$ :

$$n\ \ge\ \left(\frac{z\,\sigma}{e}\right)^2$$

Pour une proportion, dans le cas le plus défavorable $p=0{,}5$ : $n\ \ge\ \dfrac{z^2}{4e^2}$.

:::exemple Dimensionner un sondage
Pour une marge d'erreur de $\pm3$ points à 95 % : $n\ge\dfrac{1{,}96^2}{4\times 0{,}03^2}=1\,067{,}1$, soit **1 068 personnes**.
:::

:::examen Question type
« Sur 400 clients, 120 sont satisfaits. Donner un intervalle de confiance à 95 % de la proportion de clients satisfaits. » → $\hat p=0{,}30$, erreur-type $\sqrt{\frac{0{,}3\times0{,}7}{400}}=0{,}0229$, marge $0{,}0449$, $IC=[25{,}5\ \%;\ 34{,}5\ \%]$.
:::
