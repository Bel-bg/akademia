### 1.3.1 Rôle du SI dans l'organisation : Support vs Avantage concurrentiel

Le Système d'Information peut jouer deux rôles distincts selon le niveau de maturité de l'organisation :

1. **Rôle de Support** :
   Garantir l'exécution fluide, fiable et sans erreur des activités de base au quotidien (inscrire, noter, encaisser, éditer une facture).
2. **Rôle d'Avantage Concurrentiel** :
   Permettre à l'organisation de faire **mieux ou autrement que ses concurrents**, incitant les clients à la choisir préférentiellement (ex. : bulletins consultables en ligne 10 minutes après le conseil de classe, paiement automatisé par mobile money avec quittance instantanée, suivi personnalisé).

:::attention Règle de priorité vitale
On commence **toujours** par consolider le rôle de **support**. Une organisation qui n'arrive pas à fiabiliser ses inscriptions ou à suivre sa caisse ne peut prétendre tirer un quelconque avantage concurrentiel de son SI.
:::

---

### 1.3.2 Les trois niveaux de décision dans l'organisation

L'information n'a ni la même forme ni le même niveau de détail selon l'échelon hiérarchique auquel elle s'adresse :

| Niveau | Décision prise | Horizon temporel | Nature de l'information fournie |
|---|---|---|---|
| **Opérationnel** | Valider un dossier d'inscription, encaisser une traite | Jour, semaine | Détaillée, brute, unitaire, ultra-précise |
| **Tactique** | Relancer les impayés du mois, équilibrer les charges de cours | Mois, semestre | Synthétique, agrégée (tableaux de bord) |
| **Stratégique** | Ouvrir une filière, créer un campus régional | 3 à 5 ans | Chiffres globaux, tendances, prospectives |

Un **tableau de bord** est un écran ou document synthétique regroupant un nombre restreint d'indicateurs clés de performance (*KPI*) permettant à un responsable de suivre l'activité d'un coup d'œil sans se noyer dans le détail opérationnel.

---

### 1.3.3 L'alignement stratégique (modèle SAM)

:::retenir Définition
L'**alignement stratégique** (formalisé par **Henderson et Venkatraman**) consiste à assurer une cohérence bidirectionnelle entre :
1. La **stratégie de l'organisation** et ses **processus métier** ;
2. Le **Système d'Information** et ses **infrastructures techniques**.
Le SI doit servir directement les objectifs de l'organisation, et la stratégie doit intégrer les opportunités offertes par les technologies.
:::

```text
+-----------------------+
|  STRATÉGIE GLOBALE    | (ex. Réduire à zéro les retards de bulletins)
+-----------------------+
           | décline
           v
+-----------------------+
|     MÉTIER            | (Processus de scolarité et règles de validation)
+-----------------------+
           | s'appuie sur
           v
+-----------------------+
|   SYSTÈME D'INFO      | (Base de données unique et outil de saisie centralisé)
+-----------------------+
```

#### Grille diagnostique : SI aligné vs SI désaligné
Quand le SI ne soutient pas la stratégie (souvent faute de dialogue entre direction et terrain), des symptômes récurrents apparaissent :

| Critère | SI aligné | SI désaligné (Symptômes) |
|---|---|---|
| **Objectifs** | Connus et partagés par l'équipe informatique | Ignorés par l'informatique |
| **Données** | Une version unique, fiable et centralisée | Plusieurs versions contradictoires (doublons de noms) |
| **Utilisateurs** | Utilisent l'outil officiel au quotidien | **Contournent** l'outil (fichiers Excel ou carnets parallèles) |
| **Décisions** | Appuyées sur des chiffres et KPI fiables | Prises « au jugé », direction aveugle sur les impayés |
| **Perception & Évolution** | Le SI est un levier agile qui suit le métier | Le SI est perçu comme un **coût subi** et figé |

---

### 1.3.4 Numérisation, Digitalisation et Transformation numérique

Ces trois notions représentent trois degrés croissants de maturité :

| Notion | Définition | Application au Centre Avenir Formation |
|---|---|---|
| **Numérisation** | Conversion de l'information d'un support physique (papier) vers un format numérique. | Scanner les fiches cartonnées d'inscription en PDF. |
| **Digitalisation** | Réalisation d'une **activité ou procédure métier** à l'aide d'un outil informatique. | Saisie de l'inscription via un formulaire en ligne par le candidat. |
| **Transformation numérique** | L'organisation **repense en profondeur** son modèle d'activité, sa culture et son offre. | Proposer des formations hybrides à distance, avec suivi d'apprentissage personnalisé et paiement mobile intégré. |

:::retenir Les 4 leviers de la transformation
Pour réussir sa transformation, l'organisation doit actionner simultanément quatre leviers :
1. **Processus** : simplifier et automatiser les circuits d'activité ;
2. **Données** : centraliser les données dans un référentiel unique et fiable ;
3. **Relation client** : communiquer et servir autrement (portail en ligne) ;
4. **Culture** : former les collaborateurs et faire évoluer les habitudes de travail (levier le plus souvent oublié !).
:::

---

### 1.3.5 Les obstacles à la transformation et la démarche en 3 étapes

#### Les 4 obstacles majeurs et leurs parades
| Obstacle | Pourquoi c'est un frein | Réponse concrète de l'analyste |
|---|---|---|
| **Résistance au changement** | Peur de perdre ses repères, son pouvoir ou son poste | Associer les équipes dès la conception et nommer des référents |
| **Déficit de compétences** | Le personnel ne maîtrise pas les nouveaux outils | Former sur cas réels **avant** la bascule |
| **Coûts** | Matériel, licences, développements, accompagnement | Avancer par étapes avec ROI mesurable à chaque palier |
| **Sécurité** | Plus de données numériques = risques accrus de fuite ou de perte | Sauvegardes automatisées, gestion des habilitations (RBAC), chiffrement |

#### La démarche ordonnée en 3 étapes
```text
+------------------------------------+
| ÉTAPE 1 : Numériser et Centraliser |  (Fiches et notes dans une base de données unique)
+------------------------------------+
                  |
                  v
+------------------------------------+
| ÉTAPE 2 : Digitaliser les processus|  (Inscriptions en ligne, bulletins automatisés)
+------------------------------------+
                  |
                  v
+------------------------------------+
| ÉTAPE 3 : Transformer l'offre      |  (Portail apprenant, cours à distance, e-learning)
+------------------------------------+
```

:::examen Justification de l'ordre à l'examen
Pourquoi cet ordre précis ?
**Sans données centralisées et fiabilisées (étape 1), on ne peut techniquement ni automatiser l'édition des bulletins (étape 2), ni ouvrir un portail d'accès en ligne aux apprenants (étape 3).** À chaque étape, on mesure les gains obtenus (baisse des doubles saisies, délai de publication, taux d'impayés suivis).
:::
