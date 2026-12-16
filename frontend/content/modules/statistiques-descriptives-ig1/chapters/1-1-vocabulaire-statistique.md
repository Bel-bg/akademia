## 1.1.1. Statistique : discipline et informations chiffrées

Le mot « statistique » a deux sens à distinguer dès le départ. Au singulier, **la statistique** est une discipline scientifique : l'ensemble des méthodes de collecte, d'organisation, de résumé et d'interprétation de données chiffrées. Au pluriel, **des statistiques** désignent les informations chiffrées elles-mêmes (le nombre d'étudiants inscrits à l'ENEAM, le salaire moyen d'une entreprise...).

La **statistique descriptive**, objet de ce module, se limite à résumer et présenter des données déjà recueillies, sans chercher à généraliser les résultats à une population plus large (ce dernier objectif relève de la statistique inférentielle, vue plus tard).

On utilise la statistique dans des domaines très variés : l'économie (inflation, chômage), la démographie (recensements), la médecine (essais cliniques), le marketing (études de satisfaction), le sport, ou encore l'informatique (analyse de données, intelligence artificielle).

## 1.1.2. Population, individu, échantillon

- La **population statistique** est l'ensemble des éléments sur lesquels porte l'étude.
- Un **individu** (ou unité statistique) est un élément de cette population.
- Un **échantillon** est une partie de la population, retenue pour l'étude lorsqu'on ne peut pas (ou ne veut pas) observer la population entière.

:::exemple Identifier population, individu et échantillon
Une enquête est menée auprès de 400 bacheliers sur leurs préférences de filière. Ici, la **population statistique** est l'ensemble des bacheliers considérés, un **individu** est un bachelier précis, et si l'enquête n'a interrogé que 400 bacheliers parmi un total plus grand, ces 400 personnes forment un **échantillon**.
:::

## 1.1.3. Caractère et variable statistique

Un **caractère** (ou variable statistique) est la propriété étudiée chez chaque individu. On distingue deux grandes natures de caractères.

| Type de caractère | Définition | Exemples |
|---|---|---|
| **Qualitatif** | Les valeurs (appelées **modalités**) ne sont pas des nombres | Sexe, mention au BAC, mode de logement |
| **Quantitatif** | Les valeurs sont des nombres, résultats d'un comptage ou d'une mesure | Salaire, note, durée de transfert |

Un caractère qualitatif peut être **nominal** (les modalités ne sont pas ordonnées : sexe, filière) ou **ordinal** (les modalités suivent un ordre naturel : mention au BAC, niveau de satisfaction).

Un caractère quantitatif peut être **discret** (les valeurs possibles sont isolées, généralement des entiers : nombre d'enfants, nombre de fautes) ou **continu** (les valeurs peuvent prendre n'importe quelle valeur dans un intervalle : taille, durée, salaire).

:::attention Qualitatif ordinal n'est pas quantitatif
Une mention au BAC (Passable, Assez Bien, Bien, Très Bien) suit un ordre, mais ce n'est **pas** un nombre : on ne peut pas calculer une « moyenne des mentions » au sens arithmétique. C'est un caractère qualitatif ordinal, pas quantitatif.
:::

## 1.1.4. Effectifs et fréquences

Pour une modalité ou une valeur $x_i$ d'un caractère :

- l'**effectif** $n_i$ est le nombre d'individus qui présentent cette modalité ou cette valeur ;
- la **fréquence** $f_i = \dfrac{n_i}{N}$ est la proportion d'individus concernés, où $N = \sum n_i$ est l'effectif total ;
- la **fréquence relative en pourcentage** est $f_i \times 100$.

La somme des effectifs vaut toujours l'effectif total $N$, et la somme des fréquences vaut toujours 1 (ou 100 %).

:::exemple Calculer une fréquence
Sur 189 étudiants interrogés sur leur mode de logement, 83 vivent en résidence universitaire. La fréquence est $f = \dfrac{83}{189} \approx 0{,}439$, soit environ **43,9 %**.
:::

## 1.1.5. Effectifs cumulés

Lorsque les valeurs d'un caractère quantitatif (ou d'un caractère qualitatif ordinal) peuvent être ordonnées, on peut calculer :

- l'**effectif cumulé croissant** $N_i^{\uparrow}$ : le nombre d'individus dont la valeur est inférieure ou égale à $x_i$ ;
- l'**effectif cumulé décroissant** $N_i^{\downarrow}$ : le nombre d'individus dont la valeur est supérieure ou égale à $x_i$.

Ces cumuls serviront plus loin à déterminer la médiane et les quantiles (chapitres 1.3 et 1.4).

:::retenir À retenir du chapitre
Une population est un ensemble d'individus ; un caractère est qualitatif (nominal/ordinal) ou quantitatif (discret/continu) ; un effectif compte, une fréquence proportionne ; les cumuls ordonnent la série pour préparer les indicateurs de synthèse.
:::
