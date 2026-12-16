## 1.3.1. Relation binaire

Une **relation binaire** $\mathcal{R}$ d'un ensemble $E$ vers un ensemble $F$ est une partie de $E \times F$ : elle associe certains éléments de $E$ à certains éléments de $F$. On note $x \mathcal{R} y$ si le couple $(x,y)$ appartient à la relation.

Lorsque $E = F$, on parle de relation binaire **sur** $E$ (une relation entre éléments d'un même ensemble).

:::exemple Une relation sur un ensemble fini
Sur $E = \{1,2,3,4\}$, on définit $x \mathcal{R} y$ si « $x$ divise $y$ ». Alors $1 \mathcal{R} 4$ (puisque $1$ divise $4$), $2 \mathcal{R} 4$, mais pas $3 \mathcal{R} 4$ (3 ne divise pas 4).
:::

## 1.3.2. Propriétés des relations

Une relation $\mathcal{R}$ sur un ensemble $E$ peut posséder certaines propriétés :

| Propriété | Définition |
|---|---|
| **Réflexive** | pour tout $x \in E$, $x \mathcal{R} x$ |
| **Symétrique** | si $x \mathcal{R} y$ alors $y \mathcal{R} x$ |
| **Antisymétrique** | si $x \mathcal{R} y$ et $y \mathcal{R} x$, alors $x = y$ |
| **Transitive** | si $x \mathcal{R} y$ et $y \mathcal{R} z$, alors $x \mathcal{R} z$ |

:::attention Symétrique et antisymétrique ne sont pas opposées
Une relation peut n'être ni symétrique ni antisymétrique. Elle peut aussi être les deux à la fois : c'est le cas de l'égalité, où $x \mathcal{R} y$ et $y \mathcal{R} x$ impliquent toujours $x=y$ (antisymétrique), et où $x \mathcal{R} y$ équivaut trivialement à $y \mathcal{R} x$ (symétrique), car les deux ne se produisent que lorsque $x=y$.
:::

## 1.3.3. Relation d'équivalence et classes

Une relation est une **relation d'équivalence** si elle est à la fois réflexive, symétrique et transitive. Elle partitionne alors $E$ en **classes d'équivalence** : pour $x \in E$, la classe de $x$ est l'ensemble $\{y \in E \mid x \mathcal{R} y\}$. Deux classes sont soit identiques, soit disjointes, et leur réunion reconstitue $E$ tout entier.

:::exemple Une relation d'équivalence classique
Sur $\mathbb{Z}$, la relation « avoir le même reste dans la division par 3 » est une relation d'équivalence. Elle définit exactement 3 classes : les multiples de 3 (reste 0), les entiers de reste 1, et ceux de reste 2. Par exemple, $5$ et $11$ sont dans la même classe (tous deux de reste 2), donc $5 \mathcal{R} 11$.
:::

## 1.3.4. Relation d'ordre

Une relation est une **relation d'ordre** si elle est réflexive, antisymétrique et transitive. Elle est dite **totale** si deux éléments quelconques de $E$ sont toujours comparables ($x \mathcal{R} y$ ou $y \mathcal{R} x$), et **partielle** sinon.

:::exemple Ordre total et ordre partiel
La relation $\leq$ sur $\mathbb{R}$ est un ordre **total** : deux réels sont toujours comparables. La relation d'inclusion $\subseteq$ sur $\mathcal{P}(E)$ est un ordre **partiel** : si $A = \{1,2\}$ et $B = \{2,3\}$, ni $A \subseteq B$ ni $B \subseteq A$ ne sont vrais, les deux ensembles ne sont pas comparables.
:::

## 1.3.5. Fonctions : injection, surjection, bijection

Une **fonction** (ou application) $f : E \rightarrow F$ associe à **chaque** élément de $E$ (l'**ensemble de départ**) **exactement un** élément de $F$ (l'**ensemble d'arrivée**). C'est un cas particulier de relation, où chaque $x \in E$ est en relation avec un unique $y \in F$, noté $y = f(x)$.

| Propriété | Définition | Lecture visuelle |
|---|---|---|
| **Injective** | des éléments distincts de $E$ ont des images distinctes ($x \neq x' \Rightarrow f(x) \neq f(x')$) | aucun élément de $F$ n'a plus d'un antécédent |
| **Surjective** | tout élément de $F$ est l'image d'au moins un élément de $E$ | aucun élément de $F$ n'est « oublié » |
| **Bijective** | à la fois injective et surjective | chaque élément de $F$ a exactement un antécédent |

:::exemple Tester injectivité et surjectivité
Soit $f : \mathbb{N} \rightarrow \mathbb{N}$ définie par $f(n) = n^2$. Elle est **injective** (deux entiers naturels distincts ont des carrés distincts), mais **pas surjective** : $2$ n'est le carré d'aucun entier naturel, donc $2$ n'a pas d'antécédent. $f$ n'est donc pas bijective sur ces ensembles.
:::

Quand une fonction $f : E \rightarrow F$ est bijective, elle admet une **fonction réciproque** $f^{-1} : F \rightarrow E$, qui à chaque $y \in F$ associe son unique antécédent par $f$.

:::examen Identifier le bon type de fonction
Pour prouver qu'une fonction est bijective dans une épreuve, il faut traiter séparément l'injectivité (souvent via $f(x)=f(x') \Rightarrow x=x'$) et la surjectivité (souvent en résolvant $f(x)=y$ pour un $y$ quelconque de l'arrivée, et en vérifiant que la solution $x$ existe bien dans le départ).
:::

:::retenir À retenir du chapitre
Une relation binaire est une partie de $E \times F$ ; réflexivité, symétrie, antisymétrie et transitivité la caractérisent ; réflexive + symétrique + transitive = relation d'équivalence (classes qui partitionnent $E$) ; réflexive + antisymétrique + transitive = relation d'ordre (total ou partiel) ; une fonction est injective, surjective, et bijective si les deux à la fois, auquel cas elle admet une réciproque.
:::
