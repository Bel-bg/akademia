### 3.3.1 Pourquoi modéliser avec UML ?

Un cahier des charges de 50 pages de texte brut contient inévitablement des contradictions, des oublis ou des ambiguïtés. Un **modèle** est une représentation visuelle simplifiée du système qui ne garde que ce qui est utile pour le comprendre :

```text
[ BESOINS ]           [ EXIGENCES ]         [ MODÈLES UML ]        [ CONCEPTION & CODE ]
Ce que veulent        Ce que le système     Vue graphique           Comment programmer
les utilisateurs      doit accomplir        structurée              la solution
```

**UML 2.0** (*Unified Modeling Language*) est le langage graphique standard maintenu par l'OMG :
- Il permet de voir le système **d'un coup d'œil** et de détecter les oublis (ex. : qui déclenche tel traitement ?) ;
- Il fait parler le **même langage** au métier et aux développeurs.

---

### 3.3.2 Quel diagramme UML pour quelle question ?

UML propose 14 diagrammes (structurels et comportementaux). Cinq diagrammes essentiels répondent à la majorité des besoins de l'analyste :

| Question posée par l'analyste | Diagramme UML | Type | Exemple au Centre Avenir Formation |
|---|---|---|---|
| **Qui utilise le système et pour quel service ?** | **Cas d'utilisation** (*Use Case*) | Comportemental | La secrétaire inscrit un apprenant ; le comptable consulte les paiements. |
| **Quelles données et entités manipule-t-on ?** | **Diagramme de classes** | Structurel | Classes `Apprenant`, `Filiere`, `Inscription`, `Paiement`, attributs et multiplicités. |
| **Dans quel ordre chronologique les objets dialoguent-ils ?** | **Diagramme de séquence** | Comportemental | Échanges entre `Secretaire`, `IHM_Web`, `ServiceInscription` et `BDD`. |
| **Comment les étapes logiques s'enchaînent-elles ?** | **Diagramme d'activités** | Comportemental | Algorithme du contrôle de doublon et de validation financière. |
| **Quels états successifs traverse une entité ?** | **États-transitions** | Comportemental | Dossier : *Brouillon* $\to$ *En attente paiement* $\to$ *Validé* $\to$ *Archivé*. |

*(Rappel : le BPMN du chapitre 2 décrit l'organisation métier globale ; le diagramme d'activités UML décrit le comportement interne du système informatique).*

---

### 3.3.3 Cas d'utilisation, Classes et Séquence : aller plus loin

#### 1. Relations clés du diagramme de cas d'utilisation
- **Association** (`Secretaire --> UC1`) : l'acteur déclenche ou participe au service.
- **`<<include>>`** (inclusion obligatoire) : un cas d'utilisation en inclut systématiquement un autre (ex. `Enregistrer paiement ..> <<include>> Authentifier`).
- **`<<extend>>`** (extension optionnelle) : un comportement conditionnel s'ajoute dans certains cas (ex. `Envoyer alerte retard ..> <<extend>> Enregistrer retour`).
- **Généralisation** : un acteur hérite des cas d'un autre (ex. `Directeur --|> Comptable` s'il a tous les droits du comptable en plus des siens).

#### 2. Les outils de modélisation et le versionnage (*Docs-as-Code*)
| Outil | Principe | Usage recommandé |
|---|---|---|
| **PlantUML / Mermaid** | Du **texte** devient automatiquement un diagramme | Idéal pour **versionner les modèles avec Git** et suivre chaque modification ! |
| **StarUML** | Logiciel de bureau, dessin à la souris | Modèles UML complets générant parfois du squelette de code |
| **diagrams.net** | Dessin libre, gratuit, en ligne ou bureau | Schémas rapides, cartographies et BPMN 2.0 |

```plantuml
@startuml
actor Secretaire
actor Comptable
actor Directeur
package "Gestion Scolarite" {
  usecase "Enregistrer inscription [EF-01]" as UC1
  usecase "Consulter paiements [EF-02]" as UC2
  usecase "Statistiques filieres [EF-03]" as UC3
  usecase "Verifier doublon" as UC4
}
Secretaire --> UC1
UC1 ..> UC4 : <<include>>
Comptable --> UC2
Directeur --> UC3
@enduml
```

---

### 3.3.4 La traçabilité bidirectionnelle des exigences

La **traçabilité** est la capacité de suivre une exigence **dans les deux sens** :
- **Traçabilité amont** : remonter de l'exigence au besoin exprimé et à la partie prenante source ;
- **Traçabilité aval** : descendre de l'exigence vers le cas d'utilisation UML, les composants logiciels et le scénario de test.

| N° Exigence | Type & Priorité | Cas d'utilisation UML | Scénario de test de recette |
|---|---|---|---|
| **EF-01** | Fonctionnelle (*Must*) | Enregistrer inscription | Saisir deux fois le même apprenant : le second essai est refusé. |
| **EF-02** | Fonctionnelle (*Must*) | Consulter paiements | Apprenant ayant payé 2 mensualités sur 3 : reste à payer exact = 1 mensualité. |
| **EF-03** | Fonctionnelle (*Should*) | Statistiques filières | 5 inscrits validés en informatique : le compteur affiche `5`. |
| **ENF-01** | Performance (*Should*) | *(Transverse / tous cas)* | Chronométrer 10 saisies : toutes s'enregistrent en moins de 3 s. |

:::retenir Les 3 apports d'une matrice de traçabilité
1. **Couverture des tests** : s'assurer qu'aucune exigence n'est oubliée sans test associé ;
2. **Détection des dérives** : repérer un cas d'utilisation « orphelin » (*gold plating*) qui ne correspond à aucune exigence validée ;
3. **Analyse d'impact** : évaluer immédiatement quels modèles, fichiers de code et tests devront être modifiés si une exigence évolue.
:::

---

### 3.3.5 Valider les exigences et maîtriser les changements

**Valider les exigences** consiste à vérifier qu'on a bien compris le besoin **avant** de programmer (à ne pas confondre avec *vérifier/tester* le logiciel fini) :

| Technique de validation | Principe | Exemple au Centre Avenir Formation |
|---|---|---|
| **Revue de spécifications** | Relecture croisée du cahier des charges avec le métier | Le directeur et la secrétaire relisent et signent la liste EF/ENF. |
| **Maquette (*Wireframe / Prototype*)** | Dessiner un écran cliquable ou papier avant de coder | Maquette de l'écran de saisie d'inscription. |
| **Scénario pas à pas** | Dérouler un cas d'usage concret de bout en bout | Simuler une inscription de la fiche jusqu'au reçu. |
| **Critère d'acceptation** | Définir à l'avance le seuil objectif de réussite | Inscription enregistrée en moins de 3 secondes, 0 doublon. |

:::attention Jamais de validation uniquement technique !
Faire valider les exigences uniquement par les développeurs est une erreur grave : seuls les utilisateurs métier et le décideur peuvent confirmer que le besoin réel est fidèlement traduit.
:::

#### Procédure formelle de gestion du changement (Change Control)
Les besoins évoluent inévitablement. On ne les subit pas, on les maîtrise en 4 étapes écrites :
```text
1. Demande écrite     ---> 2. Analyse d'impact     ---> 3. Décision formelle    ---> 4. Mise à jour
(Nom, date, motif)         (Coût, délai, modèles,       (Acceptée, reportée        (Exigences, UML,
                            matrice de traçabilité)      ou refusée par écrit)      code & tests)
```
Si le directeur demande en cours de projet d'ajouter la gestion des absences, on trace l'impact (nouvelles EF, nouveaux cas UML, nouveaux tests, décalage de livraison) avant de l'acter par écrit.
