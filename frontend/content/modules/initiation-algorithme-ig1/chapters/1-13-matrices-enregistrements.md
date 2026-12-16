## 1.13.1. Les tableaux à deux dimensions

Une **matrice** est un tableau à deux indices : `M[i, j]` désigne la case de la ligne `i` et de la colonne `j`. On la déclare avec ses deux dimensions :

```text
Constantes L = 3 ; C = 4
Variables
    M : Tableau[1..L, 1..C] de Entier
```

Pour parcourir **toutes** les cases, on imbrique deux boucles : la première sur les lignes, la seconde sur les colonnes.

```text
POUR i DE 1 À L FAIRE
    POUR j DE 1 À C FAIRE
        Lire(M[i, j])
    FINPOUR
FINPOUR
```

Le nombre de passages est `L × C`. Pour une matrice carrée `n × n`, c'est `n²` : le parcours complet est en `O(n²)`.

## 1.13.2. Sommes par ligne, par colonne et diagonales

- **somme de la ligne `i`** : boucle sur `j` avec `M[i, j]` ;
- **somme de la colonne `j`** : boucle sur `i` avec `M[i, j]` ;
- **diagonale principale** (matrice carrée) : cases `M[i, i]` ;
- **diagonale secondaire** : cases `M[i, n + 1 - i]`.

:::exemple Somme de chaque ligne
```text
POUR i DE 1 À L FAIRE
    s ← 0
    POUR j DE 1 À C FAIRE
        s ← s + M[i, j]
    FINPOUR
    Ecrire("Ligne ", i, " : ", s)
FINPOUR
```
L'initialisation `s ← 0` est **dans** la boucle extérieure : on repart de zéro à chaque ligne. La placer avant la boucle donnerait des sommes cumulées.
:::

Une matrice carrée est **symétrique** si `M[i, j] = M[j, i]` pour tout couple : on vérifie seulement la moitié supérieure (`j > i`). Elle est **magique** si toutes les sommes de lignes, colonnes et diagonales sont égales.

## 1.13.3. Transposition et produit de matrices

La **transposée** de `A` est la matrice `B` telle que `B[j, i] = A[i, j]` : les lignes deviennent des colonnes. Pour une matrice `L × C`, la transposée est `C × L`.

Le **produit** de `A` (`n × p`) par `B` (`p × m`) est la matrice `P` (`n × m`) telle que `P[i, j] = Σₖ A[i, k] × B[k, j]`.

```text
POUR i DE 1 À n FAIRE
    POUR j DE 1 À m FAIRE
        P[i, j] ← 0
        POUR k DE 1 À p FAIRE
            P[i, j] ← P[i, j] + A[i, k] * B[k, j]
        FINPOUR
    FINPOUR
FINPOUR
```
Trois boucles imbriquées : la complexité est `O(n × m × p)`, soit `O(n³)` pour des matrices carrées. Le produit n'est possible que si le nombre de **colonnes de `A` égale le nombre de lignes de `B`**.

## 1.13.4. Le triangle de Pascal

Chaque case est la somme des deux cases situées au-dessus : `P[i, j] = P[i-1, j-1] + P[i-1, j]`, avec des 1 sur les bords. Les lignes donnent les coefficients binomiaux :

```text
1
1 1
1 2 1
1 3 3 1
1 4 6 4 1
```

On le remplit ligne par ligne : `P[i, 1] ← 1`, `P[i, i] ← 1`, puis les cases intérieures par la formule. La ligne `i` contient `i` valeurs.

## 1.13.5. Les enregistrements

Un **enregistrement** regroupe des données de **types différents** qui décrivent un même objet. On le définit par un nouveau type :

```text
Type Etudiant = Enregistrement
    nom : Chaîne
    age : Entier
    moyenne : Réel
FinEnregistrement

Variables
    e : Etudiant
```

On accède à un champ avec le point : `e.nom ← "Awa"`, `e.moyenne ← 14.5`. L'enregistrement évite les **tableaux parallèles** : toutes les informations d'un étudiant restent ensemble.

## 1.13.6. Tableaux d'enregistrements

Un tableau d'enregistrements stocke plusieurs objets : `classe : Tableau[1..N_MAX] de Etudiant`. On accède à un champ avec `classe[i].moyenne`.

```text
// Meilleur étudiant
imax ← 1
POUR i DE 2 À n FAIRE
    SI classe[i].moyenne > classe[imax].moyenne ALORS imax ← i FINSI
FINPOUR
Ecrire(classe[imax].nom)
```

Le **tri** d'un tableau d'enregistrements utilise les mêmes algorithmes que pour des nombres : seule la comparaison change (`classe[j].moyenne > classe[j+1].moyenne`), et l'échange permute des enregistrements entiers (`temp` est alors de type `Etudiant`).

:::attention Matrices et enregistrements
Mélanger lignes et colonnes (`M[j, i]` au lieu de `M[i, j]`) ; oublier de réinitialiser un accumulateur dans la boucle extérieure ; accéder à un champ sans indiquer l'élément (`classe.nom`) ; trier un seul champ et briser l'association des données.
:::

:::retenir Données structurées
Une matrice se parcourt avec deux boucles imbriquées (`O(n²)` pour `n × n`). Un enregistrement regroupe des champs hétérogènes ; un tableau d'enregistrements remplace plusieurs tableaux parallèles et se trie comme un tableau ordinaire.
:::
