## 1.3.1. Le mode

Le **mode** $M_o$ est la valeur (ou la modalité) la plus fréquente dans une série. C'est le seul indicateur de tendance centrale calculable pour un caractère **qualitatif**.

Pour une série de valeurs discrètes toutes différentes, le mode ne peut évidemment pas être déterminé (aucune valeur ne se répète). Pour des données groupées en classes, on parle de **classe modale** : la classe de plus forte densité (effectif rapporté à l'amplitude, voir chapitre 1.2). Le mode est alors estimé à l'intérieur de cette classe.

:::attention Un piège classique
Si toutes les valeurs d'une série sont différentes, le mode **ne peut pas être déterminé** (il n'y a pas de valeur qui se répète plus que les autres) — ce n'est pas la même chose que « le mode vaut 0 ».
:::

## 1.3.2. La médiane

La **médiane** $M_e$ est la valeur qui partage la série, triée par ordre croissant, en deux parties égales : 50 % des observations lui sont inférieures ou égales, 50 % lui sont supérieures ou égales.

**Série de données brutes (non groupées), $N$ valeurs triées :**

- $N$ impair : $M_e$ est la valeur de rang $\dfrac{N+1}{2}$.
- $N$ pair : $M_e$ est la moyenne des deux valeurs centrales, de rangs $\dfrac{N}{2}$ et $\dfrac{N}{2}+1$.

**Série groupée en classes :** on repère la **classe médiane**, celle où l'effectif cumulé croissant atteint $\dfrac{N}{2}$ pour la première fois, puis on interpole linéairement à l'intérieur de cette classe.

:::exemple Médiane d'une petite série
Notes de 10 étudiants, triées : 06, 09, 10, 11, 12, 14, 14, 15, 17, 18. $N=10$ est pair, donc $M_e = \dfrac{12+14}{2} = 13$.
:::

## 1.3.3. La moyenne arithmétique

La **moyenne** $\bar{x}$ est la somme des valeurs divisée par leur nombre.

- Série brute : $\bar{x} = \dfrac{1}{N}\displaystyle\sum_{i=1}^{N} x_i$
- Série avec effectifs (ou classes, via le centre de classe) : $\bar{x} = \dfrac{1}{N}\displaystyle\sum_{i=1}^{k} n_i x_i$, dite **moyenne pondérée**.

:::exemple Moyenne pondérée
Reprenons la classe de salaire $[1600-1800[$, centre $x_i=1700$, effectif $n_i=182$ : sa contribution à la somme pondérée est $n_i x_i = 182 \times 1700 = 309\,400$. On additionne cette contribution à celle de toutes les autres classes, puis on divise par l'effectif total $N$ pour obtenir $\bar{x}$.
:::

**Une propriété utile : la moyenne après ajout d'observations.** Si une population de $N_1$ individus de moyenne $\bar{x}_1$ reçoit $N_2$ nouveaux individus de moyenne $\bar{x}_2$, la nouvelle moyenne globale est :

$$\bar{x} = \dfrac{N_1 \bar{x}_1 + N_2 \bar{x}_2}{N_1 + N_2}$$

:::exemple Appliquer la formule
98 logements à 50 000 F en moyenne, plus 2 nouveaux logements (40 000 F et 260 000 F, soit une moyenne de 150 000 F pour ces 2-là) : $\bar{x} = \dfrac{98 \times 50\,000 + 2 \times 150\,000}{100} = \dfrac{4\,900\,000+300\,000}{100} = 52\,000$ F.
:::

## 1.3.4. Comparer mode, médiane et moyenne

| Indicateur | Calculable pour | Sensibilité aux valeurs extrêmes |
|---|---|---|
| **Mode** | Qualitatif et quantitatif | Aucune (ignore les valeurs non modales) |
| **Médiane** | Quantitatif (et qualitatif ordinal, par le rang) | Faible : seul le rang compte, pas l'écart |
| **Moyenne** | Quantitatif uniquement | Forte : une valeur extrême déplace la moyenne |

:::attention La moyenne est-elle plus « robuste » que la médiane ?
Non, c'est l'inverse : la **médiane est plus robuste** (moins sensible aux valeurs extrêmes ou aberrantes), car elle ne dépend que du rang des observations. La moyenne, elle-même, est sensible à toute valeur extrême, comme le montre l'exemple de la villa luxueuse à 260 000 F : elle fait fortement monter la moyenne du quartier.
:::

:::retenir À retenir du chapitre
Le mode est l'unique indicateur disponible pour un caractère qualitatif ; la médiane partage la série en deux effectifs égaux et résiste aux valeurs extrêmes ; la moyenne (éventuellement pondérée par les effectifs) résume l'ensemble des valeurs mais se laisse influencer par les cas extrêmes.
:::
