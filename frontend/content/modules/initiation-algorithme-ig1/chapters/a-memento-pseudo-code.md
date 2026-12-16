## A.1. Structure d'un algorithme

```text
Algorithme Nom
Constantes
    N_MAX = 100
Types
    Etudiant = Enregistrement nom : Chaîne ; moyenne : Réel FinEnregistrement
Variables
    n, i : Entier
    notes : Tableau[1..N_MAX] de Réel
Début
    instructions
Fin
```

## A.2. Instructions

| Besoin | Syntaxe |
|---|---|
| Entrée | `Lire(x)` |
| Sortie | `Ecrire("Texte ", x)` |
| Affectation | `x ← expression` |
| Choix simple | `SI c ALORS ... SINON ... FINSI` |
| Choix multiple | `SELON x FAIRE CAS 1 : ... AUTRE CAS : ... FINSELON` |
| Nombre de fois connu | `POUR i DE 1 À n [PAS p] FAIRE ... FINPOUR` |
| Test avant | `TANT QUE c FAIRE ... FINTANTQUE` |
| Test après | `REPETER ... JUSQU'À c` |
| Fonction | `FONCTION F(p : T) : T ... RETOURNER v ... FINFONCTION` |
| Procédure | `PROCEDURE P(VAR p : T) ... FINPROCEDURE` |

## A.3. Opérateurs

| Famille | Opérateurs |
|---|---|
| Arithmétiques | `+  -  *  /  DIV  MOD` |
| Comparaison | `=  ≠  <  ≤  >  ≥` |
| Logiques | `ET  OU  NON` |
| Chaînes | `+` (concaténation), `Longueur`, `Sous_chaine`, `Code`, `Car` |

Priorité décroissante : parenthèses, `NON`, `*  /  DIV  MOD  ET`, `+  -  OU`, comparaisons.

## A.4. Schémas à connaître par cœur

**Somme / compteur**
```text
s ← 0
POUR i DE 1 À n FAIRE s ← s + T[i] FINPOUR
```

**Maximum**
```text
max ← T[1]
POUR i DE 2 À n FAIRE SI T[i] > max ALORS max ← T[i] FINSI FINPOUR
```

**Tous / au moins un**
```text
tous ← VRAI
POUR i DE 1 À n FAIRE SI NON propriete(T[i]) ALORS tous ← FAUX FINSI FINPOUR
```

**Lecture avec sentinelle**
```text
Lire(x)
TANT QUE x ≠ 0 FAIRE traiter(x) ; Lire(x) FINTANTQUE
```

**Échange**
```text
temp ← a ; a ← b ; b ← temp
```

**Dichotomie**
```text
g ← 1 ; d ← n
TANT QUE g <= d FAIRE
    m ← (g + d) DIV 2
    SI T[m] = x ALORS RETOURNER m
    SINON SI T[m] < x ALORS g ← m + 1 SINON d ← m - 1 FINSI
FINTANTQUE
```

## A.5. Complexités à retenir

| Opération | Coût |
|---|---|
| Accès tableau | `O(1)` |
| Parcours, recherche séquentielle | `O(n)` |
| Dichotomie | `O(log n)` |
| Tris simples (sélection, insertion, bulles) | `O(n²)` |
| Tri fusion | `O(n log n)` |
| Deux boucles imbriquées | `O(n²)` |
| Produit de matrices | `O(n³)` |
| Fibonacci récursif naïf, Hanoï | `O(2ⁿ)` |

## A.6. Formules utiles

- `1 + 2 + ... + n = n(n + 1) / 2`
- `1 + 2 + 4 + ... + 2ⁿ⁻¹ = 2ⁿ − 1`
- nombre de comparaisons de la dichotomie : `⌊log₂ n⌋ + 1` au plus
- nombre de paires d'un ensemble de `n` éléments : `n(n − 1) / 2`
- `n! = n × (n − 1)!` avec `0! = 1`

:::retenir Mémento
Garde cette fiche sous les yeux pendant les exercices. En épreuve, la syntaxe exacte compte moins que la **structure** : initialisation, boucle, mise à jour, cas limites.
:::
