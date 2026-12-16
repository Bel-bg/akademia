## 1.4.1. Pourquoi un indicateur de tendance centrale ne suffit pas

Deux séries peuvent avoir exactement la même moyenne tout en étant très différentes : l'une resserrée autour de cette moyenne, l'autre très étalée. Un **indicateur de dispersion** mesure l'ampleur de cet étalement, et complète toujours un indicateur de tendance centrale dans une analyse statistique.

## 1.4.2. L'étendue

L'**étendue** est l'indicateur de dispersion le plus simple : $e = x_{max} - x_{min}$. Facile à calculer, elle a le défaut de ne dépendre que des deux valeurs extrêmes et d'ignorer totalement la répartition des valeurs intermédiaires.

## 1.4.3. La variance et l'écart-type

La **variance** $V(x)$ mesure la moyenne des carrés des écarts à la moyenne :

$$V(x) = \dfrac{1}{N}\sum_{i=1}^{N} n_i (x_i - \bar{x})^2$$

On élève les écarts au carré pour éviter qu'un écart positif et un écart négatif ne s'annulent dans la somme. Cette formule dite « forme développée » est souvent plus pratique au calcul :

$$V(x) = \dfrac{1}{N}\sum_{i=1}^{N} n_i x_i^2 \; - \; \bar{x}^2$$

:::exemple Retrouver la formule développée
En développant $(x_i-\bar{x})^2 = x_i^2 - 2x_i\bar{x} + \bar{x}^2$, puis en sommant terme à terme et en utilisant $\frac{1}{N}\sum n_i x_i = \bar{x}$, les termes en $\bar x$ se recombinent pour donner $V(x) = \frac{1}{N}\sum n_i x_i^2 - \bar{x}^2$ : la moyenne des carrés moins le carré de la moyenne.
:::

La variance s'exprime dans le **carré** de l'unité de la variable (des francs² pour un salaire), ce qui la rend peu lisible directement. On lui préfère donc :

$$\sigma = \sqrt{V(x)}$$

appelé **écart-type**, qui revient dans l'unité d'origine et s'interprète comme l'écart « typique » à la moyenne.

## 1.4.4. Le coefficient de variation

Pour comparer la dispersion de deux séries exprimées dans des unités différentes (ou de moyennes très différentes), on utilise le **coefficient de variation** :

$$CV = \dfrac{\sigma}{\bar{x}}$$

souvent exprimé en pourcentage. Plus $CV$ est faible, plus la population est **homogène** relativement à sa moyenne.

:::attention Pourquoi pas comparer directement les écart-types ?
Un écart-type de 500 F sur un salaire moyen de 2 000 F ($CV = 25\%$) ne traduit pas la même dispersion relative qu'un écart-type de 500 F sur un salaire moyen de 100 000 F ($CV = 0{,}5\%$). Comparer les écarts-types bruts serait trompeur dès que les moyennes diffèrent.
:::

## 1.4.5. Quartiles, déciles et le rapport D9/D1

Comme pour la médiane (qui est aussi appelée **second quartile**, $Q_2$), on peut découper une série triée en parts égales :

| Découpage | Nombre de points | Notation |
|---|---|---|
| Quartiles | 3 points, 4 parts de 25 % | $Q_1, Q_2 (=M_e), Q_3$ |
| Déciles | 9 points, 10 parts de 10 % | $D_1, D_2, \ldots, D_9$ |

Le **rapport interdécile** $\dfrac{D_9}{D_1}$ compare la valeur en dessous de laquelle se trouvent les 90 % d'observations les plus faibles à celle en dessous de laquelle se trouvent les 10 % les plus faibles. Plus ce rapport est proche de 1, plus la population est homogène ; plus il est élevé, plus les extrêmes (hauts et bas) sont éloignés.

:::exemple Interpréter D9/D1
Pour une distribution de salaires où $D_9/D_1 \approx 4$, les salaires les plus élevés (parmi les 10 % du haut) sont environ 4 fois supérieurs aux salaires les plus faibles (parmi les 10 % du bas) : la population est loin d'être homogène sur ce critère.
:::

:::retenir À retenir du chapitre
L'étendue est rapide mais fragile ; la variance (moyenne des carrés des écarts) et l'écart-type (sa racine carrée) sont les indicateurs de référence ; le coefficient de variation compare des dispersions relatives ; le rapport D9/D1 complète l'analyse en comparant les extrêmes de la distribution.
:::
