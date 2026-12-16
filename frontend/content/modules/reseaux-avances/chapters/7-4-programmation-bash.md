Automatiser une tâche répétitive, un script de démarrage, ou traiter en masse des fichiers trouvés sur un serveur : c'est le métier de la **programmation Bash**. Ce chapitre couvre la syntaxe des scripts shell, et deux commandes complexes très utilisées en administration : `find` et `xargs`.

## 7.4.1 Deux commandes complexes : find et xargs

**`find`** recherche des fichiers selon des critères (nom, date de modification, type…) et peut exécuter une action sur chaque résultat :

```bash
find ~/ -name '*.txt'                              # cherche tous les .txt dans le home
find ~/ -name 'core*' -exec rm {} \;               # exécute rm sur chaque résultat ({} = le chemin trouvé)
find ~/ -mtime -1                                  # fichiers modifiés durant les dernières 24h
find ~/ -mtime 1                                   # fichiers modifiés il y a exactement 24h
find ~/ -type f -atime +5 -exec rm {} \;           # fichiers (type f) non accédés depuis plus de 5 jours
find . -name "* *" -maxdepth 0 -exec rm -f {} \;   # limite la recherche au répertoire courant (profondeur 0)
```

`{}` est substitué par le chemin complet du fichier trouvé ; `\;` termine la commande `-exec` (l'antislash protège le `;` de l'interprétation par le shell).

**`xargs`** construit une commande à partir de l'entrée standard — une alternative plus robuste à `-exec` pour les listes de fichiers volumineuses, et indispensable quand l'action n'est pas liée à `find` :

```bash
find ~/mail -type f | xargs grep "Linux"      # cherche "Linux" dans tous les fichiers trouvés
find /usr/bin -type f | xargs file            # applique 'file' à chaque fichier trouvé
echo 'one two three' | xargs -t mkdir         # -t affiche la commande exécutée avant de la lancer
find . -name "*.txt" | xargs rm               # équivalent (souvent plus rapide) à find ... -exec rm {} \;
```

## 7.4.2 Variables et arguments

```bash
nom="Akademia"            # affectation SANS espace autour du = (obligatoire)
echo "$nom"                # lecture : précédée d'un $, entre guillemets pour éviter le découpage par espace
echo "$1" "$2"              # $1, $2... = arguments positionnels du script ($0 = le nom du script lui-même)
echo "$#"                   # nombre d'arguments passés au script
echo "$@"                   # tous les arguments, un par un
```

## 7.4.3 Sous-exécution et arithmétique

```bash
fichiers=$(ls /var/log)        # sous-exécution : $(commande) capture la sortie d'une commande dans une variable
total=$((3 + 4 * 2))           # arithmétique entière : $(( expression ))
echo "$total"                  # affiche 11
```

## 7.4.4 Structures de contrôle

```bash
if [ "$1" = "start" ]; then
    echo "Démarrage"
elif [ "$1" = "stop" ]; then
    echo "Arrêt"
else
    echo "Usage : $0 {start|stop}"
fi
```

La commande **`test`** (équivalente aux crochets `[ ]`) évalue une condition : `[ -f fichier ]` (le fichier existe et est un fichier normal), `[ -d dossier ]` (c'est un dossier), `[ "$a" = "$b" ]` (égalité de chaînes), `[ "$a" -eq "$b" ]` (égalité numérique).

```bash
case "$1" in
    start) echo "Démarrage" ;;
    stop)  echo "Arrêt" ;;
    *)     echo "Usage : $0 {start|stop}" ;;
esac
```

`case` compare une valeur à plusieurs motifs (avec jocker `*` pour le cas par défaut), c'est l'équivalent shell d'un `switch`.

## 7.4.5 Les boucles

```bash
for f in *.log; do
    echo "Traitement de $f"
done

i=0
while [ $i -lt 5 ]; do
    echo $i
    i=$((i + 1))
done

until [ -f /tmp/signal ]; do
    sleep 1
done
echo "Signal détecté"
```

`for` itère sur une liste (fichiers, mots, résultat de commande) ; `while` répète tant qu'une condition est vraie ; `until` répète **jusqu'à** ce qu'une condition devienne vraie (logique inversée de `while`).

## 7.4.6 Les fonctions

```bash
sauvegarder() {
    local repertoire="$1"
    tar -czf "backup-$(date +%Y%m%d).tar.gz" "$repertoire"
    echo "Sauvegarde de $repertoire terminée"
}

sauvegarder /etc
```

`local` limite la portée d'une variable à l'intérieur de la fonction (sans `local`, une variable modifiée dans une fonction reste modifiée globalement après son exécution — une source classique de bugs). Les arguments d'une fonction se lisent exactement comme ceux d'un script (`$1`, `$2`, `$#`…).
