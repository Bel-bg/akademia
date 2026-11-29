Les chapitres précédents ont étudié les protocoles « vus du réseau ». À partir d'ici, on se place **côté serveur Linux** : comment la machine elle-même organise ses communications, comment on gère les dizaines de programmes qui tournent en tâche de fond, et comment on configure son adresse IP au démarrage. C'est le socle indispensable avant d'installer le moindre service (DHCP, DNS, VPN, supervision…).

## 6.1.1 La pile TCP/IP et les sockets

**TCP/IP** désigne, par abus de langage courant, l'ensemble des protocoles de base d'Internet : **TCP**, **UDP**, **IPv4**, **IPv6**, **ICMP** et **ARP** — pas seulement les deux protocoles TCP et IP pris littéralement. Tout ordinateur connecté doit au minimum implémenter IPv4 ou IPv6, ainsi que TCP, UDP et ICMP, pour participer aux communications Internet.

| | TCP | UDP |
|---|---|---|
| Mode | orienté connexion | sans connexion |
| Garanties | livraison, ordre, contrôle d'erreurs | aucune |
| Mécanisme | accusés de réception (ACK), retransmission des paquets perdus | aucun accusé |
| Avantage | fiabilité | rapidité |
| Inconvénient | lenteur (ouverture de connexion, accusés) | pas fiable, pertes possibles, ordre non garanti |
| Exemples d'usage | HTTP/HTTPS, FTP, SMTP, SSH | DNS, DHCP, VoIP, streaming vidéo et audio |

:::retenir Pourquoi DNS tourne en UDP alors que TCP est « plus fiable »
Une requête DNS tient en quelques dizaines d'octets et doit être la plus rapide possible : le coût de l'ouverture d'une connexion TCP (poignée de main en trois temps) serait disproportionné. En cas de perte, le client réémet simplement sa requête. TCP n'intervient que pour les réponses DNS trop longues (plus de 512 octets) ou les transferts de zone entre serveurs.
:::

Au-dessus de TCP/IP, une application ne manipule jamais directement les protocoles réseau : elle passe par un **socket**. Quand une application veut communiquer, elle crée un socket qui représente une connexion vers un hôte distant ; la couche transport (TCP ou UDP) prend alors en charge l'échange réel. Écrire dans un socket revient, pour l'application, au même geste que d'écrire dans un fichier via un descripteur.

Un socket est entièrement défini par cinq informations : **IP source, IP destination, port source, port destination, protocole/service**. Ce quintuplet est l'interface logicielle qui permet à une application de communiquer sur le réseau — c'est littéralement le point de communication.

## 6.1.2 systemd : gérer les services réseau

Sous Linux, les services (DNS, DHCP, SSH, serveur web, base de données…) sont aujourd'hui gérés par **systemd**, via la commande `systemctl`. On peut classer les principaux services réseau que l'on rencontre sur le terrain :

| Catégorie | Services |
|---|---|
| Infrastructure | DNS/DNSSEC, DHCPv4/DHCPv6, NTP/NTPS |
| Accès distant | SSH, Telnet, VPN (OpenVPN, WireGuard), bastion SSH |
| Web | HTTP/HTTPS, proxy web |
| Base de données | MariaDB, PostgreSQL |
| Authentification | LDAP, RADIUS, Kerberos/TLS, SSO/OAuth2 |
| Mail | SMTP/SMTPS/Submission, IMAP/IMAPS, POP3/POP3S, SPF/DKIM/DMARC (sécurité) |
| Partage de fichiers | FTP/SFTP, NFS, SAMBA |
| Communications unifiées | SIP, RTP/IAX |
| Virtualisation | KVM, Proxmox, VMware, OpenStack, Ganeti, Docker, Kubernetes |
| Surveillance | SNMP, Syslog, Netflow, Zabbix, Prometheus/Grafana |

### Démarrer, arrêter, recharger

```text
systemctl restart apache2      # arrête puis relance le service
systemctl stop apache2         # arrête le service
systemctl reload apache2       # recharge la configuration sans couper les connexions
systemctl status apache2       # état d'un service précis
systemctl status               # état de tous les services
systemctl list-unit-files --type=service   # lister les services installés
systemctl enable ssh.service   # activer au démarrage
systemctl disable ssh.service  # désactiver au démarrage
```

`/etc/init.d/apache2 restart` est l'ancienne méthode (scripts d'initialisation) ; elle fonctionne encore sur certains systèmes mais n'est plus la référence.

:::exemple Pourquoi systemd a remplacé les scripts init.d
Les anciens systèmes d'initialisation par scripts (`init.d`) géraient mal les dépendances entre services, provoquaient des problèmes de démarrage ou d'arrêt, et imposaient un démarrage **séquentiel** — un service attend que le précédent ait fini avant de démarrer, ce qui rallonge le temps de démarrage total. systemd démarre les services en parallèle quand leurs dépendances le permettent.
:::

### Créer un service personnalisé

Les fichiers de service sont stockés dans `/etc/systemd/system/`. Exemple minimal pour un script maison :

```ini
[Unit]
Description=Mon Service Personnalisé
After=network.target

[Service]
ExecStart=/usr/bin/mon_script.sh
Type=simple

[Install]
WantedBy=multi-user.target
```

- **`[Unit]`** : métadonnées (description, dépendances — ici, démarrer après que le réseau soit disponible) ;
- **`[Service]`** : comment le service doit être exécuté (chemin vers l'exécutable, type de démarrage) ;
- **`[Install]`** : comment il doit être activé au démarrage.

Après création du fichier, il faut recharger systemd puis activer le service :

```text
systemctl daemon-reload
systemctl enable service
```

## 6.1.3 Configurer le réseau : Netplan et la méthode traditionnelle

**Netplan** a été introduit dans Ubuntu 17.10 (Artful Aardvark) en remplacement de l'outil traditionnel ; depuis Ubuntu 18.04 LTS (Bionic Beaver), il est l'outil principal de configuration réseau sous Ubuntu Server. La configuration se fait dans un fichier YAML, typiquement `/etc/netplan/01-netcfg.yaml`. **Debian**, de son côté, continue d'utiliser la configuration réseau traditionnelle (`/etc/network/interfaces`).

Configuration Netplan sous Ubuntu 18.04 (Bionic) :

```yaml
network:
  version: 2
  renderer: networkd
  ethernets:
    ens14:
      dhcp4: no
      addresses: [192.168.255.40/24]
      gateway4: 192.168.255.3     # option désormais dépréciée
      nameservers:
        addresses: [196.192.16.21,196.192.16.22]
        dns-search: example.com
```

Depuis Ubuntu 22.04 (Jammy), `gateway4` est remplacé par une section `routes` explicite :

```yaml
network:
  version: 2
  renderer: networkd
  ethernets:
    ens14:
      addresses: [192.168.255.40/24]
      routes:
        - to: 0.0.0.0/0
          via: 196.192.16.1
      nameservers:
        addresses: [196.192.16.21,196.192.16.22]
        dns-search: example.com
```

Après toute modification du fichier YAML, il faut appliquer la configuration :

```text
netplan apply
```

**En dual stack** (IPv4 et IPv6 ensemble), on ajoute simplement une adresse IPv6, une route par défaut IPv6 (`via: fe80::1`, l'adresse *link-local* du routeur) et des serveurs DNS IPv6 :

```yaml
network:
  version: 2
  renderer: networkd
  ethernets:
    enp0s3:
      addresses:
        - 192.168.255.40/24
        - 2001:db8:face:bebe::2/64
      routes:
        - to: 0.0.0.0/0
          via: 196.192.16.1
        - to: default
          via: fe80::1
      nameservers:
        addresses:
          - 196.192.16.21
          - 196.192.16.22
          - 2001:db8:face:bebe::21
          - 2001:db8:face:bebe::22
        dns-search: example.com
```

### Configuration traditionnelle sous Debian

Sous Debian, la configuration reste dans `/etc/network/interfaces`, et le DNS dans `/etc/resolv.conf` :

```text
# /etc/network/interfaces
auto eno13
iface eno13 inet static
    address 192.168.32.47/19
    gateway 192.168.32.32
```

```text
# /etc/resolv.conf
search uac.bj
nameserver 196.192.16.21
nameserver 196.192.16.22
nameserver 196.192.16.23
```

En dual stack, on ajoute un bloc `iface … inet6 static` avec son propre masque et sa passerelle IPv6 :

```text
auto enp0s3
iface enp0s3 inet static
    address 192.168.32.47/24
    gateway 192.168.32.32
iface enp0s3 inet6 static
    address 2001:db8:face:bebe::47
    netmask 64
    gateway fe80::1
```

```text
search uac.bj
nameserver 196.192.16.21
nameserver 196.192.16.22
nameserver 196.192.16.23
nameserver 2001:db8:face:bebe::21
nameserver 2001:db8:face:bebe::22
nameserver 2001:db8:face:bebe::23
```

Sous Debian, après modification, on redémarre le service réseau : `systemctl restart networking`.

## 6.1.4 Commandes réseau à connaître sur le terrain

| Commande | Utilité |
|---|---|
| `ip -br -c a` | affiche sommairement les interfaces réseau, avec couleur |
| `ss -tln 'sport = :22'` | affiche si le port 22 (SSH) est en écoute |
| `mtr -r www.google.com` | traceroute continu (route + pertes) |
| `iptables -L` | affiche les règles du pare-feu en vigueur |
| `nmap -sV 192.168.1.15` | scanne une machine et affiche les ports ouverts avec leur version |
| `traceroute uac.bj` | affiche le chemin suivi par les paquets |
| `dig www.uac.bj` / `dig -x 196.192.16.1` | résolution DNS directe / inverse |
| `ip route` / `ip -6 route` | affiche la table de routage IPv4 / IPv6 |
| `ping -4 google.com` / `ping -6 google.com` | force le ping en IPv4 ou en IPv6 |

:::examen Ce qui tombe à l'examen
Expliquer la différence TCP/UDP avec un exemple d'usage pour chacun ; définir un socket par son quintuplet ; citer les trois sections d'un fichier de service systemd ; écrire une configuration Netplan statique (avec et sans dual stack) ; retrouver l'équivalent Debian (`/etc/network/interfaces`, `/etc/resolv.conf`).
:::

## 6.1.5 Points clés

1. TCP/IP regroupe TCP, UDP, IPv4, IPv6, ICMP et ARP ; TCP garantit la livraison (lent, fiable), UDP ne garantit rien (rapide, pas fiable) ;
2. un **socket** = IP source + IP destination + port source + port destination + service : c'est le point de communication d'une application ;
3. **systemd** (`systemctl`) remplace les anciens scripts `init.d` : gestion des dépendances, démarrage parallèle, commandes `restart`/`stop`/`reload`/`status`/`enable`/`disable` ;
4. un service personnalisé se décrit dans `/etc/systemd/system/*.service` avec les sections `[Unit]`, `[Service]`, `[Install]`, puis `daemon-reload` + `enable` ;
5. **Netplan** (YAML, `/etc/netplan/`) configure le réseau sous Ubuntu depuis la 18.04 ; Debian garde `/etc/network/interfaces` + `/etc/resolv.conf` ; les deux supportent le **dual stack** IPv4/IPv6.
