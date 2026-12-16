## 2.3.1 Deux façons d'écouter un évènement

Avec Tkinter, on dispose de deux mécanismes :

| Mécanisme | Rôle |
|---|---|
| `command` | Écoute le **clic** sur un bouton |
| `bind` | Écoute **n'importe quel évènement** supporté sur un widget |

La méthode `command` est limitée : certains widgets seulement (boutons, cases à cocher…), **un seul évènement** (le clic) et **une seule fonction**. La méthode `bind` contourne ces trois limites : elle s'applique à **tous les widgets**, supporte **plusieurs évènements** et peut déclencher **plusieurs fonctions** pour un même évènement.

## 2.3.2 Signature de `bind`

```python
widget.bind(event_pattern, handler, add)
```

| Paramètre | Rôle |
|---|---|
| `event_pattern` | Chaîne qui décrit l'évènement à écouter |
| `handler` | Fonction exécutée en réponse (elle reçoit **l'objet évènement**) |
| `add` | Pour **ajouter** la fonction à celles déjà liées, au lieu de les remplacer (par convention `add="+"`) |

```python
def au_clic(event):
    print("clic en", event.x, event.y)

root.bind("<Button-1>", au_clic)
```

:::attention Le gestionnaire reçoit un argument
Un gestionnaire lié par `bind` doit accepter **un paramètre** (`event`), alors qu'une fonction passée à `command` n'en reçoit aucun. Oublier ce paramètre provoque une erreur au premier évènement.
:::

## 2.3.3 Le pattern d'évènement

Un pattern suit la syntaxe :

```text
<modificateur-type-détail>
```

- **modificateur** : optionnel, il précise des touches ou combinaisons de touches ;
- **type** : le type d'évènement ;
- **détail** : éventuellement, le bouton de la souris ou la touche concernée.

### Types d'évènements courants

| Type | Déclencheur |
|---|---|
| `ButtonPress`, `Button` | Appui sur un bouton de souris |
| `ButtonRelease` | Relâchement d'un bouton de souris |
| `KeyPress`, `Key` | Appui sur une touche |
| `KeyRelease` | Relâchement d'une touche |
| `Motion` | Déplacement de la souris |
| `MouseWheel` | Molette |
| `Enter`, `Leave` | La souris entre dans / quitte le widget |
| `FocusIn`, `FocusOut` | Le widget gagne / perd le focus |
| `Configure` | Changement de taille ou de position |
| `Destroy` | Destruction du widget |

Le cours liste aussi `Activate`, `Deactivate`, `Circulate`, `Colormap`, `Create`, `Expose`, `Gravity`, `Map`, `Unmap`, `Property`, `Reparent`, `ResizeRequest`, `Visibility`… Pour chaque type, il faut connaître **le déclencheur** et **les widgets concernés**.

### Les détails

Pour `ButtonPress` et `ButtonRelease` :

- `Button-1` : clic **gauche** ;
- `Button-2` : clic du **milieu** ;
- `Button-3` : clic **droit**.

Pour `KeyPress` et `KeyRelease`, le détail est le **nom de la touche** : `<KeyPress-a>` (touche a), `<KeyPress-Return>` (touche Entrée).

### Les modificateurs

| Modificateur | Sens |
|---|---|
| `Control` | Touche Ctrl |
| `Alt` | Touche Alt |
| `Shift` | Touche Maj |
| `Lock` | Verrouillage majuscules |
| `Button1` (`B1`), `Button2`, `Button3`… | Bouton de souris **maintenu** pendant l'évènement |
| `Double`, `Triple`, `Quadruple` | Répétition rapide |

```python
root.bind("<Control-s>", sauvegarder)          # Ctrl + S
root.bind("<Double-Button-1>", ouvrir)         # double-clic gauche
canvas.bind("<B1-Motion>", dessiner)           # déplacement bouton gauche enfoncé
champ.bind("<KeyRelease>", filtrer)            # après chaque frappe
champ.bind("<Return>", valider)                # touche Entrée
```

## 2.3.4 Enchaînement d'évènements

Le pattern peut décrire une **suite** d'évènements :

- `<KeyPress-A><KeyPress-B>` : la touche A puis la touche B ;
- `<Button-1><Motion>` : clic gauche suivi d'un mouvement de souris.

## 2.3.5 Les détails de l'objet évènement

Le gestionnaire reçoit un objet `event` dont les attributs renseignent sur ce qui s'est passé :

| Attribut | Contenu |
|---|---|
| `event.x`, `event.y` | Position de la souris dans le widget |
| `event.widget` | Le widget qui a reçu l'évènement |
| `event.keysym` | Nom symbolique de la touche (`'Return'`, `'a'`) |
| `event.char` | Caractère saisi |
| `event.num` | Numéro du bouton de souris |

## 2.3.6 TP : formulaire d'enregistrement des clients d'une banque

**Énoncé.** On veut un formulaire pour enregistrer les clients d'une banque : **Nom**, **Prénom**, **Sexe** (M, F), **RIB** et un bouton **Valider**. Au clic sur Valider, on affiche une `messagebox` récapitulative et on **enregistre** les informations dans un **fichier CSV**.

```python
import csv
import os
from tkinter import *
from tkinter import ttk, messagebox

FICHIER = "clients.csv"

def valider():
    nom = nom_var.get().strip()
    prenom = prenom_var.get().strip()
    sexe = sexe_var.get()
    rib = rib_var.get().strip()

    if not (nom and prenom and sexe and rib):
        messagebox.showwarning("Champs manquants", "Tous les champs sont obligatoires.")
        return

    messagebox.showinfo("Récapitulatif",
        f"Nom : {nom}\nPrénom : {prenom}\nSexe : {sexe}\nRIB : {rib}")

    nouveau = not os.path.exists(FICHIER)
    with open(FICHIER, "a", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        if nouveau:
            w.writerow(["nom", "prenom", "sexe", "rib"])   # en-tête
        w.writerow([nom, prenom, sexe, rib])

root = Tk()
root.title("Nouveau client")

nom_var, prenom_var, rib_var = StringVar(), StringVar(), StringVar()
sexe_var = StringVar(value="M")

ttk.Label(root, text="Nom").grid(row=0, column=0, sticky="w", padx=5, pady=3)
ttk.Entry(root, textvariable=nom_var).grid(row=0, column=1, padx=5)
ttk.Label(root, text="Prénom").grid(row=1, column=0, sticky="w", padx=5, pady=3)
ttk.Entry(root, textvariable=prenom_var).grid(row=1, column=1, padx=5)
ttk.Label(root, text="Sexe").grid(row=2, column=0, sticky="w", padx=5, pady=3)
cadre_sexe = ttk.Frame(root)                       # un Frame pour regrouper M et F
cadre_sexe.grid(row=2, column=1, sticky="w", padx=5)
ttk.Radiobutton(cadre_sexe, text="M", variable=sexe_var, value="M").grid(row=0, column=0)
ttk.Radiobutton(cadre_sexe, text="F", variable=sexe_var, value="F").grid(row=0, column=1)
ttk.Label(root, text="RIB").grid(row=3, column=0, sticky="w", padx=5, pady=3)
ttk.Entry(root, textvariable=rib_var).grid(row=3, column=1, padx=5)

bouton = ttk.Button(root, text="Valider", command=valider)
bouton.grid(row=4, column=0, columnspan=2, pady=8)
root.bind("<Return>", lambda e: valider())      # Entrée = Valider

root.mainloop()
```

:::retenir Ce que ce TP met en jeu
`StringVar` pour lire les champs, `messagebox` pour informer, le module `csv` avec `with open(..., "a", newline="")` pour **ajouter** une ligne sans effacer les précédentes, et `bind("<Return>")` en complément de `command`.
:::

:::attention `newline=""` avec `csv`
Sans `newline=""`, Windows insère une ligne vide entre chaque enregistrement du fichier CSV.
:::

:::examen Question type
« Pourquoi préférer `bind` à `command` pour réagir à la touche Entrée ? » Réponse : `command` n'écoute que le clic de certains widgets ; `bind` écoute n'importe quel évènement (ici `<Return>`) sur n'importe quel widget.
:::
