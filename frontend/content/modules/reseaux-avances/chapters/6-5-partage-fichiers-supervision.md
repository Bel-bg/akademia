Pour clore cette partie approfondie sur les services réseau Linux, ce chapitre détaille le **partage de fichiers** (FTP, NFS, SAMBA) puis la **supervision d'infrastructure** avec **Prometheus** et **Grafana** — l'une des compétences les plus demandées à un administrateur système moderne.

## 6.5.1 FTP

**FTP** (*File Transfer Protocol*) est utilisé pour le transfert de fichiers d'un ordinateur sur Internet vers un autre.

- Installer **`ftpd`** sur une machine Linux pour activer le serveur ;
- port **20/21** ;
- client : **FileZilla** ;
- FTP n'est **pas sécurisé**, mais pas vraiment nécessaire à remplacer dans tous les cas : on peut utiliser **SFTP** pour des échanges sécurisés à travers **SSH** (même port 22, pas de service supplémentaire à exposer).

## 6.5.2 NFS

**NFS** (*Network File System*) est un système de fichiers en réseau pour partager des données, principalement entre systèmes de type **UNIX**.

- Port **2049** ;
- installer **`nfs-kernel-server`** pour activer le serveur ;
- installer **`nfs-common`** pour utiliser le côté client ;
- fichier de configuration sur le serveur : **`/etc/exports`**.

```text
# /etc/exports
/home/      192.168.0.3(rw,sync)
/var/www/   192.168.0.0/24(rw,sync)
/opt/apps/  serveur.exemple.com(rw,sync)
```

Le client utilise la commande `mount` :

```text
mount 192.168.0.1:/home /mnt
```

Ou, de façon permanente, directement dans `/etc/fstab` :

```text
192.168.0.1:/home   /home   nfs   defaults   0 0
```

## 6.5.3 SAMBA

Le nom vient du protocole utilisé par Windows pour le partage de fichiers : **SMB** (*Server Message Block*), dont une version open source sous Unix a été nommée **SAMBA**. Il permet :

- le **partage de fichiers et d'imprimantes** ;
- l'**authentification compatible Windows** ;
- l'**intégration de domaines** (Active Directory).

Il utilise les ports **445/TCP** pour **SMB**, et les ports **137-139** pour **NetBIOS** — NetBIOS aide les machines à se retrouver et à communiquer sur le réseau, tandis que SMB transporte réellement les fichiers et ressources partagées.

:::attention Ports à bloquer vers Internet
Il est recommandé de bloquer ces ports (**445**, **137-139**) vers Internet, pour éviter parfois la propagation de virus — ces ports ont servi de vecteur à plusieurs rançongiciels (dont WannaCry, qui exploitait une faille du protocole SMB).
:::

Un serveur **SAMBA** sous Linux est comme un serveur Windows dans un réseau local, et peut efficacement remplacer un serveur Windows AD.

### Installation et configuration

```text
apt install samba samba-common-bin -y
mkdir -p /srv/samba/partage
chown -R nobody:nogroup /srv/samba/partage
chmod -R 0775 /srv/samba/partage
cp /etc/samba/smb.conf /etc/samba/smb.conf.bak
vi /etc/samba/smb.conf   # éditer le fichier comme suit :
```

```ini
[global]
workgroup = UAC
server string = Serveur Samba UAC
netbios name = FILESERVER
security = user
map to guest = never
dns proxy = no
log file = /var/log/samba/log.%m
max log size = 1000
server role = standalone server
obey pam restrictions = yes
unix password sync = yes
passwd program = /usr/bin/passwd %u
pam password change = yes
interfaces = lo eno1
bind interfaces only = yes

[PARTAGE]
path = /srv/samba/partage
browseable = yes
writable = yes
guest ok = no
read only = no
create mask = 0775
directory mask = 0775
```

### Côté client

Pour permettre au client d'utiliser le partage, il faut un mot de passe **différent** du mot de passe Unix, qui se définit sur le serveur comme suit :

```text
smbpasswd -a victor
```

Pour accéder au partage depuis un poste Windows :

```text
\\10.10.20.20\PARTAGE
```

| Service | Port | Usage | Remarque |
|---|---|---|---|
| **FTP** | 20/21 | transfert de fichiers | en clair ; préférer **SFTP** par SSH |
| **NFS** | 2049 | partage Unix/Linux | `/etc/exports` sur le serveur |
| **SAMBA** (SMB) | 445 (+137-139 NetBIOS) | partage compatible Windows | jamais exposé sur Internet |

## 6.5.4 Pourquoi superviser une infrastructure

Avant d'installer quoi que ce soit, il faut comprendre l'objectif :

- **détecter une panne avant les utilisateurs** (service arrêté, disque plein, mémoire saturée) ;
- **suivre l'évolution des ressources** : CPU, RAM, disque, réseau, charge ;
- **dimensionner l'infrastructure** à partir de mesures réelles, et non d'estimations ;
- **garder un historique** pour analyser un incident après coup.

**Prometheus** collecte et stocke les métriques (base de données de séries temporelles) ; il interroge **lui-même** les machines surveillées selon un modèle **pull**, et dispose de son propre langage de requête : **PromQL**. **Grafana** visualise ces métriques sous forme de tableaux de bord ; il se connecte à Prometheus comme **source de données**, et propose des milliers de tableaux de bord prêts à importer.

### Architecture et ports

Dans une architecture typique, un serveur dédié (ici `dns1`, `192.168.123.22`) héberge **Grafana** (port **3000**) et **Prometheus** (port **9090**). Chaque machine surveillée expose ses métriques via **`node_exporter`** (port **9100**). Prometheus **interroge** chaque machine en HTTP (`/metrics`) toutes les 15 secondes par défaut — c'est Prometheus qui *tire* (*pull*) l'information, jamais l'inverse.

| Composant | Rôle | Port | Installé sur |
|---|---|---|---|
| Grafana | Tableaux de bord, interface web | 3000/TCP | `dns1` |
| Prometheus | Collecte et stockage des métriques | 9090/TCP | `dns1` |
| node_exporter | Expose les métriques du système | 9100/TCP | chaque machine |

### Ouvrir les ports avec ufw

```text
# sur dns1 :
ufw allow 3000/tcp
ufw allow from 192.168.0.0/16 to any port 9090 proto tcp

# sur chaque machine surveillée, n'autoriser que Prometheus :
ufw allow from 192.168.123.22 to any port 9100 proto tcp
```

:::attention Ne jamais exposer 9090 et 9100 sur Internet
Ces ports ne demandent **aucune authentification** par défaut : n'importe qui pourrait lire les métriques détaillées des machines. On les restreint strictement au réseau interne, et on ne publie que Grafana, en HTTPS, derrière un proxy inverse.
:::

## 6.5.5 Installer Grafana

### Ajout du dépôt officiel

```text
apt install -y apt-transport-https wget gnupg
mkdir -p /etc/apt/keyrings
wget -O /etc/apt/keyrings/grafana.asc https://apt.grafana.com/gpg-full.key
chmod 644 /etc/apt/keyrings/grafana.asc
echo "deb [signed-by=/etc/apt/keyrings/grafana.asc] https://apt.grafana.com stable main" \
  | tee /etc/apt/sources.list.d/grafana.list
```

:::attention Changement d'adresse du dépôt
L'ancien dépôt **`packages.grafana.com`** est remplacé par **`apt.grafana.com`**. Avec l'ancienne adresse ou l'ancienne clé, `apt update` affiche des erreurs de signature.
:::

### Installation et démarrage du service

```text
apt update
apt install grafana
systemctl daemon-reload
systemctl enable --now grafana-server
systemctl status grafana-server
```

`enable --now` active le service au démarrage **et** le lance immédiatement. Fichier de configuration : `/etc/grafana/grafana.ini` ; journaux : `/var/log/grafana/grafana.log`.

### Configurer `grafana.ini`

Dans la section `[server]` :

```ini
[server]
# Adresse IP d'écoute (adapter votre adresse)
http_addr = 192.168.123.22
# The http port to use
http_port = 3000
# Nom public du serveur (mettre à jour le DNS sur le serveur primaire)
domain = grafana.ifri.com
```

:::attention Ne pas oublier de retirer le point-virgule
Dans le fichier d'origine, ces lignes sont **commentées par un point-virgule** (`;http_port = 3000`) : il faut retirer le `;`, sinon la modification est ignorée. Penser aussi à ajouter l'enregistrement `grafana IN A 192.168.123.22` dans la zone DNS primaire (`ifri.com`), puis à appliquer avec `systemctl restart grafana-server`.
:::

### Premier accès

Depuis le navigateur : `http://192.168.123.22:3000` ou `http://grafana.ifri.com:3000`. Identifiant et mot de passe par défaut : **`admin` / `admin`** — Grafana impose le **changement du mot de passe** dès la première connexion.

Pour aller plus loin, un proxy inverse (nginx, apache, traefik) devant Grafana permet d'accéder sans indiquer le port (`https://grafana.ifri.com`) et d'ajouter le chiffrement HTTPS avec un certificat Let's Encrypt.

## 6.5.6 Installer Prometheus

### Un utilisateur système dédié

```text
groupadd --system prometheus
useradd -s /sbin/nologin --system -g prometheus prometheus
mkdir /etc/prometheus        # configuration
mkdir /var/lib/prometheus    # base de données (séries temporelles)
```

:::retenir Pourquoi un utilisateur dédié, sans shell
Le service ne tourne jamais en **root** : en cas de faille dans Prometheus, l'attaquant n'obtient que les droits limités de l'utilisateur `prometheus`, sans shell de connexion (`/sbin/nologin`). C'est une bonne pratique systématique pour tout démon réseau.
:::

### Téléchargement des binaires

```text
VERSION=3.10.0
wget https://github.com/prometheus/prometheus/releases/download/v$VERSION/prometheus-$VERSION.linux-amd64.tar.gz
tar xvf prometheus-$VERSION.linux-amd64.tar.gz
mv prometheus-$VERSION.linux-amd64/prometheus   /usr/local/bin/
mv prometheus-$VERSION.linux-amd64/promtool     /usr/local/bin/
mv prometheus-$VERSION.linux-amd64/prometheus.yml /etc/prometheus/
chown -R prometheus:prometheus /etc/prometheus /var/lib/prometheus
```

Bonnes pratiques : vérifier la dernière version sur `github.com/prometheus/prometheus/releases` ; les binaires de `/usr/local/bin` restent la propriété de **root** — le service ne doit pas pouvoir modifier son propre exécutable ; contrôler l'installation avec `prometheus --version`.

:::attention Depuis Prometheus 3.x
Les répertoires **`consoles`** et **`console_libraries`** ne sont plus fournis dans l'archive : les options `--web.console.templates` et `--web.console.libraries` ont donc été retirées du service (elles pointeraient vers des dossiers inexistants). **Grafana** remplace avantageusement ces anciennes consoles.
:::

### Fichier de service systemd

`/etc/systemd/system/prometheus.service` :

```ini
[Unit]
Description=Prometheus
Wants=network-online.target
After=network-online.target

[Service]
User=prometheus
Group=prometheus
Type=simple
RestartSec=5s
ExecStart=/usr/local/bin/prometheus \
  --config.file=/etc/prometheus/prometheus.yml \
  --storage.tsdb.path=/var/lib/prometheus/ \
  --storage.tsdb.retention.time=30d \
  --web.listen-address=0.0.0.0:9090 \
  --web.enable-lifecycle \
  --log.level=info

[Install]
WantedBy=multi-user.target
```

- **`--storage.tsdb.retention.time=30d`** : durée de conservation des métriques (15 jours par défaut si l'option n'est pas précisée) ;
- **`--web.enable-lifecycle`** : permet de recharger la configuration par une requête HTTP, sans redémarrer le service ;
- le `\` en fin de ligne indique que la commande continue à la ligne suivante.

### Démarrage et test

```text
systemctl daemon-reload
systemctl enable --now prometheus
systemctl status prometheus
journalctl -u prometheus -f     # suivre les journaux en cas d'erreur
```

Dans le navigateur : `http://192.168.123.22:9090` (adapter l'IP) ; menu **Status → Target health** : liste des machines interrogées et leur état (**UP** ou **DOWN**).

### Déclarer les machines à surveiller

Dans `/etc/prometheus/prometheus.yml` :

```yaml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

scrape_configs:
  # Prometheus se surveille lui-même
  - job_name: "prometheus"
    static_configs:
      - targets: ["localhost:9090"]

  # Les machines équipées de node_exporter
  - job_name: "node_exporter"
    static_configs:
      - targets: ["192.168.123.22:9100"]
        labels:
          app: "prometheus"
      - targets:
          - "192.168.32.21:9100"
          - "192.168.32.22:9100"
          - "192.168.32.23:9100"
        labels:
          app: "node_exporter"
```

:::attention Règles du format YAML
Indentation avec des **espaces** (jamais de tabulations) ; `labels` au même niveau que `targets` ; chaque **`job_name`** doit être **unique**, sinon Prometheus refuse de démarrer.
:::

### Valider et appliquer la configuration

```text
promtool check config /etc/prometheus/prometheus.yml
# résultat attendu : SUCCESS: /etc/prometheus/prometheus.yml is valid prometheus config file syntax

# appliquer sans couper le service (grâce à --web.enable-lifecycle) :
curl -X POST http://localhost:9090/-/reload
# ou, sinon :
systemctl restart prometheus
```

## 6.5.7 node_exporter : exposer les métriques

Sur **chacune** des machines à surveiller (y compris `dns1` lui-même, s'il expose aussi ses métriques) :

```text
apt install prometheus-node-exporter
systemctl enable --now prometheus-node-exporter
systemctl status prometheus-node-exporter
```

Vérifier que les métriques sont exposées :

```text
curl -s http://localhost:9100/metrics | grep node_load
# depuis dns1, vers une machine distante :
curl -s http://192.168.32.21:9100/metrics | head
```

Si une cible reste **DOWN** dans Prometheus : vérifier que le service `node_exporter` tourne, que le pare-feu autorise le port **9100**, et que la route entre `dns1` et la machine existe.

## 6.5.8 Grafana : source de données et tableau de bord

### Ajouter Prometheus comme source de données

Dans l'interface web de Grafana : menu **Connections → Data sources**, puis **Add new data source** → sélectionner **Prometheus** → champ **Prometheus server URL** : `http://192.168.123.22:9090` → **Save & test**. Résultat attendu : message vert **« Successfully queried the Prometheus API »**. Si Grafana et Prometheus sont sur la même machine, on peut aussi utiliser `http://localhost:9090`.

### Importer le tableau de bord 1860

Le tableau de bord « **Node Exporter Full** » (n° **1860**) : menu **Dashboards → New → Import**, saisir l'identifiant **1860** puis **Load**, choisir la source de données **Prometheus** créée précédemment, puis **Import**. En haut du tableau de bord, le menu **Host** permet de passer d'une machine à l'autre ; on y lit CPU, mémoire, disques, réseau et temps de fonctionnement. D'autres tableaux de bord sont disponibles sur `grafana.com/grafana/dashboards`.

### Quelques requêtes PromQL utiles

| Requête | Signification |
|---|---|
| `up` | 1 si la cible répond, 0 sinon |
| `node_load1` | charge moyenne sur 1 minute |
| `100 - avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100` | utilisation CPU en % |
| `node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes * 100` | mémoire disponible en % |
| `node_filesystem_avail_bytes{mountpoint="/"}` | espace libre sur la partition racine |

:::retenir `rate()` : la base de PromQL
`rate()` calcule une **vitesse par seconde** à partir d'un compteur qui ne fait qu'**augmenter**, comme le temps CPU cumulé (`node_cpu_seconds_total`). Sans `rate()`, un compteur brut ne dit rien d'utile en lui-même — c'est sa **variation** dans le temps qui donne l'information (ici, le pourcentage d'utilisation).
:::

## 6.5.9 Dépannage et bonnes pratiques

| Symptôme | Vérification |
|---|---|
| Prometheus ne démarre pas | `promtool check config` ; `journalctl -u prometheus` |
| Cible **DOWN** | service `node_exporter` actif ? port 9100 ouvert ? `curl http://IP:9100/metrics` |
| Grafana injoignable | `http_addr` correct ? point-virgule retiré ? port 3000 ouvert ? |
| « Bad Gateway » dans Grafana | URL de la source de données erronée, ou Prometheus arrêté |
| Graphes décalés ou vides | horloges désynchronisées : configurer **NTP** sur toutes les machines (voir chapitre 6.3) |

:::attention Sécurité
Changer le mot de passe **admin** par défaut de Grafana ; limiter les ports **9090** et **9100** au réseau interne ; publier Grafana en **HTTPS** derrière un proxy inverse.
:::

:::examen Ce qui tombe à l'examen
Expliquer le modèle **pull** de Prometheus et le rôle de `node_exporter` ; écrire un bloc `scrape_configs` valide en YAML ; justifier l'utilisation d'un compte système dédié pour Prometheus ; décrire les étapes pour relier Grafana à Prometheus et importer un tableau de bord ; citer les ports à ne jamais exposer sur Internet (9090, 9100, 445, 137-139).
:::

## 6.5.10 Points clés

1. **FTP** (20/21, en clair) peut être remplacé par **SFTP** via SSH ; **NFS** (2049, `/etc/exports`) partage entre systèmes Unix ; **SAMBA** (445 + 137-139) partage à la Windows, mais ne doit **jamais** sortir sur Internet ;
2. superviser une infrastructure permet de détecter une panne avant les utilisateurs, suivre les ressources, dimensionner et analyser un incident ;
3. **Prometheus** (port 9090) collecte en mode *pull* via **node_exporter** (port 9100, un par machine) ; **Grafana** (port 3000) visualise, en se connectant à Prometheus comme source de données ;
4. Prometheus tourne sous un **utilisateur système dédié**, démarré par un fichier `systemd` avec `--storage.tsdb.retention.time`, `--web.enable-lifecycle` ; `promtool check config` valide la syntaxe avant d'appliquer ;
5. le tableau de bord **1860** (« Node Exporter Full ») donne en un coup d'œil CPU, mémoire, disque et réseau de chaque machine ; **jamais** exposer 9090/9100 sur Internet, et publier Grafana en HTTPS derrière un proxy.
