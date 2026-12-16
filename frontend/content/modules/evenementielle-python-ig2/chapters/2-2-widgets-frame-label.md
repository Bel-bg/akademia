## 2.2.1 Un widget est une classe

Tkinter utilise une approche **orientée objet** : un widget est simplement **une classe Python**. Créer un widget, c'est **instancier** la classe correspondante. Les widgets les plus courants sont :

`Frame`, `Label`, `Button`, `Checkbutton`, `Entry`, `Combobox`…

Chaque widget a des **propriétés partagées** et des **propriétés spécifiques** :

```python
ttk.Button(root, text="Cliquez-moi", command=callback)
ttk.Label(root, text="Bonjour")
```

Le premier argument est toujours le **parent** (la fenêtre ou un `Frame`).

## 2.2.2 Configurer un widget

On peut lire et modifier les options d'un widget de plusieurs manières :

```python
from tkinter import *
from tkinter import ttk

root = Tk()

def buttonpressed():
    print("clic !")

# création avec deux options
button = ttk.Button(root, text="Hello", command=buttonpressed)
button.grid()

button['text']                    # lire l'option text
button['text'] = 'goodbye'        # la modifier (style dictionnaire)
button.configure(text='goodbye')  # autre façon équivalente
button.configure()                # toutes les options du widget
```

:::retenir Deux écritures équivalentes
`widget['option'] = valeur` et `widget.configure(option=valeur)` font la même chose. La seconde permet de modifier **plusieurs options à la fois**.
:::

:::attention `command` attend une fonction, pas un appel
On écrit `command=buttonpressed` et **non** `command=buttonpressed()`. Avec les parenthèses, la fonction serait exécutée immédiatement, à la création du bouton, et c'est son résultat (`None`) qui serait passé à `command`.
:::

## 2.2.3 Le widget `Frame`

Un **Frame** est un **conteneur** pour d'autres widgets : il sert à **organiser** les widgets dans une fenêtre.

| Propriété | Rôle |
|---|---|
| `padding` | Marge intérieure |
| `borderwidth` | Largeur de la bordure |
| `relief` | Type de bordure (`flat`, `raised`, `sunken`, `groove`, `ridge`, `solid`) |
| `width`, `height` | Dimensions |
| `style` | Style à appliquer |

```python
from tkinter import *
from tkinter import ttk

root = Tk()
f = ttk.Frame(root)

f['padding'] = 5                 # 5 pixels de chaque côté
f['padding'] = (5, 10)           # 5 gauche/droite, 10 haut/bas
f['padding'] = (5, 7, 10, 12)    # gauche 5, haut 7, droite 10, bas 12

f['borderwidth'] = 2
f['relief'] = 'sunken'

s = ttk.Style()
s.configure('Danger.TFrame', background='red', borderwidth=5, relief='raised')
ttk.Frame(root, width=200, height=200, style='Danger.TFrame').grid()
```

:::attention Un nom de style suit une convention
Pour un style personnalisé d'un widget `Frame`, le nom se termine par `.TFrame` (`Danger.TFrame`). Pour un `Label`, ce serait `Quelquechose.TLabel`.
:::

## 2.2.4 Le widget `Label`

Un **Label** affiche du **texte** ou une **image**. L'utilisateur **ne peut pas le modifier**. On utilise `ttk.Label`, et on peut **lier le texte à une variable**.

| Propriété | Rôle |
|---|---|
| `text` | Texte affiché |
| `font` | Police de caractères |
| `background` | Couleur de fond |
| `foreground` | Couleur du texte |
| `relief` | Type de bordure |
| `textvariable` | Variable (`StringVar`) liée au texte |
| `image` | Image affichée |

```python
from tkinter import *
from tkinter import ttk

root = Tk()

label = ttk.Label(root, text='Full name:')
label.grid()

# Lier le texte à une variable
resultsContents = StringVar()
label['textvariable'] = resultsContents
resultsContents.set('New value to display')   # le label se met à jour tout seul

# Afficher une image (format GIF/PNG sans Pillow)
image = PhotoImage(file='image.gif')
label['image'] = image
root.mainloop()
```

Pour d'autres formats (JPEG…), on installe **Pillow** (`pip install pillow`) puis on utilise `ImageTk.PhotoImage(Image.open('image.jpg'))`.

:::attention Garder une référence à l'image
Si l'objet `PhotoImage` n'est stocké dans aucune variable qui survit, Python le détruit et l'image **disparaît**. Toujours le conserver dans une variable (comme `image` ci-dessus).
:::

## 2.2.5 Variables Tkinter : `StringVar`, `BooleanVar`…

Les **variables de contrôle** (`StringVar`, `IntVar`, `DoubleVar`, `BooleanVar`) sont des objets qui **synchronisent** un widget et une valeur Python : quand l'un change, l'autre suit.

```python
nom = StringVar()
champ = ttk.Entry(root, textvariable=nom)   # saisie liée à la variable
nom.set("Koffi")                            # affiche Koffi dans le champ
print(nom.get())                            # lit ce que l'utilisateur a saisi
```

On les retrouve pour les **cases à cocher** (`Checkbutton` avec `variable=BooleanVar()`), les **champs de saisie** (`Entry`) et les **listes déroulantes** (`Combobox`).

:::exemple Un mini-formulaire
```python
root = Tk()
nom = StringVar()
ttk.Label(root, text="Nom :").grid(row=0, column=0)
ttk.Entry(root, textvariable=nom).grid(row=0, column=1)
ttk.Button(root, text="Afficher", command=lambda: print(nom.get())).grid(row=1, column=0, columnspan=2)
root.mainloop()
```
:::

:::examen Question type
« Comment afficher dans un `Label` un texte qui change au fil du programme ? » Réponse : lier le label à une `StringVar` avec `textvariable`, puis appeler `.set()` ; le label se met à jour automatiquement.
:::
