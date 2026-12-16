Derrière chaque serveur réseau administré sous Linux (DNS, DHCP, pare-feu…) se cache un administrateur qui édite des fichiers de configuration en ligne de commande, filtre des journaux (*logs*) et planifie des tâches automatiques. Ce chapitre couvre trois outils indispensables à cet usage : l'éditeur **Vim**, les filtres **sed** et **awk**, et le planificateur **crontab**.

## 7.2.1 L'éditeur Vim

**Vi** a été créé en 1976 par Bill Joy ; son nom signifie *Visual* (il démarre en fait la commande `ex` en mode plein écran). **Vim** (*Vi IMproved*) est le clone de `vi` distribué par défaut dans la quasi-totalité des distributions Linux.

```bash
vim nom_fichier   # ouvre le fichier (ou le crée s'il n'existe pas)
```

Vim est un éditeur **modal** : les touches du clavier changent de signification selon le mode actif.

| Mode | Comment y entrer | Rôle |
|---|---|---|
| **Normal** (interactif) | mode de départ, ou `Échap` depuis un autre mode | déplacement, copier/coller, suppression — les lettres sont des **commandes**, pas du texte |
| **Insertion** | `i` (insérer avant le curseur), `a` (après), `o` (nouvelle ligne) | saisie de texte classique |
| **Remplacement** | `R` | chaque caractère tapé écrase le caractère existant |
| **Ex** (ligne de commande) | `:` depuis le mode normal | commandes sur le fichier entier (enregistrer, quitter, rechercher/remplacer…) |

Quelques commandes du mode Ex pour quitter Vim :

| Commande | Effet |
|---|---|
| `ZZ` (en mode normal) | enregistrer et quitter |
| `:x` ou `:wq` | enregistrer et quitter |
| `:q` | quitter (si le fichier n'a pas été modifié) |
| `:q!` | quitter **sans enregistrer** les modifications |

Déplacements et éditions de base en mode normal : `h j k l` (gauche/bas/haut/droite), `dd` (supprimer la ligne), `yy` (copier la ligne), `p` (coller après), `/motif` (rechercher), `:%s/ancien/nouveau/g` (rechercher-remplacer sur tout le fichier, syntaxe partagée avec `sed`).

## 7.2.2 sed : l'éditeur de flux

**sed** (*stream editor*) applique des transformations **ligne par ligne** à un flux de texte, sans notion de colonnes/champs. Sa syntaxe de base :

```bash
sed 's/ancien/nouveau/' fichier     # remplace la 1ère occurrence de chaque ligne, affiche le résultat
sed 's/ancien/nouveau/g' fichier    # remplace TOUTES les occurrences de chaque ligne (g = global)
sed -i 's/ancien/nouveau/' fichier  # -i : modifie le fichier directement (in-place), sans -i rien n'est écrit sur le disque
sed -n '1,10p' fichier              # -n (ne rien afficher par défaut) + p (print) : affiche seulement les lignes 1 à 10
sed '/motif/d' fichier              # d : supprime les lignes contenant motif
sed -n '$=' fichier                 # affiche le numéro de la dernière ligne (équivalent de wc -l)
```

sed ne propose qu'une poignée d'options à une lettre (`-n`, `-e`, `-i`, `-r`/`-E` pour les regex étendues, `-s`, `-u`…) — il ne couvre pas la quasi-totalité de l'alphabet, contrairement à une idée reçue.

## 7.2.3 awk : le filtre par champs

**awk** découpe chaque ligne en **champs** (séparés par défaut par des espaces/tabulations) et exécute un bloc d'instructions pour chaque ligne qui correspond à un motif. C'est la différence clé avec `sed` : *awk agit sur les champs, sed agit sur les lignes*.

```bash
awk '{ print $1 }' fichier                  # affiche le 1er champ de chaque ligne
awk -F: '{ print $1, $3 }' /etc/passwd      # -F change le séparateur de champ (ici ':')
awk '$3 > 100 { print $0 }' fichier         # n'affiche que les lignes où le 3e champ dépasse 100
awk '{ total += $2 } END { print total }' fichier   # cumule le 2e champ, affiche le total à la fin (bloc END)
awk 'BEGIN { print "Nom:Note" }' fichier    # bloc BEGIN : exécuté avant la lecture du fichier (ex. pour une entête)
```

`$0` désigne la ligne entière, `NR` le numéro de la ligne courante (*Number of Record*), `NF` le nombre de champs de la ligne courante, `OFS` le séparateur utilisé en sortie (par `print`). awk gère aussi des **tableaux associatifs** (`a[clé]++` pour compter des occurrences) et les fonctions `sub()`/`gsub()` pour remplacer du texte (équivalent de `s///` et `s///g` en sed, mais utilisable sur un champ précis).

**Retenir le réflexe d'examen** : filtrer par ligne entière ou motif simple → `grep`/`sed` ; compter, cumuler, trier par colonne, recomposer un format → `awk`.

## 7.2.4 crontab : planifier des tâches

**crontab** exécute une commande à intervalles réguliers, selon 5 champs séparés par des espaces :

```text
minute  heure  jour-du-mois  mois  jour-de-semaine   commande
  *       *         *          *         *
 0-59   0-23       1-31      1-12      0-7 (0 et 7 = dimanche)
```

- `*` signifie « à chaque valeur possible » ;
- `*/N` signifie « toutes les N unités » (ex. `*/2` dans le champ heure = toutes les 2 heures) ;
- `A-B` est une plage (ex. `1-6` = du lundi au samedi) ;
- `A,B,C` énumère plusieurs valeurs.

Exemples :

| Ligne crontab | Fréquence |
|---|---|
| `1 1 1 1 1 commande` | une seule fois par an, le 1er janvier à 01h01, **et** uniquement si ce jour tombe un lundi (tous les champs doivent être satisfaits) |
| `*/2 1 * * 0-7/2 commande` | toutes les 2 minutes, à 1h du matin, les jours de semaine pairs (dimanche, mardi, jeudi, samedi) |
| `* * * * * commande` | chaque minute (fréquence minimale native de cron) |

La fréquence minimale d'une tâche cron est **1 fois par minute** (le champ minute ne descend pas en dessous de l'unité « minute »). Pour exécuter une commande 2 à 3 fois par minute, il faut ruser **à l'intérieur** de la tâche elle-même, par exemple en lançant la commande en arrière-plan avec un `sleep` intermédiaire :

```bash
* * * * * commande; sleep 20; commande; sleep 20; commande
```

(la ligne crontab se déclenche une fois par minute, mais exécute la commande 3 fois à 20 secondes d'intervalle à l'intérieur de cette minute).
