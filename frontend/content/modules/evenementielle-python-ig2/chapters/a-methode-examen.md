## a.1 Cartographie du cours

| Séance | Thème | Ce qu'il faut savoir faire |
|---|---|---|
| 1 | Introduction | Définir séquentiel vs évènementiel, schématiser la boucle d'évènements |
| 2 | POO en Python | Classe, héritage, polymorphisme, encapsulation, abstraction ; écrire le TP bancaire |
| 3 | Tkinter | Créer une fenêtre, un `Frame`, un `Label`, configurer un widget |
| 4 | Évènements | `command` vs `bind`, lire un pattern, écrire un gestionnaire |
| 5 | Positionnement | `grid`, `sticky`, `columnspan`, `weight` |
| 6 | SQLite | `connect`, `cursor`, requêtes paramétrées, CRUD, TP bibliothèque |

## a.2 Les 12 réflexes à avoir en examen

1. `mainloop()` démarre la boucle d'évènements : sans lui, la fenêtre se ferme aussitôt.
2. `command=fonction` **sans parenthèses**.
3. Un gestionnaire lié par `bind` reçoit **un paramètre** `event`.
4. Un widget non positionné **n'apparaît pas**.
5. Ne **pas mélanger** `pack`, `grid`, `place` dans le même conteneur.
6. Index de `grid` : lignes et colonnes **à partir de 0**.
7. `sticky` positionne dans la cellule ; `weight` gère le redimensionnement.
8. `StringVar.get()` lit, `.set()` écrit.
9. `commit()` après chaque `INSERT`/`UPDATE`/`DELETE` (ou `with`).
10. Requêtes **paramétrées** avec `?`, paramètres **dans un tuple**.
11. `DELETE`/`UPDATE` toujours avec `WHERE`.
12. Après une modification en base, **rafraîchir** l'affichage (Treeview).

## a.3 Mini-méthode pour un sujet de TP

1. **Lis le cahier des charges** et liste les widgets nécessaires (formulaire, tableau, boutons).
2. **Écris d'abord la couche base** (création de table, fonctions CRUD) et teste-la sans interface.
3. **Construis l'interface** avec `grid`, sans logique.
4. **Branche les évènements** (`command`, `bind`) sur les fonctions de la couche base.
5. **Teste les cas limites** : champ vide, nombre invalide, aucune ligne sélectionnée.

:::exemple Plan type d'un fichier
```python
import sqlite3
from tkinter import *
from tkinter import ttk, messagebox

# 1. constantes (nom de la base)
# 2. fonctions base de données
# 3. classe Application (widgets + gestionnaires)
# 4. if __name__ == "__main__": init_db(); root = Tk(); Application(root); root.mainloop()
```
:::

:::attention Ce que le dépôt ne contient pas encore
Les cours 7, « Prog Événement », le partiel, le rattrapage, le QCM et le quiz 1 ne contenaient pas de texte exploitable au moment de la rédaction de ce module : les épreuves incluses ici sont des **sujets d'entraînement originaux**, construits sur les thèmes des cours 1 à 6. Dès que ces documents sont disponibles, ils peuvent être ajoutés comme épreuves supplémentaires.
:::
