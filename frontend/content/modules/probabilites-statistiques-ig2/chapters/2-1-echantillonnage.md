## 2.1.1 Vocabulaire

| Terme | Définition | Notation |
|---|---|---|
| **Population** | Ensemble des individus étudiés, de taille $N$ | $N$ |
| **Échantillon** | Partie de la population effectivement observée, de taille $n$ | $n$ |
| **Paramètre** | Valeur **inconnue** qui décrit la population | $\mu,\ \sigma,\ p$ |
| **Statistique** (estimation) | Valeur **calculée** sur l'échantillon | $\bar x,\ s,\ \hat p$ |

Le but est d'utiliser les statistiques pour dire quelque chose des paramètres. Mais deux échantillons différents donnent deux valeurs différentes : une statistique est elle-même une **variable aléatoire**, dont il faut connaître la loi. C'est la **distribution d'échantillonnage**.

## 2.1.2 L'échantillonnage aléatoire simple

Dans un **échantillonnage aléatoire simple** (EAS), chaque échantillon possible a la **même probabilité** d'être choisi.

| Mode de tirage | Population | Remarques |
|---|---|---|
| **Avec remise** (ou population infinie) | Un individu peut être tiré plusieurs fois ; les tirages sont indépendants | Cas traité le plus souvent : production d'une machine, grande population |
| **Sans remise** (population finie) | Un individu n'est tiré qu'une fois | Il faut parfois un facteur de correction |

:::exemple Population finie de 5 éléments A, B, C, D, E : échantillons de taille 2
Sans remise et sans tenir compte de l'ordre, il y a $C(5,2)=10$ échantillons :

AB, AC, AD, AE, BC, BD, BE, CD, CE, DE

Chacun a la probabilité $\frac1{10}=0{,}1$.
:::

## 2.1.3 Utiliser une table de nombres aléatoires

On numérote les individus : $1\to A,\ 2\to B,\ 3\to C,\ 4\to D,\ 5\to E$. On lit les chiffres de gauche à droite en **ignorant** ceux qui ne correspondent à aucun individu ($0$, $6$, $7$, $8$, $9$) et, pour un tirage sans remise, les **répétitions**.

Chiffres : `8 0 5 7 5 3 2`

| Chiffre | Décision |
|---|---|
| 8 | ignoré (hors de 1 à 5) |
| 0 | ignoré |
| 5 | retenu : **E** |
| 7 | ignoré |
| 5 | ignoré (déjà tiré) |
| 3 | retenu : **C** |

L'échantillon de taille 2 est donc **{C, E}**. (L'ordre n'a pas d'importance dans un échantillon : EC = CE.)

:::attention Si les tirages se faisaient avec remise
Le deuxième 5 serait accepté et l'échantillon serait (E, E). Il faut donc toujours préciser si le tirage est avec ou sans remise.
:::

## 2.1.4 Distribution d'échantillonnage de la moyenne

Soit une population de moyenne $\mu$ et d'écart-type $\sigma$. On prélève des échantillons de taille $n$ et on note $\bar X$ la moyenne de l'échantillon.

$$E(\bar X)=\mu\qquad \sigma(\bar X)=\frac{\sigma}{\sqrt n}$$

- La moyenne des moyennes d'échantillons est égale à la moyenne de la population ($\bar X$ est « sans biais »).
- L'écart-type est **divisé par $\sqrt n$** : plus l'échantillon est grand, moins la moyenne fluctue.
- Tirage **sans remise** dans une population finie : on multiplie par le **facteur de correction** $\sqrt{\dfrac{N-n}{N-1}}$ (négligeable si $n$ est petit devant $N$).

## 2.1.5 Le théorème central limite

:::retenir Théorème central limite (TCL)
Si $n$ est assez grand (en pratique $n\ge 30$), alors, **quelle que soit la loi de la population**,

$$\bar X\ \approx\ N\!\left(\mu,\ \frac{\sigma}{\sqrt n}\right)$$

Si la population est elle-même normale, $\bar X$ est exactement normale pour tout $n$.
:::

:::exemple Les billes d'une machine
Une machine fabrique des billes de diamètre moyen $\mu=40$ mm et d'écart-type $\sigma=1$ mm (la production est considérée comme infinie). On contrôle par échantillons de $n=100$ billes. (L'énoncé d'origine écrit « 40 m » : c'est une faute de frappe pour 40 mm.)

1. $\sigma(\bar X)=\dfrac{1}{\sqrt{100}}=0{,}1$ mm ;
2. $n\ge 30$ : $\bar X\sim N(40;\,0{,}1)$ ;
3. $P(\bar X\ge 40)=P(T\ge 0)=0{,}5$, ce qui est logique car 40 est la moyenne.

Pour aller plus loin : $P(\bar X\ge 40{,}2)=P\bigl(T\ge \tfrac{0{,}2}{0{,}1}\bigr)=1-\Pi(2)\approx 0{,}0228$. Une moyenne d'échantillon aussi éloignée est très rare : elle ferait douter de la machine.
:::

## 2.1.6 Distribution d'échantillonnage d'une proportion

Soit $p$ la proportion d'individus ayant un caractère dans la population et $\hat p$ la proportion observée dans un échantillon de taille $n$. Alors

$$E(\hat p)=p\qquad \sigma(\hat p)=\sqrt{\frac{p(1-p)}{n}}$$

et, si $n\ge 30$, $np\ge 5$ et $n(1-p)\ge 5$, $\hat p$ suit approximativement $N\!\left(p,\ \sqrt{\dfrac{p(1-p)}{n}}\right)$.

:::exemple Les caisses de 1 000 pièces
Une machine produit 4 % de pièces défectueuses ; les caisses contiennent 1 000 pièces. Conditions : $np=40\ge5$ et $nq=960\ge5$.

$\sigma(\hat p)=\sqrt{\dfrac{0{,}04\times0{,}96}{1000}}\approx 0{,}0062$, donc $\hat p\sim N(0{,}04;\,0{,}0062)$.

- Proportion supérieure à 2 % : $P(\hat p>0{,}02)=P(T>-3{,}23)=\Pi(3{,}23)\approx 0{,}9994$ ;
- Proportion inférieure à 5 % : $P(\hat p<0{,}05)=P(T<1{,}61)=\Pi(1{,}61)\approx 0{,}947$ (le corrigé arrondit $z$ à $1{,}62$ et trouve $0{,}9474$).
:::

:::examen Question type
« Une population a pour moyenne 50 et écart-type 10. On prélève des échantillons de 64. Donner la loi de $\bar X$ et $P(\bar X>52)$. » → $\sigma(\bar X)=\frac{10}{8}=1{,}25$ ; $\bar X\sim N(50;\,1{,}25)$ ; $t=\frac{52-50}{1{,}25}=1{,}6$ ; $P=1-\Pi(1{,}6)\approx 0{,}0548$.
:::
