## 1.4.1. Répéter un nombre connu de fois

La boucle `POUR` convient quand le nombre de répétitions est connu. Avec des indices de 1 à `n`, elle effectue `n` passages si `n` est positif.

```text
somme ← 0
POUR i DE 1 À n FAIRE
    somme ← somme + i
FINPOUR
```

Après la boucle, `somme` contient `1 + 2 + ... + n`. L'initialisation de l'accumulateur doit précéder la première addition.

## 1.4.2. Répéter selon une condition

`TANT QUE condition FAIRE` teste la condition avant chaque passage. Le corps peut ne jamais être exécuté. Il faut modifier les variables du test dans le corps pour garantir l'arrêt.

`RÉPÉTER ... JUSQU'À condition` exécute le corps au moins une fois et s'arrête lorsque la condition devient vraie. Elle est pratique pour redemander une valeur jusqu'à ce qu'elle soit valide.

:::exemple Valider une saisie
```text
REPETER
    Lire(n)
JUSQU'À n >= 1 ET n <= 100
```
:::

## 1.4.3. Compteurs, accumulateurs et sentinelles

Un compteur augmente pour dénombrer les éléments traités. Un accumulateur conserve une somme ou un produit partiel. Initialise-les avant la boucle, puis mets-les à jour à chaque passage.

Une sentinelle est une valeur spéciale qui termine la saisie, par exemple `0`. Elle marque la fin de la série et n'est pas une donnée à inclure dans la somme, le maximum ou la moyenne.

:::attention Attention à l'arrêt et à la division
Vérifie que chaque boucle peut atteindre sa condition d'arrêt. Avant de calculer une moyenne, vérifie que le nombre de valeurs traitées est supérieur à zéro.
:::

:::retenir Choisir une boucle
Utilise `POUR` pour un nombre connu de répétitions, `TANT QUE` pour tester avant d'agir et `RÉPÉTER` lorsque le corps doit s'exécuter au moins une fois.
:::
