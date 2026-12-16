## 1.1.1. Qu'est-ce qu'un algorithme ?

Un algorithme est une suite **finie** et **ordonnée** d'instructions qui transforme des données d'entrée en résultats pour résoudre un problème. Le mot vient du nom du mathématicien Al-Khwârizmî (IXᵉ siècle) : l'idée d'une méthode précise, applicable sans réfléchir, est bien plus ancienne que l'ordinateur. La recette de cuisine, la division posée à l'école et la procédure de retrait d'argent à un distributeur sont des algorithmes.

Un bon algorithme possède cinq qualités :

- **finitude** : il s'arrête après un nombre fini d'étapes, pour toutes les données prévues ;
- **précision** : chaque instruction est non ambiguë, deux personnes qui l'exécutent obtiennent le même résultat (on parle de déterminisme) ;
- **généralité** : il résout une famille de problèmes (« trier n'importe quelle liste ») et pas un seul cas ;
- **correction** : il produit bien le résultat attendu pour toutes les données valides ;
- **efficacité** : il utilise un temps de calcul et une mémoire raisonnables.

Un algorithme n'est pas un programme. L'algorithme décrit **la méthode** ; le programme est sa traduction dans un langage (Python, Java, C…) exécutable par une machine. Savoir concevoir un bon algorithme est la compétence qui reste utile quel que soit le langage.

:::exemple Décrire les entrées et les résultats
Pour calculer la moyenne de trois notes, les entrées sont les trois notes. Le traitement est leur somme divisée par 3. La sortie est la moyenne.
:::

## 1.1.2. Démarche : du problème à l'algorithme

Un problème d'algorithmique se résout toujours dans le même ordre :

1. **Comprendre** l'énoncé : reformule-le avec tes mots, repère les cas particuliers ;
2. **Spécifier** : quelles sont les données (avec leurs contraintes), quels sont les résultats attendus ;
3. **Concevoir** : choisir les variables, les structures de contrôle (choix, répétitions) et décomposer en étapes ;
4. **Écrire** le pseudo-code ;
5. **Tester à la main** (traçage) sur un cas ordinaire et sur les cas limites ;
6. **Améliorer** : simplifier, supprimer les répétitions, vérifier l'efficacité.

Le **pseudo-code** est une écriture structurée, lisible par un humain, proche des langages de programmation mais sans leurs détails de syntaxe. L'**organigramme** est la même idée sous forme de schéma. Dans ce module, on écrit en pseudo-code.

:::exemple Squelette d'un algorithme
```text
Algorithme MoyenneTroisNotes
Variables
    n1, n2, n3, moyenne : Réel
Début
    Lire(n1, n2, n3)
    moyenne ← (n1 + n2 + n3) / 3
    Ecrire(moyenne)
Fin
```
Un algorithme a un **nom**, une partie **déclarations** (variables, constantes) et un **corps** placé entre `Début` et `Fin`.
:::

## 1.1.3. Variables, constantes et identificateurs

Une variable est un emplacement nommé de la mémoire dont la valeur peut changer pendant l'exécution. Une constante représente une valeur qui reste fixe, par exemple `TVA = 0.18`. Un identificateur est le nom donné à l'un de ces éléments.

Choisis des noms descriptifs, par exemple `nombreEtudiants` ou `moyenne`, plutôt que `x1` ou `m`. Un identificateur commence par une lettre, ne contient pas d'espace et ne doit pas être confondu avec un mot réservé (`SI`, `POUR`, `FONCTION`…). Respecte une convention constante : `camelCase` pour les variables, MAJUSCULES pour les constantes.

Une variable doit être **déclarée** avant d'être utilisée, puis **initialisée** (recevoir une première valeur) avant d'être lue. Lire une variable jamais initialisée est une erreur fréquente : sa valeur est indéterminée.

## 1.1.4. Types de données

- `Entier` : nombres entiers, par exemple le nombre de candidats ;
- `Réel` : nombres avec une partie décimale, par exemple une moyenne ;
- `Booléen` : `VRAI` ou `FAUX`, résultat d'un test ;
- `Caractère` : un symbole, noté entre apostrophes `'A'` ;
- `Chaîne` : une suite de caractères, notée entre guillemets `"Awa"`.

Le type détermine **les valeurs possibles** et **les opérations permises**. On additionne des nombres, on concatène des chaînes, on combine des booléens avec `ET`, `OU`, `NON`. Une division qui produit une moyenne doit utiliser un résultat `Réel`, même si les notes saisies sont entières. `"12"` (chaîne) et `12` (entier) sont deux données différentes.

| Besoin | Type conseillé |
|---|---|
| Nombre d'étudiants, âge, indice | `Entier` |
| Moyenne, prix, pourcentage | `Réel` |
| « Est admis ? », « existe ? » | `Booléen` |
| Nom, adresse | `Chaîne` |

:::attention Mauvais type, mauvais résultat
Si `a` et `b` sont des entiers et que l'on veut `7 / 2 = 3,5`, il faut un résultat réel. Avec `7 DIV 2`, on obtient `3`. Choisis l'opérateur **et** le type en fonction du résultat attendu.
:::

:::retenir Concevoir avant de coder
Note les entrées, les sorties et les traitements. Choisis ensuite les variables et leurs types, puis écris les instructions dans l'ordre. Un algorithme se juge sur sa finitude, sa précision, sa généralité et sa correction.
:::
