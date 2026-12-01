### 5.1.1 Qu'est-ce qu'un système de gestion de versions (VCS vs DVCS) ?

Un **VCS** (*Version Control System*) enregistre l'évolution d'un ensemble de fichiers (code source, cahier des charges, diagrammes PlantUML) au fil du temps dans un **dépôt (*repository*)**, permettant de revenir à n'importe quelle révision antérieure, de comparer les versions et de collaborer simultanément.

Il repose sur deux mécanismes de base :
- Calcul de différence ligne à ligne (`diff`) et application de correctif (`patch`) ;
- Gestionnaire d'historique conservant les transitions d'une version $N$ à $N+1$.

#### VCS centralisé (Subversion / SVN) vs Décentralisé (Git)
Créé en 2005 par **Linus Torvalds**, **Git** est un **DVCS** (*Distributed Version Control System* — gestionnaire de versions décentralisé) :

| Critère | VCS Centralisé (ex. SVN) | DVCS Décentralisé (Git) |
|---|---|---|
| **Architecture** | Un **unique dépôt central** sur serveur ; les postes n'ont qu'une copie de travail. | Chaque développeur possède un **dépôt local complet** (tout l'historique !) en plus du dépôt distant. |
| **Travail hors ligne** | Impossible de commiter ou consulter l'historique sans réseau. | **100 % autonome hors ligne** : commits, branches et logs s'exécutent en local. |
| **Résilience** | Panne serveur = blocage de l'historique. | Chaque clone constitue une sauvegarde intégrale du dépôt. |
| **Vitesse & Branches** | Branches lourdes copiées sur le serveur. | Branches quasi instantanées (simples pointeurs de 41 octets). |

---

### 5.1.2 Fonctionnement interne : les 4 objets Git et l'empreinte SHA-1

Contrairement à SVN qui stocke des listes de différences par fichier, Git stocke une suite d'**instantanés (*snapshots*)** complets du projet dans une base d'objets cachée dans `.git/`. On y trouve **quatre types d'objets** :

1. **`blob`** (*Binary Large Object*) : représente le contenu brut d'un fichier (sans son nom ni ses permissions). Chaque révision différente d'un fichier génère un blob unique.
2. **`tree`** : représente un répertoire — une table associant des noms de fichiers et permissions à des `blob` (et à d'autres sous-`tree` pour les sous-dossiers).
3. **`commit`** : pointe vers un objet `tree` racine (l'instantané du projet), vers un ou plusieurs **commits parents** (aucun pour le commit initial, deux pour un commit de fusion), et porte les métadonnées (auteur, date, message).
4. **`tag` annoté** : nomme durablement un commit spécifique (ex. `v1.0.0`) avec un auteur, une date et un message.

#### L'empreinte SHA-1
Chaque objet Git est identifié par une **empreinte SHA-1** de **40 caractères hexadécimaux** (hash de 160 bits) calculée directement à partir de son contenu :
- Modifier un seul caractère dans un fichier ou un message change totalement son empreinte SHA-1 : Git garantit ainsi l'**intégrité cryptographique** de l'historique ;
- En ligne de commande, les **7 à 10 premiers caractères** suffisent généralement pour désigner un commit sans ambiguïté (ex. `a3f8c21`).

---

### 5.1.3 Les 3 zones de Git et les 5 états d'un fichier

```text
+--------------------+   git add    +--------------------+  git commit  +--------------------+
|  COPIE DE TRAVAIL  | -----------> |   ZONE DE TRANSIT  | -----------> |    DÉPÔT LOCAL     |
| (Working Directory)|              |  (Index / Staging) |              |  (Répertoire .git) |
+--------------------+              +--------------------+              +--------------------+
         |                                                                        ^
         +------------------- git stash (4e zone : remise) -----------------------+
```

1. **Répertoire de travail (*Working Directory*)** : vos fichiers visibles extraits pour être édités.
2. **Zone de transit / Index (*Staging Area*, `.git/index`)** : la « salle d'attente » qui prépare précisément le contenu du prochain commit.
3. **Dépôt local (*Local Repository*, `.git/`)** : la base de données contenant tout l'historique des commits.
4. **La remise (*Stash*)** : 4ᵉ zone temporaire (`git stash`) permettant de mettre de côté des modifications non commitées pour changer de tâche proprement.

#### Les 5 états d'un fichier dans Git
- **Non suivi (*untracked*)** : fichier présent dans le dossier mais encore inconnu de Git ;
- **Non modifié (*unmodified*)** : suivi par Git et identique au dernier commit ;
- **Modifié (*modified*)** : modifié dans la copie de travail mais pas encore ajouté à l'index ;
- **Indexé (*staged*)** : modification préparée dans l'index pour le prochain commit ;
- **Validé (*committed*)** : instantané enregistré de façon permanente dans le dépôt local.

*(Réflexe permanent : `git status` affiche l'état exact de chaque fichier).*

---

### 5.1.4 Premier pas, cycle quotidien et nettoyage

#### Installation et configuration de l'identité
Avant le premier commit, on configure son identité (stockée dans `~/.gitconfig`) :
```bash
git config --global user.name "Awa Diallo"
git config --global user.email "awa@avenir-formation.org"
git config --global color.diff auto
git config --list
```

#### Commandes du cycle quotidien
```bash
mkdir scolarite-app && cd scolarite-app
git init                            # Crée le dépôt .git/ (branche par défaut : main)
git status                          # Vérifie les zones et l'état des fichiers
git add inscription.py              # Indexe un fichier précis (ou git add . pour tout indexer)
git commit -m "Feat: saisie fiche"  # Enregistre un instantané cohérent
```

#### Ignorer, comparer, supprimer, renommer et nettoyer
- **`.gitignore`** : fichier listant les motifs à ne **jamais** versionner (ex. `.env`, `*.log`, `node_modules/`, `dist/`).
- **`git diff`** : différences entre copie de travail et index ; **`git diff --staged`** : différences entre index et dernier commit ; **`git diff <commit>`** : écart avec une révision précise.
- **`git rm <fichier>`** : supprime du disque et de l'index ; **`git rm --cached <fichier>`** : retire du suivi Git tout en gardant le fichier sur le disque (vital si un `.env` a été ajouté par erreur !).
- **`git mv <ancien> <nouveau>`** : déplace/renomme proprement un fichier suivi.
- **`git clean -n` / `git clean -f`** : simule puis supprime les fichiers non suivis et non ignorés.

---

### 5.1.5 Explorer l'historique, étiqueter et archiver

```bash
git log --oneline --graph --decorate   # Graphe compact des commits et branches
git log -5 -p                          # 5 derniers commits avec le détail du diff
git log --stat                         # Fichiers modifiés et volumes par commit
git log -- inscription.py              # Historique d'un fichier spécifique
git show <hash_ou_tag>                 # Détail complet d'un objet commit ou tag
git blame inscription.py               # Qui a écrit chaque ligne et dans quel commit
```

#### Étiqueter (*Tags*) et publier une archive
- **Tag léger** (`git tag v1.0`) : simple pointeur fixe sur un commit ;
- **Tag annoté** (`git tag -a v1.0 -m "Livraison Sprint 1"`) : véritable objet Git avec auteur, date et message (recommandé pour les versions officielles). On peut aussi tagger un ancien commit : `git tag -a v0.9 a3f8c21 -m "Rétroactif"`.
- **Publier une archive propre** (sans `.git/`) : `git archive --prefix=scolarite-1.0/ v1.0 --format=zip -o scolarite-1.0.zip`.

:::retenir Mode interactif `-i`
L'option `--interactive` (`-i`) guide l'utilisateur pour affiner ses opérations : `git add -i` (n'indexer que certaines portions d'un fichier), `git clean -i` (choisir quoi supprimer) et `git rebase -i` (réécrire proprement des commits locaux).
:::
