### 4.1.1 Qu'est-ce qu'un projet et quel est son cycle de vie ?

:::retenir Définition officielle
Un **projet** est une entreprise temporaire qui possède un **début** et une **fin**, menée pour atteindre un **objectif unique** et précis avec des **ressources limitées**.
:::

| Critère | Projet informatique | Activité courante (*Run*) |
|---|---|---|
| **Durée** | Limitée, avec une date de fin fixée | Continue, sans fin prévue |
| **But** | Produire un résultat unique (ex. le portail d'inscription) | Répéter un service quotidien (inscrire les apprenants chaque rentrée) |

#### Les 5 phases du cycle de vie d'un projet
| Phase | Question clé | Au Centre Avenir Formation |
|---|---|---|
| **1. Initialisation** | *Pourquoi ce projet ?* | Valider l'opportunité, fixer le périmètre et nommer un responsable |
| **2. Planification** | *Quoi, comment, quand, combien ?* | Découper (WBS), estimer, ordonnancer, évaluer les risques |
| **3. Réalisation** | *On construit le produit* | Concevoir, développer, documenter, tester |
| **4. Suivi et contrôle** | *Où en est-on par rapport au plan ?* | Mesurer les écarts en parallèle de la réalisation et corriger tôt |
| **5. Clôture** | *Qu'a-t-on livré et appris ?* | Recette finale, bilan, retour d'expérience (REX), passage de relais |

*(Piège classique : ne contrôler l'avancement qu'à la fin. Un retard découvert le dernier jour ne se rattrape plus).*

---

### 4.1.2 Le triangle Périmètre – Délai – Coût et les objectifs SMART

```text
               PÉRIMÈTRE (Ce qu'on livre)
                       /\
                      /  \
                     /    \
                    / QUALITÉ \
                   /   AU      \
                  /   CENTRE    \
                 /                \
   DÉLAI (Quand) ------------------ COÛT (Budget & Moyens)
```

Si le périmètre augmente (ajout du suivi des absences), il faut impérativement ajuster le **délai** (plus de temps), le **coût** (plus de développeurs/budget), ou retirer une autre fonctionnalité ; sinon, c'est la **qualité** qui s'effondre.

#### Formuler des objectifs SMART
Un objectif bien cadré est : **S**pécifique (*remplacer le cahier d'inscriptions par une application web*), **M**esurable (*inscription en moins de 3 secondes*), **A**tteignable (*réalisable avec 2 développeurs*), **R**éaliste (*utile au secrétariat et à la direction*) et **T**emporel (*livré avant la rentrée de septembre*).

---

### 4.1.3 Découpage (WBS) et Techniques d'estimation

Le **WBS** (*Work Breakdown Structure* ou Organigramme des Tâches) décompose le projet en lots puis en tâches élémentaires assignables :

```text
                          [ Système de Scolarité ]
                                     |
    +--------------------+-----------+-----------+--------------------+
    |                    |                       |                    |
[ Inscriptions ]    [ Paiements ]          [ Statistiques ]      [ Qualité & Sécurité ]
    |                    |                       |                    |
    +- Concevoir écran   +- Gérer quittances     +- Calcul effectif   +- Droits d'accès
    +- Coder contrôles   +- Calculer solde       +- Export rapport    +- Tests & perf
```

Une bonne tâche WBS possède un **responsable unique**, un **livrable vérifiable** et une taille maîtrisée (quelques jours).

#### Charge, Durée et Techniques d'estimation
- **La Charge** : quantité de travail mesurée en **jours-homme (j/h)**.
- **La Durée** : temps écoulé sur le calendrier. $6\text{ j/h}$ répartis sur $2$ personnes parallélisables donnent environ $3$ jours calendaires.

| Technique d'estimation | Principe | Limite |
|---|---|---|
| **Par analogie** | Comparer avec un projet similaire déjà réalisé | Suppose l'existence d'un historique fiable |
| **Par jugement d'experts** | Demander aux développeurs ou spécialistes métier | Dépend fortement de leur expérience |
| **Par découpage (*Bottom-up*)** | Estimer chaque tâche élémentaire du WBS et sommer | Nécessite un WBS détaillé et complet |
| **Estimation à 3 points (PERT)** | Calcul pondéré : $E = \frac{O + 4M + P}{6}$ (*Optimiste, Probable, Pessimiste*) | Demande trois bornes réalistes par tâche |

:::attention Toujours estimer en fourchette !
Ne donnez jamais un chiffre unique optimiste : exprimez toujours une **fourchette (minimum – maximum)** en jours-homme (ex. EF-01 : $4\text{ à }6\text{ j/h}$, EF-02 : $5\text{ à }8\text{ j/h}$, total $17\text{ à }26\text{ j/h}$).
:::

---

### 4.1.4 Ordonnancement : Gantt, Chemin critique et Ressources

Une **dépendance** impose un ordre (ex. *Tester* dépend de *Coder l'inscription* et *Coder les paiements*). Le **diagramme de Gantt** place les tâches sur un calendrier :

```text
Jours                 1   2   3   4   5   6   7   8   9
--------------------------------------------------------
A : Concevoir écrans  [===]
B : Coder inscription     [=======]                     (4 j, marge = 1 j)
C : Coder paiements       [===========]                 (5 j, CHEMIN CRITIQUE)
D : Tester l'ensemble                 [===]             (2 j, CHEMIN CRITIQUE)
```

:::retenir Chemin critique et marges (PERT / Gantt)
- **Date au plus tôt / au plus tard** : date minimale de démarrage vs date maximale sans retarder le projet.
- **Marge totale** : retard maximal tolérable sur une tâche sans décaler la fin du projet (ici, la tâche B de 4 jours en parallèle de C qui dure 5 jours dispose d'une **marge de 1 jour**).
- **Chemin critique** : la séquence de tâches liées **la plus longue** (marge nulle : $A \to C \to D = 2 + 5 + 2 = 9$ jours). Tout retard sur le chemin critique retarde le projet entier !
:::

#### Affectation des ressources : éviter la surcharge
On ne confie jamais deux tâches simultanées à la même personne : si le Développeur A devait coder l'inscription ET les paiements entre le jour 3 et le jour 6, il serait à 200 % de charge (*surcharge*). De plus, on ne planifie jamais une ressource à 100 % sur toute la durée : on conserve une réserve pour les imprévus et réunions.

---

### 4.1.5 Gestion des risques, Suivi par indicateurs et Clôture

Un **risque** se caractérise par sa **probabilité** et son **impact** ($\text{Criticité} = \text{Probabilité} \times \text{Impact}$). On le consigne dans un **registre des risques** revu à chaque point d'avancement, avec l'une des **4 stratégies de réponse** : **Éviter** (supprimer la cause), **Réduire** (atténuer probabilité ou impact), **Transférer** (assurance, sous-traitance), ou **Accepter** (prévoir une provision).

#### Les 4 indicateurs de suivi régulier
- **Avancement** : tâches terminées / total (ex. 3 cartes terminées sur 5) ;
- **Écart de délai** : jours d'avance ou de retard par rapport au planning ;
- **Écart de charge** : jours-homme réels consommés moins estimation initiale ;
- **Risques ouverts** : nombre de risques actifs restant à maîtriser.

#### Clôturer proprement le projet (ne jamais sauter cette phase !)
1. **Recette** : validation formelle du système par le client ;
2. **Bilan** : comparaison prévu vs réel (périmètre, délais, coûts) ;
3. **Retour d'expérience (REX)** : réunion capitalisant ce qui a marché, ce qui a posé problème et comment affiner les futures estimations ;
4. **Passage de relais** : formation des utilisateurs, documentation et bascule vers la maintenance (*Run*).
