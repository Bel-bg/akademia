### 2.2.1 Qu'est-ce qu'un processus métier ?

:::retenir Définition officielle
Un **processus métier** est un enchaînement structuré d'**activités** logiques, exécutées par des **acteurs** identifiés, qui transforme des **entrées** (matières, documents, demandes) en **sorties** ayant une valeur mesurable pour un client ou un bénéficiaire.
:::

```text
[ ENTRÉE ] -------------------> [ ACTIVITÉS ] -------------------> [ SORTIE ]
Dossier du candidat           Vérifier, Encaisser, Affecter        Apprenant inscrit en classe
(Client demandeur)             (Secrétaire, Comptable)              (Valeur ajoutée livrée)
```

#### Processus, Procédure ou Organigramme : ne pas confondre !
| Notion | Question à laquelle elle répond | Exemple au Centre Avenir Formation |
|---|---|---|
| **Organigramme** | *Qui est rattaché à qui ?* | La secrétaire dépend hiérarchiquement de la direction. |
| **Processus** | *Comment le travail s'enchaîne-t-il de bout en bout (souvent entre plusieurs services) ?* | De la candidature à l'affectation effective en classe. |
| **Procédure** | *Comment réaliser précisément une activité ponctuelle (souvent dans un seul service) ?* | Mode opératoire pour vérifier les pièces d'une fiche d'inscription. |

---

### 2.2.2 Les trois familles de processus (Cartographie globale)

La **cartographie** offre une vue d'ensemble de tous les processus de l'organisation sur une seule page, classés en trois familles :

```text
+------------------------------------------------------------------------+
| 1. PROCESSUS DE MANAGEMENT (Pilotage) : Fixer la stratégie, contrôler  |
|    (ex. Définir les filières, piloter les budgets, évaluer la qualité) |
+------------------------------------------------------------------------+
                                    |
+------------------------------------------------------------------------+
| 2. PROCESSUS DE RÉALISATION (Métier) : Cœur de métier (valeur client)  |
|    [ Accueillir ] ---> [ Inscrire ] ---> [ Enseigner ] ---> [ Évaluer ]|
+------------------------------------------------------------------------+
                                    ^
+------------------------------------------------------------------------+
| 3. PROCESSUS DE SUPPORT (Soutien) : Fournir moyens et ressources       |
|    (ex. Gérer les paiements, les RH, le matériel, l'informatique)      |
+------------------------------------------------------------------------+
```

Si les processus de réalisation s'arrêtent, le centre perd immédiatement son activité. Si les processus support s'arrêtent, la réalisation finit par se bloquer à court terme.

---

### 2.2.3 La fiche processus

Avant de tracer un diagramme, l'analyste remplit une **fiche processus** qui cadre les bonnes questions et définit des **indicateurs** (mesures objectives de performance) :

| Rubrique | Contenu pour le processus « Inscrire un apprenant » |
|---|---|
| **Finalité** | Enregistrer un candidat et l'affecter formellement à une classe. |
| **Déclencheur** | Un candidat se présente au secrétariat avec son dossier. |
| **Entrées** | Fiche d'inscription, pièces justificatives, premier versement. |
| **Sorties** | Dossier validé dans le système, quittance/reçu de paiement, liste de classe à jour. |
| **Acteurs** | Candidat, secrétaire, comptable, formateur. |
| **Pilote** | La secrétaire académique (celle qui répond du bon fonctionnement global du processus). |
| **Indicateurs (KPI)** | Délai moyen d'inscription (jours), taux d'erreurs de saisie sur les noms (%). |

---

### 2.2.4 La notation standard BPMN 2.0

**BPMN 2.0** (*Business Process Model and Notation*) est la norme internationale (ISO/IEC 19510) maintenue par l'**OMG** (*Object Management Group*, qui publie aussi UML) pour modéliser les processus métier de façon universellement lisible.

*(Note : BPMN décrit le travail du point de vue du **métier** ; UML, vu au chapitre 3, décrit le **système informatique** qui le soutient).*

```text
[ Événement début ] ---> [ Activité ] ---> < Passerelle > ---> [ Événement fin ]
     (Cercle fin)         (Rectangle)        (Losange)           (Cercle épais)
```

#### Les éléments fondamentaux
1. **Événements (cercles)** :
   - *Cercle simple fin* : Événement de début (déclencheur unique sauf exception justifiée) ;
   - *Double cercle* : Événement intermédiaire (attente d'un message, délai *timer*, erreur) ;
   - *Cercle gras épais* : Événement de fin (aboutissement du processus).
2. **Activités / Tâches (rectangles à coins arrondis)** :
   - Doivent impérativement être nommées par un **verbe à l'infinitif + complément** (ex. *« Vérifier le dossier »*, *« Encaisser le paiement »*). On distingue les tâches manuelles, utilisateur (écran), service (API/automatique) et les sous-processus.
3. **Flux de séquence (flèche pleine continue)** :
   - Indique l'ordre chronologique d'enchaînement des tâches **à l'intérieur d'un même pool**.
4. **Passerelles (losanges)** :
   - **Passerelle exclusive `(X)`** : un **seul** chemin est emprunté selon une condition (ex. *complet* ou *incomplet*). Chaque branche sortante doit être nommée.
   - **Passerelle parallèle `(+)`** : **toutes** les branches sont exécutées simultanément. Une seconde passerelle `(+)` referme et synchronise le flux (on n'avance qu'une fois toutes les branches terminées).
   - **Passerelle inclusive `(O)`** : une ou plusieurs branches peuvent être activées selon les conditions vérifiées.

---

### 2.2.5 Pools, Couloirs (Lanes), Flux de messages et Erreurs fréquentes

- **Pool (bassin)** : Représente un participant ou une organisation entière autonome (ex. le *Candidat*, le *Centre Avenir Formation*).
- **Couloir (*Lane*)** : Représente un acteur, rôle ou service interne **à l'intérieur** d'un pool (ex. *Secrétaire*, *Comptable*, *Formateur*).
- **Flux de messages (flèche en pointillés avec cercle vide au départ)** : Représente exclusivement la communication **entre deux pools distincts**.

:::attention Règles d'or et erreurs fréquentes en BPMN
| Erreur fréquente à l'examen | Bonne pratique BPMN 2.0 |
|---|---|
| Nommer une tâche par un nom (*« Inscription »*) | Utiliser un **verbe à l'infinitif** (*« Inscrire un apprenant »*) |
| Tracer une flèche pleine entre deux pools différents | Utiliser obligatoirement un **flux de messages en pointillés** |
| Laisser des sorties de passerelle `X` sans étiquette | **Nommer chaque sortie** avec sa condition (*complet*, *incomplet*) |
| Multiplier les événements de début sans raison | Un seul événement de début, sauf déclencheurs indépendants justifiés |
| Dessiner un schéma illisible sur une seule page | Découper en sous-processus logiques (outil pratique : **diagrams.net** bibliothèque BPMN) |
:::
