### 5.3.1 Dépôts distants et forges logicielles (GitHub, GitLab, Bitbucket)

Un **dépôt distant (*remote repository*)** est hébergé sur un serveur (forge logicielle) pour sauvegarder le code, synchroniser les équipes et automatiser les contrôles :
- **GitHub** : plateforme la plus répandue, intègre *Pull Requests*, *GitHub Actions* (CI/CD) et *GitHub Projects* ;
- **GitLab** : forge open source intégrant suivi d'incidents, wiki et pipelines CI/CD avancés ;
- **Bitbucket** : forge d'Atlassian fortement intégrée à **Jira**.

#### Modes d'authentification et CLI
- **SSH** (`git@github.com:<utilisateur>/<depot>.git`) : authentification par paire de clés cryptographiques (recommandée au quotidien) ;
- **HTTPS** (`https://github.com/<utilisateur>/<depot>.git`) : authentification par jeton personnel (*Personal Access Token - PAT*) ;
- **GitHub CLI (`gh`)** : outil en ligne de commande pour cloner (`gh repo clone`), créer des PR (`gh pr create`) et gérer les tickets depuis le terminal.

---

### 5.3.2 Synchronisation local $\leftrightarrow$ distant : `clone`, `remote`, `fetch`, `pull`, `push`

```text
[ Copie de travail ] <---> [ Index ] <---> [ Dépôt local ] <==== push / fetch ====> [ Dépôt distant (origin) ]
        ^                                                                                     |
        +------------------------------------ git pull (= fetch + merge) ---------------------+
```

#### Cloner ou associer un dépôt existant
```bash
# Scénario A : partir d'un dépôt distant existant
git clone git@github.com:avenir-formation/scolarite.git
# -> Crée le dossier, configure le remote 'origin', crée 'origin/main' et la branche de suivi 'main'

# Scénario B : publier un dépôt local existant
git remote add origin git@github.com:avenir-formation/scolarite.git
git branch -M main
git push -u origin main     # -u lie la branche locale à origin/main (tracking branch)
git remote -v               # Vérifie les URLs fetch/push configurées
```

#### Comprendre la différence vitale entre `fetch` et `pull`
- **`git fetch origin`** : télécharge les nouveaux commits et branches depuis `origin` dans les pointeurs distants locaux (`origin/main`), **sans toucher à votre copie de travail ni à votre branche active**. Idéal pour inspecter (`git log origin/main` ou `git diff origin/main`) avant d'intégrer !
- **`git pull`** : enchaîne automatiquement `git fetch` suivi d'un `git merge` sur la branche courante.
- **`git pull --rebase`** : recommandé quand plusieurs développeurs travaillent sur la même branche de suivi — évite les commits de fusion parasites *« Merge branch 'feature' of ... »* en rejouant vos commits locaux au-dessus des nouveaux commits de vos collègues.
- **Réinitialiser un dépôt local sur l'état exact du serveur** : `git fetch origin && git reset --hard origin/main`.

---

### 5.3.3 Pull Requests (PR) et Revue de code (*Code Review*)

Une **Pull Request** (appelée *Merge Request* sous GitLab) est une **demande formelle d'intégration** d'une branche thématique vers une branche cible (ex. `feature/paiements` $\to$ `develop`).

#### Pourquoi la PR est un pilier de la qualité (et de la DoD Scrum)
1. **Revue de code par les pairs** : les collègues relisent les `diff`, commentent ligne par ligne, repèrent les bugs de sécurité ou d'ergonomie et demandent des ajustements (nouveaux commits poussés sur la même branche) ;
2. **Contrôles automatisés (CI)** : lancement automatique des tests unitaires, du linter et de la compilation avant d'autoriser la fusion ;
3. **Choix de la stratégie de fusion** : *Create a merge commit* (`--no-ff`, recommandé pour garder la trace de la PR), *Squash and merge* (`--squash`), ou *Rebase and merge*.

---

### 5.3.4 Les Workflows Git et le modèle Gitflow

Un **workflow Git** est la convention d'équipe définissant l'usage des branches pour travailler de manière cohérente.

#### Le modèle Gitflow
Conçu autour de la gestion des versions livrées, **Gitflow** sépare strictement **2 branches permanentes** et **3 types de branches temporaires** :

```text
main       : o------------------------o-------------------o (v1.0) --------o (v1.1)
             |                        ^                   ^                ^
release    : |                        | (tag 1.0)         | (tag 1.0)      |
             |               o--------o                   |                |
             v              /         |                   |                |
develop    : o-----o-------o----------o---------o---------o----------------o----
                    \     /                      \       /
feature    :         o---o                        \     /
hotfix     : (depuis main) ------------------------o---o (fusionné dans main ET develop !)
```

| Branche | Durée de vie | Créée depuis | Fusionnée vers | Rôle précis |
|---|---|---|---|---|
| **`main` (ou `master`)** | Permanente | — | — | Stocke uniquement l'historique des **versions officielles en production**, chaque fusion étant **étiquetée (`tag`)**. |
| **`develop`** | Permanente | `main` | — | Branche d'**intégration continue** des fonctionnalités validées pour la prochaine version. |
| **`feature/<ticket>`** | Temporaire | `develop` | `develop` | Développement d'une *User Story* ou fonctionnalité isolée. |
| **`release/<version>`** | Temporaire | `develop` | `main` **ET** `develop` | Stabilisation finale d'une livraison (documentation, derniers correctifs) avant mise en production. |
| **`hotfix/<ticket>`** | Temporaire | **`main`** | **`main` ET `develop`** | Correction urgente d'un bug critique en production (sans embarquer les développements inachevés de `develop`). |

:::attention Traçabilité Agile + Git (Jira / GitHub Projects)
En projet professionnel (méthode Agile + Gitflow) :
- Chaque ticket Jira ou *Issue* GitHub Projects génère une branche nommée explicitement (ex. `feature/CAF-12-saisie-inscription`) ;
- Chaque fusion de PR vers `develop` ou `main` utilise **`git merge --no-ff`** afin que l'historique conserve la trace claire de chaque fonctionnalité et correctif, même après suppression de la branche temporaire.
:::

---

### 5.3.5 CLI, IDE et outils visuels : travailler efficacement

- **En ligne de commande (CLI)** : contrôle total, scriptable, indispensable sur serveur distant ou en résolution de crises.
- **Dans l'IDE (VS Code, IntelliJ)** : panneau *Contrôle de source (SCM)* pour indexer des lignes précises, visualiser les conflits côte à côte et lire l'historique.
- **Outils graphiques dédiés** : `gitk` (inclus avec Git), *GitKraken*, *SourceTree*, *GitEye* pour explorer visuellement les graphes multi-branches complexes.

:::retenir Passerelle ASI : Git au service de l'analyse et de Scrum
Dans un projet SI moderne, **tout est versionné dans Git** : le code applicatif, les tests de recette, la Définition de Fini, et même les diagrammes **PlantUML** du cahier des charges (*Docs-as-Code*). Grâce aux branches thématiques et aux Pull Requests `--no-ff`, chaque exigence `EF-xx` du module 3 reste traçable jusqu'au commit exact qui l'a implémentée !
:::
