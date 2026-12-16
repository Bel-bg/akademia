## 3.3.1 Énoncé du TP : gestionnaire de bibliothèque

L'objectif est de créer un gestionnaire de livres en combinant **Tkinter** et **SQLite**.

La base de données se nomme `bibliotheque.db` et contient une table `livres` :

| Colonne | Type | Rôle |
|---|---|---|
| `id` | `INTEGER PRIMARY KEY AUTOINCREMENT` | Clé primaire |
| `titre` | `TEXT NOT NULL` | Titre du livre |
| `auteur` | `TEXT NOT NULL` | Nom de l'auteur |
| `annee` | `INTEGER NOT NULL` | Année de publication |
| `disponible` | `INTEGER DEFAULT 1` | 1 = disponible, 0 = emprunté |

## 3.3.2 Cahier des charges de l'interface

- **Formulaire de saisie** : entrées Titre, Auteur, Année et bouton **Ajouter**, qui insère la ligne en base ;
- **Tableau d'affichage** : un `ttk.Treeview` listant tous les livres avec leurs colonnes et le statut (« Disponible » ou « Emprunté ») ;
- **Recherche dynamique** : un champ de recherche qui filtre **instantanément** la Treeview, par liaison sur l'évènement `<KeyRelease>` ;
- **Actions** : bouton **Emprunter / Rendre** (bascule la disponibilité) et bouton **Supprimer le livre**.

## 3.3.3 Architecture conseillée

Sépare **l'accès aux données** de **l'interface** : des fonctions SQLite qui ne connaissent pas Tkinter, et une classe d'interface qui les appelle.

```text
bibliotheque.py
 ├─ fonctions base : init_db, ajouter, lister, basculer, supprimer
 └─ classe Application : formulaire, Treeview, recherche, boutons
```

## 3.3.4 Corrigé proposé

```python
import sqlite3
from tkinter import *
from tkinter import ttk, messagebox

DB = "bibliotheque.db"


# ---------- Couche données (aucun import graphique nécessaire) ----------
def init_db(db=DB):
    with sqlite3.connect(db) as conn:
        conn.execute("""
        CREATE TABLE IF NOT EXISTS livres (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            titre TEXT NOT NULL,
            auteur TEXT NOT NULL,
            annee INTEGER NOT NULL,
            disponible INTEGER DEFAULT 1
        )
        """)


def ajouter(titre, auteur, annee, db=DB):
    with sqlite3.connect(db) as conn:
        conn.execute(
            "INSERT INTO livres (titre, auteur, annee) VALUES (?, ?, ?)",
            (titre, auteur, annee),
        )


def lister(motif="", db=DB):
    motif = f"%{motif}%"
    with sqlite3.connect(db) as conn:
        cur = conn.execute(
            "SELECT id, titre, auteur, annee, disponible FROM livres "
            "WHERE titre LIKE ? OR auteur LIKE ? ORDER BY titre",
            (motif, motif),
        )
        return cur.fetchall()


def basculer(livre_id, db=DB):
    with sqlite3.connect(db) as conn:
        conn.execute(
            "UPDATE livres SET disponible = 1 - disponible WHERE id = ?",
            (livre_id,),
        )


def supprimer(livre_id, db=DB):
    with sqlite3.connect(db) as conn:
        conn.execute("DELETE FROM livres WHERE id = ?", (livre_id,))


# ---------- Couche interface ----------
class Application:
    def __init__(self, root):
        self.root = root
        root.title("Bibliothèque")
        self.titre, self.auteur, self.annee = StringVar(), StringVar(), StringVar()
        self.recherche = StringVar()

        form = ttk.Frame(root, padding=8)
        form.grid(row=0, column=0, sticky="ew")
        for i, (nom, var) in enumerate([("Titre", self.titre), ("Auteur", self.auteur), ("Année", self.annee)]):
            ttk.Label(form, text=nom).grid(row=0, column=2 * i, padx=3)
            ttk.Entry(form, textvariable=var, width=18).grid(row=0, column=2 * i + 1)
        ttk.Button(form, text="Ajouter", command=self.on_ajouter).grid(row=0, column=6, padx=6)

        barre = ttk.Frame(root, padding=(8, 0))
        barre.grid(row=1, column=0, sticky="ew")
        ttk.Label(barre, text="Recherche").grid(row=0, column=0)
        champ = ttk.Entry(barre, textvariable=self.recherche)
        champ.grid(row=0, column=1, sticky="ew", padx=5)
        champ.bind("<KeyRelease>", lambda e: self.rafraichir())   # filtre instantané
        barre.columnconfigure(1, weight=1)

        self.table = ttk.Treeview(root, columns=("titre", "auteur", "annee", "statut"),
                                  show="headings", selectmode="browse")
        for col, texte in [("titre", "Titre"), ("auteur", "Auteur"), ("annee", "Année"), ("statut", "Statut")]:
            self.table.heading(col, text=texte)
        self.table.grid(row=2, column=0, sticky="nsew", padx=8, pady=8)

        actions = ttk.Frame(root, padding=8)
        actions.grid(row=3, column=0, sticky="e")
        ttk.Button(actions, text="Emprunter / Rendre", command=self.on_basculer).grid(row=0, column=0, padx=4)
        ttk.Button(actions, text="Supprimer le livre", command=self.on_supprimer).grid(row=0, column=1)

        root.columnconfigure(0, weight=1)
        root.rowconfigure(2, weight=1)
        self.rafraichir()

    def rafraichir(self):
        self.table.delete(*self.table.get_children())
        for id_, titre, auteur, annee, dispo in lister(self.recherche.get()):
            statut = "Disponible" if dispo else "Emprunté"
            # iid = id du livre : on le retrouve facilement à la sélection
            self.table.insert("", END, iid=str(id_), values=(titre, auteur, annee, statut))

    def selection(self):
        sel = self.table.selection()
        if not sel:
            messagebox.showinfo("Sélection", "Sélectionne d'abord un livre.")
            return None
        return int(sel[0])

    def on_ajouter(self):
        titre, auteur = self.titre.get().strip(), self.auteur.get().strip()
        try:
            annee = int(self.annee.get())
        except ValueError:
            messagebox.showerror("Année invalide", "L'année doit être un nombre entier.")
            return
        if not titre or not auteur:
            messagebox.showwarning("Champs manquants", "Titre et auteur sont obligatoires.")
            return
        ajouter(titre, auteur, annee)
        for var in (self.titre, self.auteur, self.annee):
            var.set("")
        self.rafraichir()

    def on_basculer(self):
        if (livre_id := self.selection()) is not None:
            basculer(livre_id)
            self.rafraichir()

    def on_supprimer(self):
        if (livre_id := self.selection()) is not None:
            if messagebox.askyesno("Confirmation", "Supprimer ce livre ?"):
                supprimer(livre_id)
                self.rafraichir()


if __name__ == "__main__":
    init_db()
    root = Tk()
    Application(root)
    root.mainloop()
```

:::retenir Les bons réflexes illustrés
- **Séparer** les données (fonctions SQLite) de l'interface (classe `Application`) ;
- `bind("<KeyRelease>")` pour le **filtrage instantané** ;
- `iid=str(id_)` dans la `Treeview` pour **retrouver l'identifiant** du livre sélectionné ;
- **requêtes paramétrées** partout (y compris pour le `LIKE`) ;
- bascule en une seule requête : `disponible = 1 - disponible`.
:::

:::attention Pièges du TP
- `LIKE` n'est pas sensible à la casse pour les lettres ASCII, mais l'est pour les accents (« Évangile » ≠ « evangile ») ;
- la `Treeview` ne rafraîchit rien toute seule : il faut **vider puis recharger** après chaque modification ;
- ne jamais laisser une connexion ouverte pendant toute la vie de l'application sans la fermer : ici, chaque fonction ouvre et valide sa propre transaction.
:::
