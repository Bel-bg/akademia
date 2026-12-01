### 4.2.1 Deux philosophies pour conduire un projet

Une fois le cahier des charges validé, comment organiser le travail dans le temps ? Deux grandes approches s'opposent :

```text
APPROCHE PRÉDICTIVE (Cascade / Cycle en V)
[ Exigences ] ---> [ Conception ] ---> [ Réalisation ] ---> [ Tests ] ---> [ LIVRAISON UNIQUE ]
                                                                            (au bout de 5 mois)

APPROCHE AGILE (Scrum / Kanban)
[ Étape 1 ]        [ Étape 2 ]        [ Étape 3 ]        [ Étape 4 ]
Livraison V1  ---> Livraison V2  ---> Livraison V3  ---> Livraison V4
(Semaine 1)        (Semaine 2)        (Semaine 3)        (Semaine 4)
```

- **L'approche prédictive** cherche à tout figer dès le départ (périmètre, planning, budget) et suit un plan linéaire. Le client découvre le logiciel complet à la fin.
- **L'approche agile** part d'un constat d'empirisme : **on ne sait jamais tout au début**. Les utilisateurs découvrent leurs vrais besoins en manipulant des incréments concrets du logiciel.

---

### 4.2.2 Les méthodes prédictives : Cascade et Cycle en V

#### 1. Le modèle en cascade (*Waterfall*)
Les phases s'enchaînent séquentiellement : Exigences $\to$ Conception $\to$ Réalisation $\to$ Tests $\to$ Livraison.
- **Le problème majeur** : si au mois 5 (pendant les tests) la secrétaire réalise qu'il manque le numéro de téléphone du parent, il faut rouvrir les exigences, l'architecture et le code. **Plus une erreur est détectée tard, plus sa correction coûte cher.**

#### 2. Le Cycle en V
Le **Cycle en V** améliore la cascade en préparant dès chaque phase de conception la phase de test symétrique correspondante :

```text
  [ Analyse des Exigences ] ----------- (Recette client : répond au besoin ?) ----------> [ Recette Finale ]
            \                                                                                  /
      [ Conception Générale ] ------ (Tests d'intégration : modules compatibles ?) -----> [ Intégration ]
              \                                                                            /
        [ Conception Détaillée ] -- (Tests unitaires : chaque module isolé ?) ------> [ Tests Unitaires ]
                \                                                                    /
                 +----------------------------> [ CODAGE ] -------------------------+
```

| Phase descendante | Phase ascendante en face | Question posée lors du test |
|---|---|---|
| **Exigences** | **Recette** (test final par le client) | Le système répond-il au besoin métier exprimé ? |
| **Conception générale** | **Tests d'intégration** | Les différents composants fonctionnent-ils ensemble ? |
| **Conception détaillée** | **Tests unitaires** | Chaque petite fonction ou classe marche-t-elle isolément ? |

:::attention Les limites concrètes du cycle en V sur le terrain
Dans la pratique, les jalons du cycle en V portent souvent sur des centaines de pages de documentation figée, peu lues et vite périmées. Exiger 100 % des spécifications avant de concevoir, puis 100 % du code avant de tester, crée un décalage brutal avec la réalité des projets logiciels.
:::

---

### 4.2.3 Le Manifeste Agile (2001) et l'approche itérative / incrémentale

Publié en 2001 par 17 praticiens (dont Ken Schwaber et Jeff Sutherland), le **Manifeste Agile** pose 4 préférences fondamentales :

:::retenir Les 4 valeurs du Manifeste Agile
1. **Les individus et leurs interactions** plus que les processus et les outils ;
2. **Un logiciel qui fonctionne** plus qu'une documentation exhaustive ;
3. **La collaboration avec les clients** plus que la négociation contractuelle ;
4. **L'adaptation au changement** plus que le suivi d'un plan.
*(« Nous reconnaissons la valeur des éléments de droite, mais nous privilégions ceux de gauche. »)*
:::

*(Piège classique : « agile » ne signifie **jamais** « coder sans plan ni méthode à l'arrache » ! On planifie par petites étapes avec de la conception continue et des tests à chaque itération).*

#### Itératif + Incrémental : mener SACT en flux continu
Pour chaque développement logiciel, on retrouve 4 activités : **S**pécification, **A**rchitecture, **C**odage et **T**ests (**SACT**).
- **Approche incrémentale** : le produit grandit morceau par morceau utilisable ;
- **Approche itérative** : on répète des cycles courts pour affiner grâce au feedback ;
- Dans un **cycle agile**, toutes les activités SACT sont menées en parallèle au sein de chaque itération courte : une équipe expérimentée rédige même les tests *avant* la fin du code (TDD/BDD).

---

### 4.2.4 Kanban : flux continu, limitation du WIP et métriques

**Kanban** (japonais : *« carte / étiquette visuelle »*) organise le travail en **flux continu** sur un tableau visuel sans imposer d'itérations fixes ni de rôles rigides :

```text
+-----------------------+-----------------------------+-----------------------+
|  À FAIRE (Backlog)    |   EN COURS [ LIMITE : 2 ]   |       TERMINÉ         |
+-----------------------+-----------------------------+-----------------------+
| [ Reçu par e-mail ]   | [ Saisie Inscription ]      | [ Analyse Exigences ] |
| [ Statistiques ]      | [ Contrôle Doublons ]       | [ Schéma BDD ]        |
+-----------------------+-----------------------------+-----------------------+
```

- **Règle clé : Limiter le WIP (*Work In Progress*)**. Ici, maximum 2 cartes simultanées dans « En cours ». Pour démarrer une 3ᵉ tâche, il faut d'abord en terminer une (*« Arrêter de commencer, commencer par finir ! »*).
- **Indicateurs de flux Kanban** :
  - *Lead Time* : temps total entre l'arrivée d'une demande et sa livraison finale ;
  - *Cycle Time* : temps de travail effectif entre le début de traitement (« En cours ») et « Terminé ».

---

### 4.2.5 Choisir sa méthode et ses outils de suivi

| Situation du projet | Méthode recommandée | Justification |
|---|---|---|
| Besoin clair, stable, réglementé ; contrat figé | **Cascade ou Cycle en V** | Peu de changements attendus ; la planification séquentielle sécurise le forfait. |
| Besoin évolutif ; utilisateurs disponibles pour tester tôt | **Scrum** | Sprints courts à durée fixe pour livrer tôt et ajuster au feedback réel. |
| Flux continu de tickets, corrections, maintenance (*Run*) | **Kanban** | Pas de sprints rigides : priorisation continue et limitation du WIP. |
| Équipe Scrum souhaitant mieux visualiser ses tâches quotidiennes | **Scrumban (hybride)** | Cadence Scrum + tableau Kanban avec limite WIP à l'intérieur du sprint. |

#### Les outils courants de pilotage
- **Trello** : tableau visuel simple de cartes (idéal pour Kanban léger ou petits projets) ;
- **Jira** : outil professionnel complet (backlog, sprints, tickets liés aux branches Git, burndown) ;
- **GitHub Projects** : tableau agile connecté directement aux dépôts de code, *Issues* et *Pull Requests* ;
- **GanttProject** : planification prédictive avec dépendances et chemin critique.
*(Règle d'or : choisir la méthode d'abord, puis l'outil qui la facilite).*
