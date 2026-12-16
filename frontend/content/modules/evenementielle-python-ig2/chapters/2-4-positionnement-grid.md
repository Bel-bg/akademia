## 2.4.1 Trois gestionnaires de positionnement

Un widget n'apparaît dans la fenêtre que s'il est **positionné**. Tkinter propose trois méthodes :

| Méthode | Caractéristique |
|---|---|
| `pack` | Puissante, mais pas triviale à comprendre |
| `grid` | Puissante et **plus intuitive** : lignes et colonnes |
| `place` | **Contrôle absolu** (comme `position: absolute` en CSS) |

:::attention Ne pas mélanger
Il est déconseillé de mélanger `pack`, `grid` et `place` **dans un même conteneur** : Tkinter peut boucler indéfiniment en cherchant la bonne disposition. Le cours se concentre sur `grid`.
:::

## 2.4.2 Principe de `grid`

`grid` place les widgets dans un système de **lignes** et de **colonnes**, numérotées **à partir de 0**.

- tous les widgets de la **même colonne** sont alignés verticalement ;
- tous les widgets de la **même ligne** sont alignés horizontalement ;
- un widget non positionné avec `grid` **n'est pas affiché**.

```python
label.grid(row=0, column=0)
champ.grid(row=0, column=1)
bouton.grid(row=1, column=0, columnspan=2)   # sur deux colonnes
```

| Option | Rôle |
|---|---|
| `row`, `column` | Cellule de destination |
| `rowspan`, `columnspan` | Nombre de lignes / colonnes occupées |
| `sticky` | Collage du widget dans sa cellule |
| `padx`, `pady` | Marges **extérieures** |
| `ipadx`, `ipady` | Marges **intérieures** |

## 2.4.3 Exemple complet

```python
from tkinter import *
from tkinter import ttk

root = Tk()

content = ttk.Frame(root)
frame = ttk.Frame(content, borderwidth=5, relief="sunken", width=200, height=100)
namelbl = ttk.Label(content, text="Name")
name = ttk.Entry(content)

onevar = BooleanVar()
twovar = BooleanVar()
threevar = BooleanVar()
onevar.set(True)
twovar.set(False)
threevar.set(True)

one = ttk.Checkbutton(content, text="One", variable=onevar, onvalue=True)
two = ttk.Checkbutton(content, text="Two", variable=twovar, onvalue=True)
three = ttk.Checkbutton(content, text="Three", variable=threevar, onvalue=True)
ok = ttk.Button(content, text="Okay")
cancel = ttk.Button(content, text="Cancel")

content.grid(column=0, row=0, sticky=(N, S, E, W))
frame.grid(column=0, row=0, columnspan=3, rowspan=2, sticky=(N, S, E, W))
namelbl.grid(column=3, row=0, columnspan=2, sticky=(N, W), padx=5)
name.grid(column=3, row=1, columnspan=2, sticky=(N, E, W), pady=5, padx=5)
one.grid(column=0, row=3)
two.grid(column=1, row=3)
three.grid(column=2, row=3)
ok.grid(column=3, row=3)
cancel.grid(column=4, row=3)

root.mainloop()
```

## 2.4.4 Positionnement interne : `sticky`

Un widget peut être plus petit que sa cellule. L'option `sticky` indique **comment le placer** dans cette cellule :

| Valeur | Effet |
|---|---|
| `N`, `S`, `E`, `W` | Collé au Nord, Sud, Est, Ouest |
| `NE`, `NW`, `SE`, `SW` | Collé dans un coin |
| `(N, S, E, W)` ou `"nsew"` | **Étiré** pour remplir toute la cellule |
| `"ew"` | Étiré horizontalement |

Sans `sticky`, le widget est **centré** dans sa cellule.

## 2.4.5 Gérer le redimensionnement de la fenêtre

Par défaut, quand on agrandit la fenêtre, les widgets **ne bougent pas**. Pour qu'ils s'adaptent, on configure les lignes et les colonnes :

- `rowconfigure(i, weight=…)` et `columnconfigure(i, weight=…)` ;
- options : `weight` (**priorité** de redimensionnement), `minsize` (taille **minimale**), `pad` (marge intérieure).

```python
root.columnconfigure(0, weight=1)
root.rowconfigure(0, weight=1)
content.columnconfigure(0, weight=3)
content.columnconfigure(1, weight=3)
content.columnconfigure(2, weight=3)
content.columnconfigure(3, weight=1)
content.columnconfigure(4, weight=1)
content.rowconfigure(1, weight=1)
```

Ici, les colonnes 0 à 2 reçoivent **trois fois plus** d'espace supplémentaire que les colonnes 3 et 4. Un `weight` de 0 (valeur par défaut) signifie que la ligne ou la colonne **ne grandit pas**.

:::attention Deux conditions pour que ça marche
1. Il faut **aussi** spécifier `sticky` sur le widget, sinon il reste centré dans sa cellule agrandie.
2. Il faut un `minsize` si l'on veut qu'une ligne ou colonne ne soit pas réduite à zéro.
:::

:::retenir À retenir
`grid` = **lignes/colonnes** (à partir de 0) ; `columnspan`/`rowspan` = fusion de cellules ; `sticky` = position **dans** la cellule ; `weight` = comportement lors du **redimensionnement**.
:::

:::examen Question type
« Un bouton placé en `row=2, column=0` doit occuper toute la largeur d'un formulaire de 2 colonnes. Quelle instruction ? » Réponse : `bouton.grid(row=2, column=0, columnspan=2, sticky="ew")`.
:::
