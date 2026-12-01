### 1.1.1 La pyramide Donnée, Information, Connaissance et Décision

Un système d'information manipule de l'information, mais le langage courant confond fréquemment trois notions fondamentales qui s'emboîtent hiérarchiquement (souvent appelée pyramide **DIKW** : *Data, Information, Knowledge, Wisdom*) :

```text
      [ DÉCISION / ACTION ] --> Arbitrage concret pour piloter l'organisation
               ^
       [ CONNAISSANCE ]     --> Information comprise et reliée, qui permet d'AGIR
               ^
       [ INFORMATION ]      --> Donnée contextualisée, qui prend un SENS
               ^
         [ DONNÉE ]         --> Fait brut, élémentaire, sans contexte
```

| Niveau | Définition | Exemple au Centre Avenir Formation |
|---|---|---|
| **Donnée** | Fait brut, élémentaire, mesurable mais dépourvu de contexte. Seule, elle est inexploitable. | `14,5` ou `2026-10-12` ou `INF-04` |
| **Information** | Donnée placée dans un contexte précis (qui, quoi, quand, où), qui prend une signification. | « Marie Kouassi (INF-04) a obtenu `14,5/20` à l'examen d'algèbre du 12 octobre. » |
| **Connaissance** | Information comprise, analysée, comparée à d'autres et enrichie d'expérience, permettant d'**agir et de décider**. | « Historiquement, les apprenants ayant moins de 8 en algèbre échouent en analyse à 80 % : on décide de programmer un soutien dès la 3ᵉ semaine. » |

:::retenir Le rôle fondamental du SI
Le rôle premier d'un Système d'Information est de **transformer des données brutes en informations utiles**, puis de faciliter la production de **connaissances exploitables** pour éclairer la prise de décision à tous les niveaux de l'organisation.
:::

---

### 1.1.2 L'approche systémique : qu'est-ce qu'un système ?

Un **système** est un ensemble d'éléments **en interaction dynamique**, organisés pour atteindre un **but précis** (finalité), au sein d'un **environnement** déterminé avec lequel il échange des flux à travers une **frontière**.

```text
       +----------------------------------------------------+
       |                   ENVIRONNEMENT                    |
       |  (Clients, État, Concurrents, Lois, Partenaires)   |
       |                                                    |
       |   +---------+      +-------------+      +------+   |
-----> |   | Entrées | ---> | Traitement  | ---> |Sortie|   | ----->
       |   +---------+      +-------------+      +------+   |
       |        ^                                   |       |
       |        +------- Rétroaction (Feedback) <---+       |
       +----------------------------------------------------+
```

#### Caractéristiques clés d'un système ouvert
1. **Les entrées (*Inputs*)** : ressources captées depuis l'environnement (candidats, formateurs, budget, directives réglementaires).
2. **Le traitement (*Process*)** : la transformation opérée en interne par les règles, les acteurs et les outils (cours, évaluations, encaissements).
3. **Les sorties (*Outputs*)** : résultats restitués à l'environnement (diplômés, bulletins, quittances, bilans financiers).
4. **La rétroaction (*Feedback*)** : le retour d'information sur les sorties qui permet au système de se **réguler** :
   - *Rétroaction négative (correctrice)* : corrige un écart par rapport à l'objectif (ex. : taux d'échec trop élevé $\to$ ajout de séances de TD).
   - *Rétroaction positive (amplificatrice)* : renforce une dynamique qui fonctionne (ex. : fort taux d'insertion professionnelle $\to$ ouverture d'une nouvelle promotion).
5. **Sous-systèmes et boîte noire** : Un grand système se décompose en sous-systèmes (scolarité, finance, RH). L'analyste l'étudie d'abord en **boîte noire** (on observe uniquement les entrées et sorties) avant d'ouvrir la **boîte blanche** (mécanismes internes).

---

### 1.1.3 Le système piloté, le système d'information et le système de pilotage

Dans la théorie des systèmes (modèle de **J.-L. Le Moigne**), toute organisation s'articule en **trois sous-systèmes** :

1. **Le système opérant (piloté)** : réalise le travail physique ou métier quotidien (enseigner, produire, livrer).
2. **Le système de pilotage (décision)** : fixe les objectifs, contrôle les résultats et prend les décisions stratégiques et tactiques (la direction).
3. **Le système d'information (SI)** : sert de **courroie de transmission** entre les deux — il collecte les faits du système opérant, les mémorise et les remonte au pilotage, puis redescend les consignes.

---

### 1.1.4 Le cas fil rouge : Centre Avenir Formation

Le **Centre Avenir Formation** est un centre privé de formation professionnelle accueillant chaque année des apprenants dans trois filières. Son fonctionnement initial repose sur une gestion éclatée sans outil commun :

| Activité | Fonctionnement actuel (constaté) | Conséquence immédiate |
|---|---|---|
| **Inscriptions** | Fiches papier remplies au secrétariat puis recopiées | Doublons, fautes d'orthographe sur les noms |
| **Notes** | Un fichier Excel isolé par formateur | Aucune vue consolidée par classe |
| **Paiements** | Notés manuellement dans un cahier par la comptable | Impossible de calculer les impayés en temps réel |
| **Emplois du temps** | Diffusés dans un groupe WhatsApp | Messages noyés, versions périmées |
| **Bulletins** | Saisis manuellement en fin de semestre | Retards systématiques de plusieurs semaines |

:::attention Les dysfonctionnements constatés
- Un même apprenant est parfois saisi deux fois avec deux orthographes différentes (absence d'identifiant unique) ;
- Les bulletins de notes arrivent systématiquement avec plusieurs semaines de retard ;
- La direction est incapable de savoir en temps réel qui a payé et quel est le montant exact des impayés.
:::

Ce centre est bien un système : il reçoit des candidats et un budget (entrées), assure des enseignements (traitement), et produit des diplômés (sorties). Mais l'absence d'un système informatique cohérent et de procédures unifiées fragilise l'ensemble du SI.
