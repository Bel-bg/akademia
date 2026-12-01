### A.1 Fiche 1 : Mémento Système d'Information vs Système Informatique

- **Donnée** : Fait brut sans contexte (ex. `14,5`).
- **Information** : Donnée contextualisée ayant un sens (ex. `Note d'algèbre de Marie = 14,5`).
- **Connaissance** : Information comprise et reliée à d'autres permettant d'**agir et de décider**.
- **Système d'Information (SI)** : Ensemble organisé (**Personnes, Procédures, Données, Logiciels, Matériel et réseau**) pour **collecter, stocker, traiter et diffuser** l'information.
- **Système Informatique** : Partie purement technique et automatisée du SI (ordinateurs, serveurs, logiciels, réseau). Un SI peut exister sans ordinateur ; pas un système informatique.
- **ERP / PGI** : Progiciel unique articulé autour d'une **base de données unique partagée** entre tous les départements.
- **Alignement & Transformation** : Rôle de *support* avant *avantage concurrentiel*. Transformation en 3 étapes : **1. Numériser/Centraliser** $\to$ **2. Digitaliser les processus** $\to$ **3. Transformer l'offre** (4 leviers : Processus, Données, Client, Culture).

---

### A.2 Fiche 2 : Règles clés de la Matrice RACI

| Rôle RACI | Signification | Règle d'or absolue |
|---|---|---|
| **R** (Responsible) | Réalise concrètement la tâche | **Au moins un R par ligne** (sinon tâche orpheline). |
| **A** (Accountable) | Répond du résultat final et valide | **UN SEUL A par ligne** (sinon responsabilité diluée ou conflit). |
| **C** (Consulted) | Fournit son avis d'expert | Pas de cumul `C` et `I` dans une même cellule. |
| **I** (Informed) | Tenu informé des résultats | Notifié sans pouvoir de décision ; jamais cumulé avec `R`, `A` ou `C`. |

*(Combinaison `R/A` sur un même acteur : valide et fréquente dans les petites équipes).*

---

### A.3 Fiche 3 : Symboles et Règles BPMN 2.0

- **Activité / Tâche** : Rectangle à coins arrondis $\to$ **Verbe d'action à l'infinitif** + complément.
- **Événements** : Cercle fin (début), cercle double (intermédiaire), cercle épais (fin).
- **Passerelle exclusive `(X)`** : Choix exclusif (une seule sortie empruntée ; toutes les sorties nommées).
- **Passerelle parallèle `(+)`** : Exécution simultanée de toutes les branches (synchronisation par un second `+`).
- **Pool** : Entité organisationnelle autonome. **Couloir (*Lane*)** : Acteur interne au pool.
- **Flux de messages (pointillés)** : Uniquement **entre deux pools différents**. Jamais de flèche pleine entre deux pools !

---

### A.4 Fiche 4 : Diagnostic et 4 Leviers d'optimisation (AS-IS $\to$ TO-BE)

- **4 symptômes** : Double saisie, Attente, Perte d'information, Retour en arrière.
- **Goulot d'étranglement** : Étape de capacité minimale qui plafonne tout le processus.
- **4 leviers dans l'ordre strict** : **1. Supprimer** $\to$ **2. Simplifier** $\to$ **3. Paralléliser** $\to$ **4. Automatiser** (en dernier !).

---

### A.5 Fiche 5 : Exigences, MoSCoW et UML

- **Critères d'une bonne exigence** : Claire, Unique, Vérifiable (testable Oui/Non), Sans solution imposée.
- **MoSCoW** : **Must** (indispensable), **Should** (important), **Could** (confort, sacrifié en 1er), **Won't** (reporté).
- **Traçabilité** : Exigence $\leftrightarrow$ Cas d'utilisation UML (`<<include>>` / `<<extend>>`) $\leftrightarrow$ Test de recette. Changement géré par écrit + analyse d'impact.

---

### A.6 Fiche 6 : Gestion de projet, WBS, Chemin critique et Scrum

- **Triangle** : Périmètre, Délai, Coût (avec la Qualité au centre) ; objectifs **SMART**.
- **WBS & Estimation** : Découper en tâches assignables, estimer en **fourchette (min – max)** de jours-homme ; éviter toute surcharge à 100 %.
- **Chemin critique** : Séquence de tâches dépendantes la plus longue (marge = 0) ; tout retard dessus décale la fin du projet.
- **Kanban** : Flux continu + limite du **WIP** (*« Arrêter de commencer, commencer par finir »*).
- **Scrum** : 3 rôles (PO, SM sans autorité hiérarchique, Développeurs auto-organisés ; pas de chef de projet), 4 rituels (Planning, Daily 15 min, Review, Rétrospective), Sprint **timeboxé** (fin jamais repoussée), **DoD** (Fonctionnement, Qualité externe, Qualité interne).

---

### A.7 Fiche 7 : Aide-mémoire Git et Gitflow

- **Architecture interne** : 4 objets (`blob`, `tree`, `commit`, `tag`) indexés par empreinte **SHA-1** (40 hex) dans `.git/`.
- **3 zones + Stash** : Copie de travail $\xrightarrow{\text{git add}}$ Index (`.git/index`) $\xrightarrow{\text{git commit}}$ Dépôt local (`.git/`). Remise temporaire : `git stash`.
- **Branches & `HEAD`** : `HEAD` pointe la branche courante (`HEAD~n` remonte les parents). `git checkout -b` / `git switch -c` crée et bascule.
- **Fusions** : Fast-Forward (déplace pointeur), `--no-ff` (commit de fusion à 2 parents, garde trace de la branche), `--squash` (regroupe en 1 commit). Conflits : supprimer `<<<<<<<`, `=======`, `>>>>>>>`, puis `git add` + `git commit`.
- **Annuler** : `commit --amend` / `reset --soft|--mixed|--hard` (local uniquement !) vs **`git revert`** (crée un commit inverse, sûr en équipe !).
- **Distant** : `fetch` (met à jour `origin/*` sans toucher aux fichiers) vs `pull` (`fetch + merge`) vs `pull --rebase` ; `push -u origin <branche>`.
- **Gitflow** : 2 permanentes (`main` taggée + `develop`) et 3 temporaires (`feature/*` $\leftrightarrow$ `develop`, `release/*` $\to$ `main` + `develop`, `hotfix/*` depuis `main` $\to$ `main` + `develop`).
