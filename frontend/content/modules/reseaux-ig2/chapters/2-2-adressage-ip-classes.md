## 2.2.1 L'adresse IP

Une **adresse IP** (*Internet Protocol*) identifie **chaque machine d'un réseau**. Elle est constituée de **4 octets** séparés par des points : `xxx.xxx.xxx.xxx` (notation décimale pointée). Chaque octet va de **0 à 255** (256 valeurs possibles), soit 32 bits au total.

- Dans un même réseau, chaque machine a **sa propre adresse IP** : deux machines **d'un même LAN** ne peuvent pas avoir la même adresse ;
- deux machines de **deux LAN différents** peuvent, elles, avoir la même adresse (adresses privées).

Une adresse IP se compose de **deux parties** :

| Partie | Nom | Rôle |
|---|---|---|
| **Gauche** | **net-id** (identifiant réseau) | Désigne le **réseau** |
| **Droite** | **host-id** (identifiant machine) | Désigne **l'ordinateur** dans ce réseau |

## 2.2.2 Convertir un octet en binaire

On utilise les puissances de 2 : **128 – 64 – 32 – 16 – 8 – 4 – 2 – 1**. On écrit 1 sous chaque valeur « retenue », 0 sinon.

:::exemple Convertir 153
153 = 128 + 16 + 8 + 1 → `10011001`
(128 ✓, 64 ✗, 32 ✗, 16 ✓, 8 ✓, 4 ✗, 2 ✗, 1 ✓)
:::

| Décimal | Binaire |
|---|---|
| 5 | 00000101 |
| 14 | 00001110 |
| 153 | 10011001 |
| 181 | 10110101 |
| 193 | 11000001 |
| 192 | 11000000 |
| 168 | 10101000 |
| 127 | 01111111 |

## 2.2.3 Les classes d'adresses

Pour faciliter la **localisation** du réseau et éviter les **conflits d'adresses**, les adresses ont été réparties en **classes**. La classe est donnée par **les premiers bits du premier octet**.

| Classe | Bits de tête | 1er octet | net-id | host-id | Masque par défaut | Plage |
|---|---|---|---|---|---|---|
| **A** | `0` | 1 à 126 | **1 octet** | 3 octets | 255.0.0.0 | 1.0.0.0 → 126.255.255.255 |
| **B** | `10` | 128 à 191 | **2 octets** | 2 octets | 255.255.0.0 | 128.0.0.0 → 191.255.255.255 |
| **C** | `110` | 192 à 223 | **3 octets** | 1 octet | 255.255.255.0 | 192.0.0.0 → 223.255.255.255 |
| **D** | `1110` | 224 à 239 | — | — | — | Multidiffusion (*multicast*) |
| **E** | `1111` | 240 à 255 | — | — | — | Réservée |

:::retenir Nombre de réseaux et de machines
- Classe A : **126 réseaux** (1 à 126) de **16 777 214** machines chacun (2²⁴ − 2).
- Classe B : **16 384 réseaux** de **65 534** machines chacun (2¹⁶ − 2).
- Classe C : **2 097 152 réseaux** de **254** machines chacun (2⁸ − 2).
On retire **2 adresses** par réseau : l'**adresse réseau** (tous les bits host à 0) et l'**adresse de diffusion** (tous les bits host à 1).
:::

:::attention Pourquoi pas 0 et 127 en classe A ?
Le réseau **0.0.0.0** est réservé et le réseau **127.0.0.0** est réservé à la **boucle locale** (*loopback*) : la classe A utilisable va donc de **1 à 126**.
:::

## 2.2.4 Adresses particulières

Pour une adresse de classe A comme **5.5.5.5** :

| Élément | Valeur | Explication |
|---|---|---|
| **Adresse réseau** | `5.0.0.0` | Les 24 bits de host à 0 |
| **Adresse machine** (partie host) | `0.5.5.5` | La partie host seule |
| **Adresse de diffusion** | `5.255.255.255` | Les 24 bits de host à 1 : atteint **toutes** les machines du réseau |
| **Boucle locale** | `127.0.0.1` | La machine elle-même (test de la pile TCP/IP) |

## 2.2.5 Adresses privées

Certaines plages ne sont **pas routées sur Internet** : elles servent aux réseaux locaux.

| Plage privée | Classe |
|---|---|
| `10.0.0.0` → `10.255.255.255` | A |
| `172.16.0.0` → `172.31.255.255` | B |
| `192.168.0.0` → `192.168.255.255` | C |

L'adresse `169.254.x.x` est attribuée automatiquement quand une machine n'obtient pas d'adresse (APIPA).

## 2.2.6 Pourquoi un réseau mondial est-il de classe A et non C ?

Parce qu'un réseau de **classe C** ne peut contenir que **254 ordinateurs** au maximum, ce qui ne convient pas à un réseau mondial qui regroupe des milliards de machines. Le réseau de classe A offre plus de 16 millions d'adresses de machines.

:::attention Erreurs fréquentes dans les corrigés
- Le premier octet d'une adresse de classe A va de **1 à 126**, pas « de 1 à 255 » pour toutes les adresses.
- La classe C se termine à **223.255.255.255**, non à « 255.255.255.0 ».
- L'adresse de diffusion se termine par **255** (pas « 225 »).
- Aujourd'hui, les classes sont remplacées par l'adressage **sans classe (CIDR/VLSM)** : le découpage en réseaux se fait avec des **masques de longueur variable**. Les classes restent au programme comme base historique (voir le module IG3).
:::

:::examen Questions types
« 153.14.0.0 vaut en binaire … ; de quelle classe ? » → `10011001.00001110.00000000.00000000`, classe **B** (le premier octet commence par `10`). · « Donnez l'adresse réseau, de diffusion et de boucle locale pour 5.5.5.5. »
:::
