## a.1 Cartographie du cours

| Séance | Thème | Ce qu'il faut savoir faire |
|---|---|---|
| 1 | Variables aléatoires | Loi, $E(X)$, $V(X)$, propriétés linéaires |
| 2 | Lois discrètes | Binomiale, hypergéométrique, Poisson ; approximation binomiale → Poisson |
| 3 | Lois continues | Uniforme, exponentielle et sans mémoire |
| 4 | Loi normale | Standardiser, lire la table, somme de normales |
| 5 | Échantillonnage | $\bar X$, $\hat p$, TCL, EAS |
| 6 | Estimation | Intervalles de confiance (z, t, proportion), taille d'échantillon |
| 7 | Lois dérivées | Lire les tables $\chi^2$, $t$ et $F$ |
| 8 | Tests | Hypothèses, erreurs, khi-deux, Fisher, moyenne |

## a.2 Les 12 réflexes d'examen

1. **Identifier la loi** avant de calculer : compte-t-on des événements (Poisson), des succès sur $n$ essais (binomiale), un tirage sans remise (hypergéométrique), un temps d'attente (exponentielle), une mesure (normale) ?
2. **Adapter $\lambda$** à la durée de l'intervalle.
3. « **Au moins un** » = $1-$ « aucun » ; $P(X\ge2)=1-P(0)-P(1)$.
4. **Variances** qui s'ajoutent, pas écarts-types.
5. **Standardiser** : $t=\frac{x-\mu}{\sigma}$ ; symétrie $\Pi(-t)=1-\Pi(t)$.
6. Loi de $\bar X$ : écart-type $\frac{\sigma}{\sqrt n}$ ; TCL si $n\ge30$.
7. Loi de $\hat p$ : écart-type $\sqrt{\frac{p(1-p)}{n}}$ ; vérifier $np\ge5$ et $nq\ge5$.
8. **Binomiale → Poisson** : $n$ grand, $p$ petit, $\lambda=np$.
9. **z ou t ?** $n\ge30$ ou $\sigma$ connu : z ; petit échantillon normal, $\sigma$ inconnu : t à $n-1$ ddl.
10. **Valeurs de $z$** : $1{,}645$ (90 %), $1{,}96$ (95 %), $2{,}576$ (99 %).
11. **Test** : écrire $H_0$, $H_1$, $\alpha$, statistique, valeur critique, conclusion en une phrase.
12. **Ne pas rejeter** $H_0$ ne la prouve pas.

## a.3 Mini-méthode pour un problème

1. Lis l'énoncé et **souligne** les données ($\mu$, $\sigma$, $n$, $p$, $\lambda$, seuil).
2. **Nomme** la variable : « soit $X$ le nombre de… ».
3. **Donne sa loi** avec ses paramètres.
4. **Écris la formule**, puis le calcul numérique.
5. **Contrôle** : probabilité entre 0 et 1, somme des probabilités égale à 1, ordre de grandeur plausible.
6. **Conclus** par une phrase dans le contexte.

:::attention Ce que le dépôt ne contient pas encore
Le fichier « IG2A-Groupe5-stat » (statistique descriptive et probabilités) était presque vide et aucune session d'examen n'était disponible. Ce module s'appuie sur les **deux corrigés de statistique inférentielle** du dépôt (dont plusieurs calculs sont corrigés dans le texte) complétés par le programme classique ; les deux épreuves sont des **sujets d'entraînement originaux**. Les statistiques descriptives sont traitées dans le module IG1 correspondant.
:::
