## 1.5.1. Étudier deux caractères simultanément

Jusqu'ici, un seul caractère était étudié à la fois (statistique **univariée**). La statistique **bivariée** étudie deux caractères $X$ et $Y$ observés sur les mêmes individus, pour chercher s'il existe un lien entre eux.

## 1.5.2. Le tableau de contingence et les distributions marginales

Quand $X$ et $Y$ sont tous deux qualitatifs (ou peu nombreux), on les croise dans un **tableau de contingence** : les lignes représentent les modalités de $X$, les colonnes celles de $Y$, et chaque case contient l'effectif conjoint $n_{ij}$.

| Filières \ Sexe | M | F | Total |
|---|---|---|---|
| Statistique | 50 | 50 | 100 |
| Mathématiques | 110 | 25 | 135 |
| Économie | 40 | 25 | 65 |
| Informatique de gestion | 50 | 50 | 100 |
| **Total** | **250** | **150** | **400** |

Les totaux en marge du tableau (ligne « Total » et colonne « Total ») donnent les **distributions marginales** : la distribution de $X$ seule, et celle de $Y$ seule, indépendamment l'une de l'autre.

:::exemple Lire une distribution marginale
Dans le tableau ci-dessus, la distribution marginale de la filière « Mathématiques » est 135 (110 hommes + 25 femmes) ; celle du sexe « Masculin » est 250.
:::

## 1.5.3. Le test d'indépendance du khi-deux

Pour savoir si deux caractères qualitatifs sont statistiquement liés (ici, le sexe influence-t-il le choix de filière ?), on utilise le **test d'indépendance du khi-deux** ($\chi^2$).

**Principe :** on compare les effectifs observés $n_{ij}$ aux effectifs qu'on obtiendrait **si $X$ et $Y$ étaient parfaitement indépendants**, notés $n_{ij}^{th}$ (effectifs théoriques) :

$$n_{ij}^{th} = \dfrac{(\text{total ligne } i) \times (\text{total colonne } j)}{N}$$

La statistique du test est :

$$\chi^2_{calc} = \sum_{i,j} \dfrac{(n_{ij} - n_{ij}^{th})^2}{n_{ij}^{th}}$$

On compare ensuite $\chi^2_{calc}$ à une **valeur tabulée** (lue dans une table statistique selon un seuil de risque et un nombre de degrés de liberté) :

- si $\chi^2_{calc} \leq \chi^2_{tabulé}$ : on ne peut pas rejeter l'hypothèse d'indépendance (pas de lien significatif détecté) ;
- si $\chi^2_{calc} > \chi^2_{tabulé}$ : on rejette l'indépendance, les deux caractères sont statistiquement liés.

:::exemple Conclure un test du khi-deux
Avec une valeur tabulée de 7,82 et un $\chi^2_{calc}$ obtenu de 24 par exemple : $24 > 7{,}82$, donc on rejette l'hypothèse d'indépendance. Le sexe influence significativement le choix de filière dans cet échantillon.
:::

## 1.5.4. Covariance et corrélation

Pour deux caractères **quantitatifs** $X$ et $Y$, on mesure le sens et l'intensité de leur liaison **linéaire**.

**Covariance :**

$$cov(X,Y) = \dfrac{1}{N}\sum_{i=1}^N (x_i - \bar{x})(y_i-\bar{y})$$

Son signe indique le sens de la liaison (positive : $X$ et $Y$ varient dans le même sens ; négative : en sens contraire), mais son ampleur dépend des unités de $X$ et $Y$, ce qui la rend peu comparable d'une étude à l'autre.

**Coefficient de corrélation linéaire :**

$$r_{XY} = \dfrac{cov(X,Y)}{\sigma_X \, \sigma_Y}$$

Toujours compris entre $-1$ et $1$, il permet de juger l'intensité de la liaison **indépendamment des unités**.

| Valeur de $|r_{XY}|$ | Interprétation usuelle |
|---|---|
| proche de 0 | liaison linéaire quasi nulle |
| entre 0,5 et 0,8 | liaison linéaire modérée à assez forte |
| proche de 1 | liaison linéaire très forte |

:::attention Corrélation nulle ne veut pas dire absence de lien
$r_{XY}$ ne mesure que la liaison **linéaire**. Deux variables peuvent être fortement liées par une relation non linéaire (en U, par exemple) tout en affichant un coefficient de corrélation proche de 0.
:::

## 1.5.5. La régression linéaire simple

La **régression linéaire simple** (RLS) cherche la droite $y = a + bx$ qui ajuste au mieux le nuage de points $(x_i, y_i)$, par la méthode des moindres carrés. Une fois les écarts-types $\sigma_X$ et $\sigma_Y$ connus, la pente $b$ et le coefficient de corrélation sont directement liés :

$$r_{XY} = b \times \dfrac{\sigma_X}{\sigma_Y}$$

:::exemple Juger la force d'une liaison à partir du modèle
Un modèle $y = 51 + 0{,}4x$ a été estimé, avec $\sigma_X = 2{,}5$ et $\sigma_Y = 1{,}7$. On calcule $r_{XY} = 0{,}4 \times \frac{2{,}5}{1{,}7} \approx 0{,}588$ : une liaison linéaire modérée, pas très forte.
:::

:::retenir À retenir du chapitre
Le tableau de contingence croise deux caractères qualitatifs et fournit les distributions marginales ; le test du khi-deux compare effectifs observés et théoriques pour juger d'une indépendance ; covariance et corrélation mesurent le lien entre deux variables quantitatives, que la régression linéaire simple traduit en une droite d'ajustement.
:::
