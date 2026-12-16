## 1.4.1. Répéter un nombre connu de fois

La boucle `POUR` convient quand le nombre de répétitions est connu. Avec des indices de 1 à `n`, elle effectue `n` passages si `n` est positif ; si `n ≤ 0`, le corps n'est jamais exécuté.

```text
somme ← 0
POUR i DE 1 À n FAIRE
    somme ← somme + i
FINPOUR
```

Après la boucle, `somme` contient `1 + 2 + ... + n`. L'initialisation de l'accumulateur doit précéder la première addition. On peut aussi parcourir à rebours avec un pas : `POUR i DE n À 1 PAS -1`. On ne modifie pas le compteur `i` dans le corps de la boucle `POUR`.

:::exemple Trace de la somme avec n = 4
| Passage | `i` | `somme` |
|---|---|---|
| avant | – | 0 |
| 1 | 1 | 1 |
| 2 | 2 | 3 |
| 3 | 3 | 6 |
| 4 | 4 | 10 |
:::

## 1.4.2. Répéter selon une condition

`TANT QUE condition FAIRE` teste la condition **avant** chaque passage. Le corps peut ne jamais être exécuté. Il faut modifier les variables du test dans le corps pour garantir l'arrêt.

`RÉPÉTER ... JUSQU'À condition` exécute le corps **au moins une fois** et s'arrête lorsque la condition devient vraie. Elle est pratique pour redemander une valeur jusqu'à ce qu'elle soit valide.

:::exemple Valider une saisie
```text
REPETER
    Lire(n)
JUSQU'À n >= 1 ET n <= 100
```
:::

Une boucle `TANT QUE` s'écrit `TANT QUE condition FAIRE ... FINTANTQUE`. Attention : la condition de `TANT QUE` est la condition de **continuation**, celle de `RÉPÉTER` est la condition d'**arrêt**. Les deux sont opposées.

## 1.4.3. Compteurs, accumulateurs et sentinelles

Un compteur augmente pour dénombrer les éléments traités. Un accumulateur conserve une somme ou un produit partiel. Initialise-les avant la boucle (0 pour une somme, 1 pour un produit), puis mets-les à jour à chaque passage.

Une sentinelle est une valeur spéciale qui termine la saisie, par exemple `0`. Elle marque la fin de la série et n'est pas une donnée à inclure dans la somme, le maximum ou la moyenne.

:::exemple Moyenne d'une série terminée par 0
```text
somme ← 0
nb ← 0
Lire(x)
TANT QUE x ≠ 0 FAIRE
    somme ← somme + x
    nb ← nb + 1
    Lire(x)
FINTANTQUE
SI nb > 0 ALORS Ecrire(somme / nb) SINON Ecrire("Série vide") FINSI
```
La première lecture est placée **avant** la boucle et la relecture **à la fin du corps** : c'est le schéma standard de lecture avec sentinelle.
:::

## 1.4.4. Boucles imbriquées

Une boucle peut contenir une autre boucle. Pour chaque passage de la boucle extérieure, la boucle intérieure s'exécute entièrement : le nombre total de passages est le produit des deux.

```text
POUR i DE 1 À 3 FAIRE
    POUR j DE 1 À i FAIRE
        Ecrire("*")
    FINPOUR
    Ecrire(saut de ligne)
FINPOUR
```
Affichage : `*` puis `**` puis `***`. Les boucles imbriquées servent pour les tables de multiplication, les figures, les parcours de matrices et les comparaisons deux à deux.

## 1.4.5. Schémas classiques

- **factorielle** : `f ← 1` puis `POUR i DE 2 À n FAIRE f ← f * i` ;
- **puissance** : `p ← 1` puis répéter `p ← p * x` `n` fois ;
- **somme des chiffres** : tant que `n > 0`, ajouter `n MOD 10` puis `n ← n DIV 10` ;
- **nombre de chiffres** : compter les divisions par 10 jusqu'à 0 ;
- **inverse d'un nombre** : `inv ← inv * 10 + n MOD 10` à chaque passage ;
- **diviseurs** : tester `n MOD d = 0` pour `d` de 1 à `n` ;
- **minimum d'une saisie** : initialiser avec la première valeur lue, jamais avec 0.

:::exemple Somme des chiffres de 4821
| `n` | chiffre `n MOD 10` | `s` |
|---|---|---|
| 4821 | 1 | 1 |
| 482 | 2 | 3 |
| 48 | 8 | 11 |
| 4 | 4 | 15 |
| 0 | fin | 15 |
:::

## 1.4.6. Choisir la bonne boucle et garantir l'arrêt

Utilise `POUR` pour un nombre connu de répétitions, `TANT QUE` pour tester avant d'agir et `RÉPÉTER` lorsque le corps doit s'exécuter au moins une fois. Une boucle `POUR` se transforme toujours en `TANT QUE`, l'inverse est faux.

Pour prouver qu'une boucle s'arrête, trouve une quantité entière qui **décroît strictement** à chaque passage et ne peut pas devenir négative (un *variant*). Dans la somme des chiffres, `n` diminue à chaque passage et la boucle s'arrête quand `n = 0`.

:::attention Attention à l'arrêt et à la division
Vérifie que chaque boucle peut atteindre sa condition d'arrêt. Avant de calculer une moyenne, vérifie que le nombre de valeurs traitées est supérieur à zéro. Une boucle `TANT QUE n ≠ 0` appliquée à une valeur négative peut ne jamais s'arrêter.
:::

:::retenir Choisir une boucle
Utilise `POUR` pour un nombre connu de répétitions, `TANT QUE` pour tester avant d'agir et `RÉPÉTER` lorsque le corps doit s'exécuter au moins une fois. Initialise avant, mets à jour dans le corps, justifie l'arrêt.
:::
