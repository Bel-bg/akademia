### 2.1.1 Qu'est-ce qu'une organisation ?

Une **organisation** est un groupement de personnes unies par des règles, travaillant ensemble à l'aide de moyens coordonnés pour atteindre des **objectifs communs**. Avant de dessiner le moindre schéma technique, l'analyste dresse le portrait de l'organisation selon quatre dimensions fondamentales :

| Dimension | Question clé | Application au Centre Avenir Formation |
|---|---|---|
| **Mission** | Pourquoi l'organisation existe-t-elle ? | Former et qualifier des apprenants à un métier d'avenir. |
| **Structure** | Qui est rattaché à qui ? Quels sont les départements ? | Direction générale, secrétariat académique, service comptable, corps professoral. |
| **Ressources** | Avec quels moyens concrets opère-t-elle ? | Bâtiments, salles de cours, ordinateurs, budget de fonctionnement, équipe enseignante. |
| **Environnement** | Qui interagit avec l'organisation depuis l'extérieur ? | Candidats, parents d'élèves, entreprises partenaires, État/ministère de tutelle, concurrents. |

---

### 2.1.2 L'organigramme, les types de structures et ses limites

L'**organigramme** est la représentation schématique de la structure formelle (liens hiérarchiques et découpage en services) :

```text
                  +--------------------+
                  |     DIRECTION      |
                  +--------------------+
                            |
         +------------------+------------------+
         |                                     |
+------------------+                  +------------------+
|   SECRÉTARIAT    |                  |   COMPTABILITÉ   |
+------------------+                  +------------------+
         |                                     |
+--------------------------------------------------------+
|                      FORMATEURS                        |
+--------------------------------------------------------+
```

On rencontre classiquement trois grandes formes de structures organisationnelles :
- **Structure fonctionnelle** : regroupement par spécialité métier (Finance, Scolarité, RH, Informatique). Simple, mais risque de cloisonnement en « silos ».
- **Structure divisionnelle** : regroupement par produit, filière ou zone géographique (Campus A, Campus B). Réactive localement, mais coûteuse en fonctions support.
- **Structure matricielle** : croise une autorité fonctionnelle et une direction de projet (fréquente dans les ESN et projets informatiques). Efficace, mais nécessite une gouvernance claire pour éviter les conflits d'autorité.

:::attention Ce que l'organigramme ne montre pas
- L'organigramme montre **qui dépend hiérarchiquement de qui** et la découpe des services.
- **Il ne montre JAMAIS comment le travail circule au quotidien** d'un service à l'autre.
Deux entreprises peuvent avoir exactement le même organigramme hiérarchique et fonctionner de manière totalement opposée. Pour comprendre le travail réel, l'analyste doit impérativement cartographier les **processus métier**.
:::

---

### 2.1.3 Acteurs, responsabilités et Matrice RACI

Un **acteur** est une personne ou un service qui intervient dans le fonctionnement de l'organisation. Une **responsabilité** définit ce dont il doit répondre. Une tâche sans porteur finit par ne jamais être faite (ex. : qui relance les impayés ?) ; une tâche portée par deux responsables sans clarification finit en conflit.

La **matrice RACI** est l'outil standard de gouvernance qui clarifie, pour chaque tâche, le rôle exact de chaque acteur :

:::retenir La signification des 4 lettres RACI
- **R - Responsible** (*Réalisateur*) : La ou les personnes qui **exécutent concrètement** le travail pour accomplir la tâche.
- **A - Accountable** (*Autorité / Responsable final*) : La personne unique qui **répond du résultat final** devant la direction. Elle valide, arbitre et rend des comptes.
- **C - Consulted** (*Consulté*) : L'expert ou la partie prenante dont on recueille l'avis (communication bidirectionnelle) avant ou pendant la réalisation.
- **I - Informed** (*Informé*) : La personne tenue au courant de l'avancement ou du résultat (communication unidirectionnelle), sans pouvoir de décision sur la tâche.
:::

#### Les deux règles d'or de la matrice RACI
1. **Un seul « A » par ligne (par tâche)** : Si une tâche a plusieurs $A$, la responsabilité est diluée et les conflits d'autorité surviennent. Si elle n'a aucun $A$, personne ne répond du résultat.
2. **Au moins un « R » par ligne** : Une tâche sans $R$ est une tâche orpheline que personne n'exécute.

---

### 2.1.4 Application et contrôle des combinaisons RACI

| Tâche opérationnelle | Direction | Secrétaire | Comptable | Formateurs |
|---|:---:|:---:|:---:|:---:|
| **Inscrire un apprenant** | I | **R / A** | C | I |
| **Encaisser une mensualité** | I | C | **R / A** | - |
| **Saisir les notes** | A | - | - | **R** |
| **Éditer les bulletins de notes** | A | **R** | I | C |

#### Grille d'audit : combinaisons recommandées vs interdites
Lors d'un audit ou d'un examen, vérifiez chaque cellule et chaque ligne selon cette grille :

| Cas observé | Valide ? | Justification |
|---|:---:|---|
| **Une même personne en `R / A`** | ✅ Oui | Très courant dans les petites équipes : elle réalise la tâche et répond directement du résultat (ex. comptable pour l'encaissement). |
| **Plusieurs `R`, `C` ou `I` sur une ligne** | ✅ Oui | Le travail d'exécution (`R`), les consultations (`C`) et l'information (`I`) peuvent tout à fait se partager entre plusieurs acteurs. |
| **Aucun `A` ou plusieurs `A` sur une ligne** | ❌ Non | Tâche sans responsable final ou responsabilité diluée source de conflits. |
| **Aucun `R` sur une ligne** | ❌ Non | Personne ne réalise concrètement l'activité (tâche morte). |
| **`C` et `I` ensemble dans une cellule** | ❌ Non | Redondant : un acteur consulté (`C`) échange déjà avec l'équipe et est donc automatiquement informé. |
| **`R` ou `A` cumulé avec `C` ou `I`** | ❌ Non | Absurde : celui qui fait (`R`) ou qui valide (`A`) est déjà impliqué et informé. |
| **Cellule « R / A / C / I »** | ❌ Non | Ne veut plus rien dire : on ne sait plus qui exécute ni qui valide. Un seul rôle par cellule, sauf `R / A`. |
