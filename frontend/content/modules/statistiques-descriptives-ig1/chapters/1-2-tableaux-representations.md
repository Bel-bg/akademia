## 1.2.1. Le tableau statistique

Une série statistique brute (la liste des valeurs observées, individu par individu) est difficile à lire. On la résume dans un **tableau statistique**, qui associe à chaque modalité ou valeur son effectif (et éventuellement sa fréquence).

Pour un caractère discret à peu de valeurs distinctes, chaque valeur $x_i$ reçoit sa propre ligne. Pour un caractère continu (ou discret à très nombreuses valeurs), on regroupe les observations en **classes**.

## 1.2.2. Les classes et leurs caractéristiques

Une classe est un intervalle $[b_{i-1} \, ; \, b_i[$ qui regroupe toutes les valeurs comprises entre deux **bornes**. On lui associe plusieurs grandeurs :

| Grandeur | Définition | Formule |
|---|---|---|
| **Centre de classe** $x_i$ | Valeur représentative de la classe | $x_i = \dfrac{b_{i-1}+b_i}{2}$ |
| **Amplitude** $a_i$ | Largeur de la classe | $a_i = b_i - b_{i-1}$ |
| **Effectif** $n_i$ | Nombre d'individus dans la classe | — |
| **Densité** | Effectif rapporté à l'amplitude (utile si les classes n'ont pas toutes la même largeur) | $d_i = \dfrac{n_i}{a_i}$ |

:::exemple Compléter un tableau de classes
Pour la classe de salaire $[1600 - 1800[$ avec un effectif $n_i = 182$ : le centre de classe est $x_i = \frac{1600+1800}{2} = 1700$, et l'amplitude est $a_i = 1800 - 1600 = 200$.
:::

Pour les calculs de tendance centrale et de dispersion vus aux chapitres 1.3 et 1.4, on travaille à partir du **centre de classe**, en acceptant une approximation : on suppose que les valeurs sont uniformément réparties à l'intérieur de chaque classe.

## 1.2.3. Effectifs et fréquences cumulés dans un tableau de classes

Comme au chapitre précédent, on calcule des effectifs cumulés croissants ($N_i^{\uparrow}$) et décroissants ($N_i^{\downarrow}$), classe après classe, en additionnant progressivement les effectifs. Ces colonnes sont indispensables pour localiser la médiane et les quantiles (chapitres 1.3 et 1.4) sans recalculer la série à chaque fois.

:::attention Attention à la borne
Un cumul croissant à la borne supérieure d'une classe $[b_{i-1}\,;\,b_i[$ compte les individus dont la valeur est **strictement inférieure à $b_i$**, puisque la classe suivante commence précisément à $b_i$ (inclus).
:::

## 1.2.4. Choisir une représentation graphique

Le bon graphique dépend de la **nature** du caractère étudié.

| Représentation | Adaptée à | Principe |
|---|---|---|
| **Diagramme en bâtons** | Qualitatif ou quantitatif discret | Une barre (sans largeur porteuse de sens) par modalité, de hauteur proportionnelle à l'effectif |
| **Diagramme circulaire** (camembert) | Qualitatif, surtout nominal | Secteurs d'angle proportionnel à la fréquence : $\theta_i = f_i \times 360°$ |
| **Histogramme** | Quantitatif continu (classes) | Rectangles **accolés**, dont la **surface** (et non la hauteur seule si les classes sont inégales) est proportionnelle à l'effectif |
| **Boxplot** (boîte à moustaches) | Quantitatif (discret ou continu) | Résume médiane, quartiles et valeurs extrêmes en un seul schéma compact |

:::attention Histogramme ≠ diagramme en bâtons
Dans un histogramme, les rectangles sont **accolés** (il n'y a pas d'espace entre eux) car la variable est continue : il n'existe pas de « trou » entre deux classes consécutives. Dans un diagramme en bâtons, un espace entre les barres est au contraire logique, puisque les modalités sont distinctes et non continues.
:::

:::exemple Camembert ou boxplot ?
Peut-on tracer le diagramme circulaire d'une variable « mention au BAC » ? Oui : c'est un caractère qualitatif, les secteurs peuvent représenter chaque mention. Peut-on tracer son boxplot ? Non : le boxplot exige une variable quantitative (il utilise la médiane et les quartiles, qui supposent de calculer une position numérique), ce qu'une mention n'est pas.
:::

## 1.2.5. Lire un boxplot

Le boxplot affiche cinq valeurs clés d'une série quantitative, du minimum au maximum :

Minimum — $Q_1$ (1er quartile) — Médiane — $Q_3$ (3e quartile) — Maximum

La boîte représente l'**écart interquartile** ($Q_3 - Q_1$), qui contient 50 % des observations centrales ; les « moustaches » s'étendent vers les valeurs extrêmes (parfois jusqu'à des bornes au-delà desquelles une observation est considérée comme une valeur atypique).

:::retenir À retenir du chapitre
Un tableau de classes se complète avec centre, amplitude et effectifs cumulés ; le choix du graphique dépend de la nature du caractère (bâtons pour le qualitatif/discret, histogramme pour le continu, camembert pour le qualitatif, boxplot pour le quantitatif).
:::
