## 1.1.1. Propositions et valeurs de vérité

Une **proposition** est un énoncé auquel on peut attribuer une et une seule valeur de vérité : **vrai** (V, ou 1) ou **faux** (F, ou 0). « Cotonou est au Bénin » est une proposition (vraie). « Quelle heure est-il ? » n'en est pas une : ce n'est pas un énoncé affirmatif évaluable.

On note généralement les propositions par des lettres : $p$, $q$, $r$...

:::exemple Propositions ou non ?
« $7$ est un nombre premier » est une proposition (vraie). « $x + 2 = 5$ » n'est **pas** une proposition tant que $x$ n'est pas fixé : c'est un **prédicat**, qui devient une proposition une fois $x$ remplacé par une valeur (par exemple $x = 3$ donne une proposition vraie).
:::

## 1.1.2. Connecteurs logiques

À partir de propositions simples, on construit des propositions composées à l'aide de **connecteurs logiques** :

| Connecteur | Symbole | Nom | Vrai quand... |
|---|---|---|---|
| Négation | $\lnot p$ | « non $p$ » | $p$ est faux |
| Conjonction | $p \land q$ | « $p$ et $q$ » | $p$ et $q$ sont vrais tous les deux |
| Disjonction | $p \lor q$ | « $p$ ou $q$ » | au moins l'un des deux est vrai |
| Implication | $p \Rightarrow q$ | « $p$ implique $q$ » | $p$ est faux, ou $q$ est vrai |
| Équivalence | $p \Leftrightarrow q$ | « $p$ équivaut à $q$ » | $p$ et $q$ ont la même valeur de vérité |

Une **table de vérité** liste systématiquement la valeur de la proposition composée pour toutes les combinaisons de valeurs des propositions simples.

:::attention L'implication n'est fausse que dans un seul cas
$p \Rightarrow q$ n'est **fausse** que lorsque $p$ est vrai et $q$ est faux. Dans tous les autres cas (y compris quand $p$ est faux), elle est vraie. « S'il pleut, alors la route est mouillée » reste vraie même s'il ne pleut pas : on ne peut rien en conclure sur la route dans ce cas, mais l'implication elle-même n'est pas mise en défaut.
:::

:::exemple Construire une table de vérité
Pour $p \land (\lnot q)$ :

| $p$ | $q$ | $\lnot q$ | $p \land (\lnot q)$ |
|---|---|---|---|
| V | V | F | F |
| V | F | V | V |
| F | V | F | F |
| F | F | V | F |
:::

## 1.1.3. Lois de De Morgan et équivalences utiles

Deux propositions composées sont **équivalentes** si elles ont toujours la même valeur de vérité, quelles que soient les valeurs de leurs composantes (on le vérifie en comparant leurs tables de vérité).

Les **lois de De Morgan** relient négation, conjonction et disjonction :

$$\lnot(p \land q) \equiv (\lnot p) \lor (\lnot q)$$

$$\lnot(p \lor q) \equiv (\lnot p) \land (\lnot q)$$

Autrement dit : nier « $p$ et $q$ » revient à dire « non $p$, ou non $q$ » ; nier « $p$ ou $q$ » revient à dire « non $p$, et non $q$ ».

:::exemple Appliquer De Morgan
Nier « Le fichier existe et il est lisible » donne « Le fichier n'existe pas, ou il n'est pas lisible ». C'est exactement ce que teste une condition `if (!(exists && readable))` réécrite en `if (!exists || !readable)` en programmation.
:::

L'implication se réécrit aussi en disjonction : $p \Rightarrow q \equiv (\lnot p) \lor q$, ce qui permet de nier une implication : $\lnot(p \Rightarrow q) \equiv p \land (\lnot q)$.

## 1.1.4. Implication, réciproque et contraposée

Pour une implication $p \Rightarrow q$, on distingue trois énoncés associés, qui ne sont **pas** équivalents entre eux :

- la **réciproque** : $q \Rightarrow p$ ;
- la **contraposée** : $(\lnot q) \Rightarrow (\lnot p)$.

La contraposée est **toujours équivalente** à l'implication de départ ; la réciproque, elle, ne l'est généralement pas.

:::attention Ne pas confondre réciproque et contraposée
« S'il pleut, le sol est mouillé » a pour contraposée « Si le sol n'est pas mouillé, il ne pleut pas » (vraie, équivalente à l'énoncé initial), et pour réciproque « Si le sol est mouillé, il pleut » (fausse en général : un arrosage peut aussi mouiller le sol).
:::

## 1.1.5. Modes de raisonnement

Trois méthodes de démonstration s'appuient directement sur ces équivalences logiques :

- **Raisonnement par contraposée** : pour prouver $p \Rightarrow q$, on prouve $(\lnot q) \Rightarrow (\lnot p)$, parfois plus simple à établir directement.
- **Raisonnement par l'absurde** : pour prouver une proposition $p$, on suppose $\lnot p$ vraie et on en déduit une contradiction, ce qui force $p$ à être vraie.
- **Raisonnement par récurrence** : pour prouver qu'une propriété $P(n)$ est vraie pour tout entier $n \geq n_0$, on établit une initialisation ($P(n_0)$ vraie) puis une hérédité (si $P(n)$ est vraie, alors $P(n+1)$ l'est aussi) ; la propriété est alors vraie pour tout $n \geq n_0$.

:::exemple Récurrence sur une somme
Pour prouver que $1 + 2 + \dots + n = \dfrac{n(n+1)}{2}$ pour tout $n \geq 1$ : **initialisation** ($n=1$) : $1 = \dfrac{1 \times 2}{2}$, vrai. **Hérédité** : si $1 + \dots + n = \dfrac{n(n+1)}{2}$, alors $1 + \dots + n + (n+1) = \dfrac{n(n+1)}{2} + (n+1) = \dfrac{(n+1)(n+2)}{2}$, qui est bien la formule au rang $n+1$. La propriété est donc vraie pour tout $n \geq 1$.
:::

:::examen Reconnaître le bon mode de raisonnement
Une épreuve demande souvent de justifier **pourquoi** un mode de raisonnement est choisi (récurrence pour une propriété indexée par $n$, absurde quand nier la conclusion mène vite à une contradiction, contraposée quand la négation de la conclusion est plus simple à manipuler que la conclusion elle-même).
:::

:::retenir À retenir du chapitre
Une proposition a une valeur de vérité unique ; les connecteurs ($\lnot, \land, \lor, \Rightarrow, \Leftrightarrow$) se combinent via des tables de vérité ; les lois de De Morgan relient négation, conjonction et disjonction ; la contraposée est équivalente à l'implication (contrairement à la réciproque) ; contraposée, absurde et récurrence sont trois modes de démonstration rigoureux.
:::
