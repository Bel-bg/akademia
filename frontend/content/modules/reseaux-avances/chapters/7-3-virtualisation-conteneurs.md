La virtualisation et la conteneurisation sont les deux techniques qui permettent de mutualiser un parc de serveurs physiques : un serveur unique n'utilise en moyenne que 15 % de ses capacités, la virtualisation permet d'en héberger plusieurs systèmes d'exploitation dessus, réduisant les coûts (investissements, exploitation, électricité) tout en gagnant en souplesse (instantanés, redéploiement rapide en cas de sinistre).

## 7.3.1 Les bases de la virtualisation

Virtualiser un serveur demande d'**émuler** tous ses composants matériels (disque, carte réseau, mémoire, processeur…) pour faire coexister plusieurs instances sans qu'elles n'interfèrent entre elles, tout en contrôlant strictement l'accès à la mémoire de chacune. La couche logicielle qui assure ces fonctions s'appelle l'**hyperviseur**.

Il existe deux types d'hyperviseur :

| Type | Principe | Exemples |
|---|---|---|
| **Type 1** (natif, *bare metal*) | S'exécute directement sur le matériel, c'est un noyau hôte allégé et optimisé (exploite les instructions de virtualisation matérielle AMD-V / Intel VT) | Proxmox, Xen, VMware ESXi, Hyper-V, **KVM** |
| **Type 2** (hébergé) | S'exécute comme un logiciel à l'intérieur d'un système d'exploitation existant, qui lui fournit la gestion des ressources matérielles | VirtualBox, VMware Workstation, VirtualPC |

Terminologie à connaître : le **serveur physique** est l'« hôte » (*host*), chaque **machine virtuelle** (VM) est un « invité » (*guest*). On parle de **nested virtualization** quand on virtualise un hyperviseur à l'intérieur d'un autre hyperviseur. Une VM consomme des ressources dédiées (CPU/RAM, disque, réseau) ; dans un déploiement de production, on prévoit généralement 3 réseaux séparés pour un hyperviseur : un réseau de **production/service**, un réseau de **stockage/réplication**, et un réseau de **gestion/management**.

## 7.3.2 KVM, QEMU et libvirt

Sous Linux, la pile de virtualisation de référence associe trois briques :

- **KVM** (*Kernel-based Virtual Machine*) : un module du noyau Linux qui transforme celui-ci en hyperviseur de type 1, en s'appuyant sur les instructions de virtualisation matérielle du processeur ;
- **QEMU** : l'émulateur qui simule le matériel (architecture, carte réseau virtio, disque…) et accélère l'exécution via KVM quand c'est possible. `qemu-img` gère les images disque (formats `raw` et `qcow2`, ou directement un volume LVM) ;
- **libvirt** : une API/démon qui uniformise l'administration de plusieurs hyperviseurs (KVM/QEMU, Xen, VMware…) derrière un même jeu d'outils.

Outils en ligne de commande bâtis sur libvirt :

| Outil | Rôle |
|---|---|
| `virsh` | CLI principale pour administrer les VM (start/shutdown/destroy/undefine/list/console…) |
| `virt-install` | création d'une nouvelle VM |
| `virt-manager` | client graphique d'administration |
| `virt-viewer` | client graphique pour accéder à la console d'une VM |
| `virt-clone` | clonage d'une VM existante |
| `virt-top` | supervision des performances des VM (équivalent de `top`) |

Quelques commandes `virsh` courantes : `virsh list --all` (lister toutes les VM), `virsh start vm1` / `virsh shutdown vm1` / `virsh destroy vm1` (extinction immédiate), `virsh reboot vm1`, `virsh autostart vm1` (démarrage automatique au boot de l'hôte), `virsh undefine vm1 --remove-all-storage` (supprimer la VM et son disque).

Avant d'installer KVM, on vérifie que le processeur supporte la virtualisation matérielle : `grep -E 'svm|vmx' /proc/cpuinfo` (`vmx` = Intel VT, `svm` = AMD-V).

## 7.3.3 La conteneurisation (Docker)

Contrairement à une VM, un **conteneur** ne virtualise pas un matériel complet : il isole un processus (espaces de noms, cgroups) en partageant le noyau de l'hôte, ce qui le rend beaucoup plus léger et rapide à démarrer qu'une VM.

- **Image** : un modèle immuable (fichier `Dockerfile`), empilé en couches, à partir duquel on instancie des conteneurs (`docker build`, `docker pull`) ;
- **Conteneur** : une instance en cours d'exécution d'une image (`docker run`, `docker ps`, `docker stop`) ;
- **Volume** : un espace de stockage persistant, en dehors du système de fichiers éphémère du conteneur, pour que les données survivent à la suppression du conteneur (`docker volume create`, ou montage direct `-v /chemin/hote:/chemin/conteneur`) ;
- **docker-compose** : décrit, dans un fichier YAML, plusieurs conteneurs liés entre eux (ex. un serveur web + sa base de données + son cache) et leurs réseaux/volumes, pour les démarrer ensemble avec une seule commande (`docker compose up`).

## 7.3.4 Virtualisation en grappe : Ganeti et Proxmox

Au-delà d'un seul hyperviseur, un datacenter doit gérer un **parc** de serveurs de virtualisation en grappe (*cluster*), avec haute disponibilité et migration des VM d'un hôte à l'autre.

- **Ganeti** : un gestionnaire de cluster de virtualisation développé par Google, construit par-dessus KVM ou Xen, en ligne de commande, conçu pour rester simple et robuste sur un nombre de nœuds modéré (sans dépendance à une base de données externe).
- **Proxmox VE** : une plateforme de virtualisation open source avec une interface web complète, combinant hyperviseur KVM (VM complètes) et conteneurs LXC (conteneurs système légers), avec gestion de cluster, haute disponibilité, sauvegardes et stockage partagé intégrés — une alternative largement utilisée à VMware vSphere.

**Retenir l'arbitrage clé d'un examen** : une VM (KVM/QEMU) isole totalement un système d'exploitation invité (utile pour faire tourner un OS différent de l'hôte, ou pour un isolement fort) ; un conteneur (Docker/LXC) partage le noyau de l'hôte et démarre en quelques secondes (utile pour déployer rapidement une application) ; Ganeti et Proxmox ajoutent une couche de gestion de cluster par-dessus ces hyperviseurs pour administrer plusieurs machines physiques comme un seul pool de ressources.
