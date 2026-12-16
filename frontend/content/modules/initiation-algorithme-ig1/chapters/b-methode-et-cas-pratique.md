## B.1. La méthode en sept étapes

1. **Lire l'énoncé deux fois** et souligner les données, les résultats et les contraintes ;
2. **Reformuler** le problème en une phrase ;
3. **Traiter à la main** un petit exemple : c'est ce qui révèle l'algorithme ;
4. **Choisir les structures** : variables, tableaux, enregistrements, sous-programmes ;
5. **Écrire** le pseudo-code, du plus simple au plus complexe ;
6. **Tracer** sur un cas ordinaire puis sur les cas limites ;
7. **Relire** : initialisations, bornes, cas vide, division par zéro, valeur retournée.

En épreuve, répartis le temps : un quart pour lire et planifier, la moitié pour écrire, un quart pour vérifier. Une réponse partielle mais **structurée** rapporte des points ; une réponse non terminée et illisible n'en rapporte pas.

## B.2. Ce que valorise un correcteur

- des **déclarations** complètes et des types adaptés ;
- des **initialisations** avant les boucles ;
- des **conditions** correctes (bornes) ;
- une **décomposition** en sous-programmes quand l'énoncé le demande ;
- un **traçage** présenté en tableau ;
- l'indication de la **complexité** ou de la justification quand elle est demandée.

## B.3. Cas pratique corrigé : gestion des notes d'une classe

**Énoncé.** Une classe compte au plus 40 étudiants. Pour chacun, on saisit le nom et la note. Écrire un algorithme qui : (1) saisit les données ; (2) calcule la moyenne de la classe ; (3) affiche les noms des étudiants admis (note ≥ 10) ; (4) trie les étudiants par note décroissante ; (5) recherche un étudiant par son nom et affiche son rang.

**Analyse.** Données : `n`, `noms[1..n]`, `notes[1..n]`. Résultats : moyenne, liste des admis, classement, rang. Deux tableaux parallèles : tout échange doit permuter les deux.

```text
Algorithme GestionNotes
Constante N_MAX = 40
Variables
    noms : Tableau[1..N_MAX] de Chaîne
    notes : Tableau[1..N_MAX] de Réel
    n, k : Entier
    nom : Chaîne

PROCEDURE Saisir(VAR noms, VAR notes, VAR n)
    REPETER
        Ecrire("Effectif (1 à ", N_MAX, ") : ")
        Lire(n)
    JUSQU'À n >= 1 ET n <= N_MAX
    POUR i DE 1 À n FAIRE
        Lire(noms[i])
        REPETER Lire(notes[i]) JUSQU'À notes[i] >= 0 ET notes[i] <= 20
    FINPOUR
FINPROCEDURE

FONCTION Moyenne(notes, n) : Réel
    s ← 0
    POUR i DE 1 À n FAIRE s ← s + notes[i] FINPOUR
    RETOURNER s / n
FINFONCTION

PROCEDURE AfficherAdmis(noms, notes, n)
    POUR i DE 1 À n FAIRE
        SI notes[i] >= 10 ALORS Ecrire(noms[i]) FINSI
    FINPOUR
FINPROCEDURE

PROCEDURE TrierDecroissant(VAR noms, VAR notes, n)
    POUR i DE 1 À n - 1 FAIRE
        imax ← i
        POUR j DE i + 1 À n FAIRE
            SI notes[j] > notes[imax] ALORS imax ← j FINSI
        FINPOUR
        SI imax ≠ i ALORS
            tmpN ← notes[i] ; notes[i] ← notes[imax] ; notes[imax] ← tmpN
            tmpS ← noms[i]  ; noms[i] ← noms[imax]   ; noms[imax] ← tmpS
        FINSI
    FINPOUR
FINPROCEDURE

FONCTION Rang(noms, n, nom) : Entier
    // après le tri : retourne la position, ou 0 si absent
    i ← 1
    TANT QUE i <= n ET noms[i] ≠ nom FAIRE i ← i + 1 FINTANTQUE
    SI i <= n ALORS RETOURNER i SINON RETOURNER 0 FINSI
FINFONCTION

Début
    Saisir(noms, notes, n)
    Ecrire("Moyenne de la classe : ", Moyenne(notes, n))
    AfficherAdmis(noms, notes, n)
    TrierDecroissant(noms, notes, n)
    Ecrire("Nom recherché : ") ; Lire(nom)
    k ← Rang(noms, n, nom)
    SI k = 0 ALORS Ecrire("Introuvable") SINON Ecrire(nom, " est classé ", k, "e") FINSI
Fin
```

**Vérification sur un exemple.** Avec `(Awa, 14)`, `(Koffi, 8)`, `(Mariam, 17)`, `(Jean, 10)` : moyenne `(14 + 8 + 17 + 10) / 4 = 12,25` ; admis : Awa, Mariam, Jean ; classement : Mariam (17), Awa (14), Jean (10), Koffi (8) ; `Rang(..., "Jean") = 3`.

**Complexité.** Saisie, moyenne, affichage et recherche sont en `O(n)` ; le tri par sélection est en `O(n²)`, c'est donc lui qui domine. Avec `n ≤ 40`, c'est tout à fait acceptable.

**Améliorations possibles.** Un tableau d'enregistrements (chapitre 1.13) supprime les échanges en double ; les égalités de notes peuvent être départagées par le nom ; un tri en `O(n log n)` conviendrait pour des milliers d'étudiants.

:::retenir Réussir un exercice
Comprends, planifie, écris, trace, relis. Décompose en sous-programmes, garde les types cohérents, teste les cas limites et annonce la complexité quand elle est demandée.
:::
