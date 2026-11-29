Les services d'infrastructure sont ceux dont tous les autres dépendent : sans adresse IP, sans résolution de noms et sans horloge synchronisée, aucun service applicatif ne fonctionne correctement. Ce chapitre détaille **DHCP**, son équivalent IPv6 **DHCPv6**, et **NTP**, vus côté configuration Linux.

## 6.3.1 DHCP côté serveur Linux

Le principe du dialogue DHCP (DORA) a été vu au chapitre 4.2 ; on s'intéresse ici à l'**utilité** et à la **configuration réelle** du service.

Le **DHCP** (*Dynamic Host Configuration Protocol*) est utilisé par des périphériques ou des clients en réseau pour obtenir automatiquement les paramètres nécessaires à leur fonctionnement. Il réduit la charge de travail de l'administration système, en permettant l'ajout de périphériques au réseau avec peu ou pas de configuration manuelle, et permet d'administrer l'attribution des paramètres réseau à partir d'un seul serveur, en haute disponibilité.

- Ports **67** (serveur) et **68** (client) ;
- paquets Linux : **`isc-dhcp-server`** ou **`dhcpcd5`**.

Configuration dans `/etc/dhcp/dhcpd.conf` :

```conf
subnet 192.168.1.0 netmask 255.255.255.0 {
  range 192.168.1.2 192.168.1.200;
  option routers 192.168.1.1;
  option domain-name-servers 196.192.16.21, 196.192.16.22;
  option domain-name "example.com";
  default-lease-time 600;
  max-lease-time 7200;
}
```

Pour réserver une adresse fixe à un équipement précis (serveur, imprimante, borne Wi-Fi), on identifie la machine par son adresse MAC :

```conf
host client1 {
  hardware ethernet 00:01:02:03:04:05;
  fixed-address 192.168.1.201;
}
host client2 {
  hardware ethernet 00:06:07:08:09:0A;
  fixed-address 192.168.1.202;
}
```

## 6.3.2 DHCPv6

**DHCPv6** est l'équivalent IPv6 du DHCP. Il existe **trois types de configuration** en IPv6 :

1. **SLAAC** — *StateLess Address AutoConfiguration* : annonce de routeur uniquement, la machine construit seule son adresse ;
2. **DHCPv6 sans état** (*stateless*) : annonce de routeur **et** DHCPv6, ce dernier ne servant qu'à distribuer des options (DNS, domaine…) — pas l'adresse elle-même ;
3. **DHCPv6 avec état** (*stateful*) : DHCPv6 attribue aussi l'adresse, comme en IPv4 classique.

Dans le cas de l'auto-configuration sans état (RFC 2462), le démon Debian **`radvd`** (*Router ADVertisement Daemon*) annonce le préfixe ; l'équipement génère ensuite le suffixe de son adresse de l'une des trois manières suivantes : **EUI-64** (dérivé de l'adresse MAC), **cryptographique**, ou **manuelle**.

Configuration simple dans `/etc/radvd.conf` :

```conf
interface eth0
{
        AdvSendAdvert on;   # le routeur envoie un RA et répond au RS
        prefix 2001:470:1f01:1908::/64
        {
                AdvOnLink on;
                AdvAutonomous on;
        };
};
```

:::retenir SLAAC, stateless ou stateful : comment choisir
SLAAC pur suffit si le réseau n'a besoin que d'une adresse IPv6 et d'une route par défaut (le routeur gère tout). Dès qu'il faut distribuer des options supplémentaires (serveurs DNS, nom de domaine) sans aller jusqu'à gérer des baux, le mode **sans état** convient. Le mode **avec état** se justifie quand on veut un contrôle fin et une réservation d'adresse par équipement, exactement comme en DHCP IPv4.
:::

## 6.3.3 NTP : synchroniser les horloges

**NTP** (*Network Time Protocol*) sert à synchroniser l'horloge des équipements qui ne disposent pas d'une pile CMOS pour une horloge interne persistante : **routeurs**, **caméras**, **imprimantes**, **bornes Wi-Fi**.

- Port **123** ;
- solutions Linux : **chrony** ou **ntpd** ;
- installation du serveur : `apt install ntpsec`, puis édition de `/etc/ntpsec/ntp.conf`.

:::exemple Pourquoi l'heure synchronisée est critique en administration
Au-delà des équipements eux-mêmes, une horloge désynchronisée casse la **corrélation des journaux** (logs) entre plusieurs machines : impossible de reconstituer l'ordre réel des événements lors d'un incident si chaque serveur a sa propre heure. NTP est aussi un prérequis technique pour Kerberos (tolérance d'horloge stricte) et pour des graphes de supervision cohérents (voir le chapitre sur Prometheus/Grafana).
:::

Dans une architecture NTP recommandée, un ou deux serveurs internes (membres du réseau de management) se synchronisent sur des sources externes fiables (pool.ntp.org, serveurs des fournisseurs), puis redistribuent l'heure à l'ensemble des équipements internes — évitant que chaque machine n'interroge Internet directement.

:::examen Ce qui tombe à l'examen
Citer les ports DHCP et NTP ; expliquer la différence entre les trois modes IPv6 (SLAAC, stateless, stateful) ; écrire une déclaration de sous-réseau DHCP avec réservation MAC ; expliquer le rôle de `radvd` et son fichier de configuration ; justifier pourquoi NTP est indispensable même sans horloge CMOS.
:::

## 6.3.4 Points clés

1. **DHCP** (ports 67/68, `isc-dhcp-server`) distribue automatiquement adresse IP, passerelle et DNS, avec la possibilité de réserver une adresse fixe par MAC ;
2. **DHCPv6** propose trois modes : **SLAAC** (le routeur suffit), **sans état** (routeur + options DHCPv6) et **avec état** (DHCPv6 attribue aussi l'adresse) ;
3. **`radvd`** envoie les annonces de routeur (RA) nécessaires au SLAAC et au mode sans état ;
4. **NTP** (port 123, `chrony`/`ntpd`) synchronise les équipements sans horloge persistante, et garantit des journaux comparables entre machines.
