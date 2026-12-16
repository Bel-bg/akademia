## 1.2.1. Ensemble, appartenance, inclusion

Un **ensemble** est une collection d'objets distincts, appelés ses **éléments**. On note $x \in E$ si $x$ est un élément de $E$, et $x \notin E$ sinon. L'**ensemble vide**, noté $\varnothing$, ne contient aucun élément.

Un ensemble $A$ est **inclus** dans un ensemble $E$ (noté $A \subseteq E$) si tout élément de $A$ est aussi élément de $E$. On dit alors que $A$ est une **partie** (ou un sous-ensemble) de $E$.

:::attention Appartenance ($\in$) et inclusion ($\subseteq$) ne se confondent pas
$x \in E$ relie un **élément** à un **ensemble** ; $A \subseteq E$ relie **deux ensembles**. Si $E = \{1, 2, 3\}$, alors $2 \in E$ (vrai) mais $\{2\} \subseteq E$ (vrai aussi) alors que $2 \subseteq E$ n'a pas de sens : $2$ n'est pas un ensemble.
:::

Deux ensembles sont **égaux** si et seulement si ils ont exactement les mêmes éléments, ce qui revient à $A \subseteq B$ et $B \subseteq A$.

## 1.2.2. Opérations sur les ensembles

Pour deux parties $A$ et $B$ d'un ensemble de référence $E$ :

| Opération | Notation | Définition | Lecture |
|---|---|---|---|
| Union | $A \cup B$ | éléments de $A$ ou de $B$ (ou des deux) | « $A$ ou $B$ » |
| Intersection | $A \cap B$ | éléments appartenant à la fois à $A$ et à $B$ | « $A$ et $B$ » |
| Différence | $A \setminus B$ | éléments de $A$ qui ne sont pas dans $B$ | « $A$ privé de $B$ » |
| Complémentaire | $\overline{A}$ (ou $A^c$) | éléments de $E$ qui ne sont pas dans $A$ | « non $A$ », soit $E \setminus A$ |

Deux ensembles $A$ et $B$ sont **disjoints** si $A \cap B = \varnothing$.

:::exemple Manipuler union et intersection
Soit $E = \{1,2,3,4,5,6,7,8,9,10\}$, $A = \{2,4,6,8,10\}$ (les pairs) et $B = \{1,2,3,5,7\}$ (impairs ∪ {2}). Alors $A \cap B = \{2\}$, $A \cup B = \{1,2,3,4,5,6,7,8,10\}$ (il manque $9$), et $A \setminus B = \{4,6,8,10\}$.
:::

Les lois de De Morgan existent aussi pour les ensembles, en miroir exact de la logique : $\overline{A \cup B} = \overline{A} \cap \overline{B}$ et $\overline{A \cap B} = \overline{A} \cup \overline{B}$.

## 1.2.3. Ensemble des parties et cardinal

L'**ensemble des parties** d'un ensemble $E$, noté $\mathcal{P}(E)$, est l'ensemble de **tous** les sous-ensembles de $E$ (y compris $\varnothing$ et $E$ lui-même).

Le **cardinal** d'un ensemble fini $E$, noté $|E|$ ou $\text{card}(E)$, est son nombre d'éléments. Si $|E| = n$, alors :

$$|\mathcal{P}(E)| = 2^n$$

:::exemple Lister un ensemble des parties
Pour $E = \{a, b, c\}$ ($n=3$), $\mathcal{P}(E)$ contient $2^3 = 8$ éléments : $\varnothing$, $\{a\}$, $\{b\}$, $\{c\}$, $\{a,b\}$, $\{a,c\}$, $\{b,c\}$, $\{a,b,c\}$.
:::

Pour deux ensembles finis, le **principe d'inclusion-exclusion** donne :

$$|A \cup B| = |A| + |B| - |A \cap B|$$

:::exemple Appliquer l'inclusion-exclusion
Dans une classe de 50 étudiants, 30 aiment les mathématiques, 25 aiment l'informatique, et 15 aiment les deux. Le nombre d'étudiants aimant au moins l'une des deux matières est $|A \cup B| = 30 + 25 - 15 = 40$.
:::

## 1.2.4. Produit cartésien

Le **produit cartésien** de deux ensembles $A$ et $B$, noté $A \times B$, est l'ensemble de tous les **couples ordonnés** $(a, b)$ avec $a \in A$ et $b \in B$ :

$$A \times B = \{(a,b) \mid a \in A, b \in B\}$$

Son cardinal vaut $|A \times B| = |A| \times |B|$. Le produit cartésien n'est en général **pas commutatif** : $A \times B \neq B \times A$ dès que $A$ et $B$ contiennent chacun au moins deux éléments distincts, car l'ordre des coordonnées compte.

:::exemple Produit cartésien
Pour $A = \{1, 2\}$ et $B = \{x, y, z\}$, $A \times B$ a $2 \times 3 = 6$ éléments : $(1,x), (1,y), (1,z), (2,x), (2,y), (2,z)$.
:::

:::retenir À retenir du chapitre
L'appartenance relie un élément à un ensemble, l'inclusion relie deux ensembles ; union, intersection, différence et complémentaire se combinent selon les lois de De Morgan ; $\mathcal{P}(E)$ contient $2^n$ parties pour $|E|=n$ ; le cardinal d'une union se calcule par inclusion-exclusion ; le produit cartésien forme des couples ordonnés, de cardinal $|A|\times|B|$.
:::
