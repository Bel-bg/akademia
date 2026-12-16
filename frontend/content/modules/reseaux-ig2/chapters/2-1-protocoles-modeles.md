## 2.1.1 Qu'est-ce qu'un protocole réseau ?

Un **protocole réseau** est un **ensemble de règles et de procédures** (un « langage ») utilisé par les ordinateurs d'un réseau pour **communiquer entre eux** : émettre et recevoir des données. L'ensemble des programmes qui appliquent ces règles s'appelle les **protocoles de communication** ; l'exemple type est **TCP/IP**.

C'est parce qu'ils parlent le même protocole que des machines **de types et de systèmes différents** peuvent échanger.

## 2.1.2 Pourquoi découper un message en paquets ?

Sur Internet, un message n'est pas envoyé d'un seul bloc : il est **fragmenté en petits paquets**.

- Les paquets sont **plus faciles à transporter** ;
- ils peuvent **emprunter des chemins différents** selon l'encombrement du réseau et arriver plus vite ;
- à destination, ils sont **ré-ordonnés et rassemblés** pour reconstituer le message d'origine ;
- si un paquet est perdu, on ne retransmet que lui, pas tout le message.

## 2.1.3 Deux modèles d'interconnexion : OSI et TCP/IP

**OSI** et **TCP/IP** sont **deux modèles d'interconnexion de réseaux** : ils découpent la communication en **couches**, chacune ayant un rôle précis.

| N° OSI | Couche OSI | Couche TCP/IP | Exemples |
|---|---|---|---|
| 7 | Application | **Application** | HTTP, HTTPS, FTP, SMTP, DNS |
| 6 | Présentation | | Format, chiffrement |
| 5 | Session | | Ouverture/maintien de sessions |
| 4 | Transport | **Transport** | TCP, UDP |
| 3 | Réseau | **Internet** | IP, ICMP |
| 2 | Liaison de données | **Accès réseau** | Ethernet, Wi-Fi, adresse MAC |
| 1 | Physique | | Câbles, signaux |

:::retenir À retenir
**OSI** : 7 couches (modèle théorique de référence). **TCP/IP** : 4 couches (modèle réellement utilisé sur Internet). Mnémotechnique des 7 couches, de bas en haut : **P**hysique, **L**iaison, **R**éseau, **T**ransport, **S**ession, **P**résentation, **A**pplication.
:::

## 2.1.4 Les protocoles à connaître

| Protocole | Signification | Rôle | Port par défaut |
|---|---|---|---|
| **HTTP** | *HyperText Transfer Protocol* | Transfert des pages web | 80 |
| **HTTPS** | HTTP sécurisé (TLS) | Pages web chiffrées | **443** |
| **FTP** | *File Transfer Protocol* | Transfert de fichiers | 21 |
| **SMTP** | *Simple Mail Transfer Protocol* | Envoi de courriers | 25 (587) |
| **POP3 / IMAP** | | Réception de courriers | 110 / 143 |
| **DNS** | *Domain Name System* | Noms de domaine ↔ adresses IP | 53 |
| **TCP/IP** | *Transmission Control Protocol / Internet Protocol* | Ensemble de protocoles d'Internet | — |

:::attention TCP/IP n'est pas « deux parties TCP et IP » pour l'adresse
Une adresse IP se compose de **deux parties : net-id et host-id**, et non de « TCP » et « IP ». TCP/IP est le nom du **jeu de protocoles**, pas une division de l'adresse.
:::

:::exemple Le trajet d'une page web
1. Tu tapes une adresse dans le navigateur.
2. Le **DNS** traduit le nom en adresse IP.
3. Ton navigateur ouvre une connexion **TCP** vers le serveur (port 80 ou 443).
4. Il envoie une requête **HTTP/HTTPS**, le serveur répond par la page, découpée en **paquets IP**.
:::

Pour approfondir TCP, UDP, le routage, VLAN, NAT et la sécurité, voir le module « Réseaux avancés » (IG3).

:::examen Questions types
« Qu'est-ce qu'un protocole réseau ? » · « Que signifient HTTP, FTP, TCP/IP ? » · « Pourquoi fragmente-t-on un message en paquets ? » · « OSI et TCP/IP sont-ils deux protocoles ? » (non : deux modèles d'interconnexion).
:::
