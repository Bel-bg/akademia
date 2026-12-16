## 1.4.1 La loi normale (Laplace-Gauss)

$X$ suit la **loi normale** $N(\mu,\sigma)$ si sa densité est la « courbe en cloche » :

$$f(x)=\frac{1}{\sigma\sqrt{2\pi}}\exp\!\left(-\frac{(x-\mu)^2}{2\sigma^2}\right),\qquad E(X)=\mu,\quad \sigma(X)=\sigma$$

Elle est **symétrique** autour de $\mu$. C'est la loi la plus importante de la statistique, car elle apparaît chaque fois qu'on additionne beaucoup de petits effets indépendants (théorème central limite).

## 1.4.2 La loi normale centrée réduite

$T\sim N(0,1)$ est la loi de référence. On note $\Pi(t)=P(T\le t)$ sa fonction de répartition, donnée par la **table**.

Propriétés de symétrie :

$$\Pi(-t)=1-\Pi(t)\qquad P(|T|\le t)=2\Pi(t)-1\qquad P(|T|>t)=2\bigl(1-\Pi(t)\bigr)$$

| Valeur de $t$ | $\Pi(t)$ | Usage |
|---|---|---|
| $1$ | $0{,}8413$ | |
| $1{,}645$ | $0{,}95$ | seuil unilatéral 5 % ou IC à 90 % |
| $1{,}96$ | $0{,}975$ | IC à 95 % |
| $2$ | $0{,}9772$ | |
| $2{,}576$ | $0{,}995$ | IC à 99 % |

:::exemple Probabilités avec $T\sim N(0,1)$
- $P(-1<T<2)=\Pi(2)-\Pi(-1)=0{,}9772-0{,}1587\approx 0{,}8185$ (valeur exacte $0{,}8186$ : l'écart vient de l'arrondi de la table) ;
- $P(-1\le T<1)=2\Pi(1)-1\approx 0{,}6827$ ;
- $h$ tel que $P(|T|\le h)=0{,}95$ : $2\Pi(h)-1=0{,}95$, donc $\Pi(h)=0{,}975$ et $h\approx 1{,}96$ ;
- $P(|T|>t)=2\bigl(1-\Pi(t)\bigr)$.
:::

## 1.4.3 Se ramener à la loi centrée réduite

Pour calculer avec $X\sim N(\mu,\sigma)$ on **standardise** :

$$T=\frac{X-\mu}{\sigma}\sim N(0,1)\qquad\text{donc}\qquad P(X\le x)=\Pi\!\left(\frac{x-\mu}{\sigma}\right)$$

:::retenir La méthode en trois temps
1. **Identifier** $\mu$ et $\sigma$ ;
2. **Standardiser** : $t=\frac{x-\mu}{\sigma}$ ;
3. **Lire** $\Pi(t)$ dans la table, en utilisant la symétrie pour les valeurs négatives.
:::

Quelques repères : environ **68 %** des valeurs sont dans $[\mu-\sigma,\mu+\sigma]$, **95 %** dans $[\mu-1{,}96\sigma,\ \mu+1{,}96\sigma]$ et **99,7 %** dans $[\mu-3\sigma,\ \mu+3\sigma]$.

## 1.4.4 Somme de variables normales indépendantes

Si $X_1\sim N(\mu_1,\sigma_1)$ et $X_2\sim N(\mu_2,\sigma_2)$ sont **indépendantes**, alors

$$X_1+X_2\sim N\!\left(\mu_1+\mu_2,\ \sqrt{\sigma_1^2+\sigma_2^2}\right)$$

:::exemple La société forestière THANRY SA
Deux ateliers indépendants, à production journalière normale : atelier 1 de moyenne 2 000 t et d'écart-type 150 t, atelier 2 de moyenne 3 000 t et d'écart-type 200 t. Probabilité que la production totale n'excède pas 5 200 t ?

- Moyenne totale : $2000+3000=5000$ t ;
- Variance totale : $150^2+200^2=62\,500$, donc écart-type $=250$ t ;
- $P(S\le 5200)=\Pi\!\left(\dfrac{5200-5000}{250}\right)=\Pi(0{,}8)\approx 0{,}7881$.

Environ **79 %** de chances que la production totale ne dépasse pas 5 200 t.
:::

:::attention Ne pas additionner les écarts-types
$150+200=350$ serait faux : ce sont les **variances** qui s'ajoutent ($62\,500$), d'où $\sigma=250$.
:::

## 1.4.5 Approximation de la binomiale par la normale

Quand $n$ est grand et que $np\ge 5$ et $nq\ge 5$, $B(n,p)$ est approchée par $N\!\left(np,\ \sqrt{npq}\right)$. On l'utilise surtout pour les **proportions** d'échantillon (chapitre suivant).

:::examen Question type
« La note à un test suit $N(12;\,3)$. Quelle proportion d'étudiants a plus de 15 ? » → $t=\frac{15-12}{3}=1$, $P(X>15)=1-\Pi(1)\approx 0{,}1587$.
:::
