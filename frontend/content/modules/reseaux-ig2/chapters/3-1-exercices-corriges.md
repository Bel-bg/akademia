## 3.1.1 Comment utiliser ce chapitre

Ce chapitre reprend les **exercices et QCM du cours** avec leurs **corrigés**, en signalant les corrections apportées quand le corrigé d'origine contient une erreur. Essaie toujours de répondre **avant** de lire la réponse.

## 3.1.2 Questions de cours (réponses brèves)

**1. Qu'est-ce qu'un modem ?**
Modem = **Mo**dulateur/**Dém**odulateur : il convertit les signaux **numériques en analogiques et vice versa**. Il sert à relier des ordinateurs distants via une ligne téléphonique.

**2. Qu'est-ce qu'un protocole réseau ?**
Un ensemble de **règles et de procédures** (un langage) utilisé par les ordinateurs d'un réseau pour communiquer (émettre et recevoir des données).

**3. Qu'est-ce qu'une adresse IP et à quoi sert-elle ?**
IP = *Internet Protocol*. Ensemble de **4 octets** notés `xxx.xxx.xxx.xxx`. Elle permet aux ordinateurs de **se reconnaître** : chaque machine d'un réseau a sa propre adresse.

**4. Quelles sont les classes d'adresses IP et comment les distinguer ?**

| Classe | Début du 1er octet | Plage | net-id / host-id |
|---|---|---|---|
| A | `0` | 1.0.0.0 → 126.255.255.255 | 1 octet / 3 octets |
| B | `10` | 128.0.0.0 → 191.255.255.255 | 2 octets / 2 octets |
| C | `110` | 192.0.0.0 → 223.255.255.255 | 3 octets / 1 octet |

**5. Citer les différentes topologies réseau.**
Bus, anneau, arbre, étoile, maillée.

**6. Qu'est-ce qui caractérise une imprimante réseau ?**
Elle possède une **carte réseau** et sa **propre adresse IP**, contrairement à une imprimante reliée via un ordinateur, qui utilise l'adresse de cet ordinateur.

**7. Pourquoi un câble STP est-il plus cher qu'un câble UTP ?**
Chaque paire du STP est entourée d'un **écran en aluminium** qui protège le signal contre les perturbations électromagnétiques ; l'UTP n'en a pas.

**8. Pourquoi la fibre optique élimine-t-elle les courts-circuits ?**
Le signal est **lumineux**, et non électrique.

**9. Pourquoi fragmente-t-on un message en paquets ?**
Pour faciliter son transport : les paquets empruntent des chemins différents selon l'encombrement et sont **ré-ordonnés** à l'arrivée.

**10. Pourquoi a-t-on réparti les adresses en classes ?**
Pour **faciliter la localisation** du réseau et **éviter les conflits** d'adresses IP.

**11. Pourquoi un réseau mondial doit-il être de classe A et non de classe C ?**
Une classe C ne contient que **254 machines**.

**12. Les ordinateurs d'un réseau doivent-ils tous avoir le même système d'exploitation ?**
**Non.** Exemple : sur Internet cohabitent Windows, Linux, macOS…

**13. Comment appelle-t-on l'ensemble de programmes utilisés pour communiquer ?**
Les **protocoles de communication** (exemple : TCP/IP).

**14. Qu'est-ce qu'un réseau informatique et à quoi sert-il ?**
Un ensemble d'ordinateurs (éventuellement dispersés) qui communiquent à travers des **supports de transmission** pour **partager des données et des ressources matérielles**.

**15. Que signifient LAN, WAN, Internet, HTTP, FTP, TCP/IP ?**
LAN : réseau local · WAN : réseau étendu (LAN reliés par routeurs) · Internet : réseau mondial, réseau des réseaux · HTTP : *HyperText Transfer Protocol* · FTP : *File Transfer Protocol* · TCP/IP : *Transmission Control Protocol / Internet Protocol*.

**16. Quelles sont les parties d'une adresse IP ?**
À gauche le **net-id** (réseau), à droite le **host-id** (ordinateur).

## 3.1.3 Exercice 2 : décomposer une URL

`http://ftp.monentreprise.net:8080/service/client.html`

| Élément | Réponse |
|---|---|
| FQDN | `ftp.monentreprise.net` |
| Protocole | `http` |
| Port | `8080` |
| Nom de domaine | `monentreprise.net` |
| Classification du domaine | `net` |
| Chemin d'accès | `service/client.html` |
| Nom de l'organisation | `monentreprise` |

## 3.1.4 Exercice 3 : adresse 5.5.5.5 (classe A)

| Question | Réponse |
|---|---|
| Adresse machine | `0.5.5.5` |
| Adresse réseau | `5.0.0.0` |
| Adresse de boucle locale | `127.0.0.1` |
| Adresse de diffusion | `5.255.255.255` |

## 3.1.5 Exercice 4 : l'URL `https://www.google.fr`

| Question | Réponse |
|---|---|
| Nom de domaine | `google.fr` |
| Protocole | `https` |
| FQDN | `www.google.fr` |
| Organisation | `google` |
| Port | **443** (par défaut pour HTTPS) |

:::attention Correction du corrigé d'origine
Le corrigé écrit « 80 (par défaut) ». Le port 80 est celui de **HTTP** ; pour **HTTPS**, le port par défaut est **443**.
:::

## 3.1.6 Exercice 5 : compléter

| N° | Énoncé | Réponse |
|---|---|---|
| 1 | Les lignes de transmission, de réception et de commande sont groupées pour former… | des **bus** |
| 2 | Une instruction se compose de… | le **code opération** et les **opérandes** |
| 3 | Intranet signifie… | réseau **local** (LAN) |
| 4 | Internet signifie… | réseau **mondial**, réseau des réseaux |
| 5 | Dans un réseau, les ordinateurs se distinguent par… | leur **adresse IP** |
| 6 | L'adresse IP se compose de deux parties : | **net-id** et **host-id** |
| 7 | Les réseaux de types différents sont appelés… | réseaux **hétérogènes** |
| 8 | La première partie (gauche) désigne… | l'**identifiant réseau** (net-id) |
| 9 | La seconde partie (droite) désigne… | l'**identifiant machine** (host-id) |
| 10 | 153.14.0.0 en binaire | `10011001.00001110.00000000.00000000` → classe **B** |
| 11 | 181.14.0.0 en binaire | `10110101.00001110.00000000.00000000` → classe **B** |
| 12 | 193.14.0.0 en binaire | `11000001.00001110.00000000.00000000` → classe **C** |
| 13 | Le nom de domaine est composé de… | **nom de l'organisation** et **classification du domaine** |
| 17 | La machine intermédiaire entre le web et le réseau local | le **proxy** |
| 18 | Pour envoyer un message à plusieurs personnes | champs **À**, **CC** ou **CCI** |
| 19 | Les routeurs sont utilisés dans une topologie… | en **étoile** ou **maillée** (Internet) |
| 20 | 153.14.0.0 est de classe… parce que… | **B** : 153 = `10011001`, le net-id débute par les bits `10` |
| 23 | Réseau local (intranet) aussi appelé | **LAN** |
| 24 | Réseau mondial (Internet) aussi appelé | **WAN** |
| 26 | Message à plusieurs sans que les destinataires voient les adresses | champ **CCI** : copie carbone invisible |
| 27 | Internet est un réseau de topologie… | **maillée** |

## 3.1.7 QCM 1 : vrai ou faux (justifier si faux)

| Affirmation | Réponse | Justification |
|---|---|---|
| Une connexion ADSL nécessite une ligne spécialisée | **Faux** | Elle utilise la liaison standard (ligne téléphonique) |
| Les liaisons Internet se font seulement via des lignes de cuivre | **Faux** | Aussi fibre optique, radio, laser, satellite |
| Ethernet, Token Ring, FDDI, ATM sont des périphériques réseau | **Faux** | Ce sont des technologies (normes) de réseau, non des périphériques |
| Le diamètre du câble détermine le type de technologie Ethernet | **Faux** | C'est le type de câble (coaxial, paire torsadée, fibre) |
| Dans une topologie en anneau, deux machines peuvent émettre en même temps (collision) | **Faux** | Les règles d'accès (jeton) évitent ce cas |
| ATM est un mode de transfert de données synchrone | **Faux** | Il est **asynchrone** |
| Les routeurs facilitent l'acheminement d'un message sur Internet | **Vrai** | |
| Un pare-feu permet de se connecter à un réseau local | **Faux** | Il protège un réseau contre les intrusions non autorisées |
| Un moteur de recherche permet d'envoyer et de recevoir des messages | **Faux** | Il permet de faire des recherches sur Internet |
| Dans un réseau, les ordinateurs doivent tous être des PC | **Faux** | Types différents possibles (PC, Mac…) |
| Un WAN est un réseau local | **Faux** | Réseau **étendu** |
| Dans un réseau poste à poste, les ordinateurs sont à la fois serveurs et clients | **Vrai** | |
| Une connexion RJ45 nécessite une paire torsadée téléphonique | **Faux** | Câble à **4 paires** torsadées |
| La paire téléphonique est mieux conçue pour un milieu perturbé | **Faux** | Un câble blindé (STP), le coaxial ou la fibre le sont mieux |
| L'âme du câble coaxial protège les données | **Faux** | C'est le **blindage** |
| Le plus performant des serveurs est le serveur d'applications | **Faux** | Aucun type n'est « le plus performant » en soi |
| Dans un réseau poste à poste, les ordinateurs sont soit serveurs soit clients | **Faux** | Ils sont les deux à la fois |
| OSI et TCP/IP sont deux modèles d'interconnexion | **Vrai** | |
| Un réseau d'université se connecte à Internet par un proxy | **Vrai** | Courant dans les réseaux d'établissement |
| Dans un réseau, les ordinateurs peuvent être de types différents | **Vrai** | |
| Un LAN est un réseau local | **Vrai** | |

## 3.1.8 QCM 2 : cocher la ou les bonne(s) réponse(s)

| Question | Bonne(s) réponse(s) |
|---|---|
| Le modem… | convertit les signaux numériques en analogiques et vice versa ; (il relie deux PC via la ligne téléphonique) |
| Un modem-câble a deux types de connexions : | **coaxial** (vers le réseau câblé) et **Ethernet RJ45** (vers la carte réseau) |
| Un réseau permet le partage de… | fichiers, applications, connexion Internet, **ressources** (tout, pas « seulement » un type) |
| Un serveur réseau… | **gère le réseau**, **protège le réseau**, **partage ses ressources** |
| Un réseau WAN… | **interconnecte plusieurs réseaux** (il ne repose pas sur un seul ordinateur central) |
| Internet est un réseau de type… | **WAN** |
| Panne d'une machine ou de l'équipement central | **Anneau** : tout le réseau en panne ; **étoile** : tout le réseau en panne si l'équipement central tombe ; **bus** : la panne d'une machine n'arrête pas le réseau |
| Les adresses destinées aux petits réseaux | classe **C** |
| Dans un LAN, deux machines… | **ne peuvent pas** avoir la même adresse IP ; dans **deux LAN différents**, elles **peuvent** |
| Classe A | **1 octet** pour le réseau ; classe B : **2 octets** |
| WAN signifie | réseau **étendu** (mondial pour Internet) |
| Les ordinateurs se distinguent par | leur **adresse IP** |
| L'adresse IP se compose de | **Net Id** et **Host Id** |

:::attention Deux corrections importantes
- La question « Dans un réseau de classe A, l'adresse IP réserve 3 octets pour le réseau » est **fausse** : la classe A réserve **1 octet** pour le réseau et 3 pour les machines.
- Dans un exercice de ce type, le piège est de mélanger classe et nombre d'octets de net-id : retiens **A = 1, B = 2, C = 3**.
:::
