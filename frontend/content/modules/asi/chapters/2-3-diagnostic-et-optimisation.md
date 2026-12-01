### 2.3.1 Modélisation de l'existant (AS-IS) et grille de lecture

Avant d'envisager le moindre changement logiciel, l'analyste modélise le processus **AS-IS** (*« tel quel »*), qui décrit le fonctionnement réel observé sur le terrain.

#### Parcours AS-IS au Centre Avenir Formation
1. Le candidat se présente et remplit une fiche papier au secrétariat ;
2. La secrétaire recopie la fiche dans un fichier Excel ;
3. Le candidat règle à la comptabilité où le montant est noté dans un cahier ;
4. La secrétaire envoie la liste de classe dans un groupe WhatsApp ;
5. Le formateur reçoit la liste et démarre le cours.

```text
Candidat   : [ Se présenter / Fiche papier ]
                      | (flux physique)
Secrétaire : [ Recopier dans Excel ] --------------------+
                                                         |
Comptable  : [ Encaisser et noter dans cahier ]          v
                                               [ Envoyer sur WhatsApp ]
                                                         |
Formateur  :                                   [ Recevoir la liste ]
```

#### Méthode de lecture critique d'un schéma AS-IS
On repère le début, on suit les flèches, on compte les **changements de couloir** et on vérifie les contrôles :
- **4 changements de couloir** : chaque passage de main engendre un risque d'oubli et de retard ;
- **4 supports distincts** pour la même donnée (fiche, Excel, cahier, WhatsApp) ;
- **0 passerelle de contrôle** : aucune vérification de complétude du dossier ni de cohérence avant encaissement ;
- **0 flèche de retour vers le candidat** : le candidat ignore l'état réel de son inscription.

---

### 2.3.2 Les 4 symptômes classiques de dysfonctionnement

Un **dysfonctionnement** est un écart mesurable entre ce que le processus devrait produire et ce qu'il produit réellement :

| Symptôme | Définition | Constat au Centre Avenir Formation |
|---|---|---|
| **Double saisie** | La même information est saisie plusieurs fois sur des supports séparés. | Fiche papier, puis fichier Excel, puis cahier comptable. |
| **Attente** | Le dossier reste bloqué avant l'étape suivante sans traitement. | La liste n'est envoyée sur WhatsApp qu'une fois le paiement noté. |
| **Perte d'information** | Une donnée n'arrive pas à son destinataire ou est altérée. | Liste de classe oubliée ou noyée dans le fil WhatsApp. |
| **Retour en arrière** | On doit refaire une étape déjà exécutée à cause d'une anomalie tardive. | Dossier incomplet découvert après paiement, obligeant à annuler/reprendre. |

:::attention Symptôme vs Cause racine
Un symptôme n'est pas une cause ! « Les bulletins sont en retard » est un **symptôme visible** ; la **cause racine** se lit sur le schéma du processus (recopies manuelles, absence de base partagée, attente séquentielle).
:::

---

### 2.3.3 Le goulot d'étranglement et le tableau de diagnostic chiffré

:::retenir Définition : Goulot d'étranglement (Théorie des Contraintes)
Un **goulot d'étranglement** (*bottleneck*) est l'étape du processus dont la capacité de traitement par unité de temps est **la plus faible**. Tout le processus avance au rythme exact de ce goulot.
:::

```text
[ Accueil / Fiche ]      --->   [ Recopie Excel (Goulot) ]   --->   [ Encaissement ]
(Capacité: 30 dossiers/j)          (Capacité: 12 dossiers/j)           (Capacité: 25 dossiers/j)
```
Même si l'accueil traitait 100 dossiers par jour, le centre n'en inscrirait toujours que **12 par jour**. Accélérer une étape qui n'est pas le goulot ne change strictement rien au débit global !

#### Signes cliniques d'un goulot sur le terrain
- Une pile ou file d'attente permanente devant un poste ;
- Une personne chroniquement débordée et source de retards ;
- Des étapes en aval qui restent inactives en attente de dossiers.

#### Tableau de diagnostic quantifié (mesures sur échantillon)
Dans un diagnostic professionnel, on chronomètre des dossiers réels et on relie chaque constat chiffré à sa cause :

| Indicateur | Constat mesuré (exemple) | Cause identifiée sur l'AS-IS |
|---|---|---|
| **Délai d'inscription** | 3 jours en moyenne | Recopies et attentes séquentielles entre acteurs |
| **Saisies d'une même donnée** | 4 saisies (fiche, Excel, cahier, WhatsApp) | Absence de base de données commune |
| **Taux d'erreurs de saisie** | ~1 dossier sur 10 (10 %) | Recopies manuelles sans contrôle |
| **Goulot d'étranglement** | Poste Secrétaire (12 dossiers/j) | Cumul accueil + recopie Excel + envoi WhatsApp |

---

### 2.3.4 Amélioration continue vs Réingénierie (BPR)

| Critère | Amélioration continue (*Kaizen / PDCA*) | Réingénierie (*BPR - Business Process Reengineering*) |
|---|---|---|
| **Principe** | Petits ajustements réguliers sur l'existant | Repenser le processus presque de zéro à partir de son objectif |
| **Niveau de risque** | Faible | Plus élevé (bouleverse les habitudes) |
| **Résultat** | Gains progressifs | Gains rapides et massifs |
| **Exemple au centre** | Ajouter un champ obligatoire sur la fiche papier | Remplacer papier, Excel et cahier par un formulaire web et une BDD unique |

Quand les dysfonctionnements s'accumulent (doubles saisies + pertes + absence de base commune), de simples retouches ne suffisent plus : la **réingénierie** s'impose.

---

### 2.3.5 Les 4 leviers d'optimisation (dans l'ordre impératif) et cible TO-BE

Pour concevoir le processus cible **TO-BE** (*« tel que ce sera »*), l'analyste applique quatre questions dans un ordre strict :

1. **Supprimer** : *Cette étape est-elle réellement utile ?* $\to$ Supprimer la recopie dans Excel et l'envoi sur WhatsApp.
2. **Simplifier** : *Peut-on faire avec moins d'étapes et de supports ?* $\to$ Une seule saisie directe par le candidat en ligne.
3. **Paralléliser** : *Quelles activités indépendantes peuvent s'exécuter en même temps ?* $\to$ Passerelle parallèle `(+)` pour éditer le reçu par e-mail et affecter en classe simultanément après validation du paiement.
4. **Automatiser** : *Un logiciel peut-il l'exécuter automatiquement ?* $\to$ Vérification de complétude, génération du reçu PDF, mise à jour en temps réel de la liste de classe.

:::attention Règle d'or : Automatiser en DERNIER
**Automatiser une étape inutile ou mal pensée, c'est simplement produire du gaspillage plus vite.** On élimine et on simplifie toujours avant d'informatiser.
:::

#### Comparatif final AS-IS vs TO-BE
| Critère | AS-IS (Aujourd'hui) | TO-BE (Demain) |
|---|---|---|
| **Saisies** | 4 supports recopiés à la main | 1 saisie unique par le candidat en ligne |
| **Vérification** | Aucune avant paiement | Contrôle immédiat avant validation du paiement |
| **Retour au candidat** | Aucun suivi | Reçu envoyé automatiquement par e-mail |
| **Parallélisme** | Strictement séquentiel | Reçu et affectation à la classe en parallèle `(+)` |
| **Liste de classe** | Envoyée manuellement sur WhatsApp | Consultable en temps réel dans l'application |
