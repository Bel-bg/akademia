## a.1 Cartographie du cours

| Séance | Thème | Ce qu'il faut savoir faire |
|---|---|---|
| 1 | Notions de réseau | Définir réseau, LAN/WAN/Internet, intranet, modem |
| 2 | Architectures | Comparer poste à poste et client-serveur, justifier la sécurité |
| 3 | Topologies | Décrire bus, anneau, étoile, arbre, maillée ; prédire les pannes |
| 4 | Supports et équipements | Choisir un support (UTP, STP, coaxial, fibre) ; rôle de routeur, pare-feu, proxy |
| 5 | Protocoles | Protocole, paquets, OSI et TCP/IP, HTTP/FTP/DNS |
| 6 | Adressage IP | Binaire, classes, adresse réseau, diffusion, boucle locale |
| 7 | Internet et Web | Décomposer une URL, DNS, messagerie (CC/CCI), moteur de recherche |

## a.2 Les 12 réflexes d'examen

1. **WAN ≠ réseau local** : c'est un réseau étendu.
2. **Poste à poste** : chaque machine est **à la fois client et serveur**.
3. **Étoile** : panne de l'équipement central = tout le réseau tombe ; **anneau** : une panne peut tout interrompre ; **maillée** : très fiable ; **Internet est maillé**.
4. **STP** plus cher que **UTP** à cause du **blindage**.
5. **Fibre** : signal lumineux, pas de court-circuit.
6. **Âme** (coaxial) transporte, **blindage** protège.
7. **Ethernet, Token Ring, FDDI, ATM** : technologies réseau, pas des périphériques ; **ATM est asynchrone**.
8. **IP = net-id + host-id** ; classes **A = 1 octet de réseau, B = 2, C = 3**.
9. **Premiers bits** : A `0`, B `10`, C `110`.
10. **Adresse réseau** = bits host à 0 ; **diffusion** = bits host à 1 ; **boucle locale** = 127.0.0.1.
11. **URL** : protocole, FQDN, nom de domaine, organisation, classification, port, chemin. **HTTPS = port 443**.
12. **CCI** pour cacher les destinataires ; **proxy** entre le web et le réseau local ; **pare-feu** contre les intrusions.

## a.3 Méthode pour convertir une adresse en binaire

1. Écris la grille **128 64 32 16 8 4 2 1** sous chaque octet.
2. Retire de l'octet la plus grande valeur possible, mets 1, continue.
3. Complète avec des 0.
4. **Lis les premiers bits** du premier octet pour la classe : `0` → A, `10` → B, `110` → C.

:::exemple 193.14.0.0
193 = 128 + 64 + 1 → `11000001` ; commence par `110` → **classe C**.
:::

:::attention Ce que le dépôt ne contient pas encore
Le fichier `Réseau.md`, le support « Les réseaux de zéro », l'exposé sur Cisco Packet Tracer et la session normale étaient vides au moment de la rédaction. Ce module s'appuie sur le **PDF « Réseau.pdf »** du Drive (exercices et corrigés sur les fondamentaux) complété par les connaissances classiques du programme ; les épreuves incluses sont des **sujets d'entraînement originaux**. Dès que ces documents sont disponibles, ils peuvent être intégrés.
:::
