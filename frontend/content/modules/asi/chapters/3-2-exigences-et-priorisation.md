### 3.2.1 De la parole brute à l'exigence formalisée

Un besoin recueilli auprès du terrain est encore trop général pour être codé ou testé. Une **exigence** (*requirement*) est la reformulation formelle, précise, numérotée et testable d'un besoin. On distingue deux grandes familles d'exigences :

#### 1. Les Exigences Fonctionnelles (EF)
Elles décrivent **ce que le système doit faire** : les services métier rendus aux utilisateurs.
- **Syntaxe recommandée** : *« Le système doit + [verbe d'action précis] + [objet métier] + [condition/contrainte] »*.

| Code | Besoin brut recueilli | Exigence fonctionnelle formalisée |
|---|---|---|
| **EF-01** | Saisir une inscription sans doublon | Le système doit enregistrer une inscription et refuser tout apprenant déjà existant pour la même année académique. |
| **EF-02** | Voir qui a payé | Le système doit afficher l'historique des paiements effectués et le solde restant dû pour un apprenant. |
| **EF-03** | Savoir combien d'inscrits par filière | Le système doit calculer et afficher le nombre total d'inscrits validés par filière. |
| **EF-04** | Envoyer un justificatif rapide | Le système doit générer et transmettre le reçu de paiement par e-mail après validation comptable. |

#### 2. Les Exigences Non Fonctionnelles (ENF)
Elles spécifient **comment** le système doit rendre ses services (qualités d'exécution, sécurité, contraintes techniques ou légales) :

| Catégorie | Question posée | Exemple mesurable (Centre Avenir Formation) |
|---|---|---|
| **Performance** | En combien de temps / quelle charge ? | **ENF-01** : Enregistrer une inscription en **moins de 3 secondes** (jusqu'à 50 utilisateurs simultanés). |
| **Sécurité** | Qui a accès à quoi ? Traçabilité ? | **ENF-02** : Seuls les profils *Comptable* et *Direction* peuvent modifier ou annuler un paiement (avec journalisation). |
| **Ergonomie** | Facilité de prise en main ? | **ENF-03** : Une secrétaire formée pendant 1 heure saisit une inscription complète sans assistance. |
| **Disponibilité** | Quand le système doit-il répondre ? | **ENF-04** : Service disponible de **8 h à 18 h, du lundi au samedi** (taux de disponibilité $\ge 99\,\%$). |
| **Compatibilité / Portabilité** | Sur quels postes / navigateurs ? | **ENF-05** : Fonctionne sur les PC actuels du centre (Windows/Linux) sans extension matérielle. |
| **Conformité & Maintenabilité** | Lois (RGPD), code évolutif ? | **ENF-06** : Données personnelles chiffrées et sauvegardées chaque soir ; code versionné sous Git. |

:::attention Le coût caché des ENF oubliées
Oublier une exigence non fonctionnelle (sécurité, performance, sauvegarde) au démarrage oblige souvent à refondre toute l'architecture en fin de projet, à un coût multiplié par 10.
:::

---

### 3.2.2 Les 4 critères d'une exigence de qualité (CUVS) et critères d'acceptation

Toute exigence d'un cahier des charges professionnel doit être :
1. **Claire** : une seule interprétation possible entre client et développeur ;
2. **Unique** : une seule idée atomique par exigence (pas de « et » qui cache deux fonctions distinctes) ;
3. **Vérifiable (Testable)** : on peut écrire un test qui répond objectivement **Oui** ou **Non** ;
4. **Sans solution technique imposée** : elle décrit le *quoi*, pas l'outil (ne pas écrire « en PHP » ou « sur Excel » sauf contrainte d'intégration avérée).

| Mauvaise exigence (à rejeter) | Défaut | Bonne exigence reformulée |
|---|---|---|
| *« Le système doit être rapide. »* | Non mesurable | *« Une inscription est enregistrée en moins de 3 secondes. »* |
| *« Le système gère les paiements et envoie les bulletins. »* | Deux idées réunies | Scinder en deux exigences distinctes : EF-02 et EF-05. |
| *« Le système doit être convivial. »* | Subjectif / invérifiable | *« Une secrétaire formée 1 h saisit un dossier en moins de 5 clics. »* |

#### Formaliser les critères d'acceptation (*Given / When / Then*)
Pour lever toute ambiguïté avant le codage, on associe souvent à une exigence ou *User Story* un critère d'acceptation vérifiable :
> **Étant donné** un apprenant ayant déjà un dossier validé en IG3, **quand** la secrétaire tente de créer une seconde fiche avec le même matricule, **alors** le système bloque l'enregistrement et affiche le message « Apprenant déjà inscrit ».

---

### 3.2.3 Prioriser avec la méthode MoSCoW

| Catégorie | Signification | Rôle dans l'arbitrage projet | Exemple |
|---|---|---|---|
| **M — Must** | *Indispensable* : sans elle, le produit est inutilisable ou illégal | Socle non négociable de la livraison | EF-01 (saisie unique), ENF-02 (droits paiement) |
| **S — Should** | *Important* : forte valeur, mais contournable temporairement | Livré dès que le socle *Must* est validé | EF-03 (inscrits/filière), ENF-01 (< 3 s) |
| **C — Could** | *Confort* : souhaitable s'il reste du temps et du budget | **Première variable abandonnée** en cas de retard | EF-04 (reçu automatique par e-mail) |
| **W — Won't** | *Hors périmètre actuel* : reporté à une version future | Protège contre la dérive de périmètre (*scope creep*) | Application mobile native pour les parents |

:::attention Le piège du « Tout est Must »
Si le client classe 100 % des exigences en *Must*, la priorisation ne sert plus à rien : au premier imprévu, l'équipe ne dispose d'aucune marge d'ajustement. En pratique agile, on veille à ce que les *Must* ne dépassent pas environ **60 %** de la charge estimée.
:::

---

### 3.2.4 Maîtrise d'ouvrage (MOA), Maîtrise d'œuvre (MOE) et Cahier des Charges

Dans un projet structuré, deux responsabilités dialoguent via le **Cahier des Charges Fonctionnel (CdCF)** :
- **La MOA (Maîtrise d'Ouvrage)** : le client porteur du besoin (ex. le Directeur du Centre Avenir Formation). Elle définit *quoi* faire, finance et valide la recette.
- **La MOE (Maîtrise d'Œuvre)** : l'équipe ou le prestataire technique qui conçoit et réalise la solution (*comment* le construire).

#### Les 7 rubriques normalisées du Cahier des Charges
1. **Contexte** : l'organisation, les problèmes actuels, les objectifs stratégiques visés ;
2. **Périmètre** : ce qui est formellement **inclus** et ce qui est **exclu** (tranché par écrit pour éviter les litiges) ;
3. **Parties prenantes** : acteurs concernés, rôles, profils d'accès ;
4. **Exigences** : liste numérotée (EF & ENF) avec priorités MoSCoW et critères d'acceptation ;
5. **Contraintes** : budget plafond, délais impératifs, équipements existants, normes légales ;
6. **Livrables et planning** : documents, logiciels attendus et jalons clés ;
7. **Validation et recette** : protocole vérifiant que le système livré répond aux exigences.
