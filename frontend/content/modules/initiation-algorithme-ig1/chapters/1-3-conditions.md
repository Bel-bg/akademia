## 1.3.1. Choisir selon une condition

Une structure conditionnelle exécute des instructions différentes selon qu'un test est vrai ou faux.

```text
SI condition ALORS
    instructions_si_vrai
SINON
    instructions_si_faux
FINSI
```

Les comparaisons sont `=`, `≠`, `<`, `≤`, `>` et `≥`. Une condition composée peut utiliser `ET`, `OU` et `NON`.

:::exemple Décider si une note valide le module
```text
SI moyenne >= 10 ALORS
    Ecrire("Admis")
SINON
    Ecrire("Non admis")
FINSI
```
:::

## 1.3.2. Conditions composées et cas limites

Une condition composée permet de contrôler plusieurs critères, par exemple `age >= 18 ET age <= 25`. Vérifie que les bornes correspondent exactement à l'énoncé : « supérieur à » exclut la borne, tandis que « supérieur ou égal » l'inclut.

Pour classer un nombre, traite les cas dans un ordre explicite : positif, négatif, puis nul. Pour éviter de calculer le produit de deux nombres quand seul son signe est demandé, compare les signes et considère séparément le cas où l'un des facteurs est nul.

## 1.3.3. Menus et choix multiples

Un menu associe chaque option à une action. Pour un choix parmi plusieurs valeurs distinctes, une structure `SELON ... CAS` rend souvent le traitement plus lisible qu'une longue suite de conditions.

Prévois toujours un cas par défaut lorsque la saisie peut être invalide. Un menu ne doit pas lancer une opération si l'utilisateur a entré une option inconnue.

:::attention Tester les limites
Pour une tranche définie par `10 ≤ note < 12`, teste les valeurs 10 et 12 : la première appartient à la tranche, la seconde non.
:::

:::retenir Construire une condition
Traduis chaque règle en comparaison, vérifie l'inclusion des bornes et énumère tous les cas possibles, y compris les entrées invalides.
:::
