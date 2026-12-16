## 1.4.1 Les supports de transmission

Un **support de transmission** est le milieu physique (ou radio) par lequel circulent les données.

| Support | Signal | Caractéristiques |
|---|---|---|
| **Paire torsadée** | Électrique | Fils de cuivre **torsadés par paires** pour limiter les interférences ; connecteur **RJ45** ; très utilisée en réseau local |
| **Câble coaxial** | Électrique | Un **conducteur central** (l'âme) entouré d'un isolant puis d'un **blindage** qui protège le signal des parasites |
| **Fibre optique** | **Lumineux** | Très haut débit, grande portée, **insensible aux perturbations électromagnétiques** |
| **Ondes radio, Wi-Fi, laser, satellite** | Ondes | Sans fil : mobilité, mais sensible aux obstacles et aux interférences |

:::retenir Les liaisons Internet ne passent pas que par du cuivre
Elles passent aussi par la **fibre optique**, les **signaux radio**, le **laser** ou le **satellite**. L'affirmation « les liaisons Internet se font seulement via des lignes de cuivre » est **fausse**.
:::

## 1.4.2 UTP ou STP ?

| | **UTP** (*Unshielded Twisted Pair*) | **STP** (*Shielded Twisted Pair*) |
|---|---|---|
| **Blindage** | Aucun : paires torsadées non blindées | Paires entourées d'un **écran en aluminium** |
| **Protection contre les perturbations électromagnétiques** | Faible | **Meilleure** |
| **Prix** | Moins cher | **Plus cher** (blindage) |

Une connexion **RJ45** utilise un câble à **4 paires torsadées** (et **non** une « paire torsadée téléphonique » à une ou deux paires). Pour un milieu très perturbé par des parasites électromagnétiques, on choisit le **STP**, le **coaxial** ou la **fibre** (et non la paire téléphonique ordinaire).

## 1.4.3 Pourquoi la fibre élimine-t-elle les courts-circuits ?

Parce que le signal véhiculé est un **signal lumineux** et non un courant électrique : il n'y a donc **pas de court-circuit** ni de sensibilité aux perturbations électromagnétiques.

## 1.4.4 Câble coaxial : l'âme et le blindage

Dans un câble coaxial, l'**âme** est le **conducteur central** qui **transporte** le signal. C'est le **blindage** qui **protège** les données transmises contre les parasites. Dire que « l'âme protège les données » est donc faux.

## 1.4.5 Les équipements réseau

| Équipement | Rôle |
|---|---|
| **Carte réseau** (NIC) | Interface qui connecte une machine au réseau ; possède une adresse physique (MAC) |
| **Concentrateur** (*hub*) | Répète le signal vers **tous** les ports (ancien) |
| **Commutateur** (*switch*) | Envoie les trames **uniquement vers le port concerné** |
| **Routeur** | **Relie des réseaux différents** et **achemine** les paquets vers leur destination ; indispensable sur Internet |
| **Modem** | Convertit le numérique en analogique et inversement |
| **Modem-câble** | Deux connexions : **coaxial** (vers le réseau câblé) et **Ethernet RJ45** (vers la carte réseau) |
| **Pare-feu** (*firewall*) | **Protège un réseau contre les intrusions externes non autorisées** ; il ne sert pas « à se connecter » à un réseau local |
| **Proxy** | Machine **intermédiaire entre le web et les ordinateurs d'un réseau local** ; filtre, met en cache |

:::attention Connexion par satellite
Une connexion par satellite peut fonctionner **dans les deux sens** (émission et réception). Elle n'est pas limitée à un seul sens.
:::

:::attention Le modem-câble
Il relie **le réseau câblé** (par le **coaxial**) à **la carte réseau** de l'ordinateur (par **Ethernet RJ45**). Les deux autres combinaisons (coaxial-coaxial, RJ45-RJ45) ne décrivent pas un modem-câble.
:::

:::examen Questions types
« Pourquoi un câble STP est-il plus cher qu'un câble UTP ? » → blindage en aluminium autour des paires. · « Quel est le rôle d'un routeur ? d'un pare-feu ? d'un proxy ? »
:::
