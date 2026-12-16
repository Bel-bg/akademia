## 1.1.1 Objectifs et pré-requis du cours

À la fin de ce module, tu sauras :

- distinguer la **programmation séquentielle** de la **programmation évènementielle** ;
- comprendre les concepts de base d'un programme piloté par des évènements (évènement, gestionnaire, boucle d'évènements) ;
- construire une interface graphique avec la bibliothèque **Tkinter** et la relier à une base de données **SQLite**.

Pré-requis : Python 3.10+, les structures de données (liste, dictionnaire, ensemble), la programmation orientée objet en Python et un peu de programmation système. L'enseignant recommande de travailler sous **Linux** (Ubuntu, Fedora…) ou sous WSL ; Python et `pip` doivent être installés, ainsi que Tkinter.

:::retenir Évaluation du cours
Le cours est évalué par des **partielles**, un **projet de groupe de 2 personnes**, un **projet individuel** et l'**examen final**. Les projets se construisent avec Tkinter et SQLite : ce module est pensé pour te préparer à tous les quatre.
:::

## 1.1.2 La programmation séquentielle

Dans le paradigme **séquentiel** :

1. l'ordre d'exécution est **déterminé par le développeur** ;
2. les instructions s'exécutent **les unes après les autres** ;
3. le programme **bloque** lorsqu'il attend une saisie de l'utilisateur ;
4. l'utilisateur **fait simplement ce qu'on lui demande**.

```python
print("Veuillez saisir votre nom")
nom = input()
print("Veuillez saisir votre prénom")
prenom = input()

print(f"Bonjour {nom} {prenom} !")
```

Ici, le programme décide de tout : il pose la question 1, attend, pose la question 2, attend, puis affiche. L'utilisateur ne peut pas répondre dans le désordre.

## 1.1.3 La programmation évènementielle

Dans le paradigme **évènementiel** :

1. l'ordre d'exécution **n'est pas fixé** à l'avance ;
2. les instructions s'exécutent dans un ordre déterminé par des **évènements** : évènement *système* ou évènement *utilisateur* (clic de souris, appui sur une touche, survol d'un élément…) ;
3. le programme **ne bloque pas** quand l'utilisateur doit saisir une information ;
4. c'est **l'utilisateur qui contrôle le flux** d'exécution.

| | Séquentielle | Évènementielle |
|---|---|---|
| **Ordre d'exécution** | fixé par le développeur | déterminé par les évènements |
| **Attente d'une saisie** | le programme bloque | le programme ne bloque pas |
| **Qui mène ?** | le programme | l'utilisateur |
| **Exemple type** | script avec `input()` | fenêtre avec boutons et champs |

:::retenir Idée clé
Un programme évènementiel **attend** : il ne déroule pas un scénario, il **réagit**. Chaque action de l'utilisateur déclenche une fonction précise.
:::

## 1.1.4 La boucle d'évènements

Au cœur d'un programme évènementiel, on trouve une **boucle d'évènements** : elle tourne tant que le programme doit continuer, récupère le prochain évènement, trouve le **gestionnaire** (*handler*) qui lui correspond, puis l'exécute.

```python
# ... déclaration des variables et fonctions globales
def main():
    while should_continue:
        event_loop = get_or_create_event_loop()

        e = event_loop.get_next_event()

        event_handler = event_handler_factory.get_event_handler(e)

        event_handler.handle_event(e)


if __name__ == "__main__":
    main()
```

C'est une **structure schématique** (pseudo-code Python) : elle montre le principe. Avec Tkinter, cette boucle existe déjà : elle se lance avec `root.mainloop()` et le développeur n'écrit que les gestionnaires.

:::exemple Un jeu vidéo, un formulaire, un navigateur
Un jeu attend que le joueur appuie sur une touche ; un formulaire attend le clic sur « Valider » ; un navigateur attend un clic sur un lien. Dans tous les cas, le code n'est exécuté **qu'en réponse à un évènement**.
:::

## 1.1.5 Vocabulaire essentiel

| Terme | Définition |
|---|---|
| **Évènement** | Un fait qui se produit : clic, appui de touche, survol, redimensionnement, minuteur… |
| **Gestionnaire d'évènement** (*handler*, *callback*) | La fonction exécutée en réponse à un évènement |
| **Boucle d'évènements** | La boucle qui attend les évènements et les distribue aux gestionnaires |
| **Widget** | Un élément graphique (bouton, étiquette, champ de saisie…) |

:::attention Piège classique
Un gestionnaire doit être **court**. S'il dure trop longtemps (calcul lourd, attente), l'interface se **fige**, car la boucle d'évènements ne peut plus traiter les autres évènements pendant ce temps.
:::

:::examen Question type
« Citez deux différences entre la programmation séquentielle et la programmation évènementielle. » Réponse attendue : ordre fixé par le développeur vs déterminé par les évènements ; blocage sur la saisie vs non-blocage ; l'utilisateur subit le déroulement vs il le contrôle.
:::
