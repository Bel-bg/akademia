Le chapitre 4.2 a présenté le DNS « vu du réseau » : requête, enregistrements de base, résolution. Ce chapitre va plus loin : **pourquoi** le DNS existe, **comment** son espace de noms est organisé et gouverné à l'échelle mondiale, **comment** on installe et configure un serveur (`bind9`) en maître/esclave, et **comment** on le sécurise avec DNSSEC.

## 6.4.1 Pourquoi le DNS existe

Se rappeler d'une adresse IP est assez difficile : `212.27.48.10`. Et dès qu'il faut en retenir plusieurs (`209.85.137.99`, `139.124.181.131`…), c'est franchement pénible ! En revanche, retenir des noms comme `www.free.fr`, `www.google.com` ou `www.uac.bj` est bien plus facile.

C'est pourquoi le DNS existe : il permet de nommer des ordinateurs et de **résoudre** des noms en adresses IP (`www.free.fr` → `212.27.48.10`, `www.uac.bj` → `196.192.16.5`), et inversement — c'est la **résolution inverse**.

## 6.4.2 Histoire et hiérarchie

Au début d'Internet, l'espace de noms était **plat** et admettait des noms de type `serveur`, `capucine`, `gandalf` — gérés de façon centralisée par le **NIC** (*Network Information Center*), puis par l'**INTERNIC** (*Internet Network Information Center*). Mais la multiplication des ordinateurs connectés et nommés a rendu la gestion trop lourde, et un nom pris ne pouvait plus être réutilisé — ce qui s'est traduit par des noms de plus en plus obscurs (`serveurbis`, `gandalfsecond`, etc.). Tout ceci reposait sur le fichier **`/etc/hosts`**, traditionnel, encore utilisé de nos jours pour des résolutions locales.

Avec le DNS, l'espace de noms a été réorganisé en **hiérarchie** : au sommet, la **racine**, et immédiatement en dessous les **TLD** (*Top-Level Domain*, domaines de premier niveau), génériques ou nationaux.

## 6.4.3 L'ICANN, les TLD et les registres

L'**ICANN** (*Internet Corporation for Assigned Names and Numbers*) a en charge la création des TLD. Parmi les TLD génériques :

| TLD | Usage |
|---|---|
| `.com` | commerciaux |
| `.edu` | éducation |
| `.org` | organisations diverses |
| `.net` | réseau et Internet |
| `.gov` | gouvernements |
| `.mil` | militaires |

Chaque pays dispose d'un TLD sur **deux lettres**, selon la norme **ISO 3166** : `.fr` (France), `.uk` (Royaume-Uni), `.de` (Allemagne), `.bj` (Bénin)… Avec l'**Acceptation Universelle**, tout type de nom est désormais autorisé en TLD, par exemple `www.mondomaine.bénin`.

L'ICANN a ensuite délégué la gestion des sous-domaines de chaque TLD à des entreprises ou organisations, souvent gouvernementales :

- `.com` et `.net` → société **VeriSign** ;
- `.edu`, `.org` et d'autres → **INTERNIC** ;
- `.fr` et `.re` → **AFNIC** (Association Française pour le Nommage Internet en Coopération) ;
- `.bj` → **Bénin Télécoms SA** (aujourd'hui repris par **Jeny SAS**).

Ces gestionnaires vendent ensuite — parfois via des *registrars* — les sous-domaines de leurs TLD à des acheteurs : `google.com` a été acheté et est géré par Google ; `uac.bj` a été acheté et est géré par l'UAC.

### Achat et dépôt d'un sous-domaine

Un dépôt se fait généralement pour une durée limitée (1 à 10 ans) auprès d'un *registrar*, avec **trois types de contacts** à fournir : **contact administratif** (responsable du sous-domaine), **contact de facturation** (payeur) et **contact technique** (responsable technique). Ces trois contacts peuvent être identiques, et sont consultables via la commande `whois` ou sur `http://www.whois.net`. Le dépositaire d'un domaine doit aussi fournir **au moins deux serveurs de noms**.

## 6.4.4 Terminologie DNS

- Le terme **domaine** désigne à la fois un domaine, un sous-domaine, etc. : `fr` et `univ-amu.fr` sont tous les deux des domaines ;
- le nom d'un domaine ne doit pas dépasser **63 caractères** ;
- au début, caractères ASCII **a-z**, chiffres **0-9**, tiret **-**, puis extension **Punycode** (RFC 3940) pour les caractères accentués/non latins ;
- le DNS est **insensible à la casse** : `aix.univ-amu.fr` ≡ `Aix.Univ-AMU.fr` ;
- les points séparent des **labels** : `aix.univ-amu.fr` est composé de trois labels (`aix`, `univ-amu`, `fr`) ;
- on ne distingue pas un domaine d'un nom d'ordinateur : `allegro.aix.univ-amu.fr` est un domaine qui correspond à un ordinateur ;
- un nom complètement qualifié ou **FQDN** (*Fully Qualified Domain Name*) est un domaine contenant sa position dans la hiérarchie et devrait se terminer par un point : `allegro.aix.univ-amu.fr.` (c'est la référence absolue).

## 6.4.5 Le DNS dans la pile TCP/IP

Le DNS est un **protocole d'application** qui peut utiliser indépendamment **UDP ou TCP**. Pour la quasi-totalité des requêtes DNS, c'est **UDP** qui est utilisé, car il est rapide. Mais certaines requêtes engendrent des réponses longues (supérieures à **512 octets**) : dans ce cas, **TCP** est utilisé — notamment pour les **transferts de zone** entre serveurs (maître vers esclave). Les serveurs DNS ont un port réservé en UDP et en TCP : le **53**.

## 6.4.6 Les types d'enregistrements

Le DNS ne se limite pas à la simple résolution de noms : différents types d'informations (enregistrements) sont gérés par un serveur, chacun avec un code :

| Type | Rôle |
|---|---|
| **A** | adresse IPv4 d'un ordinateur |
| **AAAA** | adresse IPv6 d'un ordinateur |
| **MX** | *Mail eXchanger* : nom du serveur SMTP du domaine, chacun avec une priorité (la plus petite est préférée) |
| **CNAME** | nom canonique pour un alias (autre nom pour un domaine) |
| **NS** | *Name Server* : lien vers un autre nom de domaine, celui d'un serveur de noms |
| **PTR** | utilisé surtout pour la résolution inverse |
| **SOA** | *Start Of Authority* : plusieurs paramètres concernant le domaine (nom du serveur primaire de la zone, adresse mail du responsable où `@` est remplacé par `.`, durée de vie (TTL) des enregistrements fournis, et d'autres paramètres) |

Une requête à un serveur de noms précise le type d'information voulue — on parle par exemple de requête de type **ANY**.

Exemple d'enregistrements réels (source Wikipédia) :

```text
# délégation de zone dans le domaine .org : type NS
wikipedia      NS   ns1.wikimedia.org.
wikipedia      NS   ns2.wikimedia.org.
wikipedia      NS   ns0.wikimedia.org.

# enregistrements IPv4 : type A
ns0.wikimedia.org.   IN   A   208.80.152.130
ns1.wikimedia.org.   IN   A   208.80.152.142
ns2.wikimedia.org.   IN   A   91.198.174.4

# serveur de courrier (SMTP) : type MX
wikimedia.org.   IN   MX   10   mchenry.wikimedia.org.
wikimedia.org.   IN   MX   50   lists.wikimedia.org.

# alias : type CNAME
fr.wikipedia.org.     IN   CNAME   text.wikimedia.org.
text.wikimedia.org.   IN   CNAME   text.esams.wikimedia.org.
```

## 6.4.7 La résolution inverse

La résolution inverse consiste à obtenir le FQDN d'un hôte à partir de son adresse IP. Exemple : traduire `139.124.181.131` en `allegro.aix.univ-amu.fr`. Pour cela, il faut déclarer un champ **PTR** pour l'ordinateur :

```text
131.181.124.139.in-addr.arpa.   IN   PTR   allegro.aix.univ-amu.fr.
```

Le serveur de noms doit aussi gérer le sous-domaine `in-addr.arpa` correspondant. Si `w.x.y.z` est l'adresse d'un ordinateur, le serveur doit gérer :

- `w.in-addr.arpa.` si le réseau est de classe A ;
- `x.w.in-addr.arpa.` si le réseau est de classe B ;
- `y.x.w.in-addr.arpa.` si le réseau est de classe C.

En IPv6, le domaine équivalent est **`ip6.arpa`**, avec chaque quartet hexadécimal inversé en label séparé.

## 6.4.8 Installer et configurer bind9

Le DNS sous Linux Debian est fourni par le paquet **`bind9`** :

- installation : `apt-get install bind9` ;
- dossier d'installation : `/etc/bind/` ;
- fichier de configuration des zones : **`named.conf.local`** ;
- `/etc/resolv.conf` précise le serveur DNS et le domaine du client.

### Configuration en maître

```conf
# named.conf.local
zone "exemple.com" {
    type master;
    file "/var/cache/bind/db.exemple";
};
```

### Configuration en esclave

```conf
# named.conf.local
zone "exemple.com" {
    type slave;
    masters { 196.192.16.1; };
    file "/var/cache/bind/db.exemple";
};
```

### Le fichier de zone directe `db.exemple`

```zone
$TTL 604800
@   IN   SOA   ifri.exemple.com. root.ifri.exemple.com. (
              2014021402   ; Serial
                  604800   ; Refresh
                   86400   ; Retry
                 2419200   ; Expire
                  604800 ) ; Negative Cache TTL
@             IN   NS      calavi.exemple.com.
@             IN   NS      kpanlingan.exemple.com.
exemple.com.  IN   MX  10  kpanlingan.exemple.com.
exemple.com.  IN   MX  20  calavi.exemple.com.
mail          IN   A       196.192.16.3
www           IN   A       196.192.16.5
mail          IN   AAAA    2001:4b8:45f::3
www           IN   AAAA    2001:4b8:45f::5
ifri.exemple.com.   IN   CNAME   www
scolarite           IN   CNAME   www
```

### Zone inverse maître/esclave, en IPv4

Pour la zone inverse du bloc `196.192.16.0/24` :

```conf
# named.conf.local : pour le primaire
zone "16.192.196.in-addr.arpa" {
    type master;
    file "/var/cache/bind/db.196-rev";
};
```

```conf
# named.conf.local : pour le secondaire
zone "16.192.196.in-addr.arpa" {
    type slave;
    masters { 196.192.16.1; };
    file "/var/cache/bind/db.196-rev";
};
```

Le fichier `db.196-rev` :

```zone
$TTL 604800
@   IN   SOA   ifri.exemple.com. root.ifri.exemple.com. (
              2014021402   ; Serial
                  604800   ; Refresh
                   86400   ; Retry
                 2419200   ; Expire
                  604800 ) ; Negative Cache TTL
@   IN   NS   calavi.exemple.com.
@   IN   NS   kpanlingan.exemple.com.
1   IN   PTR  routeur.exemple.com.
2   IN   PTR  moocs.exemple.com.
3   IN   PTR  mail.exemple.com.
4   IN   PTR  ifri.exemple.com.
5   IN   PTR  www.exemple.com.
6   IN   PTR  ftp.exemple.com.
```

### Zone inverse maître/esclave, en IPv6

Pour la zone inverse de `2001:db8:fac::/64` :

```conf
zone "c.a.f.0.8.b.d.0.1.0.0.2.ip6.arpa" {
    type master;
    file "/var/cache/bind/db.2001-rev";
};
```

```conf
zone "c.a.f.0.8.b.d.0.1.0.0.2.ip6.arpa" {
    type slave;
    masters { 196.192.16.1; };
    file "/var/cache/bind/db.2001-rev";
};
```

Le fichier `db.2001-rev` reprend le même SOA et les mêmes NS, avec un enregistrement PTR par adresse, écrite quartet par quartet, inversée :

```zone
1.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0   IN   PTR   routeur.exemple.com.
2.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0   IN   PTR   moocs.exemple.com.
3.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0   IN   PTR   mail.exemple.com.
4.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0   IN   PTR   ifri.exemple.com.
5.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0   IN   PTR   www.exemple.com.
6.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0   IN   PTR   ftp.exemple.com.
```

## 6.4.9 DNSSEC : authentifier le DNS

Le DNS est, nativement, un protocole **non sécurisé** : un attaquant peut falsifier une réponse DNS ou empoisonner le cache d'un résolveur, pour rediriger un utilisateur vers un faux site sans qu'il s'en aperçoive. **DNSSEC** (*DNS Security Extensions*) vise à maintenir l'**intégrité** des données des réponses DNS : il signe chaque enregistrement de ressource (A, MX, CNAME…) d'une zone à l'aide d'une infrastructure à clé publique (**PKI**).

Les enregistrements DNSSEC :

- **DNSKEY** : contient la clé publique ;
- **RRSIG** : existe pour chaque enregistrement (RR) et contient sa signature numérique ;
- **DS** (*Delegation Signer*) : signataire de la délégation — cet enregistrement existe dans les serveurs de noms du **TLD parent**.

### Activer DNSSEC

Dans `/etc/bind/named.conf.options` :

```conf
dnssec-validation auto;
```

### Créer les clés

```text
# clé de signature de zone (ZSK)
/usr/sbin/dnssec-keygen -a RSASHA256 -b 2048 exemple.com

# clé de signature de clé (KSK)
/usr/sbin/dnssec-keygen -a RSASHA256 -b 2048 -f KSK exemple.com
```

Ces deux commandes créent une paire de clés privées/publiques pour la ZSK et pour la KSK. Il faut inclure les deux clés **publiques** dans le fichier de zone (`/var/cache/bind/db.exemple`) :

```zone
$include "/etc/bind/keys/Kexemple.com.+008+27451.key"
$include "/etc/bind/keys/Kexemple.com.+008+52065.key"
```

### Signer la zone

```text
dnssec-signzone -o exemple.com -k KSK_key db.exemple ZSK_key
```

Cette commande crée un nouveau fichier de zone, **`db.exemple.signed`**, désormais utilisé à la place de `db.exemple` dans la configuration du maître. Elle génère aussi les enregistrements **DS**, contenus dans le fichier **`dsset-exemple.com`**, à envoyer au gestionnaire du domaine racine (le registrar) :

```text
exemple.com. IN DS 27451 8 1 EB0DC730AD8B3FDDEE8E9706D89F130675826A77
exemple.com. IN DS 27451 8 2 C9E58A751770763610AB85EC7E8FD887BD6164A2E36D51B03011A556 E837B292
```

### Maintenance : re-signer la zone

À chaque modification du fichier de zone `db.exemple`, et à chaque création d'une nouvelle clé de zone (toutes les deux semaines à un mois en moyenne), le fichier de zone doit être **re-signé** :

```text
/usr/sbin/dnssec-signzone -t -P -o exemple.com db.exemple /etc/bind/keys/ZSK_key
```

### Tester DNSSEC

```text
dig @dnsserver mail.uac.bj +dnssec
delv www.uac.bj
```

:::retenir ZSK, KSK, DS : qui signe quoi
La **ZSK** (*Zone Signing Key*) signe les enregistrements de la zone (ses RRSIG). La **KSK** (*Key Signing Key*) signe la ZSK elle-même, et c'est la KSK qui est représentée dans le parent par l'enregistrement **DS** — c'est ce DS, publié par le TLD parent, qui ancre la confiance : un résolveur qui connaît la clé du parent peut vérifier la KSK, qui permet de vérifier la ZSK, qui permet de vérifier chaque enregistrement. C'est la **chaîne de confiance** DNSSEC.
:::

:::examen Ce qui tombe à l'examen
Expliquer pourquoi UDP est privilégié pour le DNS et quand TCP prend le relais ; citer les sept types d'enregistrements (A, AAAA, MX, CNAME, NS, PTR, SOA) et leur rôle ; écrire un fichier de zone directe et inverse (IPv4 et IPv6) ; expliquer le rôle de l'ICANN et des registrars ; décrire la chaîne ZSK → KSK → DS en DNSSEC.
:::

## 6.4.10 Points clés

1. le DNS transforme des noms faciles à retenir en adresses IP (résolution) et inversement (résolution **inverse**, via `in-addr.arpa`/`ip6.arpa` et les enregistrements **PTR**) ;
2. l'espace de noms est **hiérarchique** (racine → TLD → domaines → sous-domaines), géré par l'**ICANN** puis délégué à des registres (VeriSign, AFNIC, Bénin Télécoms/Jeny…) et vendu via des *registrars* ;
3. les enregistrements courants sont **A/AAAA** (adresse), **MX** (mail, avec priorité), **CNAME** (alias), **NS** (délégation), **PTR** (inverse) et **SOA** (autorité de zone) ;
4. **bind9** se configure dans `named.conf.local` (zones **master**/**slave**) et dans un fichier de zone par domaine, directe et inverse, IPv4 et IPv6 ;
5. **DNSSEC** répond à l'absence d'authentification native du DNS, via une chaîne de signatures **ZSK → KSK → DS**, à re-signer régulièrement.
