## 1.2.1 Deux grandes architectures

On distingue deux façons d'organiser les rôles entre les machines d'un réseau :

| | **Poste à poste** (*peer to peer*, P2P) | **Client-serveur** (réseau « lourd ») |
|---|---|---|
| **Principe** | Chaque machine est **à la fois client et serveur** | Un ou plusieurs **serveurs** dédiés servent les **clients** |
| **Administration** | Décentralisée, chacun gère ses ressources | Centralisée sur le serveur |
| **Coût** | Faible : pas de serveur dédié | Plus élevé (serveur, licences, administrateur) |
| **Sécurité** | Faible et dispersée, mais la panne d'une machine ne bloque pas tout | Plus élevée : on protège **un point central** |
| **Taille adaptée** | Petits réseaux (domicile, petit bureau) | Moyens et grands réseaux (entreprise, école) |
| **Point faible** | Difficile à sécuriser et à sauvegarder | Si le serveur tombe, le service est interrompu |

:::retenir Pourquoi le réseau client-serveur est-il plus sécurisé ?
Il repose sur un **ordinateur central** qui dessert les clients : on peut concentrer sur lui les protections (pare-feu, comptes, sauvegardes, mises à jour). Dans un réseau poste à poste, chaque machine est à la fois serveur et client : il y a **autant de points à protéger que de machines**, même si l'altération de l'une n'affecte pas tout le réseau.
:::

:::attention Ne pas confondre
- **Poste à poste / pair à pair** (*peer to peer*) : architecture où chaque machine joue les deux rôles. Dans un tel réseau, les ordinateurs **sont à la fois serveurs et clients** : ils ne sont pas « soit serveurs, soit clients ».
- **Liaison point à point** : liaison directe entre deux équipements. C'est une notion de support, pas d'architecture de service.
:::

## 1.2.2 Les serveurs réseau

Un serveur réseau **gère le réseau, protège le réseau et partage ses ressources**. Selon le service rendu, on parle de :

| Serveur | Rôle |
|---|---|
| **Serveur de fichiers** | Stocke et partage les fichiers |
| **Serveur d'impression** | Gère la file d'impression |
| **Serveur d'applications** | Héberge des applications utilisées par les clients |
| **Serveur de messagerie** | Envoie et reçoit les courriers électroniques |
| **Serveur web** | Sert les pages web (HTTP/HTTPS) |
| **Serveur proxy** | Intermédiaire entre le réseau local et le web |
| **Serveur DNS** | Traduit les noms de domaine en adresses IP |

:::attention « Le plus performant des serveurs est le serveur d'applications » : faux
Aucun type de serveur n'est « le plus performant » : tout dépend de la **charge** et du **service** attendu. La performance relève du matériel et du dimensionnement, pas du nom du service.
:::

## 1.2.3 Imprimante réseau ou imprimante partagée ?

| | Imprimante **réseau** | Imprimante **partagée via un PC** |
|---|---|---|
| **Raccordement** | Directement au réseau (câble ou Wi-Fi) | Reliée à un ordinateur (USB…) qui la partage |
| **Carte réseau** | **Oui** | Non |
| **Adresse IP** | **Propre à l'imprimante** | Celle de l'ordinateur qui la partage |
| **Dépendance** | Indépendante | Il faut que le PC soit allumé |

:::examen Question type
« Le niveau de sécurité est plus élevé dans un réseau client-serveur que dans un réseau poste à poste : expliquez. » → un ordinateur central, bien protégé, dessert les clients ; chaque machine d'un réseau poste à poste est à la fois client et serveur donc plus difficile à sécuriser.
:::
