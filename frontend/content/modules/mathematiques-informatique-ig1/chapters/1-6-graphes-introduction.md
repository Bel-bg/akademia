## 1.6.1. Qu'est-ce qu'un graphe ?

Un **graphe** $G = (S, A)$ est constitué d'un ensemble de **sommets** $S$ (ou nœuds) et d'un ensemble d'**arêtes** $A$ reliant certains sommets entre eux. Les graphes modélisent des situations de réseau : routes entre villes, liens entre pages web, dépendances entre tâches, connexions dans un réseau social, etc.

On distingue :

- le **graphe non orienté**, où une arête $\{x,y\}$ relie $x$ et $y$ **sans sens privilégié** (si $x$ est relié à $y$, alors $y$ est relié à $x$) ;
- le **graphe orienté**, où un **arc** $(x,y)$ va **de $x$ vers $y$** uniquement (une route à sens unique, par exemple).

:::exemple Choisir le bon type de graphe
Un réseau d'amitiés sur un réseau social symétrique (« si A est ami avec B, B est ami avec A ») se modélise par un graphe **non orienté**. Un réseau d'abonnements (« A suit B » sans que B suive forcément A) se modélise par un graphe **orienté**.
:::

## 1.6.2. Degré d'un sommet

Dans un graphe non orienté, le **degré** d'un sommet $x$, noté $d(x)$, est le nombre d'arêtes qui lui sont reliées. La somme des degrés de tous les sommets est toujours **paire**, car chaque arête contribue exactement 2 au total (une fois pour chacune de ses deux extrémités) :

$$\sum_{x \in S} d(x) = 2 \times |A|$$

Dans un graphe orienté, on distingue le **degré sortant** (nombre d'arcs qui partent de $x$) et le **degré entrant** (nombre d'arcs qui arrivent sur $x$).

:::exemple Calculer des degrés
Dans un graphe non orienté à 4 sommets A, B, C, D avec les arêtes {A,B}, {A,C}, {B,C}, {C,D} : $d(A)=2$, $d(B)=2$, $d(C)=3$, $d(D)=1$. Somme des degrés $= 2+2+3+1=8 = 2 \times 4$ arêtes, ce qui confirme la formule.
:::

## 1.6.3. Chemin, cycle, connexité

Un **chemin** dans un graphe est une suite de sommets consécutifs reliés par des arêtes (ou des arcs, pour un graphe orienté, dans le bon sens). La **longueur** d'un chemin est son nombre d'arêtes. Un **cycle** est un chemin dont le premier et le dernier sommet coïncident, sans répéter d'autre sommet au passage.

Un graphe (non orienté) est **connexe** s'il existe un chemin entre **toute** paire de sommets : on peut aller de n'importe quel sommet à n'importe quel autre en suivant des arêtes.

:::exemple Graphe connexe ou non ?
Un graphe à 5 sommets {A, B, C, D, E} avec les arêtes {A,B}, {B,C} et {D,E} n'est **pas connexe** : il existe un chemin de A à C, mais aucun chemin ne relie, par exemple, A et D. Le graphe se compose de deux parties séparées (on dit deux **composantes connexes**) : {A,B,C} et {D,E}.
:::

## 1.6.4. Représenter un graphe : la matrice d'adjacence

Pour manipuler un graphe en informatique, une représentation courante est la **matrice d'adjacence** : un tableau carré $n \times n$ (pour $n$ sommets), où la case $(i,j)$ vaut 1 si une arête relie le sommet $i$ au sommet $j$, et 0 sinon.

:::exemple Construire une matrice d'adjacence
Pour le graphe non orienté {A,B}, {A,C}, {B,C} sur les sommets A, B, C (ordre A, B, C) :

| | A | B | C |
|---|---|---|---|
| **A** | 0 | 1 | 1 |
| **B** | 1 | 0 | 1 |
| **C** | 1 | 1 | 0 |

La matrice est **symétrique** : c'est une caractéristique systématique des graphes non orientés, car si $i$ est relié à $j$, alors $j$ est relié à $i$.
:::

:::attention Graphe orienté : une matrice non symétrique
Pour un graphe **orienté**, la case $(i,j)$ vaut 1 s'il existe un arc **de $i$ vers $j$**, indépendamment de l'existence d'un arc dans l'autre sens. La matrice d'un graphe orienté n'a donc **aucune raison d'être symétrique**.
:::

## 1.6.5. Quelques usages des graphes en informatique

Les graphes sont omniprésents en informatique : un réseau informatique (sommets = machines, arêtes = liaisons), le web (sommets = pages, arcs = liens hypertextes), un plan de métro (sommets = stations, arêtes = tronçons), une base de données relationnelle (sommets = tables, arêtes = clés étrangères), ou encore un arbre de dépendances de logiciels. Les algorithmes de parcours de graphe (DFS, BFS) et de plus court chemin, étudiés dans le module d'intelligence artificielle, s'appuient directement sur ce vocabulaire.

:::retenir À retenir du chapitre
Un graphe est fait de sommets et d'arêtes (non orienté) ou d'arcs (orienté) ; la somme des degrés vaut toujours deux fois le nombre d'arêtes ; un graphe connexe relie toute paire de sommets par un chemin ; la matrice d'adjacence représente un graphe numériquement, symétrique pour un graphe non orienté, pas nécessairement pour un graphe orienté.
:::
