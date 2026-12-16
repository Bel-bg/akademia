## 1.3.1. Choisir selon une condition

Une structure conditionnelle exécute des instructions différentes selon qu'un test est vrai ou faux.

```text
SI condition ALORS
    instructions_si_vrai
SINON
    instructions_si_faux
FINSI
```

Le `SINON` est facultatif : sans lui, rien n'est exécuté quand la condition est fausse. Les comparaisons sont `=`, `≠`, `<`, `≤`, `>` et `≥`. Une condition composée utilise `ET`, `OU` et `NON`.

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

| `A` | `B` | `A ET B` | `A OU B` | `NON A` |
|---|---|---|---|---|
| VRAI | VRAI | VRAI | VRAI | FAUX |
| VRAI | FAUX | FAUX | VRAI | FAUX |
| FAUX | VRAI | FAUX | VRAI | VRAI |
| FAUX | FAUX | FAUX | FAUX | VRAI |

Les **lois de De Morgan** permettent de simplifier une négation : `NON (A ET B)` équivaut à `(NON A) OU (NON B)`, et `NON (A OU B)` équivaut à `(NON A) ET (NON B)`. Ainsi, « n'est pas (majeur et étudiant) » se lit « mineur ou non étudiant ».

:::exemple Année bissextile
Une année est bissextile si elle est divisible par 4 mais pas par 100, ou si elle est divisible par 400.
```text
SI (annee MOD 4 = 0 ET annee MOD 100 ≠ 0) OU (annee MOD 400 = 0) ALORS
    Ecrire("Bissextile")
SINON
    Ecrire("Non bissextile")
FINSI
```
Tests : 2024 → oui ; 1900 → non (divisible par 100 mais pas par 400) ; 2000 → oui.
:::

## 1.3.3. Conditions imbriquées et enchaînées

Quand plusieurs cas s'excluent, enchaîne-les du plus précis au plus général. Une fois qu'une branche est choisie, les suivantes ne sont plus testées.

```text
SI note >= 16 ALORS
    mention ← "Très bien"
SINON SI note >= 14 ALORS
    mention ← "Bien"
SINON SI note >= 12 ALORS
    mention ← "Assez bien"
SINON SI note >= 10 ALORS
    mention ← "Passable"
SINON
    mention ← "Ajourné"
FINSI
```

L'**ordre** est essentiel : si l'on testait `note >= 10` en premier, une note de 17 serait classée « Passable ». Pour classer un nombre, traite les cas dans un ordre explicite : positif, négatif, puis nul. Pour donner le signe d'un produit sans le calculer, compare les signes et considère séparément le cas où un facteur est nul.

:::exemple Plus grand de trois nombres
```text
max ← a
SI b > max ALORS max ← b FINSI
SI c > max ALORS max ← c FINSI
```
Cette version à deux tests est plus simple que l'enchaînement de six comparaisons.
:::

## 1.3.4. Équation du second degré : penser à tous les cas

Pour résoudre `a·x² + b·x + c = 0`, l'énoncé cache plusieurs cas :

```text
SI a = 0 ALORS
    SI b = 0 ALORS
        SI c = 0 ALORS Ecrire("Tout réel est solution")
        SINON Ecrire("Aucune solution") FINSI
    SINON
        Ecrire("x = ", -c / b)
    FINSI
SINON
    delta ← b*b - 4*a*c
    SI delta > 0 ALORS
        Ecrire("x1 = ", (-b - racine(delta)) / (2*a))
        Ecrire("x2 = ", (-b + racine(delta)) / (2*a))
    SINON SI delta = 0 ALORS
        Ecrire("x = ", -b / (2*a))
    SINON
        Ecrire("Aucune solution réelle")
    FINSI
FINSI
```

Le cas `a = 0` n'est pas une équation du second degré : l'oublier provoquerait une division par zéro. Un algorithme **robuste** envisage d'abord les entrées « dangereuses ».

## 1.3.5. Menus et choix multiples

Un menu associe chaque option à une action. Pour un choix parmi plusieurs valeurs distinctes, une structure `SELON` rend le traitement plus lisible qu'une longue suite de conditions.

```text
SELON choix FAIRE
    CAS 1 : Ecrire("Addition")
    CAS 2 : Ecrire("Soustraction")
    CAS 3 : Ecrire("Quitter")
    AUTRE CAS : Ecrire("Option inconnue")
FINSELON
```

Prévois toujours un cas par défaut lorsque la saisie peut être invalide. Un menu ne doit pas lancer une opération si l'utilisateur a entré une option inconnue.

:::attention Tester les limites
Pour une tranche définie par `10 ≤ note < 12`, teste les valeurs 10 et 12 : la première appartient à la tranche, la seconde non. Teste aussi la valeur juste en dessous et juste au-dessus de chaque borne.
:::

:::retenir Construire une condition
Traduis chaque règle en comparaison, vérifie l'inclusion des bornes et énumère tous les cas possibles, y compris les entrées invalides. Ordonne les tests du plus précis au plus général et simplifie avec De Morgan.
:::
