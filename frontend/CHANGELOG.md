# Journal des changements d'Akademia

Format : `MAJEUR.MINEUR.CORRECTIF`. MAJEUR = refonte ou changement qui casse quelque chose ; MINEUR = nouveauté visible (module, formation, fonctionnalité) ; CORRECTIF = correction ou retouche de contenu.
Les nouveautés en cours s'écrivent sous « Non publié » ; la commande `npm run release -- minor` les range sous un nouveau numéro.

## [Non publié]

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
