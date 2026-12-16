## 1.2.1 Pourquoi un rappel de POO ?

Dans Tkinter, **un widget est une classe Python** : créer un bouton, c'est instancier la classe `Button`. Une fenêtre complète s'écrit très souvent comme une classe qui hérite de `Tk` ou qui contient des widgets. Maîtriser la POO est donc un **pré-requis** de tout le reste.

La **programmation orientée objet** (POO) est un paradigme qui utilise des **objets** et leurs comportements pour concevoir des applications. Un objet peut représenter :

- une entité du monde réel (voiture, personne…) ;
- une entité abstraite (fichier, connexion…) ;
- et les opérations qu'il peut effectuer.

:::retenir À retenir
- La POO représente les **données** et les **opérations** sur ces données.
- Un objet a des **propriétés** (attributs) et des **comportements** (méthodes).
- Les objets suivent un modèle prédéfini : la **classe**.
- Créer un objet à partir d'une classe s'appelle l'**instanciation**.
:::

## 1.2.2 Classe, attributs et méthodes

Une **classe** est un modèle (un patron) pour créer des objets : elle définit les attributs et les méthodes que les objets auront. Exemple : classe `Voiture`, attributs `marque`, `modèle`, `couleur`, méthodes `démarrer`, `accélérer`, `freiner`.

En Python :

- une classe se définit avec le mot-clé `class` ;
- la méthode spéciale `__init__` est appelée à l'instanciation ;
- d'autres méthodes spéciales existent (`__str__`, `__repr__`…).

```python
class Car:
    total_cars = 0                       # attribut de classe

    def __init__(self, provider, model):
        self.provider = provider         # attributs d'instance
        self.model = model
        Car.total_cars += 1

    def start(self):                     # méthode d'instance
        print(f"{self.provider} {self.model} started")

    @staticmethod
    def class_name():                    # méthode statique
        return "Car"

    @classmethod
    def display_total_cars(cls):         # méthode de classe
        print(f"Total cars created: {cls.total_cars}")
```

| Notion | Rôle |
|---|---|
| **Attribut d'instance** | Propriété propre à un objet (`self.model`) |
| **Attribut de classe** | Propriété partagée par la classe (`total_cars`) |
| **Méthode d'instance** | Comportement d'un objet (premier paramètre `self`) |
| **Méthode de classe** | Opère sur la classe (`@classmethod`, paramètre `cls`) : elle ne manipule que les attributs de classe |
| **Méthode statique** | Fonction rangée dans la classe, sans `self` ni `cls` (`@staticmethod`) |

## 1.2.3 Instanciation

L'**instanciation** crée un objet concret à partir du modèle. Conséquences : les opérations se font **sur l'objet**, et les propriétés modifiées d'un objet **ne sont pas partagées** avec les autres objets de la même classe.

```python
class Car:
    def __init__(self, company, year):
        self.company = company
        self.year = year
        self.color = None
        self.price = None
        self.model = None

c1 = Car("Toyota", 2020)
c2 = Car("Honda", 2021)
c1.color = "rouge"        # c2.color reste None
```

## 1.2.4 Héritage

L'**héritage** permet à une **classe fille** de récupérer les attributs et les méthodes d'une **classe mère**. La classe mère peut décider de ce qu'elle partage avec ses filles grâce à l'encapsulation.

```python
class Moto:
    def __init__(self, nbr_roues: int):
        self.nbr_roues = nbr_roues
        self.immatriculation = None


class MotoElectrique(Moto):
    def __init__(self, nbr_roues: int, autonomie: int):
        super().__init__(nbr_roues)       # on réutilise le constructeur de la mère
        self.autonomie = autonomie

m1 = MotoElectrique(2, 100)
```

:::attention Ne pas oublier `super().__init__`
Si la classe fille définit son propre `__init__` sans appeler celui de la mère, les attributs de la mère ne sont **pas créés**.
:::

## 1.2.5 Polymorphisme

Le **polymorphisme** permet de fournir **une même interface** pour des sous-classes qui ont des implémentations différentes. Une méthode définie dans la classe mère peut être **redéfinie** dans une classe fille (le cours parle de « surcharge » ; en Python, on parle plus précisément de **redéfinition**, *overriding*, car Python n'a pas de surcharge classique à plusieurs signatures).

```python
import math

class Forme:
    def aire(self):
        pass

class Carre(Forme):
    def __init__(self, cote):
        super().__init__()
        self.cote = cote

    def aire(self):
        return self.cote ** 2

class Cercle(Forme):
    def __init__(self, rayon):
        super().__init__()
        self.rayon = rayon

    def aire(self):
        return math.pi * self.rayon ** 2

for f in (Carre(3), Cercle(1)):
    print(f.aire())          # même appel, comportements différents
```

## 1.2.6 Encapsulation

L'**encapsulation** cache les détails d'implémentation d'une classe : celle-ci est une **boîte noire** qui n'expose que ce qu'elle veut. Python n'impose **aucune protection** stricte ; il utilise des **conventions** de nommage :

| Notation | Signification |
|---|---|
| `nom` | public |
| `_nom` | « protégé » par convention : ne pas utiliser à l'extérieur |
| `__nom` | « privé » : Python renomme l'attribut (*name mangling*), ce qui le rend difficile d'accès de l'extérieur |

Le cours illustre le principe avec une classe Java (`private int Compteur;`, `getCompteur()`, `setCompteur()`). En Python, on obtient le même effet avec des attributs préfixés et des **accesseurs** (ou `@property`).

## 1.2.7 Abstraction

L'**abstraction** représente les caractéristiques essentielles d'un objet sans les détails d'implémentation. On parle de :

- **classe abstraite** : ne peut pas être instanciée car elle contient une méthode abstraite ;
- **méthode abstraite** : une méthode sans implémentation ;
- **interface** : une classe abstraite qui ne contient que des méthodes abstraites ;
- **implémentation** : une classe qui hérite et fournit les implémentations.

```python
import abc, math

class Shape(metaclass=abc.ABCMeta):
    @abc.abstractmethod
    def area(self):
        pass

class Rectangle(Shape):
    def __init__(self, width, height):
        self._width = width
        self._height = height

    def area(self):
        return self._width * self._height

class Circle(Shape):
    def __init__(self, radius):
        self._radius = radius

    def area(self):
        return math.pi * (self._radius ** 2)

# Shape() lève TypeError : on ne peut pas instancier une classe abstraite
```

## 1.2.8 TP du cours : les banques

**Énoncé.** Une réglementation définit une banque comme une entreprise qui offre des services financiers. Une banque formelle doit offrir : **dépôt**, **retrait** et **consultation de solde**.

1. Créer une interface `Banque` qui définit les méthodes à exposer.
2. Créer `BanqueBOA` qui implémente `Banque`, avec les attributs privés `solde` et `titulaire_compte`, des méthodes de dépôt, retrait, affichage des détails, et de l'encapsulation.
3. Créer une classe fille de `BanqueBOA` avec un attribut `frais_gestion = 1000` ; le retrait **soustrait d'abord les frais** puis le montant.
4. Créer `BanqueEpargne`, fille de `BanqueBOA`, avec `taux_interet = 0.1` ; le dépôt **ajoute d'abord les intérêts** puis le montant.

**Corrigé proposé.**

```python
import abc


class Banque(abc.ABC):
    @abc.abstractmethod
    def depot(self, montant): ...

    @abc.abstractmethod
    def retrait(self, montant): ...

    @abc.abstractmethod
    def consulter_solde(self): ...


class BanqueBOA(Banque):
    def __init__(self, titulaire_compte, solde=0):
        self.__titulaire_compte = titulaire_compte
        self.__solde = solde

    def depot(self, montant):
        if montant <= 0:
            raise ValueError("Le montant doit être positif")
        self._ajouter(montant)

    def retrait(self, montant):
        if montant <= 0 or montant > self.__solde:
            raise ValueError("Retrait impossible")
        self._ajouter(-montant)

    def consulter_solde(self):
        return self.__solde

    def afficher_details(self):
        print(f"Titulaire : {self.__titulaire_compte} | Solde : {self.__solde}")

    def _ajouter(self, delta):          # seul point qui modifie le solde
        self.__solde += delta


class BanqueBOAGestion(BanqueBOA):
    frais_gestion = 1000

    def retrait(self, montant):
        super().retrait(self.frais_gestion + montant)   # frais d'abord, puis montant


class BanqueEpargne(BanqueBOAGestion):
    taux_interet = 0.1

    def depot(self, montant):
        interets = montant * self.taux_interet
        super().depot(montant + interets)               # intérêts puis montant
```

:::attention Énoncé du cours
Dans l'énoncé d'origine, l'instruction 3 dit « une classe `BanqueBOA` qui hérite de la classe `BanqueBOA` », ce qui est une coquille : la classe fille doit porter **un autre nom**. Le corrigé ci-dessus l'appelle `BanqueBOAGestion`. Le « solde » est privé : la classe fille passe par `super().retrait(...)` et ne touche jamais `__solde` directement.
:::

:::retenir Fiche de synthèse
**Classe** = modèle ; **objet** = instance ; **héritage** = réutiliser et spécialiser ; **polymorphisme** = même appel, comportements différents ; **encapsulation** = cacher l'intérieur ; **abstraction** = ne montrer que l'essentiel.
:::
