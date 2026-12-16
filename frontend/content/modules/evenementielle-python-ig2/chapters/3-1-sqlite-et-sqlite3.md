## 3.1.1 Qu'est-ce que SQLite ?

**SQLite** est un moteur de base de données relationnelle (SGBDR) **léger et autonome**. Ses caractéristiques :

| Caractéristique | Signification |
|---|---|
| **Sans serveur** (*serverless*) | Contrairement à MySQL ou PostgreSQL, aucun processus serveur n'est nécessaire |
| **Fichier unique** | Toute la base est stockée dans un simple fichier sur le disque |
| **Zéro configuration** | Pas de ports, d'utilisateurs ni d'autorisations complexes |
| **SQL standard** | Conforme à la grande majorité des standards SQL |

## 3.1.2 Pourquoi l'utiliser avec Python ?

- **Intégration native** : le module `sqlite3` fait partie de la **bibliothèque standard** (rien à installer) ;
- **Portabilité** : l'application et sa base peuvent être copiées et exécutées sur n'importe quel ordinateur sans prérequis ;
- **Complément de Tkinter** : parfait pour **sauvegarder durablement** les données saisies dans les interfaces graphiques.

:::retenir Le trio gagnant
**Tkinter** affiche l'interface, **les évènements** déclenchent les actions, **SQLite** garde les données. C'est l'architecture de la plupart des projets du cours.
:::

## 3.1.3 Prise en main interactive

Dans un terminal, lance `python` (ou `python3`) et tape cette séquence :

```python
import sqlite3

# 1. Se connecter (crée le fichier s'il n'existe pas)
conn = sqlite3.connect("interactive_test.db")

# 2. Créer un curseur pour envoyer des requêtes SQL
cursor = conn.cursor()

# 3. Créer une table
cursor.execute("""
CREATE TABLE utilisateurs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL,
    age INTEGER
)
""")

# 4. Insérer des données
cursor.execute("INSERT INTO utilisateurs (nom, age) VALUES ('Alice', 22)")
cursor.execute("INSERT INTO utilisateurs (nom, age) VALUES ('Bob', 25)")

# 5. Valider (obligatoire pour INSERT, UPDATE, DELETE)
conn.commit()

# 6. Lire
cursor.execute("SELECT * FROM utilisateurs")
print("Tous les utilisateurs :")
print(cursor.fetchall())

# 7. Fermer le curseur et la connexion
cursor.close()
conn.close()
```

Résultat attendu : `[(1, 'Alice', 22), (2, 'Bob', 25)]`. Relancer le script sans supprimer le fichier provoque une erreur (`table utilisateurs already exists`) : c'est pourquoi on écrit ensuite `CREATE TABLE IF NOT EXISTS`.

## 3.1.4 Connexion et validation des transactions

| Instruction | Rôle |
|---|---|
| `sqlite3.connect(nom_fichier)` | Établit la connexion ; **crée le fichier** s'il n'existe pas |
| `conn.cursor()` | Crée un curseur pour envoyer des requêtes |
| `conn.commit()` | **Valide** les modifications (écriture, mise à jour, suppression) |
| `conn.close()` | Ferme la connexion et libère le fichier (évite les **verrous**) |

Tant qu'on n'a pas appelé `commit()`, les modifications sont **temporaires** : elles ne sont pas enregistrées durablement sur le disque.

:::attention Oublier `commit()`
Classique : le programme « fonctionne », la lecture suivante montre bien la donnée, mais **au redémarrage tout a disparu**. Les `SELECT` n'ont pas besoin de `commit`, les `INSERT`, `UPDATE` et `DELETE` si.
:::

## 3.1.5 Le gestionnaire de contexte `with`

Le mot-clé `with` simplifie la gestion des transactions :

- si le bloc se termine **sans erreur** : un `commit()` automatique est effectué ;
- si une **erreur** survient : les modifications sont **annulées** (`rollback()`).

```python
with sqlite3.connect("app.db") as conn:
    conn.execute("INSERT INTO produits (nom, prix) VALUES (?, ?)", ("Stylo", 500))
    # commit() automatique à la sortie du bloc si tout s'est bien passé
```

:::attention Nuance importante
En `sqlite3`, `with sqlite3.connect(...) as conn` **valide ou annule la transaction**, mais **ne ferme pas** la connexion à la sortie du bloc. Pour fermer aussi, on peut utiliser `contextlib.closing`, ou appeler `conn.close()` explicitement quand l'application se termine.
:::

## 3.1.6 Les types SQLite

SQLite est **faiblement typé** : on déclare des types d'affinité (`INTEGER`, `TEXT`, `REAL`, `BLOB`, `NUMERIC`). Les trois les plus utilisés dans le cours : `INTEGER`, `TEXT`, `REAL`. Les booléens se stockent en **entiers** (`1` = vrai, `0` = faux), comme la colonne `disponible` du TP de la bibliothèque.

:::examen Question type
« Citez trois avantages de SQLite pour une application Tkinter. » Réponse : pas de serveur à installer, base dans un seul fichier portable, module `sqlite3` déjà inclus dans Python.
:::
