## 2.1.1 Pourquoi Tkinter ?

Il existe plusieurs bibliothèques graphiques en Python : **PyQt**, **Kivy**, **wxPython**, **Tkinter**. Le cours retient Tkinter parce qu'elle :

- est **livrée avec Python** ;
- est **simple à utiliser** ;
- est **bien documentée** ;
- est **multiplateforme**.

## 2.1.2 Un peu d'histoire

| | Tk | Tkinter |
|---|---|---|
| **Nature** | Bibliothèque graphique pour le langage **Tcl** | Interface entre **Tk et Python** |
| **Création** | 1988, par John Ousterhout | 1991, par Fredrik Lundh |
| **Particularité** | Conçu surtout pour les langages de script (Python, Tcl, Perl…) | Incluse dans la distribution Python |
| **Version citée** | 8.6.13 (2022) | Celle incluse dans Python 3.12 |

## 2.1.3 Installation et test

Tkinter est livrée avec Python, mais il faut parfois installer un paquet supplémentaire. Sous Ubuntu/Debian, en précisant la **bonne version de Python** :

```bash
# Exemple : Python 3.11
sudo apt-get install python3.11-tk
```

Pour tester l'installation :

```python
import tkinter

tkinter._test()
```

Si une petite fenêtre de démonstration s'ouvre, Tkinter fonctionne. Sous Windows, si Python signale « No module named tkinter », il faut réinstaller Python en cochant l'option **tcl/tk and IDLE**.

## 2.1.4 Notre premier « Hello World »

```python
from tkinter import *
from tkinter import ttk

root = Tk()
ttk.Button(root, text="Hello World").grid()
root.mainloop()
```

Décortiquons ces quatre lignes utiles :

1. `root = Tk()` crée la **fenêtre principale** ;
2. `ttk.Button(root, text="Hello World")` crée un **widget** dont le parent est `root` ;
3. `.grid()` le **place** dans la fenêtre (sans cela, il n'apparaît pas) ;
4. `root.mainloop()` démarre la **boucle d'évènements**.

:::attention Sans `mainloop()`, rien ne reste affiché
La fenêtre se crée puis le programme se termine aussitôt. C'est `mainloop()` qui attend les évènements (clic, fermeture…) jusqu'à la fermeture de la fenêtre.
:::

## 2.1.5 Les trois concepts de base

Tkinter repose sur **trois catégories d'éléments** :

| Élément | Rôle |
|---|---|
| **Widgets** | Les éléments graphiques de base pour construire l'interface |
| **Gestionnaires de positionnement** | Placent les widgets dans une fenêtre (`pack`, `grid`, `place`) |
| **Boucle d'évènements** | Attend les évènements et les traite (`mainloop`) |

:::retenir À retenir
Une application Tkinter, c'est toujours : **créer** la fenêtre → **créer** les widgets → **positionner** les widgets → **lier** les évènements → lancer `mainloop()`.
:::

## 2.1.6 `tkinter` et `ttk`

Le cours utilise deux imports :

```python
from tkinter import *       # widgets classiques, variables (StringVar…)
from tkinter import ttk     # widgets « thémés » (Button, Label, Entry, Combobox, Treeview…)
```

On privilégie les widgets de **`ttk`** (`ttk.Label`, `ttk.Button`…) : ils s'adaptent au thème du système et se configurent avec des **styles**. Les classes `StringVar`, `BooleanVar`, `Tk` viennent de `tkinter`.

:::examen Question type
« Quelles sont les trois catégories d'éléments de base de Tkinter ? Quel rôle joue `mainloop()` ? » Réponse : widgets, gestionnaires de positionnement, boucle d'évènements ; `mainloop()` lance la boucle d'évènements.
:::
