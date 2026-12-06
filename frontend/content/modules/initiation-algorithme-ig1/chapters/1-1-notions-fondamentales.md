## 1.1.1. Qu'est-ce qu'un algorithme ?

Un algorithme est une suite finie et ordonnée d'instructions qui transforme des données d'entrée en résultats pour résoudre un problème. Il doit être précis, compréhensible et s'arrêter pour les données prévues.

Avant d'écrire, formule le problème : quelles données faut-il lire, quel résultat faut-il produire et quelles règles relient les deux ? Un pseudo-code clair permet de raisonner sans dépendre d'un langage de programmation particulier.

:::exemple Décrire les entrées et les résultats
Pour calculer la moyenne de trois notes, les entrées sont les trois notes. Le traitement est leur somme divisée par 3. La sortie est la moyenne.
:::

## 1.1.2. Variables, constantes et identificateurs

Une variable est un emplacement nommé dont la valeur peut changer pendant l'exécution. Une constante représente une valeur qui reste fixe. Un identificateur est le nom donné à l'un de ces éléments.

Choisis des noms descriptifs, par exemple `nombreEtudiants` ou `moyenne`. Un identificateur commence généralement par une lettre, ne contient pas d'espace et ne doit pas être confondu avec un mot réservé du pseudo-code.

## 1.1.3. Types de données

- `Entier` : nombres entiers, par exemple le nombre de candidats ;
- `Réel` : nombres avec une partie décimale, par exemple une moyenne ;
- `Booléen` : `VRAI` ou `FAUX` ;
- `Caractère` : un symbole ;
- `Chaîne` : une suite de caractères, comme un nom.

Le type doit correspondre aux opérations prévues. Une division qui produit une moyenne doit utiliser un résultat réel, même si les notes saisies sont entières.

:::retenir Concevoir avant de coder
Note les entrées, les sorties et les traitements. Choisis ensuite les variables et leurs types, puis écris les instructions dans l'ordre.
:::
