## 1.3.1 Topologie physique et topologie logique

La **topologie** d'un réseau décrit **la façon dont les machines sont reliées** :

- la **topologie physique** : le plan de câblage réel (qui est branché à quoi) ;
- la **topologie logique** : la façon dont les données circulent réellement (par exemple, un réseau Ethernet câblé en étoile peut fonctionner logiquement comme un bus).

Les topologies de base : **bus, anneau, étoile, arbre, maillée**.

## 1.3.2 Les cinq topologies

| Topologie | Principe | Avantages | Inconvénients |
|---|---|---|---|
| **Bus** | Toutes les machines sont branchées sur **un câble commun** | Peu de câble, simple et peu coûteux | Une coupure du câble bloque le réseau ; collisions possibles ; peu de performances si beaucoup de machines |
| **Anneau** | Les machines forment **une boucle** ; les données circulent dans un sens | Accès régulé (jeton), pas de collision | La panne d'une machine (ou du lien) peut **interrompre tout l'anneau** |
| **Étoile** | Toutes les machines sont reliées à **un équipement central** (concentrateur ou commutateur) | Facile à administrer ; la panne d'une machine n'affecte pas les autres | **Si l'équipement central tombe, tout le réseau est en panne** |
| **Arbre** | Étoiles reliées entre elles de façon hiérarchique | Extensible, organisation par niveaux | Dépend des nœuds de niveau supérieur |
| **Maillée** | Chaque machine est reliée à plusieurs autres | Très **fiable** : plusieurs chemins possibles | Câblage coûteux et complexe |

:::retenir Qui tombe en panne ?
- **Anneau** : si une machine est en panne, tout le réseau (anneau simple) est en panne.
- **Bus** : la panne d'une machine ne bloque pas les autres ; c'est la **rupture du câble** qui bloque.
- **Étoile** : si l'**équipement central** est en panne, tout le réseau est en panne.
- **Maillée** : très tolérante aux pannes. **Internet est un réseau de topologie maillée.**
:::

## 1.3.3 Collisions et accès au support

Quand plusieurs machines partagent le même support, elles ne doivent pas émettre en même temps, sinon il y a **collision**.

- Dans un **anneau à jeton** (*Token Ring*), seule la machine qui possède le **jeton** peut émettre : il n'y a donc **pas de collision**. Dire « dans un anneau, deux machines peuvent émettre en même temps » est **faux** : les règles d'accès à l'anneau (détention du jeton) évitent ce cas.
- Dans un réseau **Ethernet** sur bus, l'accès est géré par **CSMA/CD** (écoute de la porteuse et détection de collision).

## 1.3.4 Ethernet, Token Ring, FDDI, ATM

| Technologie | Particularité |
|---|---|
| **Ethernet** | Technologie de réseau local la plus répandue ; câblage en bus puis en étoile ; débits de 10 Mb/s à plusieurs Gb/s |
| **Token Ring** | Réseau en **anneau à jeton** |
| **FDDI** | Réseau en **double anneau** sur **fibre optique** |
| **ATM** | Mode de transfert **asynchrone** : les données sont découpées en petites cellules de taille fixe |

:::attention Ce ne sont pas des périphériques
Ethernet, Token Ring, FDDI et ATM **ne sont pas des périphériques réseau** : ce sont des **technologies (normes) de réseau**, qui définissent la façon d'accéder au support et de transmettre. Le corrigé de l'exercice les classe parmi les « topologies » ; il est plus exact de dire que ce sont des **technologies de réseau** qui s'appuient sur certaines topologies (bus, étoile, anneau).
:::

:::attention Ce qui détermine le type d'Ethernet
Ce n'est pas le **diamètre** du câble, mais le **type de câble** (paire torsadée, coaxial, fibre optique) et sa catégorie qui déterminent la variante d'Ethernet utilisée.
:::

:::examen Question type
« Citez les topologies réseau. Laquelle est la plus fiable ? Quel est le point faible d'une topologie en étoile ? » → bus, anneau, étoile, arbre, maillée ; la maillée ; l'équipement central.
:::
