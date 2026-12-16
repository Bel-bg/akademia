## 3.2.1 Le curseur

Le **curseur** soumet les requêtes SQL au moteur :

```python
cursor = conn.cursor()
cursor.execute(requete, parametres)
```

Après un `SELECT`, on récupère les résultats ainsi :

| Méthode | Retour |
|---|---|
| `cursor.fetchone()` | Une seule ligne (tuple) ou `None` |
| `cursor.fetchall()` | **Toutes** les lignes (liste de tuples) |
| `for row in cursor:` | Parcourt les lignes une à une, **efficace en mémoire** |
| `cursor.rowcount` | Nombre de lignes modifiées par un `UPDATE` / `DELETE` |
| `cursor.lastrowid` | Identifiant de la dernière ligne insérée |

## 3.2.2 Sécurité : l'injection SQL

:::attention Ne jamais concaténer une saisie dans une requête
Une **injection SQL** survient quand une saisie utilisateur est collée dans la requête. Si l'utilisateur tape `' OR '1'='1`, il change le sens de la requête et peut lire ou détruire des données.
:::

```python
# À ÉVITER
cursor.execute(f"SELECT * FROM utilisateurs WHERE nom = '{saisie}'")

# RECOMMANDÉ : requête paramétrée avec le placeholder ?
cursor.execute("SELECT * FROM utilisateurs WHERE nom = ?", (saisie,))
```

Avec `?`, la valeur est **transmise séparément** de la requête : le moteur ne l'interprète jamais comme du SQL. Les paramètres se passent **toujours dans un tuple** : pour une seule valeur, on écrit `(saisie,)` avec la virgule.

:::retenir Règle d'or
**Requête paramétrée avec `?`** pour toute valeur venant de l'utilisateur. Les **noms de tables et de colonnes** ne peuvent pas être paramétrés : on ne les construit jamais à partir d'une saisie.
:::

## 3.2.3 CRUD complet avec gestion des exceptions

**CRUD** = *Create, Read, Update, Delete*. Voici une structure qui regroupe création, insertion, lecture, mise à jour, suppression et gestion des erreurs `sqlite3.Error`.

```python
import sqlite3


def init_db(db_name="app.db"):
    """Crée la table de base si elle n'existe pas."""
    with sqlite3.connect(db_name) as conn:
        conn.execute("""
        CREATE TABLE IF NOT EXISTS produits (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nom TEXT NOT NULL,
            prix REAL NOT NULL,
            quantite INTEGER DEFAULT 0
        )
        """)


def ajouter_produit(db_name, nom, prix, quantite):
    """Insère un produit de manière sécurisée (requête paramétrée)."""
    try:
        with sqlite3.connect(db_name) as conn:
            conn.execute(
                "INSERT INTO produits (nom, prix, quantite) VALUES (?, ?, ?)",
                (nom, prix, quantite),
            )
        print(f"Produit '{nom}' ajouté avec succès.")
    except sqlite3.Error as e:
        print(f"Erreur lors de l'ajout : {e}")


def recuperer_produits(db_name):
    """Récupère et affiche tous les produits."""
    with sqlite3.connect(db_name) as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id, nom, prix, quantite FROM produits")
        for row in cursor:                       # parcours efficace en mémoire
            print(f"[{row[0]}] {row[1]} - Prix: {row[2]} | Qté: {row[3]}")


def modifier_prix(db_name, produit_id, nouveau_prix):
    """Met à jour le prix d'un produit."""
    with sqlite3.connect(db_name) as conn:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE produits SET prix = ? WHERE id = ?",
            (nouveau_prix, produit_id),
        )
        if cursor.rowcount > 0:
            print(f"Prix mis à jour pour le produit ID {produit_id}.")
        else:
            print("Aucun produit trouvé avec cet ID.")


def supprimer_produit(db_name, produit_id):
    """Supprime un produit de la base de données."""
    with sqlite3.connect(db_name) as conn:
        conn.execute("DELETE FROM produits WHERE id = ?", (produit_id,))
        print(f"Produit ID {produit_id} supprimé.")


if __name__ == "__main__":
    DB_FILE = "app.db"
    print("--- Initialisation de la base ---")
    init_db(DB_FILE)
    print("\n--- Ajout de produits ---")
    ajouter_produit(DB_FILE, "Ordinateur Portable", 899.99, 5)
    ajouter_produit(DB_FILE, "Souris Sans Fil", 25.50, 15)
    print("\n--- Liste des produits ---")
    recuperer_produits(DB_FILE)
    print("\n--- Modification d'un produit ---")
    modifier_prix(DB_FILE, 1, 849.99)
    print("\n--- Suppression d'un produit ---")
    supprimer_produit(DB_FILE, 2)
    print("\n--- Liste finale des produits ---")
    recuperer_produits(DB_FILE)
```

:::attention Une colonne `id` est nécessaire
Dans la version du cours, la table `produits` est créée **sans** colonne `id`, alors que les requêtes `UPDATE ... WHERE id = ?` et `DELETE ... WHERE id = ?` en ont besoin. La version ci-dessus ajoute `id INTEGER PRIMARY KEY AUTOINCREMENT`, comme dans la prise en main interactive.
:::

| Opération | SQL | Particularité Python |
|---|---|---|
| **C**reate | `INSERT INTO … VALUES (?, ?, ?)` | `commit()` nécessaire |
| **R**ead | `SELECT … FROM …` | `fetchone`, `fetchall` ou itération |
| **U**pdate | `UPDATE … SET … WHERE id = ?` | `rowcount` indique si une ligne a bien été modifiée |
| **D**elete | `DELETE FROM … WHERE id = ?` | Toujours avec `WHERE`, sinon **toute la table** est vidée |

:::retenir À retenir
`connect` → `cursor` → `execute(requête, paramètres)` → `commit` (si écriture) → `close`. Avec `with`, le `commit`/`rollback` devient automatique ; avec `try/except sqlite3.Error`, les erreurs de la base ne plantent plus l'interface.
:::

:::examen Question type
« Pourquoi cette ligne est-elle dangereuse : `cursor.execute(f"DELETE FROM clients WHERE nom = '{saisie}'")` ? Corrigez-la. » Réponse : injection SQL ; `cursor.execute("DELETE FROM clients WHERE nom = ?", (saisie,))`.
:::
