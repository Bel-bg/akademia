## 2.3.1 Internet et Web : deux notions différentes

- **Internet** est l'**infrastructure** : le réseau mondial des réseaux.
- Le **Web** (*World Wide Web*) est un **service** qui fonctionne sur Internet : des pages liées entre elles, consultées avec un **navigateur**.
- La **messagerie électronique**, le **transfert de fichiers** (FTP) sont d'autres services d'Internet.

## 2.3.2 Anatomie d'une URL

Une **URL** (*Uniform Resource Locator*) indique **où trouver une ressource** et **comment y accéder**.

```text
http://ftp.monentreprise.net:8080/service/client.html
\__/   \________________/ \__/ \________________/
 |             |           |           |
protocole    FQDN        port    chemin d'accès
```

| Élément | Exemple | Définition |
|---|---|---|
| **Protocole** | `http` | Le langage utilisé pour accéder à la ressource |
| **FQDN** (*Fully Qualified Domain Name*) | `ftp.monentreprise.net` | Nom **complet** de la machine : nom d'hôte + domaine |
| **Nom de domaine** | `monentreprise.net` | Nom de l'organisation **+** classification du domaine |
| **Nom de l'organisation** | `monentreprise` | Partie propre à l'entité |
| **Classification (extension, TLD)** | `net` | Type ou pays du domaine : `.com`, `.org`, `.net`, `.fr`, `.bj`… |
| **Port** | `8080` | Numéro du port du service (par défaut 80 pour HTTP, 443 pour HTTPS) |
| **Chemin d'accès** | `service/client.html` | Position de la ressource sur le serveur |

:::retenir FQDN et domaine
**FQDN = nom d'hôte + nom de domaine.** Dans `www.google.fr` : `www` est le **nom d'hôte** (le serveur web), `google.fr` est le **nom de domaine**, `google` est le **nom de l'organisation** et `fr` est la **classification** du domaine.
:::

:::exemple Décomposer `https://www.google.fr`
- Protocole : **https**
- FQDN : **www.google.fr**
- Nom de domaine : **google.fr**
- Nom de l'organisation : **google**
- Classification : **fr**
- Port : **443** (port par défaut de HTTPS)
:::

:::attention Port par défaut de HTTPS
Le corrigé d'origine indique « 80 (par défaut) » pour `https://www.google.fr`. Le port par défaut de **HTTP** est 80, mais celui de **HTTPS** est **443**.
:::

:::exemple Autre décomposition
`http://www.physique.net/guest/directory/Physical Sciences/physics`
- **http** : nom du protocole ;
- **www.physique.net** : FQDN ;
- **www** : serveur web ;
- **physique.net** : nom de domaine ;
- **physique** : nom de l'organisation ; **net** : classification du domaine ;
- **/guest/directory/Physical Sciences/physics** : chemin de la ressource.
(Dans une vraie URL, l'espace s'écrit `%20`.)
:::

## 2.3.3 Le DNS

Les machines ne se repèrent que par des adresses IP. Le **DNS** (*Domain Name System*) est l'annuaire qui **traduit un nom de domaine en adresse IP** (et inversement). Quand tu tapes `www.google.fr`, ton ordinateur interroge un serveur DNS pour obtenir l'adresse IP du serveur.

## 2.3.4 Le proxy et le pare-feu

- Le **proxy** est la **machine intermédiaire entre le web et les ordinateurs d'un réseau local** : il relaie les requêtes, peut les filtrer et garde en mémoire (cache) les pages déjà demandées.
- Un **pare-feu** protège un réseau d'une **intrusion externe non autorisée**.

## 2.3.5 Rechercher efficacement sur Internet

Un **moteur de recherche** permet de **faire des recherches** (trouver des pages) sur Internet. Il ne sert **pas** à envoyer et recevoir des messages : c'est le rôle de la **messagerie**. On accède aux sites avec un **navigateur**.

Pour **optimiser** une recherche, on utilise des opérateurs :

| Opérateur | Effet | Exemple |
|---|---|---|
| `"…"` | Expression **exacte** | `"réseau local"` |
| `-` | **Exclut** un mot | `réseau -social` |
| `*` | Remplace un ou plusieurs caractères/mots (troncature) | `opéra*` : opéra, opérateur… |
| `site:` | Limite à un site | `site:eneam.bj admission` |
| `filetype:` | Limite à un type de fichier | `filetype:pdf réseaux` |

## 2.3.6 La messagerie : À, CC, CCI

Pour envoyer **le même message à plusieurs personnes à la fois**, on met les adresses dans les champs :

| Champ | Signification | Les autres destinataires voient-ils l'adresse ? |
|---|---|---|
| **À** | Destinataire principal | Oui |
| **CC** | Copie carbone | Oui |
| **CCI** | Copie carbone **invisible** (*Cci* / *Bcc*) | **Non** |

Pour qu'**aucun destinataire ne voie les adresses des autres**, on utilise le champ **CCI**.

:::examen Questions types
« Décomposez l'URL … : protocole, FQDN, nom de domaine, organisation, port, chemin. » · « Quel champ utiliser pour ne pas révéler les adresses des destinataires ? » (CCI) · « Comment appelle-t-on la machine intermédiaire entre le web et un réseau local ? » (proxy)
:::
