---
title: "Exemple_corrigé"
source: "Probabilité_et_Statistique/Statistiques_inférentielle/Exemple_corrigé.pdf"
format: "PDF"
extraction_status: "extracted"
---

# Exemple_corrigé

Exemple : un jeu de cartes contient 52 cartes, dont 4 as. Quelle est la probabilité que
la donne de cinq cartes fournisse :
   a) une paire d’as
   b) un as
   c) aucun as
   d) au moins un as
Solution
Résolvons ce problème étape par étape.
Je vais utiliser les combinaisons pour calculer chaque probabilité.
Nombre total de mains possibles de 5 cartes = C(52,5) = 2 598 960
a) Pour une paire d'as :
    • Il faut choisir 2 as parmi 4 : C(4,2)
    • Et 3 cartes non-as parmi 48 : C(48,3)
    • P(paire d'as) = (C(4,2) × C(48,3)) / C(52,5)
    • P(paire d'as) = (6 × 17 296) / 2 598 960
    • P(paire d'as) = 103 776 / 2 598 960
    • P(paire d'as) ≈ 0,0399 soit environ 4%
b) Pour exactement un as :
    • Il faut choisir 1 as parmi 4 : C(4,1)
    • Et 4 cartes non-as parmi 48 : C(48,4)
    • P(un as) = (C(4,1) × C(48,4)) / C(52,5)
    • P(un as) = (4 × 194 580) / 2 598 960
    • P(un as) = 778 320 / 2 598 960
    • P(un as) ≈ 0,2994 soit environ 30%
c) Pour aucun as :
    • Il faut choisir 5 cartes parmi les 48 non-as : C(48,5)
    • P(aucun as) = C(48,5) / C(52,5)
    • P(aucun as) = 1 712 304 / 2 598 960
    • P(aucun as) ≈ 0,6587 soit environ 66%
d) Pour au moins un as :
   • C'est le contraire de "aucun as"
   • P(au moins un as) = 1 - P(aucun as)
   • P(au moins un as) = 1 - 0,6587
   • P(au moins un as) ≈ 0,3413 soit environ 34%
Vérification : les probabilités de "aucun as", "un as", "paire d'as" et "trois ou quatre
as" doivent sommer à 1.


Exemple : Une urne contient 10 boules dont 6 blanches et 4 noires.
On tire en une seule fois trois boules de l’urne (tirage exhaustif d’effectif trois). Soit Y
le nombre d boules blanches extraites.
   a) Donner numériquement la loi de probabilité de Y.
   b) Indiquer E(Y)
   c) Indiquer V(Y)
Solution
Résolvons ce problème pas à pas.
a) Pour la loi de probabilité de Y :
Y peut prendre les valeurs 0, 1, 2, ou 3
On utilise la formule : P(Y = k) = [C(6,k) × C(4,3-k)] / C(10,3)
Calculons pour chaque k :
 Pour k = 0 (0 boule blanche) :                P(Y = 0) = [C(6,0) × C(4,3)] / C(10,3)
                                               P(Y = 0) = (1 × 4) / 120
                                               P(Y = 0) = 4/120 = 1/30 ≈ 0,033
 Pour k = 1 (1 boule blanche) :                P(Y = 1) = [C(6,1) × C(4,2)] / C(10,3)
                                               P(Y = 1) = (6 × 6) / 120
                                               P(Y = 1) = 36/120 = 0,3
 Pour k = 2 (2 boules blanches) :              P(Y = 2) = [C(6,2) × C(4,1)] / C(10,3)
                                               P(Y = 2) = (15 × 4) / 120
                                               P(Y = 2) = 60/120 = 0,5
 Pour k = 3 (3 boules blanches) :              P(Y = 3) = [C(6,3) × C(4,0)] / C(10,3)
                                               P(Y = 3) = (20 × 1) / 120
                                               P(Y = 3) = 20/120 = 1/6 ≈ 0,167
b) Pour l'espérance E(Y) :
E(Y) = Σ(k × P(Y = k))
E(Y) = 0×(1/30) + 1×(0,3) + 2×(0,5) + 3×(1/6)
E(Y) = 0 + 0,3 + 1 + 0,5
E(Y) = 1,8
c) Pour la variance V(Y) :
V(Y) = E(Y²) - [E(Y)]²
E(Y²) = Σ(k² × P(Y = k))
E(Y²) = 0²×(1/30) + 1²×(0,3) + 2²×(0,5) + 3²×(1/6)
E(Y²) = 0 + 0,3 + 2 + 1,5
E(Y²) = 3,8
Donc :
V(Y) = 3,8 - (1,8)²
V(Y) = 3,8 - 3,24
V(Y) = 0,56
En résumé :
La loi de probabilité est : P(Y=0)=0,033 ; P(Y=1)=0,3 ; P(Y=2)=0,5 ; P(Y=3)=0,167
E(Y) = 1,8 et V(Y) = 0,56


1.5.La loi de Poisson
Exemple : considérer une distribution de probabilité de poisson avec 𝜆 = 3
   a) Écrire la fonction de probabilité de poisson appropriée.
   b) Calculer 𝑓(2)
   c) Calculer 𝑓(1)
   d) Calculer 𝑃(𝑥 ≥ 2)
Solution
a) La fonction de probabilité de Poisson avec λ = 3
                           𝜆𝑘                                 3𝑘
𝑓(𝑥) = 𝑃(𝑋 = 𝑘) = 𝑒 −𝜆 𝑘! donc 𝑓(𝑥) = 𝑃(𝑋 = 𝑘) = 𝑒 −3 𝑘! 𝑜ù 𝑒 ≈ 2,718

𝑥 𝑝𝑟𝑒𝑛𝑑 𝑙𝑒𝑠 𝑣𝑎𝑙𝑒𝑢𝑟𝑠 0, 1, 2, . ..
b) Calculons 𝒇(𝟐)
                           32   0,4480839
𝑓(2) = 𝑃(𝑋 = 2) = 𝑒 −3 2 ! =                = 0,2240 soit environ 22,40%
                                    2

c) Calculons 𝒇(𝟏)
                           31   0,0497871∗3
𝑓(1) = 𝑃(𝑋 = 1) = 𝑒 −3 1 ! =                  = 0,1494 soit environ 14,94%
                                    1

d) Pour 𝑷(𝒙 ≥ 𝟐)
𝑃(𝑋 ≥ 2) = 1 − (𝑃(𝑋 = 0) − 𝑃(𝑋 = 1)
Calculons 𝑷(𝒙 = 𝟎)
                           30
𝑓(0) = 𝑃(𝑋 = 0) = 𝑒 −3 0 ! = 0,0498

              𝑃(𝑥 ≥ 2) = 1 − (0,0498 + 0,1494) = 1 − 0,1992
                         ≈ 0,8008 𝑠𝑜𝑖𝑡 𝑒𝑛𝑣𝑖𝑟𝑜𝑛 80,08%
Exemple : Un centre d’appels reçoit en moyenne 4 appels par minute. On suppose que
le nombre d’appels reçus suit une loi de Poisson. Quelle est la probabilité que le centre
d’appels reçoive exactement 6 appels en une minute ?
Solution
La loi de Poisson est définie par la formule :
             𝜆𝑘 𝑒 −𝜆
𝑃(𝑋 = 𝑘) =             où 𝜆 est le nombre moyen d’événements (ici, 4 appels par minute),
               𝑘!

(k) est le nombre d’événements observés (ici, 6 appels), (e) est la base du logarithme
naturel (environ 2.71828).
                               46 𝑒 −4 4096 × 0.0183 74.9568
            𝑃(𝑋 = 6) =                =             ≈        ≈ 0.1041
                                 6!         720        720
La probabilité que le centre d’appels reçoive exactement 6 appels en une minute est
donc d’environ 0.1041, soit 10.41%.
Exemple : un décorateur attaché au service de consultation d’un magasin de tissus
répond en moyenne à 12 questions par heure. On demande la probabilité pour qu’en
une période de 10 minutes, il lui soit posé 3 questions ou plus.
Solution
Identifions d'abord le modèle de probabilité adapté :
Les événements (questions) sont indépendants, se produisent avec un taux moyen
constant et Comptés sur un intervalle de temps fixe : C'est un processus de Poisson
Calculons le paramètre λ (nombre moyen d'événements) pour 10 minutes :
𝑇𝑎𝑢𝑥 = 12 𝑞𝑢𝑒𝑠𝑡𝑖𝑜𝑛𝑠/ℎ𝑒𝑢𝑟𝑒 = 12/60 = 0,2 𝑞𝑢𝑒𝑠𝑡𝑖𝑜𝑛𝑠/𝑚𝑖𝑛𝑢𝑡𝑒.
   •   Pour 10 minutes : 𝜆 = 0,2 × 10 = 2 𝑞𝑢𝑒𝑠𝑡𝑖𝑜𝑛𝑠
Nous cherchons 𝑃(𝑋 ≥ 3) où X suit une loi de Poisson de paramètre λ = 2
𝑃(𝑋 ≥ 3) = 1 − 𝑃(𝑋 ≤ 2) 𝑜𝑟 𝑃(𝑋 ≤ 2) = 𝑃(𝑋 = 0) + 𝑃(𝑋 = 1) + 𝑃(𝑋 = 2)
                                                       𝜆𝑘 𝑒 −𝜆
Calculons avec la formule de Poisson 𝑃(𝑋 = 𝑘) =          𝑘!

                        20 𝑒 −2
   •   𝑃(𝑋 = 0) =                 ≈ 0,1353
                          0!
                        21 𝑒 −2
   •   𝑃(𝑋 = 1) =                 ≈ 0,2707
                          1!
                        22 𝑒 −2
   •   𝑃(𝑋 = 2) =                 ≈ 0,2707
                          2!

𝑃(𝑋 ≤ 2) = 0,1353 + 0,2707 + 0,2707 ≈ 0,6767 = 1 − 0,6767 ≈ 0,3233.
La probabilité qu'il y ait 3 questions ou plus en 10 minutes est d'environ 0,3233, soit
environ 32,33%.
Exemple : sachant que le nombre de communication téléphonique reçues par un
« standard » entre 10h et 12h est 108 par heure. Calculer :
    1. La probabilité qu’entre 11h51 et 11h52, il y ait au moins deux appels
    2. La probabilité pour qu’entre 10h32 et 10h34, il y ait moins de trois appels
Solution

D'abord, identifions qu'il s'agit d'un processus de Poisson car : Les appels sont
indépendants, le taux moyen est constant et on compte des événements sur un intervalle
de temps.

Calculons le paramètre λ pour 1 minute : 108 𝑎𝑝𝑝𝑒𝑙𝑠/ℎ𝑒𝑢𝑟𝑒 = 108/60 =
1,8 𝑎𝑝𝑝𝑒𝑙𝑠/𝑚𝑖𝑛𝑢𝑡𝑒

1. Pour 1 minute (11h51-11h52)

𝜆 = 1,8 et 𝑃(𝑋 ≥ 2) = 1 − 𝑃(𝑋 ≤ 1) or 𝑃(𝑋 ≤ 1) = 𝑃(𝑋 = 0) + 𝑃(𝑋 =
1)

                       1,80 𝑒 −1,8
    •   𝑃(𝑋 = 0) =                   ≈ 0,1653
                           0!
                       1,81 𝑒 −1,8
    •   𝑃(𝑋 = 1) =                   ≈ 0,2975
                           1!


    •   𝑃(𝑋 ≤ 1) = 0,1653 + 0,2975 = 0,4628
    •   𝑃(𝑋 ≥ 2) = 1 − 0,4628 = 0,5372

Pour 2 minutes (10h32-10h34)

𝜆 = 1,8 × 2 = 3,6 (𝑝𝑜𝑢𝑟 2 𝑚𝑖𝑛𝑢𝑡𝑒𝑠)

𝑃(𝑋 < 3) = 𝑃(𝑋 ≤ 2) = 𝑃(𝑋 = 0) + 𝑃(𝑋 = 1) + 𝑃(𝑋 = 2)

                       3,60 𝑒 −3,6
    •   𝑃(𝑋 = 0) =                   ≈ 0,0273
                           0!
                       3,61 𝑒 −3,6
    •   𝑃(𝑋 = 1) =                   ≈ 0,0983
                           1!
                       3,62 𝑒 −3,6
    •   𝑃(𝑋 = 2) =                   ≈ 0,1770
                           2!


𝑃(𝑋 < 3) = 0,0273 + 0,0983 + 0,1770 = 0,3026

Exemple : Sachant que la probabilité pour un individu d’avoir une mauvaise réaction à la suite
de l’injection d’un sérum est de 0,001 ; déterminer la probabilité que sur un contingent de 2.000
personnes vaccinées, il y en ait au plus trois qui supportent mal l’injection.

Solution :
Un individu ayant été vacciné peut se comporter de deux façons :
                                         1                                                       999
    •   Avoir une mauvaise réaction p =     et Avoir une bonne réaction avec la probabilité q =
                                       1000                                                     1000
    •   L’épreuve constituée par l’application du vaccin est répétée n = 2000 fois.
                                                                1
    •   Le phénomène obéît ainsi à une loi binomiale B (             , 2000).
                                                             1000
                                         1
    •   Le paramètre p est petit : p <
                                        10
    •   Le paramètre (1 – p) est voisin de 1.
    •   Le paramètre n est très grand : n = 2000 > 30
Nous pouvons alors approximer la loi binomiale par une loi de Poisson 𝑃(  = 𝑛. 𝑝)

                 1
 = 2000 ∗          = 2 et le phénomène peut donc être représenté par la loi P(2).
               1000
              2𝑘 𝑒 −2
𝑃(𝑋 = 𝑘) =       𝑘!

La probabilité pour que 3 personnes au plus réagissent d’une façon non satisfaisante au vaccin
est : 𝑝(𝑋  3) = 𝑝(𝑋 = 0) + 𝑝(𝑋 = 1) + 𝑝(𝑋 = 2) + 𝑝(𝑋 = 3)
                        20 𝑒 −2
    •   𝑃(𝑋 = 0) =                ≈ 0,13534
                          0!
                        21 𝑒 −2
    •   𝑃(𝑋 = 1) =                ≈ 0,27068
                          1!
                        22 𝑒 −2
    •   𝑃(𝑋 = 2) =                ≈ 0,27068
                          2!
                        23 𝑒 −2
    •   𝑃(𝑋 = 3) =                ≈ 0,18045
                          3!

𝑃(𝑋  3) = 0,13534 + 0,27068 + 0,27068 + 0,18045 = 0,85715
Il y a approximativement 86 chances sur 100 pour que trois personnes au plus réagissent d’une
façon anormale au vaccin.
Loi uniforme
Exemple : Le temps d’attente de rames de métro se suivant à un intervalle de temps 𝛼
                                                                     𝛼                𝛼2
minutes est une VA X →la loi uniforme [0, 𝛼], et 𝐸(𝑋) = 2 et 𝑉(𝑋) = 12 avec 𝛼 la

durée d’attente maximale. Déterminer la fonction de densité de probabilité ddp
Solution
La fonction de densité ddp est :
                                            1
                                    𝑓(𝑋) = {𝛼 𝑠𝑖 0 ≤ 𝑥 ≤ 𝛼
                                               0 𝑠𝑖𝑛𝑜𝑛
Cela signifie que la probabilité que le temps d’attente X soit dans un sous-intervalle
[𝑎, 𝑏] ⊂ [0, 𝛼] est donné par l’intégrale de la densité de probabilité :
                                                    𝑏
                                                     1      𝑏−𝑎
                               𝑃(𝑎 ≤ 𝑋 ≤ 𝑏) = ∫        𝑑𝑥 =
                                                   𝑎 𝛼       𝛼
Exercice
Soit (X) une variable aléatoire continue uniformément répartie sur l’intervalle ([2, 5]).
     1. Trouver la fonction de densité de probabilité (f.d.p.) de (X).
     2. Calculer la probabilité que (X) prenne une valeur entre 3 et 4.
     3. Déterminer l’espérance et la variance de (X).
Solution
1. Fonction de Densité de Probabilité (f.d.p.)
Pour une variable aléatoire continue (X) uniformément répartie sur l’intervalle ([a, b]),
la fonction de densité de probabilité est donnée par :
                                         1
                                 𝑓(𝑋) = {3 𝑠𝑖 2 ≤ 𝑥 ≤ 5
                                            0 𝑠𝑖𝑛𝑜𝑛
2. Probabilité que (X) prenne une valeur entre 3 et 4
La probabilité que (X) soit entre 3 et 4 est donnée par l’intégrale de la fonction de
densité de probabilité sur cet intervalle :
                                         4          4
                                                      1     1        1
                  𝑃(3 ≤ 𝑋 ≤ 4) = ∫ 𝑓(𝑥)𝑑𝑥 = ∫           𝑑𝑥 = [𝑥]43 =
                                         3          3 3     3        3
Donc, la probabilité que (X) prenne une valeur entre 3 et 4 est 1/3
3. Espérance et Variance
Pour une variable aléatoire continue uniformément répartie sur ([a, b]), l’espérance
(E(X)) et la variance (Var(X)) sont données par :
          2+5     7             (5−2)2       3
𝐸(𝑋) =          = 2 et 𝑉(𝑋) =            = 4)0,75
           2                     12

Donc, l’espérance de (X) est 3.5 et la variance est 0.75
2.2. Loi exponentielle
Exemple: on considère un composant électronique dont la durée de vie suit une loi
exponentielle d’espérance mathématique 10 ans.
1. Déterminer la densité, la fonction de répartition et l’écart type.
2. Calculer la probabilité qu’un tel composant ait une durée de vie :
   a. Supérieure à 5 ans
   b. Supérieure à 10 ans
   c. Comprise entre 5 et 10 ans
3. Un composant électronique de ce type fonctionne déjà depuis 8 ans. Quelle est la
   probabilité qu’il fonctionne encore au moins :
   a. 5 ans ?
   b. 10 ans ?
   c. Que remarque- t-on ?

Solution
1.
           1                       1
𝐸(𝑋) = 𝜃 = 10 alors 𝜃 = 10 = 0,1

La fonction de Densité de probabilité est :
                                                    −0,1𝑥
                                       𝑓(𝑋) = {0,1𝑒       𝑠𝑖 𝑥 ≥ 0
                                                     0 𝑠𝑖𝑛𝑜𝑛
Fonction de répartition est :
                                                         0 𝑠𝑖 𝑥 < 0
                         𝐹(𝑥) = 𝑃(𝑋 ≤ 𝑥) = {
                                                     1 − 𝑒 −0,1𝑥 𝑠𝑖 𝑥 ≥ 0
                         1     1
Écart-type : 𝜌(𝑋) = 𝜃 = 0,1 = 10

2.Calculer la probabilité qu’un tel composant ait une durée de vie :
     d.   Supérieure à 5 ans

               𝑃(𝑋 > 5) = 1 − 𝐹(5) = 1 − (1 − 𝑒 −5⁄10 ) = 𝑒 −1⁄2 = 0,6065

Donc, la prob qu’un composant ait une durée de vie supérieure à 5 ans est d’environ
0,6065 (60,65%).
     e.   Supérieure à 10 ans
                𝑃(𝑋 > 10) = 1 − 𝐹(10) = 1 − (1 − 𝑒 −10⁄10 ) = 𝑒 −1 = 0,3679

Donc, la prob qu’un composant ait une durée de vie supérieure à 10 ans est d’environ
0,3679 (36,79%).
     f.   Comprise entre 5 et 10 ans
           𝑃(5 < 𝑋 < 10) = 𝐹(10) − 𝐹(5) = (1 − 𝑒 −10⁄10 ) − (1 − 𝑒 −5⁄10 ) = 0,6065 − 0,3679 = 0,2386

Donc, la prob qu’un composant ait une durée de vie 5 entre à 10 ans est d’environ
0,2386 (23,86%).
3.probabilité conditionnelle (composant ayant déjà fonctionne 8 ans)
On cherche la probabilité qu’il fonctionne encore 𝑡 années supplémentaires. La formule
de la probabilité conditionnelle est :
                                             𝑃((𝑋 > 8 + 𝑡) ∩ (𝑋 > 8))
           𝑃((𝑋 > 8 + 𝑡|𝑋 > 8)) =                                     = 𝑃(𝑋 > 𝑡)
                                                    𝑃(𝑋 > 8)
a.probabilité qu’il fonctionne encore au moins 5 ans (soit jusqu’à 13 ans au total)
                                             𝑃((𝑋 > 8 + 𝑡) ∩ (𝑋 > 8))
           𝑃((𝑋 > 8 + 𝑡|𝑋 > 8)) =                                     = 𝑃(𝑋 > 𝑡)
                                                    𝑃(𝑋 > 8)
                                      𝑃(𝑋 > 13) 𝑒 0,1∗13
                  𝑃((𝑋 > 13|𝑋 > 8)) =          = 0,8 = 0,6065
                                      𝑃(𝑋 > 8)    𝑒
b. probabilité qu’il fonctionne encore au moins 10 ans (soit jusqu’à 18 ans au total)
                                  𝑃(𝑋 > 18) 𝑒 0,1∗18
              𝑃((𝑋 > 18|𝑋 > 8)) =          = 0,8 = 0,3679
                                  𝑃(𝑋 > 8)    𝑒
c.que remarque-t-on ?
on remarque que les résultats sont identiques à ceux de la réponse 2
c’est la manifestation de la propriété de « sans mémoires » de la loi exponentielle. Le
composant ne vieillit pas. Il est comme neuf à tout moment.
Note : Cela est vrai pour le modèle mathématique. Dans la réalité physique, un
composant s'use, mais la loi exponentielle est utilisée pour modéliser des pannes
aléatoires qui surviennent indépendamment de l'âge, comme une coupure de courant
soudaine).
2.3. Loi normale ou loi de Laplace-Gauss
Exemple : Soit 𝑇 une variable aléatoire continue de loi normale centrée réduite.
Déterminer les probabilités suivantes :
   •   P(−1 < 𝑇 < 2), P(−1 ≤ 𝑇 < 1)
   •   Déterminer ℎ tel que P(|𝑇| ≤ ℎ) = 0,95
   •   Exprimer en fonction de Π(t) la probabilité P(|𝑇| > 𝑡)
Solution
Exemple : la société d’exploitation forestière THANRY SA dispose de deux ateliers.
On admettra que la production de ces deux ateliers est normale et indépendante. Le
premier a en moyenne une production journalière de 2000 tonnes avec un écart type de
150 tonnes. Le deuxième atelier dispose d’une capacité de production journalière
moyenne de 3000 tonnes avec un écart type de 200 tonnes. Quelle est la probabilité que
la production journalière n’excède pas 5200 tonnes.
Solution
2.4.9. Le théorème central limite
3.2.5. Table de la loi de khi-deux
Exemple : Un chercheur souhaite tester si la distribution des couleurs de fleurs dans un
jardin suit une distribution théorique. Les couleurs observées et attendues sont les
suivantes :
 Couleur Observée Attendue
            (O)          (E)
 Rouge      50           45
 Jaune      30           35
 Bleu       20           20
 Blanc      10           10
Utilisez le test du Khi-Deux pour déterminer si les observations diffèrent
significativement des attentes théoriques au niveau de signification de 5%.
Solution
1.Formuler les hypothèses :
H0 : Les observations suivent la distribution théorique.
H1: Les observations ne suivent pas la distribution théorique.
2.Calculer la statistique du test :
La statistique du test du Khi-Deux est calculée comme suit :

                                      2
                                       (𝑂𝑖 − 𝐸𝑖 )2
                                  𝜒 =∑
                                           𝐸𝑖
Pour la couleur rouge : 0,556
Pour la couleur jaune : 0,714
Pour la couleur bleue : = 0
Pour la couleur blanche : = 0
Donc, 𝜒 2 = 0.556 + 0.714 + 0 + 0 = 1.27
   3. Déterminer le degré de liberté :
Le degré de liberté ( df ) est donné par le nombre de catégories moins 1 : df=4−1=3
   4. Comparer avec la valeur critique :
Pour un niveau de signification de 5% et ( df = 3 ), la valeur critique de ( \chi^2 ) est
environ 7.815 (d’après les tables de Khi-Deux).
   5. Conclusion :
Puisque ( chi^2 = 1.27 ) est inférieur à 7.815, nous ne rejetons pas l’hypothèse nulle (
H_0 ). Il n’y a pas de preuve suffisante pour dire que les observations diffèrent
significativement des attentes théoriques.
4.4.5. Table de loi de Student
Exercice
Un échantillon de 10 étudiants a obtenu les notes suivantes à un examen : 12, 15, 14,
10, 13, 14, 16, 11, 12, 15. On suppose que les notes suivent une distribution normale.
Utilisez la loi de Student pour construire un intervalle de confiance à 95% pour la
moyenne des notes.
Solution
1.Calculer la moyenne (𝑥̅ et l’écart-type (s) de l’échantillon :
                  12 + 15 + 14 + 10 + 13 + 14 + 16 + 11 + 12 + 15
           𝑥ˉ =                                                   = 13.2
                                        10

        ∑(𝑥𝑖 − 𝑥ˉ )2    (12 − 13.2)2 + (15 − 13.2)2 + ⋯ + (15 − 13.2)2
 𝑠=√                 =√                                                ≈ 2.04
          𝑛−1                                 9

   1. Déterminer le quantile (t{0.025, 9} ) de la loi de Student avec 9 degrés de liberté
       pour un niveau de confiance de 95% :
D’après les tables de la loi de Student, t{0.025, 9} est 2.262
   3. Calculer l’intervalle de confiance :
                                                        𝑠
                                 𝐼𝐶 = 𝑥ˉ ± 𝑡0.025,9 ⋅
                                                        √𝑛
                                                        2.04
                               𝐼𝐶 = 13.2 ± 2.262 ⋅
                                                        √10
                                   𝐼𝐶 = 13.2 ± 1.46
Donc, l’intervalle de confiance à 95% pour la moyenne des notes est [11.74, 14.66].


Loi de Fisher-Snedecor (F)
Exercice
On souhaite comparer les variances de deux échantillons indépendants. Les
échantillons ont les caractéristiques suivantes :
   •   Échantillon 1 : taille ( n1 = 10 ), variance ( 𝑠12 = 20 )
   •   Échantillon 2 : taille ( n2 = 15 ), variance ( 𝑠12 = 10 )
Testez l’hypothèse que les variances des deux populations sont égales au niveau de
signification de 5%.
Solution :
   1. Formuler les hypothèses :
H0 : Les variances des deux populations sont égales (𝑠12 = 𝑠22 ).
H1 : Les variances des deux populations ne sont pas égales (𝑠12 ≠ 𝑠22 ).
   2. Calculer la statistique du test :
La statistique du test F est donnée par :
                   𝑠12 /𝑠22    20/10           2
                𝐹=          =              =       ≈ 3.11
                   𝑑1 /𝑑2 (10 − 1)/(15 − 1) 0.6429
   3. Déterminer les degrés de liberté :
   •   (d1 = n1 - 1 = 10 - 1 = 9 )
   •   (d2 = n2 - 1 = 15 - 1 = 14 )
   4. Comparer avec la valeur critique :
Pour un niveau de signification de 5% et (d1 = 9) et (d2 = 14), la valeur critique de ( F
) est environ 3.18 (d’après les tables de Fisher-Snedecor).
   5. Conclusion :
Puisque (F = 3.11) est inférieur à 3.18, nous ne rejetons pas l’hypothèse nulle (H0). Il
n’y a pas de preuve suffisante pour dire que les variances des deux populations sont
différentes au niveau de signification de 5%.
