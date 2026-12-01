### 4.3.1 Origine, philosophie empirique et valeurs de Scrum

Apparu en 1995 sous l'impulsion de **Ken Schwaber** et **Jeff Sutherland** (co-signataires du Manifeste Agile), **Scrum** (du rugby : la *mêlée*) n'est pas un processus prescriptif rigide mais un **cadre de processus léger (*process framework*)** fondé sur l'**empirisme** : face à la complexité, la connaissance émerge de l'expérience réelle et des rétroactions fréquentes.

Scrum repose sur cinq principes moteurs : **Émergence** (les bonnes idées naissent en chemin), **Priorité à la valeur** (*« arrêter de commencer, commencer par finir »*), **Auto-organisation**, **Transparence visuelle** et **Rythme régulier**.

:::retenir Les 3 piliers de l'empirisme Scrum
1. **Transparence** : l'état réel du produit et du backlog est visible et compréhensible par tous (management visuel).
2. **Inspection** : vérification régulière des artefacts et de la progression vers l'objectif pour détecter les écarts.
3. **Adaptation** : ajustement rapide du produit ou de la façon de travailler dès qu'un écart apparaît.
:::

---

### 4.3.2 Les Sprints : Timebox, Déploiement vs Mise en service

Le cœur de Scrum est le **Sprint** : une itération **itérative et incrémentale** d'une **durée fixe** (1 semaine à 1 mois maximum, généralement 2 ou 3 semaines) qui ne se chevauche jamais avec le suivant.

:::attention Règle absolue du Bloc de Temps (Timebox)
**Une fois le sprint démarré, sa date de fin n'est JAMAIS repoussée**, même si toutes les stories ne sont pas terminées !
Cela évite le syndrome destructeur du *« presque fini »*. À la date prévue, on inspecte objectivement ce qui est vraiment fini ; les stories inachevées retournent dans le backlog pour le sprint suivant.
:::

#### Distinguer « Déploiement » et « Mise en service »
- **Déploiement** : installer une version sur un environnement (ex. préproduction / test) pour obtenir du feedback et réduire les risques (**valeur d'apprentissage**).
- **Mise en service** : livrer une version aux utilisateurs finaux pour qu'ils l'utilisent concrètement (**valeur métier**). Pour mettre en service il faut déployer, mais on peut déployer sans mettre en service. La mise en service est **décorrélée du sprint** : le Product Owner décide quand mettre en service au plus tôt.

---

### 4.3.3 Les trois rôles Scrum (et l'absence de chef de projet)

Scrum **supprime formellement le rôle traditionnel de chef de projet** et répartit ses responsabilités entre trois rôles :

```text
+-----------------------+     +-----------------------+     +-----------------------+
|     PRODUCT OWNER     |     |     SCRUM MASTER      |     |     DÉVELOPPEURS      |
| Responsable du PRODUIT|     | Responsable de la     |     | Responsables de la    |
| et de la VALEUR MÉTIER|     | MÉTHODE et du CADRE   |     | RÉALISATION TECHNIQUE |
+-----------------------+     +-----------------------+     +-----------------------+
```

1. **Product Owner (PO)** :
   - Responsable du résultat produit devant les parties prenantes (stratégie *et* décisions tactiques) ;
   - **Priorise** et **affine** en continu le backlog, propose l'objectif de sprint et décide du moment de la **mise en service** ;
   - Reste présent pendant le sprint pour lever les ambiguïtés métier.
2. **Scrum Master (SM)** :
   - Fait partie de l'équipe et se met à son service (*servant-leader*) ;
   - **Élimine les obstacles (*impediments*)**, facilite les rituels et enseigne Scrum jusqu'à ce que l'équipe soit autonome (son implication diminue avec la maturité de l'équipe, contrairement au PO dont l'implication reste constante) ;
   - **Ne possède AUCUNE autorité hiérarchique** : ce n'est pas un nouveau nom pour « chef de projet » !
3. **Développeurs (Équipe de réalisation)** :
   - Pluridisciplinaires et **auto-organisés** : personne ne leur assigne les tâches, ils s'organisent collectivement pour atteindre l'objectif du sprint.

---

### 4.3.4 Le Backlog Produit : caractéristiques, Epics et Stories

À la différence des spécifications traditionnelles figées dans un gros document vite obsolète, le **Backlog Produit** est :
**Public** (transparent pour tous) · **Réduit** (sans accumuler des détails inutiles à long terme) · **Ordonné strictement** (*aucun ex-aequo* : si A précède B, A sera réalisé avant B) · **Unique** (un seul backlog pour concentrer l'effort) · **Vivant** (évolue en permanence) · **Émergent** (alimenté par le feedback).

#### Backlog de fourniture vs Backlog de travail
- **Backlog de fourniture** : contient les **fonctionnalités** (gros blocs de valeur visibles par les parties prenantes) ;
- **Backlog de travail (de sprint)** : contient les **User Stories** (petits morceaux réalisables et testables en **un seul sprint**).
- **Story épique (*Epic*)** : story trop grosse ou trop mal connue pour entrer dans un sprint en l'état. Elle doit être **affinée** et découpée en plusieurs stories ; **une fois décomposée, l'epic disparaît**.

---

### 4.3.5 Le sens de « Fini » : Objectif de Sprint et Définition de Fini (DoD)

Un développeur qui dit « c'est fini, j'ai codé » alors que l'ergonomie ou l'intégration n'est pas vérifiée crée du *« presque fini »*. Scrum sécurise deux dimensions :
- **Le contenu** via l'**Objectif de Sprint** (*Sprint Goal*) : le cap commun qui aligne toute l'équipe ;
- **La qualité** via la **Définition de Fini (*Definition of Done — DoD*)** : liste de contrôle élaborée avant le premier sprint (lors du *prélude*), affichée visiblement, et vérifiée au fil de l'eau dès qu'une story s'achève.

#### Les 3 catégories et 4 niveaux de la DoD
On vérifie 3 catégories :
1. **Fonctionnement** : tests des critères d'acceptation passés sur l'environnement cible ;
2. **Qualité externe** : utilisabilité, fiabilité, performance, sécurité, absence de régression ;
3. **Qualité interne** : lisibilité, revue de code (*code review* / Pull Request), tests unitaires, documentation, maintenabilité.

Et la DoD se décline à **4 niveaux concentriques** : **Story** $\to$ **Fonctionnalité** *(une fonctionnalité n'est pas finie simplement parce que ses stories le sont : une story de finition/intégration peut être nécessaire)* $\to$ **Résultat du sprint** *(qualité globale du code et documentation ; si échec, on ajoute une story de remboursement de dette technique)* $\to$ **Mise en service** *(tests de charge, notes de version, support/marketing)*.

---

### 4.3.6 Les quatre événements d'un Sprint et le suivi (Burndown)

```text
[ DÉBUT SPRINT ]      ---> [ QUOTIDIEN : 15 MIN ] ---> [ FIN SPRINT ]      ---> [ FIN SPRINT ]
Planification (Planning)    Mêlée (Daily Scrum)         Revue (Review)           Rétrospective
(Objectif + Backlog sprint) (Debout, 3 questions)       (Démo + Feedback)        (Améliorer le processus)
```

1. **Planification de Sprint** : l'équipe sélectionne les stories du haut du backlog (sans saturer sa capacité à 100 %) et s'accorde sur l'objectif de sprint.
2. **Mêlée quotidienne (*Daily Scrum*)** : max 15 minutes, debout devant le tableau visuel. Ce n'est *pas* un reporting au chef, mais une **synchronisation collective** : qu'ai-je fait pour l'objectif ? que vais-je faire ? quels obstacles me bloquent ? (Le PO y assiste au minimum 2 fois/semaine).
3. **Revue de Sprint** : le dernier jour, le PO statue sur l'objectif atteint ou non, l'équipe fait la **démonstration** de l'incrément réel et recueille le feedback des parties prenantes pour ajuster le backlog.
4. **Rétrospective de Sprint** : l'équipe seule examine sa manière de travailler et définit des actions concrètes d'amélioration pour le sprint suivant (souvent négligée à tort, elle est le moteur de progression de l'équipe).

#### La courbe d'avancement (*Burndown Chart*)
Le **Burndown Chart** trace les jours-homme restants jour après jour jusqu'à zéro :
- Si la courbe **réelle** reste au-dessus de la ligne **idéale**, un retard apparaît dès les premiers jours : l'équipe s'adapte tout de suite avec le PO au lieu d'attendre le dernier jour.

---

### 4.3.7 Scrum à grande échelle : plusieurs équipes sur un même produit

Quand un produit mobilise plusieurs dizaines de développeurs, on évite de découper par couche technique (équipe IHM vs équipe BDD) au profit d'**équipes « fonctionnalités » (*Feature Teams*)** pluridisciplinaires capables de livrer une fonctionnalité de bout en bout :

- **Rôle de PO à l'échelle** : un seul PO peut piloter jusqu'à 3–4 équipes ; au-delà, un groupe de PO (un par domaine ou par équipe) est coordonné et arbitré par un **PO de PO / Product Manager (PM)** ;
- **Synchronisation des sprints** : toutes les équipes démarrent et clôturent leurs sprints le **même jour** avec la **même DoD** et un **Backlog de fourniture unique** ;
- **Mêlée des Mêlées (*Scrum of Scrums*)** : tenue tous les 2 à 3 jours avec un ambassadeur de chaque équipe pour lever les dépendances inter-équipes ;
- **Revue commune et Intégration Continue (CI)** : la démo finale porte sur un incrément unifié intégrant le travail de toutes les équipes (ce qui rend indispensable l'usage rigoureux de **Git** et de l'intégration continue, vus au chapitre 5 !).
