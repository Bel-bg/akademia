### 3.1.1 Identifier les parties prenantes et leurs attentes

:::retenir Définition
Une **partie prenante** (*stakeholder*) est toute personne, groupe ou institution qui peut influencer le projet informatique ou qui est directement touché par ses résultats.
:::

On distingue quatre catégories majeures :
1. **Les utilisateurs métier** : manipulent le système au quotidien (secrétaire, comptable, formateurs).
2. **Les décideurs** : financent, valident les jalons et arbitrent les priorités (directeur général).
3. **Les personnes touchées** : subissent les effets du système sans toujours l'utiliser directement (apprenants, parents d'élèves).
4. **Les acteurs externes** : imposent des règles légales ou fournissent des services (autorité de tutelle, hébergeur cloud, éditeur).

:::attention Oublier un acteur externe ou terrain coûte cher
On pense spontanément aux utilisateurs devant leur clavier, et on oublie souvent l'autorité de tutelle ou les bénéficiaires indirects. Pourtant, une exigence réglementaire imposée par l'État est tout aussi impérative qu'un besoin exprimé par la secrétaire.
:::

#### Grille des attentes et risques d'oubli (Centre Avenir Formation)
| Acteur | Attente principale | Risque s'il est oublié lors du recueil |
|---|---|---|
| **Secrétaire** | Saisir sans recopier trois fois | Contourne le nouvel outil avec ses fiches |
| **Comptable** | Voir immédiatement qui a payé sans chercher | Conserve son cahier de caisse parallèle |
| **Formateur** | Liste fiable et saisie des notes simple | Conserve ses propres fichiers Excel |
| **Directeur** | Indicateurs fiables et temps réel pour décider | Juge le projet inutile et coupe le budget |
| **Apprenant** | Suivre l'état de son dossier et ses notes | Reste dans l'incertitude et encombre le secrétariat |

---

### 3.1.2 Cartographie des parties prenantes (Influence $\times$ Intérêt)

Toutes les parties prenantes n'appellent pas le même investissement en temps de communication. On les classe selon deux critères — leur **influence** (pouvoir d'agir sur le projet) et leur **intérêt** (degré d'implication) :

```text
INFLUENCE
  Forte  ^  [ Tenir satisfait ]          [ Collaborer étroitement ]
         |  Autorité de tutelle           Directeur du centre
         |
  Faible |  [ Surveiller ]               [ Tenir informé / Écouter ]
         |  Prestataire occasionnel       Secrétaire, Comptable, Formateurs, Apprenants
         +------------------------------------------------------------------------->
           Faible                                                           Fort  INTÉRÊT
```

- **Collaborer étroitement** : Décideurs clés. Réunions régulières de validation et d'arbitrage.
- **Tenir satisfait** : Acteurs influents peu impliqués au quotidien (ex. tutelle, direction financière). Validation aux jalons réglementaires.
- **Tenir informé / Écouter** : *Attention !* « Tenir informé » ne signifie jamais « ne pas écouter ». Les utilisateurs métier sont la **source première des besoins réels**.
- **Surveiller** : Acteurs périphériques (veille légère).

---

### 3.1.3 Les 5 techniques de collecte des besoins

Aucune technique ne suffit seule. L'analyste les combine (au Centre Avenir Formation : d'abord l'observation et les documents, puis les entretiens pour comprendre le *pourquoi* de ce qui a été observé) :

| Technique | Objectif principal | Forces | Limites |
|---|---|---|---|
| **Entretien individuel** | Approfondir le travail et les difficultés d'un acteur clé | Échange riche, nuance, confiance | Chronophage ; reflète une perception subjective |
| **Observation sur site** | Voir le travail réel sans filtre (*shadowing*) | Révèle les **contournements inconscients** | Effet d'observation (les gens modifient leurs gestes) |
| **Étude documentaire** | Inspecter fiches, cahiers, classeurs Excel existants | Montre les données réellement manipulées | Documents parfois périmés ou mal remplis |
| **Questionnaire** | Sonder un grand nombre d'acteurs (ex. 500 étudiants) | Données quantitatives rapides | Réponses superficielles, impossible de relancer |
| **Atelier (*Workshop*)** | Confronter des services ayant des visions opposées | Construit un consensus rapide | Lourd à animer ; risque de domination par un acteur |

---

### 3.1.4 Conduire un entretien et décoder l'observation

Un entretien professionnel se déroule en **3 temps** : **Avant** (préparer un guide de questions ouvertes), **Pendant** (écouter activement sans suggérer la solution, reformuler), **Après** (rédiger et faire **valider par écrit** le compte rendu par l'interlocuteur).

| Question fermée / orientée (À ÉVITER) | Question ouverte constructive (À PRÉFÉRER) |
|---|---|
| *« Vous voulez un logiciel, n'est-ce pas ? »* (suggère la solution) | *« Décrivez-moi comment se déroule une journée d'inscription. »* |
| *« Excel vous pose problème ? »* (fermée oui/non) | *« Qu'est-ce qui vous prend le plus de temps dans votre journée ? »* |
| *« Un tableau de bord serait utile ? »* (oriente la réponse) | *« Quelles décisions avez-vous du mal à prendre faute de chiffres ? »* |

#### Ce que l'observation et les documents révèlent
Les utilisateurs omettent souvent de mentionner les contournements devenus habituels :
- *La secrétaire garde un carnet à côté de son PC* $\to$ besoin non couvert (ex. : suivre les relances d'impayés) ;
- *Des colonnes jamais remplies dans Excel* $\to$ données inutiles collectées sans finalité ;
- *Une rubrique toujours barrée sur la fiche papier* $\to$ information demandée au mauvais moment du processus ;
- *Le formateur recopie les noms depuis WhatsApp* $\to$ la liste n'arrive pas dans un format exploitable.

---

### 3.1.5 Distinguer Besoin, Solution et Souhait

Devant des phrases brutes comme *« Il faut un logiciel pour tout gérer »* ou *« Faisons comme l'autre centre sur Excel »*, l'analyste sépare rigoureusement trois notions :

| Notion | Définition | Exemple |
|---|---|---|
| **Besoin** | Ce qu'on doit pouvoir accomplir ou obtenir, **sans imposer de technique** | Connaître en temps réel l'état des paiements d'un apprenant |
| **Solution** | Un moyen technique particulier d'y répondre | Un fichier Excel partagé ou un export PDF |
| **Souhait** | Un confort esthétique ou accessoire non vital au métier | Que l'interface soit de couleur bleue |

:::retenir La méthode des « Pour quoi faire ? » (5 Pourquoi)
Lorsqu'un utilisateur exige une solution (*« Je veux un fichier Excel »*), demandez systématiquement : **« Pour quoi faire ? Quel problème cela résout-il ? »**. En remontant de 2 à 3 niveaux, on retrouve le véritable besoin métier, ce qui laisse l'équipe libre de concevoir la meilleure solution technique.
:::
