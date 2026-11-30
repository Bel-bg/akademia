Un administrateur a rarement un accès physique aux machines qu'il gère : serveurs en salle technique, routeurs dans un local fermé, machines chez un hébergeur à l'autre bout du pays. Ce chapitre détaille les services qui permettent d'y accéder **à distance et en sécurité** : Telnet (à éviter), SSH (la norme), les VPN OpenVPN/WireGuard, et l'architecture **bastion SSH** qui centralise tous ces accès.

## 6.2.1 Telnet : le protocole historique

**TELNET** (*TELecommunication NETwork*) est un protocole de connexion à distance utilisé sur Internet ou sur un réseau local. Il a été développé en 1969 à partir de la RFC 15 et normalisé comme IETF STD 8 — l'une des toutes premières normes Internet.

- Application serveur sous Debian : **`telnetd`** ;
- client : **PuTTY** ou un simple terminal ;
- commande de connexion : `telnet IP_MACHINE` ;
- port **23**.

:::attention Telnet est obsolète
Toutes les données échangées — **y compris le mot de passe** — circulent **en clair** sur le réseau. Quiconque capture le trafic (`tcpdump`, un switch mal configuré, un Wi-Fi public) peut lire les identifiants. Telnet ne doit plus servir qu'à des tests de connectivité ponctuels sur un port TCP (`telnet IP port`), jamais à l'administration.
:::

## 6.2.2 SSH : la connexion sécurisée

**SSH** (*Secure SHell*) facilite les connexions sécurisées entre deux systèmes selon une architecture client/serveur, et permet de se connecter à distance à des systèmes hôtes de serveurs.

- Installation sous Linux : `apt install ssh` ;
- port **22** ;
- SSH est aussi le protocole utilisé en arrière-plan par **Ansible** pour administrer des parcs de machines ;
- client : **PuTTY** ou un terminal ;
- les données échangées sont **chiffrées** entre client et serveur.

```text
ssh -l user IP_machine     # se connecter
```

### Authentification par clé

```text
ssh-keygen                       # génère une paire de clés publique/privée
# copier la clé publique dans ~/.ssh/authorized_keys du serveur distant :
ssh-copy-id user@IP_machine
```

Une fois la clé publique déposée côté serveur, la connexion ne demande plus de mot de passe — plus pratique, et plus sûr (rien à deviner par force brute).

## 6.2.3 OpenVPN

**OpenVPN** (*Open Virtual Private Network*) crée des connexions privées chiffrées, point à point, via Internet.

- Port **1194** (modifiable dans `/etc/openvpn/server.conf`) ;
- installation via un script d'installation prêt à l'emploi :

```text
wget https://git.io/vpn -O openvpn-install.sh && bash openvpn-install.sh
```

- le même script, réexécuté (`./openvpn-install.sh`), sert ensuite à **créer chaque utilisateur** : il génère un fichier client `.ovpn` à envoyer au client ;
- côté client : l'application **OpenVPN Client**, qui importe le fichier `.ovpn` généré lors de la création de l'utilisateur sur le serveur.

## 6.2.4 WireGuard

**WireGuard** est un protocole VPN plus récent, réputé plus simple à configurer et plus performant qu'OpenVPN.

- Port **51820** ;
- installation :

```text
apt install wireguard wireguard-tools
wg genkey | tee private.key | wg pubkey > public.key
```

Fichier de configuration du **serveur**, `/etc/wireguard/wg0.conf` :

```ini
[Interface]
Address = 10.0.0.1/24
SaveConfig = true
ListenPort = 51820
PrivateKey = «clePrivée»
# Règles iptables pour le routage (optionnel mais recommandé)
PostUp = iptables -A FORWARD -i wg0 -j ACCEPT; iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE
PostDown = iptables -D FORWARD -i wg0 -j ACCEPT; iptables -t nat -D POSTROUTING -o eth0 -j MASQUERADE

[Peer]
# Configuration d'un client avec sa clé publique et l'adresse à lui attribuer
PublicKey = «clePubliqueClient»
AllowedIPs = 10.0.0.2/24
```

Fichier de configuration **client** correspondant :

```ini
[Interface]
PrivateKey = «clePrivéeClient»
Address = 10.0.0.2/24
DNS = 8.8.8.8

[Peer]
PublicKey = «clePubliqueServer»
AllowedIPs = 0.0.0.0/0
EndPoint = IP_WAN_Server:51820
```

Ce fichier est importé par le client après installation de la version cliente sur son poste. On peut aussi générer un **QR code** à partir du fichier de configuration (avec `qrencode`) pour une importation plus rapide sur mobile :

```text
apt install qrencode
qrencode -t ansiutf8 < mobile.conf
```

| | OpenVPN | WireGuard |
|---|---|---|
| Port | 1194 (configurable) | 51820 |
| Chiffrement | TLS (plusieurs algorithmes au choix) | moderne et fixé (Curve25519, ChaCha20) |
| Configuration | script d'installation + certificats | un fichier `.conf` + une paire de clés |
| Réputation | très répandu, mature | plus récent, plus simple, plus performant |

## 6.2.5 Le bastion SSH (*jump host*)

Un **bastion SSH** — aussi appelé **serveur de rebond** ou *jump host* — est une machine ultra-sécurisée qui sert de **point d'entrée unique** pour accéder à des serveurs sensibles. Il apporte trois bénéfices :

- **Réduction de la surface d'attaque** : les serveurs internes n'ont plus besoin d'être exposés directement sur Internet — seul le bastion est visible ;
- **Contrôle et traçabilité des accès** : le bastion centralise les accès ; il enregistre qui s'est connecté, quand, et quelles commandes ont été tapées (logs et audit) ;
- **Séparation des flux** : il permet d'appliquer des règles de sécurité strictes (double authentification, clé VPN) avant d'autoriser l'accès aux machines internes.

Dans l'architecture type, les administrateurs (sur Internet ou en mobilité) ne joignent que l'IP publique du bastion, via le pare-feu/routeur ; de là, le bastion rebondit vers le réseau interne (serveurs LDAP, DNS, mail, et autres services), avec supervision et journalisation de chaque session.

### Configuration du serveur bastion

```text
# 1. Installer ssh, fail2ban et ufw
apt install ssh fail2ban ufw -y

# 2. Ajouter un utilisateur et le mettre dans le groupe sudo
adduser victor
usermod -aG sudo victor

# 3. Durcir /etc/ssh/sshd_config
```

```text
Port 2222
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
PermitEmptyPasswords no
MaxAuthTries 3
AllowUsers victor admin
X11Forwarding no
AllowTcpForwarding yes
ClientAliveInterval 300
ClientAliveCountMax 2
```

```text
# 4. Configurer ufw pour autoriser le nouveau port
sudo ufw allow 2222/tcp
sudo ufw enable
```

:::retenir Pourquoi changer le port et désactiver le mot de passe
Changer le port (ici 2222) réduit le bruit des scans automatiques sur le port 22. Désactiver `PasswordAuthentication` empêche toute attaque par force brute sur un mot de passe : seule une clé privée correspondant à une clé publique autorisée permet de se connecter. `PermitRootLogin no` oblige à passer par un compte nominal (`victor`) puis `sudo` — ce qui laisse une trace de qui a agi.
:::

### Se connecter au travers du bastion, côté client

```text
# 1. Générer sa clé SSH
ssh-keygen

# 2. Copier la clé vers le bastion
ssh-copy-id victor@IP_Bastion

# 3. Accéder à un serveur interne via le bastion (option -J = jump)
ssh -J victor@Bastion admin@IP_Interne
```

Pour éviter de retaper l'option à chaque fois, on peut définir des alias dans `~/.ssh/config` :

```text
Host bastion
    HostName bastion.uac.bj
    User victor
    Port 2222
    IdentityFile ~/.ssh/id_ed25519

Host proxmox01
    HostName 10.10.10.10
    User root
    ProxyJump bastion

Host ldap01
    HostName 10.10.10.20
    User admin
    ProxyJump bastion
```

Ensuite, `ssh proxmox01` ou `ssh ldap01` suffit : SSH rebondit automatiquement via le bastion, de façon transparente.

:::examen Ce qui tombe à l'examen
Pourquoi Telnet est obsolète (clair vs chiffré) ; décrire les étapes d'authentification par clé SSH ; comparer OpenVPN et WireGuard (port, configuration) ; expliquer les trois bénéfices d'un bastion SSH ; écrire une directive `sshd_config` durcie ; utiliser `ProxyJump`/`-J` et un fichier `~/.ssh/config`.
:::

## 6.2.6 Points clés

1. **Telnet** (port 23) transmet tout en clair, y compris le mot de passe : à proscrire pour l'administration ;
2. **SSH** (port 22) chiffre la session ; l'authentification par **clé** (`ssh-keygen` + `ssh-copy-id`) est plus sûre qu'un mot de passe ;
3. **OpenVPN** (port 1194, script d'installation, certificats) et **WireGuard** (port 51820, fichier `.conf`, paire de clés) chiffrent une liaison à travers un réseau public ;
4. un **bastion SSH** centralise, trace et sécurise les accès aux serveurs internes — on ne les expose jamais un par un sur Internet ;
5. côté client, `ssh -J` ou un bloc `ProxyJump` dans `~/.ssh/config` rendent le rebond par le bastion transparent au quotidien.
