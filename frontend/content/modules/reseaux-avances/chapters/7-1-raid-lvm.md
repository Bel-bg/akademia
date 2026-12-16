Un administrateur réseau avancé doit aussi savoir organiser le **stockage** des serveurs qu'il déploie : partitionner un disque, choisir un système de fichiers, tolérer la panne d'un disque avec le **RAID**, et redimensionner un volume à chaud avec **LVM**. Ce chapitre couvre ces bases, indispensables derrière tout serveur DNS, DHCP ou de fichiers vu dans les parties précédentes.

## 7.1.1 Disques et partitions

Un disque (`/dev/sda`, `/dev/nvme0n1`…) se découpe en **partitions**. Deux grands systèmes de partitionnement existent :

- **MBR** (*Master Boot Record*) : historique, limité à **4 partitions primaires** (ou 3 primaires + 1 étendue contenant des partitions logiques), disques ≤ 2 To ;
- **GPT** (*GUID Partition Table*) : moderne, jusqu'à 128 partitions, disques > 2 To, requis pour l'UEFI.

Chaque partition reçoit un **système de fichiers** (*filesystem*) lors du formatage (`mkfs.ext4`, `mkfs.xfs`…) :

| Filesystem | Usage typique |
|---|---|
| **ext2 / ext3 / ext4** | Linux classique ; ext3/ext4 ajoutent la journalisation (`ext4` est le défaut actuel, redimensionnable à chaud avec `resize2fs`) |
| **xfs** | Linux, très performant sur les gros volumes, utilisé par défaut sur certaines distributions serveur |
| **FAT32 / NTFS** | Windows ; NTFS gère les droits ACL, FAT32 est limité à des fichiers de 4 Go |
| **iso9660** | Images disque (CD/DVD, `.iso`) |
| **NFS / CIFS (Samba)** | Systèmes de fichiers **réseau** : le disque physique est distant, monté localement comme un système de fichiers normal |

Quelques pseudo-systèmes de fichiers que l'on retrouve sous Linux (ils n'occupent pas de disque, ils exposent des informations du noyau) :

- **`/proc`** : informations sur les processus et le noyau en cours d'exécution ;
- **`/sys`** : informations sur le matériel détecté, piloté par **udev** ;
- **tmpfs** : système de fichiers en **RAM**, son contenu est perdu au redémarrage (utilisé pour `/tmp` sur de nombreuses distributions) ;
- **unionfs** (ou overlayfs) : superpose plusieurs systèmes de fichiers en un seul point de montage (utilisé par Docker, vu en 4.4).

## 7.1.2 RAID : tolérance de panne

Le **RAID** (*Redundant Array of Independent Disks*) regroupe plusieurs disques physiques pour améliorer les **performances** et/ou la **tolérance de panne**. Deux modes d'implémentation :

- **RAID matériel** : une carte contrôleur dédiée gère le RAID, transparent pour l'OS ;
- **RAID logiciel** : le système d'exploitation gère le RAID (sous Linux : `mdadm`), moins coûteux mais consomme un peu de CPU.

Niveaux de RAID les plus courants :

| Niveau | Principe | Disques min. | Tolérance de panne | Espace utile |
|---|---|---|---|---|
| **RAID 0** | Agrégation par bandes (*striping*), aucune redondance | 2 | Aucune : 1 disque en panne = toutes les données perdues | 100 % (n disques) |
| **RAID 1** | Miroir (*mirroring*) : chaque disque est une copie exacte | 2 | 1 disque peut tomber en panne | 50 % (la moitié de l'espace brut) |
| **RAID 5** | Striping + 1 bloc de parité réparti sur les disques | 3 | 1 disque peut tomber en panne | (n−1) disques |
| **RAID 6** | Comme RAID 5 mais 2 blocs de parité | 4 | 2 disques peuvent tomber en panne | (n−2) disques |
| **RAID 10** | Miroir de bandes (combinaison RAID 1 + RAID 0) | 4 | 1 disque par paire miroir | 50 % |

**Retenir l'arbitrage clé d'un examen** : RAID 0 = vitesse seule, aucune sécurité ; RAID 1 = sécurité simple mais on perd la moitié de la capacité ; RAID 5/6 = bon compromis capacité/sécurité pour un serveur de fichiers ; RAID 10 = meilleures performances **et** tolérance de panne, mais le plus coûteux en disques.

## 7.1.3 LVM : gérer le stockage à chaud

Le **LVM** (*Logical Volume Manager*) ajoute une couche d'abstraction entre les disques physiques et les systèmes de fichiers, pour pouvoir redimensionner un volume **sans redémarrer** ni réinstaller.

Vocabulaire LVM :

- **PV** (*Physical Volume*) : une partition (ou un disque entier, ou un RAID) préparée pour LVM avec `pvcreate` ;
- **VG** (*Volume Group*) : regroupe un ou plusieurs PV en un même « pool » d'espace disque (`vgcreate`) ;
- **LV** (*Logical Volume*) : une « partition virtuelle » découpée dans un VG (`lvcreate`), c'est sur un LV que l'on crée le système de fichiers final (`mkfs.ext4 /dev/vg_system/lv_var` par exemple).

```text
Disque physique → PV (pvcreate) → VG (vgcreate) → LV (lvcreate) → système de fichiers (mkfs)
```

**Avantages du LVM** :

- redimensionner un volume **à chaud** (`lvextend` + `resize2fs`), y compris en ajoutant un nouveau disque physique au VG ;
- créer des **snapshots** (clichés instantanés d'un LV, utiles avant une mise à jour risquée) ;
- répartir l'espace librement entre plusieurs LV sans être contraint par les limites physiques de chaque disque.

**Inconvénients** : une couche d'abstraction en plus complexifie le dépannage (un disque HS dans un VG peut rendre inaccessibles plusieurs LV à la fois), et un **`/boot`** séparé (ext4 classique, hors LVM) reste nécessaire car le chargeur de démarrage (GRUB) ne sait généralement pas lire LVM avant d'avoir chargé le noyau.

**Schéma typique lors d'une installation Debian/Ubuntu avec LVM** (découpage manuel au partitionnement) :

```text
/dev/sda1  →  /boot          (ext4, hors LVM, ~512 Mo)
/dev/sda2  →  PV LVM
               └─ VG "system"
                    ├─ LV root  →  /       (ext4)
                    ├─ LV var   →  /var    (ext4)
                    └─ LV swap  →  swap
```

RAID et LVM se combinent souvent : on construit d'abord un RAID logiciel (`mdadm`) pour la tolérance de panne, puis on pose le LVM par-dessus (le périphérique `/dev/md0` sert de PV) pour garder la souplesse de redimensionnement.
