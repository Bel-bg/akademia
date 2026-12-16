## 1.12.1. Une chaîne est un tableau de caractères

Une chaîne de caractères est une suite de caractères : on peut la voir comme un tableau de `Caractère`. Dans ce module, on utilise les primitives suivantes (les indices commencent à 1) :

| Primitive | Rôle | Exemple (`s = "BONJOUR"`) |
|---|---|---|
| `Longueur(s)` | nombre de caractères | `7` |
| `s[i]` | caractère à la position `i` | `s[2] = 'O'` |
| `s + t` | concaténation | `"BON" + "JOUR"` → `"BONJOUR"` |
| `Sous_chaine(s, p, k)` | `k` caractères à partir de `p` | `Sous_chaine(s, 4, 3)` → `"JOU"` |
| `Code(c)` | code (ASCII) du caractère | `Code('A') = 65` |
| `Car(k)` | caractère de code `k` | `Car(66) = 'B'` |

La chaîne vide `""` a pour longueur 0. Comparer deux chaînes avec `=` compare tous leurs caractères ; avec `<`, on suit l'ordre alphabétique (ordre des codes).

## 1.12.2. Parcourir une chaîne

Un parcours est une boucle de `1` à `Longueur(s)`. Compter les voyelles :

```text
FONCTION CompterVoyelles(s : Chaîne) : Entier
    nb ← 0
    POUR i DE 1 À Longueur(s) FAIRE
        c ← s[i]
        SI c = 'A' OU c = 'E' OU c = 'I' OU c = 'O' OU c = 'U' OU c = 'Y' ALORS
            nb ← nb + 1
        FINSI
    FINPOUR
    RETOURNER nb
FINFONCTION
```

Pour construire une chaîne, on part de la chaîne vide et on **concatène** : `resultat ← resultat + c`. Inverser une chaîne consiste à concaténer chaque caractère **devant** le résultat : `inverse ← s[i] + inverse`.

## 1.12.3. Palindromes et anagrammes

Un **palindrome** se lit de la même façon dans les deux sens (« RADAR », « ELLE »). On compare le premier caractère au dernier, le deuxième à l'avant-dernier, etc., jusqu'au milieu :

```text
FONCTION EstPalindrome(s : Chaîne) : Booléen
    n ← Longueur(s)
    POUR i DE 1 À n DIV 2 FAIRE
        SI s[i] ≠ s[n + 1 - i] ALORS RETOURNER FAUX FINSI
    FINPOUR
    RETOURNER VRAI
FINFONCTION
```

Deux mots sont des **anagrammes** s'ils contiennent exactement les mêmes lettres avec les mêmes multiplicités. Méthode : compter les lettres de chaque mot dans un tableau `freq[1..26]` (en utilisant `Code(c) - Code('A') + 1` comme indice), puis comparer les deux tableaux. Complexité `O(n)`, bien meilleure que d'essayer toutes les permutations.

## 1.12.4. Codes de caractères et chiffrement de César

Dans le code ASCII, les lettres majuscules `'A'` à `'Z'` ont les codes consécutifs 65 à 90. Cela permet de transformer les lettres par calcul.

**Passer en majuscule** une lettre minuscule `c` : `Car(Code(c) - 32)`.

**Chiffrement de César** : on décale chaque lettre de `k` positions dans l'alphabet, en revenant à `A` après `Z`.

```text
FONCTION Cesar(s : Chaîne, k : Entier) : Chaîne
    r ← ""
    POUR i DE 1 À Longueur(s) FAIRE
        c ← s[i]
        SI c >= 'A' ET c <= 'Z' ALORS
            pos ← (Code(c) - 65 + k) MOD 26
            c ← Car(65 + pos)
        FINSI
        r ← r + c
    FINPOUR
    RETOURNER r
FINFONCTION
```

Avec `k = 3`, `"ABC XYZ"` devient `"DEF ABC"`. Le `MOD 26` assure le retour à `A`. Le déchiffrement utilise `26 − k`. Ce chiffrement est facile à casser (26 clés seulement) : il sert d'exercice, pas de protection.

## 1.12.5. Compter les mots et chercher un motif

Pour **compter les mots** d'une phrase, on compte les débuts de mot : un caractère qui n'est pas un espace et dont le précédent est un espace (ou qui est en première position).

**Recherche naïve d'un motif** `m` dans un texte `t` : on essaie chaque position de départ `p` de `1` à `Longueur(t) − Longueur(m) + 1`, et on compare caractère par caractère.

```text
POUR p DE 1 À Longueur(t) - Longueur(m) + 1 FAIRE
    k ← 1
    TANT QUE k <= Longueur(m) ET t[p + k - 1] = m[k] FAIRE k ← k + 1 FINTANTQUE
    SI k > Longueur(m) ALORS Ecrire("Trouvé en ", p) FINSI
FINPOUR
```

La complexité est `O(n × m)` au pire (par exemple `t = "AAAAAAAB"` et `m = "AAB"`).

## 1.12.6. Compression par répétitions (RLE)

La compression RLE remplace une suite de caractères identiques par le caractère et sa longueur : `"AAABBC"` devient `"A3B2C1"`. On parcourt la chaîne en comptant la longueur de chaque série. Le piège classique est d'**oublier d'émettre la dernière série** après la boucle.

:::attention Pièges des chaînes
Accéder à `s[0]` ou `s[Longueur(s) + 1]` ; confondre un caractère (`'A'`) et une chaîne (`"A"`) ; comparer sans tenir compte de la casse (`'a'` ≠ `'A'`) ; oublier le dernier élément dans les algorithmes de série.
:::

:::retenir Chaînes
Une chaîne se traite comme un tableau de caractères, indexé de 1 à `Longueur(s)`. Les codes de caractères permettent le calcul sur les lettres (`Code`, `Car`, `MOD 26`). Pour un algorithme de comptage, un tableau de fréquences suffit souvent.
:::
