### 5.2.1 Anatomie d'une branche et le pointeur `HEAD`

Dans Git, créer une branche permet de diverger de la ligne principale pour développer une fonctionnalité ou corriger un bug sans casser le code stable.
Techniquement, **une branche n'est qu'un simple pointeur mobile vers un commit** (un fichier de 41 octets dans `.git/refs/heads/`). La branche `main` (ou `master`) n'a rien de magique techniquement : c'est simplement celle créée par défaut par `git init`.

#### Le pointeur symbolique `HEAD`
`HEAD` indique l'endroit exact où vous vous trouvez dans l'historique (généralement en train de pointer vers une branche active ; si `HEAD` pointe directement vers un commit, on parle de **`HEAD` détaché**).

```text
main       C1 <--- C2 <--- C3   <--- HEAD -> main
                     \
feature/paiement      C4 <--- C5
```

- **`HEAD~n`** : désigne le $n$-ième ancêtre suivant le **premier parent** (`HEAD~` équivaut à `HEAD~1`, `HEAD~2` remonte de deux commits).
- **`HEAD^n`** : désigne le $n$-ième parent immédiat d'un commit (`HEAD^2` permet d'accéder à la seconde branche parente sur un commit de fusion).

#### Créer, basculer et supprimer des branches
```bash
git branch                          # Liste les branches locales (* = courante)
git branch feature/notes            # Crée la branche (sans basculer dessus)
git checkout feature/notes          # Bascule sur la branche (ou: git switch feature/notes)
git checkout -b feature/notes       # Crée et bascule en une commande (ou: git switch -c)
git branch -d feature/notes         # Supprime la branche une fois fusionnée (-D pour forcer)
```
*(Bonne pratique : toujours avoir une copie de travail propre — ou utiliser `git stash` — avant de changer de branche).*

On distingue les **branches permanentes** au long cours (`main`, `develop`) et les **branches thématiques** temporaires à courte durée de vie (`feature/...`, `hotfix/...`), supprimées sitôt fusionnées.

---

### 5.2.2 Les 3 stratégies de fusion (`git merge`)

Une fois le travail terminé et testé sur une branche, on l'intègre dans la branche cible (`git checkout main` puis `git merge <branche>`). Trois stratégies existent :

| Stratégie | Commande | Ce qui se passe dans l'historique | Quand la choisir ? |
|---|---|---|---|
| **1. Avance rapide (*Fast-Forward*)** | `git merge feature` (ou `--ff-only`) | Possible si la branche cible n'a pas avancé entre-temps : Git déplace simplement le pointeur `main` vers l'avant sans créer de commit de fusion. | Petites retouches linéaires. |
| **2. Commit de fusion (*Merge Commit*)** | `git merge --no-ff feature` | Fusion à **3 voies (*three-way merge*)** utilisant les 2 sommets et leur ancêtre commun pour créer un **nouveau commit à 2 parents**. | **Recommandé pour tracer les tickets/PR** : la branche reste visible dans le graphe même après suppression. |
| **3. Écrasement (*Squash*)** | `git merge --squash feature` | Regroupe tous les commits de la branche en **un seul ensemble indexé**, prêt pour un unique commit propre sur la branche cible. | Branche avec 15 petits commits brouillons qu'on veut résumer en 1 seul commit. |

---

### 5.2.3 Résoudre un conflit de fusion sans paniquer

Un **conflit** survient lorsque deux branches ont modifié **les mêmes lignes d'un même fichier** depuis leur ancêtre commun. Git suspend la fusion et insère des marqueurs explicites dans le fichier :

```text
<<<<<<< HEAD
delai_inscription_max = 3
=======
delai_inscription_max = 2
>>>>>>> feature/perf
```

#### Protocole de résolution en 4 étapes
1. Identifier les fichiers en conflit avec **`git status`** (marqués *« modifié des deux côtés »*) ;
2. Ouvrir chaque fichier concerné, choisir le bon code (ou combiner les deux) et **supprimer impérativement les 3 lignes de marqueurs** (`<<<<<<<`, `=======`, `>>>>>>>`) ;
3. Indexer le fichier résolu avec **`git add <fichier>`** ;
4. Conclure la fusion avec **`git commit`** (ou abandonner proprement à tout moment avec `git merge --abort`).

---

### 5.2.4 Rebasage (`git rebase`) et rebasage interactif (`-i`)

`git rebase` déplace la base d'une branche en **rejouant** chacun de ses commits par-dessus le dernier commit d'une autre branche (ex. `main`). On obtient un **historique parfaitement linéaire**.

```text
Avant rebase :     C1 --- C2 --- C3 (main)
                      \
                       C4 --- C5 (feature)

Après git rebase main :
                   C1 --- C2 --- C3 (main) --- C4' --- C5' (feature)
```

:::attention La règle d'or du Rebase
**Ne jamais rebaser une branche déjà publiée et partagée avec d'autres collègues !** Le rebase recrée de nouveaux commits avec de nouveaux hash SHA-1 (`C4'`, `C5'`), ce qui casse l'historique des autres développeurs. On rebase uniquement ses branches locales *avant* de les publier.
:::

#### Nettoyer son historique avant publication : `git rebase -i`
Avec `git rebase -i HEAD~3` (ou `@{upstream}`), Git ouvre une liste de commits locaux pour les réorganiser :
- **`pick`** : garder le commit tel quel ;
- **`reword`** : modifier le message de commit ;
- **`squash`** : fusionner ce commit avec le précédent en combinant les messages ;
- **`fixup`** : fusionner avec le précédent en jetant le message brouillon ;
- **`drop`** : supprimer le commit.

---

### 5.2.5 Annuler ses erreurs : `--amend`, `reset`, `restore` et `revert`

Chaque situation d'erreur possède son outil adapté :

| Situation | Commande | Réécrit l'historique ? | Usage sûr sur branche partagée ? |
|---|---|---|---|
| Corriger le message ou ajouter un oubli au **dernier commit** | `git commit --amend` | Oui (remplace `HEAD`) | Non (uniquement en local) |
| Désindexer un fichier (`git add` en trop) | `git restore --staged <f>` (ou `git reset HEAD <f>`) | Non | Oui |
| Annuler les modifications non indexées d'un fichier | `git restore <f>` (ou `git checkout -- <f>`) | Non (destructif pour le fichier) | Oui |
| Reculer `HEAD` en **gardant** les changements indexés | `git reset --soft HEAD~1` | Oui | Non (local uniquement) |
| Reculer `HEAD` et **désindexer** (garder dans copie de travail) | `git reset --mixed HEAD~1` (défaut) | Oui | Non (local uniquement) |
| Effacer commits + index + copie de travail (**danger !**) | `git reset --hard HEAD~1` | Oui (destructif !) | Non (local uniquement) |
| **Annuler proprement un commit déjà poussé** | `git revert <commit>` | **Non !** Crée un **nouveau commit inverse** | **Oui, 100 % sûr en équipe !** |

:::retenir Réflexe d'équipe : `reset` vs `revert`
- En **local** (non poussé) : `git reset` permet d'effacer ou réajuster ses derniers commits.
- Sur une branche **partagée / distante** (`main`, `develop`) : on utilise **toujours `git revert`** pour créer un commit d'annulation traçable sans réécrire l'historique de l'équipe.
:::

#### Mettre de côté temporairement : `git stash`
Besoin d'intervenir d'urgence sur `hotfix` alors que votre branche `feature` n'est pas prête à être commitée ?
`git stash push -m "WIP formulaire"` sauvegarde copie de travail + index et nettoie le dossier ; une fois l'urgence réglée, `git stash pop` restaure votre travail.
