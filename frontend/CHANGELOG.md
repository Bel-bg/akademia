# Journal des changements d'Akademia

Format : `MAJEUR.MINEUR.CORRECTIF`. MAJEUR = refonte ou changement qui casse quelque chose ; MINEUR = nouveauté visible (module, formation, fonctionnalité) ; CORRECTIF = correction ou retouche de contenu.
Les nouveautés en cours s'écrivent sous « Non publié » ; la commande `npm run release -- minor` les range sous un nouveau numéro.

## [Non publié]

## [1.71.0] — 2026-12-16

### Ajouté
- **3 formations pour le module Comptabilité générale (IG1)**, une par partie du cours (patrimoine/bilan/partie double, enregistrer les opérations avec journal/grand livre/TVA, clôture de l'exercice avec amortissements et compte de résultat) : le module n'avait ni formation ni quête jusqu'ici, c'est sa première couche d'apprentissage guidé.

## [1.70.0] — 2026-12-15

### Ajouté
- **10 formations pour le module Cryptographie et sécurité informatique**, une par partie du cours (sécurité de l'info et cadre légal béninois, introduction à la cryptologie, outils mathématiques, chiffrements classiques, symétrique moderne, asymétrique, hachage/MAC/signature, PKI/TLS, sécurisation des réseaux, crypto moderne et éthique) : le module passe de 11 quêtes sans aucune formation à une vraie couche d'apprentissage guidé pas à pas, avant la mise en pratique en quête.

## [1.69.0] — 2026-12-14

### Ajouté
- **Boîte à idées devenue sociale** : les idées et améliorations proposées sont désormais consultables par tous (onglet « Voir les idées des autres » dans le bandeau), avec le prénom de leur auteur, leur statut (nouveau / prévu / réalisé) et un bouton « Moi aussi » pour voter pour celles qui comptent. Les signalements de souci et les messages privés restent réservés à l'équipe. Deuxième brique du lien plus direct avec les élèves, après les notes en étoiles.

## [1.68.0] — 2026-12-14

### Ajouté
- **Notes en étoiles (1 à 5)** à la fin d'un chapitre, d'une formation ou d'une quête, réservées aux élèves connectés ; la moyenne et le nombre d'avis s'affichent désormais sur les cartes de chapitre de chaque module. Première brique vers un lien plus direct avec les élèves (les propositions de la « Boîte à idées » recevaient déjà une réponse visible dans les notifications).

## [1.67.0] — 2026-12-13

### Ajouté
- **4 nouvelles formations et 2 nouvelles quêtes pour la Partie 6 « Services réseau Linux (approfondi) » du module « Réseaux avancés »** : « Services réseau Linux : les fondements » (sockets, systemd, Netplan, DHCP/DHCPv6/NTP), « Accès distant sécurisé » (Telnet vs SSH, OpenVPN/WireGuard, bastion), « DNS approfondi et DNSSEC » (hiérarchie, bind9 maître/esclave, zones, chaîne ZSK→KSK→DS) et « Partage de fichiers et supervision » (NFS/SAMBA, Prometheus/Grafana) ; plus les quêtes « Durcissement de l'accès distant d'un cabinet de conseil » et « Infrastructure DNS et supervision d'un campus universitaire », qui comblent le seul grand vide restant du module (5 chapitres sans aucune pratique guidée).

## [1.66.0] — 2026-12-13

### Ajouté
- **4 nouvelles formations pour le module « Mathématiques pour l'informatique » (IG1)** : « Logique et ensembles », « Relations et fonctions », « Dénombrement et arithmétique » et « Introduction aux graphes », chacune avec 4 leçons interactives (cours, questions, exercice) couvrant l'ensemble des 6 chapitres du module.

## [1.65.0] — 2026-12-13

### Ajouté
- **Nouvelle formation « IPv6 : l'entraînement intensif » pour le module « Réseaux avancés »** : 4 leçons 100 % drill sur la compression/décompression, la reconnaissance de type d'adresse, le découpage de préfixe /48 → /56 → /64 et le calcul d'un identifiant EUI-64, en complément de la formation « IPv6 complet ».
- **2 nouvelles quêtes IPv6 pour le module « Réseaux avancés »** : « Délégation IPv6 d'un groupe hôtelier multi-sites » (hiérarchie /48 → /56 → /64) et « Passage en double pile au cybercafé international » (dual stack, tunnels, NAT64/DNS64, absence de NAT en IPv6).

## [1.64.0] — 2026-12-12

### Ajouté
- **4 nouvelles formations pour le module « Réseaux avancés »** : « RAID et LVM », « Vim, sed, awk et crontab », « Virtualisation et conteneurisation » et « Programmation Bash », chacune avec 4 leçons interactives (cours, questions, exercice).
- **2 nouvelles quêtes pour le module « Réseaux avancés »** : « Stockage et virtualisation pour le Centre des Impôts de Parakou » (RAID 5, chaîne LVM, isolation par VM, /boot hors LVM) et « Automatisation shell pour le réseau de cybercafés Clic-Bénin » (sed, awk, crontab, script bash sécurisé).

## [1.63.0] — 2026-12-12

### Ajouté
- **Nouveau chapitre « Programmation Bash » (Réseaux avancés, IG3)** : les commandes `find` et `xargs`, variables et arguments positionnels, sous-exécution et arithmétique, structures de contrôle (if/case), boucles (for/while/until) et fonctions (portée avec `local`). 8 nouvelles questions de quiz — le module compte désormais 34 chapitres.

## [1.62.0] — 2026-12-12

### Ajouté
- **Nouveau chapitre « Virtualisation et conteneurisation » (Réseaux avancés, IG3)** : hyperviseurs type 1/type 2, pile KVM/QEMU/libvirt (virsh, virt-install, virt-manager…), approfondissement Docker (images, volumes, docker-compose), et gestion de cluster de virtualisation avec Ganeti et Proxmox. 9 nouvelles questions de quiz.

## [1.61.0] — 2026-12-12

### Ajouté
- **Nouveau chapitre « Vim, sed, awk et crontab » (Réseaux avancés, IG3)** : l'éditeur modal Vim (modes normal/insertion/remplacement/ex), le filtrage ligne par ligne avec sed (`-i`, `-n`, substitutions), le filtrage par champs avec awk (NR, NF, tableaux associatifs, blocs BEGIN/END), et la planification de tâches avec crontab (syntaxe à 5 champs, astuce pour descendre sous la minute). 12 nouvelles questions de quiz.
- **Nouveau module de 2ᵉ année IG : « Droit »** (`droit-ig2`). 10 chapitres (règle de droit et autres règles de conduite, droit objectif et subjectif, droits patrimoniaux et extrapatrimoniaux, actes juridiques et testaments, personnes, tutelle et contentieux, droit numérique, données personnelles, cybersécurité et souveraineté numérique, questions corrigées, méthode d'examen), 99 QCM, 39 cartes, 2 épreuves d'entraînement, 3 formations et 3 missions. Les références juridiques béninoises (Code des personnes et de la famille, Code du numérique, APDP, ANSSI) ont été vérifiées dans les textes ; le numéro d'article cité par le cours pour le domicile est signalé comme à vérifier.

## [1.60.0] — 2026-12-12

### Ajouté
- **Nouvelle épreuve réelle pour le module « Réseaux avancés »** : Réseaux avancés (ENEAM 2024, 2 h 30) — méthodologie du protocole Spanning Tree, décodage d'une trame Ethernet/IPv4/UDP/DNS capturée (requête A réelle pour `ecosia.org`), agrandissement d'un sous-réseau /28 en /27 en conservant les adresses déjà utilisées, et un large QCM réseau/Linux (sed/awk, iptables, routage point à point, IGP vs EGP…). Le module compte désormais 30 épreuves.

## [1.59.0] — 2026-12-12

### Ajouté
- **Nouvelle épreuve réelle pour le module « Réseaux avancés »** : Réseau Avancé RIM (ENEAM 2018) — QCM de culture réseau (masques, iptables/DNAT, compression IPv6, ports bien connus, mythes sur les adresses MAC) et analyse pas-à-pas d'une trame Ethernet/IPv4/UDP capturée (décodage d'une requête DNS AAAA réelle pour `w4.web.whatsapp.com`, avec vérification de cohérence des longueurs d'en-têtes). Le module compte désormais 29 épreuves.

## [1.58.0] — 2026-12-12

### Ajouté
- **Nouveau chapitre « RAID et LVM » (Réseaux avancés, IG3)** : disques et partitions (MBR/GPT, systèmes de fichiers, pseudo-systèmes de fichiers Linux), niveaux de RAID (0/1/5/6/10) avec arbitrage capacité/tolérance de panne, vocabulaire et avantages du LVM (PV/VG/LV, redimensionnement à chaud, snapshots). Nouvelle « Partie 7 · Administration système avancée » du module, avec 14 nouvelles questions de quiz.
- **Nouvelle épreuve réelle pour le module « Réseaux avancés »** : Rattrapage Réseaux Avancés 2019 (1 h 30) — classement de protocoles par couche TCP/IP, tableaux d'adressage IPv4 et IPv6 à compléter, et 10 questions de culture réseau (longest-prefix-match, classes d'adresses, zones DNS inverses, appartenance à un sous-réseau IPv6, adresses hôte valides). Le module compte désormais 28 épreuves.
- **Nouveau module de 2ᵉ année IG : « Probabilités et statistiques »** (`probabilites-statistiques-ig2`). 10 chapitres (variables aléatoires, lois discrètes et continues, loi normale, échantillonnage, estimation et intervalles de confiance, lois du khi-deux, de Student et de Fisher, tests d'hypothèses, exercices corrigés, méthode d'examen), 96 QCM, 41 cartes, 2 épreuves d'entraînement, 3 formations et 3 missions. Les résultats des deux corrigés du cours ont été recalculés : trois erreurs de calcul sont corrigées et signalées dans le texte (écart-type de l'intervalle de Student, statistique de Fisher, arrondis).

## [1.57.0] — 2026-12-11

### Modifié
- **Mot de passe oublié : un code à 6 chiffres remplace le lien par e-mail.** L'utilisateur saisit son e-mail, reçoit un code à 6 chiffres, puis le saisit avec son nouveau mot de passe directement dans l'application (plus besoin de changer d'onglet ni de cliquer sur un lien) — il est ensuite connecté automatiquement. Durcissement associé côté serveur : le code expire après 10 minutes, se verrouille après 5 essais incorrects, et aucune réponse ne permet de deviner si un e-mail correspond à un compte existant.

## [1.56.0] — 2026-12-10

### Ajouté
- **Nouvelle épreuve pour le module « Intelligence Artificielle »** : épreuve réelle de session normale ENEAM (L3 AIP/ARI, 30/11/2024) couvrant QCM de notions fondamentales, énigme de logique des trois commerçants, preuve par chaînage avant, prédicat Prolog de longueur de liste et tableau des tâches de Machine Learning. Le module compte désormais 7 épreuves.
- **Nouvelle formation « Maîtriser la récursivité en Prolog » (IA)** : 4 leçons dédiées aux prédicats récursifs sur les listes (cas de base/cas récursif, somme, maximum, concaténation, inversion, pièges d'ordre des clauses et de terminaison), en complément de la formation Prolog existante.
- **Nouvelle formation « Maîtriser les tableaux » (Initiation à l'algorithmique, IG1)** : 4 leçons sur la déclaration et le parcours, le calcul de statistiques en un seul passage, l'insertion/suppression par décalage, et la vérification d'une propriété sur tous les éléments ou sur au moins un.

## [1.55.0] — 2026-12-10

### Ajouté
- **Nouvelle formation « Applications linéaires et déterminants » (IG1, Algèbre linéaire)** : 4 leçons guidées (définition et linéarité, noyau/image et théorème du rang, matrice d'une application linéaire, déterminants et règle de Cramer) pour compléter la formation « Matrices, systèmes et diagonalisation » déjà existante. Le module compte désormais 2 formations.
- **Boîte à idées et bandeau « Équipe Akademia »** : un bandeau chaleureux, affiché en haut de toutes les pages (hors Centre de contrôle), invite les étudiants et les visiteurs à proposer des améliorations (idée, amélioration, souci, autre). Les propositions arrivent dans la nouvelle section **Suggestions** du Centre de contrôle : filtres, recherche, statuts (nouvelle, lue, prévue, réalisée, archivée), note interne, réponse directe dans les notifications de l'élève et compteur de nouveautés dans le menu. Un interrupteur permet de désactiver le bandeau à tout moment. Protections : limite d'envois par heure, champ piège anti-robots, textes nettoyés, doublons ignorés.

## [1.54.0] — 2026-12-10

### Ajouté
- **2 nouvelles épreuves pour « Algèbre linéaire » (IG1)** : « Sous-espaces vectoriels et diagonalisation » et « Matrices, systèmes et changement de base », inspirées d'épreuves réelles d'IG1 du recueil (intersection/somme de sous-espaces, diagonalisation d'une matrice 3×3 et réduction d'une forme quadratique, vrai/faux justifiés, système linéaire appliqué, changement de base par comatrice, sous-espace des matrices de trace nulle). Le module compte désormais 4 épreuves d'entraînement.

## [1.53.0] — 2026-12-10

### Ajouté
- **Message urgent plein écran** : depuis le Centre de contrôle (Communication), l'administrateur peut diffuser un message qui s'affiche immédiatement (sondage toutes les 15 s) en plein écran, fond bleu, chez tous les élèves connectés, et qui ne peut être refermé qu'en cliquant sur « J'ai compris ». Pensé pour les informations qui ne doivent pas être manquées, en complément de la bannière globale et de la diffusion en boîte de réception déjà existantes.

## [1.52.0] — 2026-12-09

### Ajouté
- **Nouveau module de 2ᵉ année IG : « Réseaux informatiques »** (`reseaux-ig2`). 9 chapitres sur les fondamentaux (notions, architectures, topologies, supports et équipements, protocoles et modèles OSI/TCP/IP, adressage IP par classes, Internet et Web, exercices corrigés, méthode d'examen), 86 QCM, 46 cartes, 2 épreuves d'entraînement, 3 formations et 3 missions.

### Amélioré
- **Module « Algèbre linéaire » (IG1) aligné sur le cours effectivement suivi à l'ENEAM**, à partir du support de cours fourni. Les chapitres existants (matrices, systèmes et Gauss, espaces vectoriels) sont enrichis (matrices élémentaires, rang d'un système, exemples hors de Rⁿ), et deux nouveaux chapitres rejoignent le module : « Applications linéaires » (noyau, image, injectivité/surjectivité, théorème du rang, matrice d'une application linéaire) et « Déterminants » (déterminant 2×2/3×3, cofacteurs, propriétés, critère d'inversibilité, règle de Cramer). Le module passe de 4 à 6 chapitres, de 14 à 24 QCM, de 12 à 22 cartes, et gagne une seconde épreuve d'entraînement dédiée aux deux nouveaux chapitres.

### Corrigé
- Module « Programmation évènementielle en Python » : les bonnes réponses des formations et des missions n'étaient plus toujours en première position ; elles sont maintenant réparties.

## [1.51.0] — 2026-12-09

### Ajouté
- **Nouveau module de 1ʳᵉ année IG : « Mathématiques pour l'informatique »** (`mathematiques-informatique-ig1`). 6 chapitres (logique propositionnelle et raisonnement, théorie des ensembles, relations et fonctions, dénombrement et combinatoire, arithmétique et congruences, introduction aux graphes), 25 QCM, 28 cartes et 1 épreuve d'entraînement corrigée. Ce module pose le socle formel (logique, ensembles, dénombrement, arithmétique modulaire, graphes) utile aux modules d'algorithmique, de bases de données et de cryptographie.

## [1.50.0] — 2026-12-09

### Ajouté
- **Nouveau module de 2ᵉ année IG : « Programmation évènementielle en Python »** (`evenementielle-python-ig2`). 10 chapitres tirés des cours 1 à 6 (paradigmes séquentiel et évènementiel, rappel de POO, Tkinter avec widgets, `command`/`bind` et `grid`, SQLite avec CRUD et sécurité, projet gestionnaire de bibliothèque, méthode d'examen), 83 QCM, 50 cartes, 2 épreuves d'entraînement corrigées, 3 formations (POO, Tkinter et évènements, SQLite CRUD) et 3 missions (formulaire client bancaire, fiche d'inscription en grille, couche données d'une bibliothèque).
- **Deux nouveaux modules de 1ʳᵉ année IG : « Statistiques descriptives » et « Comptabilité générale »** (`statistiques-descriptives-ig1`, `comptabilite-generale-ig1`). Statistiques descriptives (5 chapitres : vocabulaire statistique, tableaux et représentations, tendance centrale, dispersion, statistique bivariée) avec 22 QCM, 21 cartes et 1 épreuve d'entraînement corrigée. Comptabilité générale (6 chapitres : patrimoine et bilan, le compte et la partie double, journal/grand livre/balance, achats-ventes et TVA, amortissements et inventaire, compte de résultat) avec 24 QCM, 30 cartes et 1 épreuve d'entraînement corrigée.

## [1.49.0] — 2026-12-08

### Modifié
- **Onglet « Formations » d'un module repensé** : la vignette-carrousel unique est remplacée par une liste complète des formations du module, chacune avec son badge, sa progression et un accès direct à la discussion avec Nimbo. Nimbo flotte maintenant en permanence à l'écran et commente la formation survolée (ou activée au clavier) avec un petit effet de frappe, plutôt que de se contenter d'annoncer un titre qui change tout seul.

## [1.48.0] — 2026-12-07

### Ajouté
- **Formations et missions pour tout le module Intelligence Artificielle (IG3)**, jusqu'ici limité à 3 formations et aucune mission. 5 nouvelles formations guidées comblent chaque partie qui en manquait : espaces d'états et modélisation (Tours de Hanoï, touristes et terroristes, bidons d'eau, monde des 4 pions, coloration de carte, Taquin), recherche non informée (DFS, BFS, UCS), jeux à deux joueurs et algorithmes génétiques (Min-Max, Alpha-Bêta, croisement et mutation sur f(x)=x²+1 et le voyageur de commerce), programmation en logique avec Prolog (clauses de Horn, termes, faits, règles, récursivité et listes), et introduction au Machine Learning (objectifs, supervisé/non supervisé, généralisation, matrice de confusion). 9 nouvelles missions couvrent désormais l'intégralité du module, y compris les parties qui avaient déjà une formation : un plan d'évacuation à modéliser, une tournée de coursiers à router (DFS/BFS/UCS), un taxi guidé par A*, un Morpion rendu imbattable (Min-Max/Alpha-Bêta), une tournée de camions optimisée par algorithme génétique, un audit d'une base de règles d'admission, un règlement intérieur traduit en logique des prédicats, un annuaire Prolog à débugger, et un modèle d'octroi de crédit à évaluer.

## [1.47.0] — 2026-12-07

### Ajouté
- **Nouveau chapitre « Programmation en logique : le langage Prolog »** (5.5) dans le module Intelligence Artificielle (IG3), à la suite du chapitre sur la logique des prédicats : clauses de Horn, termes et variables, faits et règles, interrogation d'un programme (`consult`, `setof`), récursivité et listes en Prolog.

## [1.46.0] — 2026-12-07

### Ajouté
- **Un vrai simulateur d'exécution pour le pseudo-code** (module initiation à l'algorithme) : le code tapé par l'élève est désormais réellement exécuté par un mini-interpréteur (boucles, conditions, fonctions récursives, tableaux, Lire/Ecrire), avec une trace ligne par ligne façon terminal, au lieu d'une simple revue par motif de texte. Les 3 missions du module en profitent directement.
- **Un tableau de bord de classement pour l'économie générale** : certaines étapes (agents économiques, flux/stock, écoles de pensée) se répondent maintenant en rangeant des éléments dans des catégories d'un clic, plutôt qu'en tapant une réponse en texte libre.
- **Un décor visuel propre à chaque module de mission** : la couleur d'accent et l'icône du module s'appliquent désormais à l'environnement de mission (algèbre linéaire, analyse mathématique, initiation à l'algorithme, économie générale, et tous les autres modules).

## [1.45.0] — 2026-12-07

### Ajouté
- **Formations et missions pour les 4 modules de 1ʳᵉ année IG** (algèbre linéaire, analyse mathématique, initiation à l'algorithme, économie générale), jusqu'ici limités aux chapitres, QCM et cartes. Chaque module reçoit une formation guidée complète (4 à 5 leçons) et 3 nouvelles missions ancrées dans des situations concrètes : en algèbre linéaire, un inventaire d'atelier de menuiserie (matrices, systèmes), une étude de charpente (espaces vectoriels) et un essai de matériaux (diagonalisation) ; en analyse mathématique, l'optimisation de la production d'une savonnerie (limites, dérivées), la cartographie de température d'une serre (fonctions à plusieurs variables) et le dimensionnement d'un réservoir d'irrigation (intégrales, équations différentielles) ; en initiation à l'algorithme, l'admission d'un centre de formation (conditions), les statistiques d'un examen blanc (boucles, tableaux) et une boîte à outils de fonctions réutilisables (factorielle, combinaisons), avec un pseudo-code écrit et vérifié automatiquement ; en économie générale, un diagnostic d'un petit commerce (agents, flux), une hausse de prix du cacao décryptée selon plusieurs écoles de pensée, et un débat sur la relance d'une zone industrielle (Keynes et nouveaux classiques).

## [1.44.1] — 2026-12-06

### Corrigé
- **Rendu des formules mathématiques (LaTeX / KaTeX) et des citations dans le lecteur de cours.** Les expressions mathématiques inline et en bloc (y compris dans les listes et les encarts illustrés) sont désormais rendues proprement via `remark-math` et `rehype-katex`, avec défilement horizontal sur mobile, compatibilité avec les émojis animés et le sommaire de chapitre, et mise en forme des citations (`blockquote`).

## [1.44.0] — 2026-12-06

### Ajouté
- **Suppression des notifications.** Chaque notification a maintenant une icône de suppression, et un bouton « Tout supprimer » permet de vider la boîte en un geste.
- **La pastille de la cloche revient à 0 dès l'ouverture de la page Notifications**, sans avoir à ouvrir chaque notification une par une pour qu'elle se marque comme lue.

## [1.43.0] — 2026-12-05

### Ajouté
- **Formations et missions pour les modules de 2ᵉ année IG (bases de données et programmation web)**, jusqu'ici bien moins couverts que ceux de 3ᵉ année. Côté « Bases de données » : une nouvelle formation « Merise : du MCD au relationnel » (entités/associations, dépendances fonctionnelles, passage au relationnel, normalisation, algèbre relationnelle) et 4 nouvelles missions — mise en place d'un schéma pour une librairie (DDL, contraintes CHECK), un rapport de ventes (jointures, agrégats, vue), une étude de modélisation pour les inscriptions d'un institut, et un audit de sécurité après une intrusion (injection SQL, requêtes préparées, GRANT/REVOKE, sauvegardes). Côté « Programmation web » : une nouvelle formation « JavaScript : les bases du langage » (variables, fonctions, objets, formulaires, événements) et 3 nouvelles missions qui suivent une même boutique en ligne du contrôle de saisie JavaScript jusqu'à l'enregistrement en base MySQL/PDO, avec un détour par les notions React et Laravel.

## [1.42.0] — 2026-12-04

### Changé
- **Sprint de révision — nouveau graphique et design retravaillé.** Le sprint en cours affiche maintenant un anneau de progression, des tuiles « chapitres restants » / « jours restants », et une frise jour par jour (une pastille par jour : vert = terminé, rouge = en retard, bleu = aujourd'hui) à la place de la simple barre de progression. Côté création, des raccourcis « 3 jours / 1 semaine / 2 semaines » évitent d'ouvrir le sélecteur de date à chaque fois, avec une estimation du rythme (« ~2 chapitres/jour »). Les matières masquées affichent aussi leur anneau de progression. L'ensemble a été revu pour rester lisible et confortable au doigt sur mobile.

## [1.41.1] — 2026-12-04

### Corrigé
- **Bouton « Installer Akademia sur mon téléphone » (réglages) qui ne faisait rien.** Ce bouton dépend d'un signal du navigateur qui n'est pas toujours disponible (il ne se déclenche qu'une fois, ou jamais selon le navigateur) : la modale se refermait alors en silence, sans rien dire à l'élève. Elle affiche désormais un guide pas à pas (« Ouvre le menu ⋮ → Installer l'application / Ajouter à l'écran d'accueil ») dans ce cas, comme c'était déjà le cas sur iPhone.

## [1.41.0] — 2026-12-04

### Ajouté
- **3 nouvelles formations pour le module Linux** : « Planifier des tâches et lire les journaux » (cron, crontab, journaux système), « Réseau et accès distant » (méthode de diagnostic réseau, SSH par clé, pare-feu) et « La méthode de dépannage d'un admin » (démarche en 5 étapes, appliquée à un vrai mini-incident dans le terminal). Avec les 10 formations déjà existantes, les chapitres planification/journaux, réseau/SSH/pare-feu et dépannage du module sont désormais couverts par une formation guidée, pas seulement par des QCM ou des missions.

## [1.40.0] — 2026-12-02

### Ajouté
- **7 nouvelles missions pour le module Linux** : L'esprit Unix (philosophie Unix et navigation), Panne de minuit (vim en situation d'urgence), Stockage sous tension (disque plein, LVM, swap), Le réseau est coupé (diagnostic réseau et pare-feu), Audit de sécurité (sudo/PAM, SSH, durcissement), Redémarrage fatal (systemd, démarrage, cron) et Montée en charge (processus, paquets, scripting). Avec les 5 missions déjà existantes, chacun des 19 chapitres du module est désormais couvert par au moins une mission, et plusieurs combinent plusieurs chapitres comme un vrai ticket d'admin système le ferait.

## [1.39.0] — 2026-12-02

### Ajouté
- **Personnages de profil** : les initiales dans le cercle de profil laissent place à 8 personnages illustrés, style néon, débloqués par palier d'XP totale (jamais retirée ni « dépensée » — atteindre un palier le débloque définitivement). Une nouvelle page « Personnages » (accessible depuis le profil) permet de voir les paliers à venir et d'équiper un personnage débloqué.
- **Les badges customisent enfin le profil** : selon la rareté du badge le plus rare obtenu, le personnage affiche une étoile (commun), un anneau lumineux (rare), une aura (épique) ou une couronne (légendaire) — de façon cumulative. Ces customisations sont visibles par tout le monde : sur le profil, dans le classement et dans les messages.

## [1.38.0] — 2026-12-01

### Changé
- **Liste des formations allégée** : une formation terminée disparaît désormais de la vue « Toutes » par défaut. Elle reste accessible d'un clic via l'onglet « Terminées » (qui affiche maintenant leur nombre).

### Corrigé
- **Battle ARI vs AIP : le score repart vraiment de zéro chaque semaine.** Le score de la Battle ne comptait jusqu'ici que l'XP totale cumulée de chaque filière, qui ne redescendait jamais — ce qui faussait la compétition hebdomadaire. Il ne compte désormais que l'XP gagnée depuis le début de la semaine en cours ; l'XP de profil de chaque utilisateur (niveau, classement général) n'est elle jamais touchée et continue de s'accumuler normalement.

## [1.37.0] — 2026-12-01

### Ajouté
- **Nouvelle formation « Gérer les paquets comme un pro »** dans le module Administration sous Linux : paquets et dépendances, dépôts et synchronisation (`apt update`), installation (`apt install -y`), mise à jour et nettoyage (`upgrade`, `remove` vs `purge`, `autoremove`), sécurité (retirer `telnet` installé par défaut, installer `fail2ban`), un atelier pratique au terminal simulé, et un défi final. 7 leçons, 57 étapes.

## [1.36.1] — 2026-11-30

### Changé
- **Mini-terminal des missions Linux — vrai look de terminal** : barre de titre avec trois pastilles de couleur et l'identité de la session, écran continu (la commande, son résultat et la ligne de saisie s'enchaînent, sans cadre ni fond séparés pour le champ de saisie), et des boutons « Exécuter »/« Effacer la saisie » discrets sous l'écran plutôt qu'en gros boutons flottants.

## [1.36.0] — 2026-11-29

### Ajouté
- **Quêtes Cryptographie et sécurité informatique — 11 nouvelles missions** couvrant l'intégralité du cours : « Cryptanalyse César/Vigenère » (fréquences, affine), « Calculs arithmétiques » (Euclide, Bézout, inverse modulaire, Fermat, Euler, TRC), « Génération de clé RSA » (n, φ(n), chiffrement/déchiffrement/signature), « Échange Diffie-Hellman/ElGamal », « Modes AES et attaques » (détection ECB par blocs répétés, GCM, padding PKCS7), « Hachage, mots de passe et HMAC » (détection de mots de passe dupliqués, effet du sel), « Signature numérique et PKI » (chaîne de confiance, certificat racine vs serveur), « Handshake TLS sécurisé » (ordre des messages, décomposition d'une suite cryptographique), « Réponse à incident réseau » (lecture nmap, injection SQL/XSS, WEP/WPA2/WPA3, IPsec AH/ESP), « Cryptographie quantique, éthique et anonymisation » (Shor, Grover, k-anonymat, cadre APDP/PSSIE) et « TP pratique OpenSSL/GnuPG/nmap » (vraies commandes de génération de clé RSA, signature, chiffrement GnuPG, clé SSH, revues de script). Chaque mission s'appuie sur des chapitres précis du cours et des valeurs entièrement vérifiées par le calcul.

## [1.35.0] — 2026-11-29

### Ajouté
- **Module Réseaux avancés — 5 nouveaux chapitres « Services réseau Linux (approfondi) »** (6.1 à 6.5), à partir du support de cours fourni : fondements (pile TCP/IP, sockets, systemd, Netplan/dual stack) ; accès distant et VPN (Telnet vs SSH, OpenVPN, WireGuard, architecture et durcissement d'un bastion SSH) ; DHCP/DHCPv6 et NTP en détail (dhcpd.conf, SLAAC/stateless/stateful, radvd) ; DNS approfondi (histoire, ICANN/TLD/registrars, enregistrements, bind9 maître/esclave, zones inverses IPv4/IPv6, DNSSEC avec ZSK/KSK/DS) ; partage de fichiers et supervision (FTP/NFS/SAMBA en détail, installation complète de Prometheus et Grafana, node_exporter, PromQL, dépannage). Avec 76 nouvelles questions de quiz et 39 nouvelles flashcards.

## [1.34.0] — 2026-11-29

### Changé
- **Le contact mystérieux des quêtes — nouvelle apparence** : silhouette encapuchonnée repensée dans des tons vert-jaune lumineux sur fond sombre, avec une visière unique en forme de chevron qui brille, un anneau radar en pointillés qui tourne lentement en arrière-plan et de petites étincelles qui scintillent. Toujours en relief (CSS 3D) et animé : la figure s'incline en suivant le pointeur, et sa visière pulse légèrement quand il parle.

## [1.33.0] — 2026-11-28

### Ajouté
- **Étiquettes « Nouveau », « Terminé », « Mis à jour »** sur les cartes de modules (page Modules) et de formations (page Formations) : « Terminé » d'après ta progression réelle ; « Nouveau » si le contenu a été publié il y a moins de trois semaines et que tu ne l'as pas encore commencé ; « Mis à jour » si son contenu a changé depuis ta dernière visite. Pour piloter « Nouveau »/« Mis à jour », ajoute `publishedAt`/`updatedAt` (date ISO) dans `module.json` ou le JSON d'une formation — ces champs sont optionnels, rien ne change pour le contenu qui ne les a pas.
- **Notification de mise à jour** : une petite pastille apparaît sur « Modules » et « Formations » dans la navigation dès qu'un module ou une formation que tu suis a été mis à jour ; elle disparaît dès que tu l'ouvres.

## [1.32.0] — 2026-11-28

### Changé
- **Son de la plateforme** : remplacement de la musique de fond en continu (ajoutée la veille) par des petits sons ponctuels, déclenchés par des événements précis — un clic sur un bouton, Nimbo ou le contact mystérieux des missions qui prend la parole, un badge débloqué, un passage de niveau, une mission terminée. Plus aucun son ne joue en permanence. Le même bouton (icône haut-parleur, dans l'en-tête) coupe ou réactive tous ces sons d'un coup.

## [1.31.0] — 2026-11-28

### Ajouté
- **Musique de fond sur toute la plateforme** : une nappe douce et un arpège entraînant, en boucle, discrets, jouent désormais sur les pages de la plateforme (tableau de bord, modules, formations, QCM, flashcards, carte des missions…), en plus de l'ambiance tendue déjà présente pendant une mission en cours. Un seul bouton (icône haut-parleur, dans l'en-tête) coupe ou réactive le son partout, missions comprises.

## [1.30.0] — 2026-11-28

### Ajouté
- **Quêtes Linux — 4 nouvelles missions** : « Nouvelle recrue » (comptes, groupes, droits, bonnes pratiques SSH), « Script de sauvegarde » (écriture pas-à-pas d'un script bash avec variables, redirections, droit d'exécution), « Processus fantôme » (incident en direct : journal système, `ps`, `kill`, crontab fautive) et « Mise à jour du parc » (paquets, `sudo`, `find`, nettoyage de configuration obsolète). Avec « Le signal perdu », le module Linux compte désormais 5 quêtes couvrant l'essentiel du cours (arborescence, fichiers, droits, utilisateurs/groupes, scripts, processus, planification, paquets) et des situations réalistes de terrain. Les notions les plus difficiles à simuler fidèlement (LVM/RAID, réseau, SSH, vim) sont abordées via des questions de réflexion intégrées aux tickets plutôt qu'en mini-terminal, par souci d'honnêteté sur ce qui est réellement simulé.
- **Mini-terminal des Quêtes — moteur étendu** : variables shell (`VAR=valeur`, `$VAR`, `export`), recherche de fichiers (`find -name`), exécution de scripts (`bash script.sh`, `./script.sh` avec vérification du droit d'exécution), gestion des utilisateurs et groupes (`useradd`, `groupadd`, `usermod -aG`, `id`, `groups`, `passwd`), processus (`ps`, `kill`), planification (`crontab -l/-r/<fichier>`) et paquets (`apt`/`dpkg` avec catalogue simulé). Nouveau champ optionnel `setupShell` sur une Quête, pour personnaliser l'état de départ du terminal (fichiers, crontab déjà en place) selon le scénario.

### Changé
- **Quêtes** : réapparition de l'irruption aléatoire du contact encapuchonné sur la page d'un module (en plus de la section dédiée « Missions secrètes »).

## [1.29.0] — 2026-11-28

### Ajouté
- **Quêtes — missions en mini-terminal** : les Quêtes peuvent désormais proposer des étapes en ligne de commande (mini-terminal simulé avec vrai système de fichiers), en plus des étapes SQL/PL-SQL existantes. Première quête de ce type : « Le signal perdu » (module Linux), une enquête discrète en ligne de commande (dossier caché, fragments de fichier, droits d'accès, nettoyage des traces).

## [1.28.0] — 2026-11-27

### Ajouté
- **Quêtes** : un nouveau système indépendant des formations coachées, avec son propre contact — un personnage encapuchonné qui confie des missions secrètes sous forme de tickets fictifs. Accessible via une section dédiée de chaque module (jamais en pop-up), avec une ambiance visuelle distincte (sombre, suspense, sonore) : dialogue de briefing avant d'accepter une mission, puis parcours de la mission dans une vraie console SQL/PL-SQL simulée. Premières quêtes publiées : six missions pour le module Base de données (Bel-bg).

## [1.27.0] — 2026-11-27

### Ajouté
- Nouveau type d'étape « atelier terminal » dans les formations coachées : un vrai mini-terminal simulé (système de fichiers en mémoire, commandes `cd`, `ls`, `mkdir`, `touch`, `cat`, `echo`, redirections, `chmod`…), avec des missions vérifiées sur l'état réel du shell plutôt que sur un texte figé. Pilote intégré dans la formation « Dompter le terminal » du module Linux (nouvelle leçon « Atelier pratique »).

## [1.26.0] — 2026-11-26

### Ajouté
- Module « Administration sous Linux » : 70 questions de QCM et 51 cartes mémoire supplémentaires, réparties sur les 10 chapitres les moins couverts (Unix/Linux, Vim, sudo/PAM, planification et journaux, paquets, dépannage, disques, LVM/RAID/swap, réseau, sauvegarde), pour rapprocher la densité de questions par chapitre de celle du module « Réseaux avancés ».

## [1.25.0] — 2026-11-25

### Ajouté
- Module « Administration sous Linux » : 6 schémas illustrés (arborescence FHS, décomposition des permissions rwx, séquence de démarrage, étages LVM, authentification SSH par clés, flux stdin/stdout/stderr et pipe), insérés dans les chapitres correspondants.

## [1.24.0] — 2026-11-25

### Ajouté
- Module « Réseaux avancés » : 6 schémas illustrés (OSI/TCP-IP, encapsulation IP/TCP, subnetting, table de routage, VLAN/trunking, dialogue DHCP DORA), insérés dans les chapitres correspondants.

## [1.23.0] — 2026-11-25

### Ajouté
- Module « Réseaux avancés », chapitre 5.6 (Sécurité Wi-Fi) : section « Comprendre les attaques en détail » — mécanique du cassage WPA2-PSK (handshake, PBKDF2, dictionnaire hors ligne), désauthentification forgée, faille WPS, et pourquoi WPA3/SAE y résiste. 6 questions de QCM et 6 cartes mémoire. Pas de commandes d'exploitation : uniquement le principe, pour comprendre la défense.

## [1.22.0] — 2026-11-24

### Ajouté
- Module « Réseaux avancés » : nouveau chapitre 4.5 « Services réseau sous Linux » (SSH, bastion SSH, OpenVPN/WireGuard, DHCP/DNS/NTP côté Linux, DNSSEC, FTP/NFS/SAMBA, supervision Prometheus/Grafana) avec 15 questions de QCM et 10 cartes mémoire.

## [1.21.0] — 2026-11-24

### Modifié
- Interface plus sobre : les émojis du contenu et de l'interface sont masqués (interrupteur `SHOW_EMOJIS` dans `AnimatedEmoji.tsx`). Les modules sont représentés par une pastille d'initiales. Les messages et pseudos écrits par les étudiants gardent leurs émojis.
- Thème clair par défaut ; Auto et Sombre restent des choix dans les paramètres.

## [1.20.1] — 2026-11-24

### Modifié
- Les filières n'ont plus d'emoji : badge sobre avec le code de la filière (page de présentation, inscription, sélecteur de classe, Explorer). Page de présentation allégée (plus de pastilles flottantes).

## [1.20.0] — 2026-11-24

### Ajouté
- Page de présentation `/bienvenue` avant l'inscription : fonctionnement en 3 étapes, aperçus de la révision et du classement, filières, Battle et avantages. Les nouveaux visiteurs y arrivent d'abord ; les habitués vont droit à la connexion.

## [1.19.0] — 2026-11-24

### Ajouté
- Structure multi-filières : IG, GRH, GBA, GFC, GTL, GC, PLAN, STAT, chacune en années 1 à 3. Seule IG3 se divise en spécialités ARI et AIP. Source unique : `content/cursus.json`.
- Inscription : choix de la filière, de l'année et, pour IG3, de la spécialité. Section « Ma classe » dans les paramètres.
- Un classement par classe (IG1, IG2, IG3, GRH1…), avec sélecteur de classe.
- Page « Explorer » : voir les modules et le classement d'une autre classe. Ses modules s'affichent en aperçu (drapeau `OPEN_OTHER_CLASSES` pour les ouvrir).
- Cinq nouveaux thèmes (émeraude, ambre, rose, ardoise, bordeaux), en clair et en sombre.
- Modules rattachés aux classes par `"cursus": ["GRH2"]` ; validation dans `validate-content`.
- Migration `supabase/migration-cursus.sql` à exécuter une fois.

### Modifié
- La Battle ARI contre AIP ne concerne plus que IG3 ; les autres classes la suivent en spectateurs.
- Les comptes existants restent en IG avec leur année et leur spécialité.

### Corrigé
- Le profil ne contourne plus les refus du serveur en écrivant directement dans Supabase.

## [1.18.0] — 2026-11-23

### Ajouté
- Révision espacée adaptative (type SM-2) : chaque question a son propre intervalle et sa propre facilité. Une erreur la ramène à demain et la rend plus fréquente ; les réussites l'espacent (3, 7 jours, puis ×facilité) jusqu'à la sortie de la file après 60 jours. Même algorithme côté serveur (les anciennes données restent compatibles).
- Accueil : « À réviser aujourd'hui » liste tous les modules concernés (questions et cartes), pas seulement le premier.
- Accueil : « Chapitres à renforcer », calculés d'après la maîtrise estimée par chapitre (lissage pour ne pas conclure sur une seule réponse), avec accès direct au QCM du chapitre.

## [1.17.0] — 2026-11-23

### Ajouté
- Mode sombre complet (bleu nuit / violet nuit, jamais noir pur), pour chaque thème. Choix Auto / Clair / Sombre dans Paramètres > Apparence, et bouton rapide dans l'en-tête. Appliqué avant l'affichage, donc sans flash blanc.

### Corrigé
- Sur ordinateur, la barre latérale recouvrait le début du contenu.
- Les champs de saisie des Paramètres n'avaient aucun style (classe `input` manquante).

## [1.16.0] — 2026-11-23

### Ajouté
- Page « Paramètres » dédiée (`/parametres`), ouverte depuis la roue crantée du profil : compte (pseudo validé, année, filière), taille du texte de lecture, notifications, changement de mot de passe, installation, aide, version et déconnexion avec confirmation.

### Modifié
- Le profil ne contient plus de tiroirs Paramètres et Aide : la ligne « Paramètres » ouvre la nouvelle page.

## [1.15.0] — 2026-11-23

### Ajouté
- Module Bases de données Oracle (3ᵉ année) : formation « Les triggers de A à Z » (9 leçons, 15 exercices) : anatomie, 12 types et ordre d'exécution, :OLD / :NEW / WHEN, journal d'audit, règles métier, ORA-04091 et ORA-04092, gestion (USER_TRIGGERS, ENABLE/DISABLE), INSTEAD OF et trigger composé, défi final.

## [1.14.0] — 2026-11-22

### Ajouté
- Notifications : cloche dans l'en-tête, page « Notifications » (boîte de réception avec lu / non lu) et entrée dans le menu.
- Nouveau module ou nouvelle formation : annonce aux étudiants de l'année concernée (push et boîte de réception).
- Classement : en plus de « X t'a dépassé », notification quand on devient n°1 ou qu'on entre sur le podium.
- Rappels de Nimbo après 24 h sans activité, puis à 3, 7 et 14 jours, jamais la nuit, puis silence jusqu'au retour de l'étudiant.
- Route `/api/cron/tick` protégée par `CRON_SECRET`, appelée chaque heure par un workflow GitHub.

### Modifié
- L'invitation à activer les notifications ne parle plus seulement de messages.

## [1.13.0] — 2026-11-22

### Ajouté
- Module Bases de données Oracle (3ᵉ année) : trois nouvelles formations coachées.
  - « Créer sa base : DDL et contraintes » : types, CREATE TABLE, PRIMARY KEY, FOREIGN KEY, CHECK, ALTER, TRUNCATE et DROP (5 leçons, 16 exercices).
  - « Modifier les données : DML et transactions » : INSERT, UPDATE, DELETE, COMMIT, ROLLBACK, SAVEPOINT (5 leçons, 15 exercices).
  - « Les packages PL/SQL » : spécification et corps, public et privé, variables de session, surcharge (4 leçons, 5 exercices).

## [1.12.0] — 2026-11-22

### Ajouté
- Mot de passe oublié : après le clic sur le lien reçu par e-mail, une fenêtre permet de choisir le nouveau mot de passe (jusque-là, aucun écran ne le permettait).

### Modifié
- Connexion : un appareil déjà utilisé ouvre directement l'écran de connexion, sans l'écran de démarrage ni le diaporama. L'écran de démarrage se passe d'un clic.
- Mot de passe oublié : le message indique maintenant qu'un e-mail est envoyé ; l'ancien texte annonçait à tort un mot de passe par défaut.

## [1.11.0] — 2026-11-22

### Ajouté
- Accueil : carte « Pour bien démarrer » (lire un chapitre, faire un QCM, essayer une formation) pour les nouveaux utilisateurs ; elle disparaît quand les trois étapes sont faites ou après 500 XP.

## [1.10.0] — 2026-11-22

### Modifié
- Lecture d'un chapitre : sur mobile, sommaire « Dans ce chapitre » repliable (jusque-là réservé à l'ordinateur).
- Fin de QCM : boutons « Refaire un QCM », « Autres exercices » et « Retour au cours » ; le message « Bravo champion ! » n'apparaît plus quand le score est sous 50 %.

## [1.9.0] — 2026-11-22

### Modifié
- Page Formations : bloc « Reprendre où tu t'es arrêté », recherche, filtre par statut (en cours, à commencer, terminées), et cartes avec résumé, durée, nombre de leçons et barre de progression.

## [1.8.0] — 2026-11-22

### Modifié
- Page d'un module : trois onglets (Cours, S'entraîner, Formations) au lieu d'une longue page. Le cours s'ouvre par défaut ; l'onglet est conservé dans l'adresse (`?tab=`).

## [1.7.0] — 2026-11-22

### Modifié
- Navigation mobile : l'onglet « Cours » (modules) remplace « Actu », qui passe dans l'en-tête.
- Menu latéral regroupé en trois parties : Apprendre, Communauté, Mon espace.
- Accueil : les révisions à faire passent en premier, puis les modules ; Formations et Battle sont regroupées sous « Découvrir ».

### Corrigé
- Accueil : suppression du faux classement « #5 » et du faux compteur « 14 parcours » (valeurs écrites en dur).

## [1.6.0] — 2026-11-22

### Nouveautés
- Deuxième matière de 2ᵉ année : **Programmation web** (IG2) — 13 chapitres (JavaScript, PHP, formulaires, MySQL avec PDO, ReactJS, Laravel), 119 QCM, 59 cartes mémoire et 3 épreuves : le sujet réel « Session normale 2024-2025 » corrigé et 2 épreuves d'entraînement.
- Formation « Du formulaire à la base de données » (3 leçons).

## [1.5.1] — 2026-11-22

### Corrections
- Administration : les statistiques (étudiants, XP, séries, QCM, cartes) sont maintenant lues dans Supabase quand `SUPABASE_SERVICE_ROLE_KEY` est configurée sur le backend ; elles restaient à 0 car la page ne lisait qu'un fichier local.

## [1.5.0] — 2026-11-21

### Nouveautés
- Première matière de 2ᵉ année : **Bases de données** (IG2) — 14 chapitres (Merise, dépendances fonctionnelles, MCD, passage au relationnel, normalisation, algèbre relationnelle, SQL, injections et privilèges), 136 QCM, 70 cartes mémoire et 5 épreuves ENEAM corrigées (SQL exécuté pour vérification).
- Formation « Réussir les requêtes SQL d'examen » (3 leçons, 9 exercices).
- Ce module n'apparaît que pour les étudiants de 2ᵉ année.

## [1.4.0] — 2026-11-21

### Nouveautés
- Battle hebdomadaire ARI contre AIP séparée par année : chaque étudiant voit la Battle de sa 2ᵉ ou 3ᵉ année, avec son propre historique. Migration Supabase : `frontend/supabase/migration-annee.sql` (à rejouer, elle est sans danger).

## [1.3.0] — 2026-11-21

### Nouveautés
- Années d'études : à l'inscription, l'étudiant choisit sa 2ᵉ ou 3ᵉ année, puis sa filière. Les modules, la recherche, les formations et les résultats suivent son année ; les modules des autres années apparaissent verrouillés (accès payant à venir).
- Classement par année (ARI et AIP mélangés) avec un sélecteur pour consulter l'autre année.
- Profil : l'année est modifiable (passage de 2ᵉ en 3ᵉ année), la filière reste verrouillée.
- Les comptes et modules existants passent en 3ᵉ année. Migration Supabase à exécuter : `frontend/supabase/migration-annee.sql`.

## [1.2.0] — 2026-11-20

### Nouveautés
- Réseaux avancés : formation « Bilan de liaison et calculs radio » (5 leçons : dBm, FSPL, bilan de liaison, Fresnel, pointage).

## [1.1.0] — 2026-11-20

### Nouveautés
- Réseaux avancés : nouvelle « Partie 5 · Réseaux sans fil » (7 chapitres : radio et dBm, architecture Wi-Fi, normes 802.11 Wi-Fi 4 à 7, sous-couche MAC, conception WLAN, sécurité WPA3/802.1X, liaisons longue distance), 168 QCM, 56 cartes mémoire et 3 épreuves corrigées.
- IoT : formations « Choisir une technologie réseau », « Concevoir une solution IoT complète » et « Sécurité IoT ».

## [1.0.0] — 2026-11-20

Première version numérotée : état de la plateforme au 20 novembre 2026.

### Nouveautés
- Modules de cours : Internet des Objets (14 chapitres, 609 QCM), Cryptographie et sécurité informatique (30 chapitres, 120 QCM, 100 cartes, 4 épreuves), Réseaux avancés, Intelligence Artificielle, Administration Linux, Bases de données Oracle, Java SE et POO.
- Formations interactives avec exercices corrigés, indices et prérequis cliquables (réseaux, Linux, SQL Oracle, IA, IoT).
- Recherche plein texte dans les cours (`/` ou Ctrl+K).
- Mode hors ligne : précache de toutes les pages, chapitres, QCM et formations.
- Application installable (PWA) avec notifications push et compteur de messages non lus.
- Bandeau « Nouvelle version disponible » avec bouton Actualiser.
- Duels hebdomadaires, avatars personnalisés, thèmes ARI et AIP.

### Sécurité
- Administration protégée par mot de passe, limites de débit, en-têtes de sécurité, CORS configurable.
