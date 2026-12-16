## 1.3.1 La loi uniforme

$X$ suit la **loi uniforme** sur $[a,b]$ quand toutes les valeurs de l'intervalle sont « équiprobables » :

$$f(x)=\begin{cases}\dfrac{1}{b-a} & a\le x\le b\\[2mm] 0 & \text{sinon}\end{cases}\qquad E(X)=\frac{a+b}{2},\quad V(X)=\frac{(b-a)^2}{12}$$

La probabilité d'un sous-intervalle $[c,d]\subset[a,b]$ est proportionnelle à sa longueur : $P(c\le X\le d)=\dfrac{d-c}{b-a}$.

:::exemple $X$ uniforme sur $[2,5]$
- Densité : $f(x)=\frac13$ sur $[2,5]$.
- $P(3\le X\le 4)=\frac{4-3}{5-2}=\frac13$.
- $E(X)=\frac{2+5}{2}=3{,}5$ et $V(X)=\frac{3^2}{12}=0{,}75$.
:::

:::exemple Temps d'attente sur $[0,\alpha]$
Pour un temps d'attente uniforme sur $[0,\alpha]$ : $P(a\le X\le b)=\dfrac{b-a}{\alpha}$.
:::

## 1.3.2 La loi exponentielle

Elle modélise la **durée de vie** ou le **temps d'attente** jusqu'à un événement aléatoire (panne, arrivée d'un appel…). Avec le paramètre (taux) $\lambda>0$ :

$$f(x)=\lambda e^{-\lambda x}\ (x\ge 0),\qquad F(x)=1-e^{-\lambda x},\qquad E(X)=\frac1\lambda,\quad \sigma(X)=\frac1\lambda$$

| Quantité | Formule |
|---|---|
| $P(X>x)$ | $e^{-\lambda x}$ |
| $P(a<X<b)$ | $e^{-\lambda a}-e^{-\lambda b}$ |

:::retenir Espérance = écart-type
Pour la loi exponentielle, $E(X)=\sigma(X)=\dfrac1\lambda$. Si l'espérance est 10 ans, alors $\lambda=0{,}1$ et l'écart-type est aussi 10 ans.
:::

:::exemple Durée de vie d'un composant d'espérance 10 ans
$\lambda=0{,}1$ ; $f(x)=0{,}1\,e^{-0{,}1x}$ ; $F(x)=1-e^{-0{,}1x}$ ; $\sigma=10$.

- $P(X>5)=e^{-0{,}5}\approx 0{,}6065$ ;
- $P(X>10)=e^{-1}\approx 0{,}3679$ ;
- $P(5<X<10)=0{,}6065-0{,}3679\approx 0{,}2387$ (le corrigé arrondit à $0{,}2386$).
:::

## 1.3.3 La propriété « sans mémoire »

$$P(X>s+t\mid X>s)=P(X>t)$$

Un composant qui fonctionne déjà depuis 8 ans a la **même** probabilité de survivre 5 années supplémentaires qu'un composant neuf :

$$P(X>13\mid X>8)=\frac{e^{-1{,}3}}{e^{-0{,}8}}=e^{-0{,}5}\approx 0{,}6065\qquad P(X>18\mid X>8)=e^{-1}\approx 0{,}3679$$

:::attention Un modèle, pas la réalité
Un vrai composant s'use, mais la loi exponentielle convient pour modéliser des **pannes aléatoires indépendantes de l'âge** (coupure de courant soudaine, par exemple). L'« oubli » de l'âge est une propriété du modèle.
:::

## 1.3.4 Lien avec la loi de Poisson

Si le nombre d'événements par unité de temps suit une loi de Poisson de paramètre $\lambda$, alors le **temps entre deux événements consécutifs** suit une loi exponentielle de paramètre $\lambda$. Poisson compte, l'exponentielle mesure l'attente.

:::examen Question type
« La durée de vie d'une lampe suit une loi exponentielle d'espérance 2 000 h. Probabilité qu'elle dure plus de 1 000 h ? » → $\lambda=\frac1{2000}$, $P(X>1000)=e^{-0{,}5}\approx 0{,}6065$.
:::
