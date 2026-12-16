## 2.3.1 Trois lois construites à partir de la loi normale

Les intervalles de confiance et les tests utilisent trois lois « dérivées » de la loi normale. Elles dépendent d'un nombre de **degrés de liberté** (ddl), noté $k$ ou $\nu$.

| Loi | Construction | Sert à |
|---|---|---|
| **Khi-deux** $\chi^2_k$ | Somme de $k$ carrés de variables $N(0,1)$ indépendantes | Tests d'adéquation et d'indépendance ; variance |
| **Student** $t_k$ | $T=\dfrac{Z}{\sqrt{\chi^2_k/k}}$ avec $Z\sim N(0,1)$ | Moyenne avec $\sigma$ inconnu, petit échantillon |
| **Fisher-Snedecor** $F_{d_1,d_2}$ | $F=\dfrac{\chi^2_{d_1}/d_1}{\chi^2_{d_2}/d_2}$ | Comparaison de deux variances |

## 2.3.2 La loi du khi-deux

- Définie sur $[0,+\infty[$, **asymétrique** (étalée à droite) ;
- $E(\chi^2_k)=k$ et $V(\chi^2_k)=2k$ ;
- se rapproche d'une loi normale quand $k$ grandit.

Valeurs critiques (à droite) pour un risque de $5\ \%$ :

| ddl $k$ | 1 | 2 | 3 | 4 | 5 | 10 |
|---|---|---|---|---|---|---|
| $\chi^2_{0{,}05;\,k}$ | $3{,}841$ | $5{,}991$ | $7{,}815$ | $9{,}488$ | $11{,}070$ | $18{,}307$ |

## 2.3.3 La loi de Student

- **Symétrique** autour de $0$, en cloche comme la loi normale mais avec des queues plus épaisses ;
- $t_k$ tend vers $N(0,1)$ quand $k\to\infty$ : dès $k>30$, on lit pratiquement la même chose dans les deux tables.

Quantiles $t_{0{,}025;\,k}$ pour un intervalle de confiance bilatéral à 95 % :

| ddl $k$ | 5 | 9 | 14 | 20 | 30 | $\infty$ |
|---|---|---|---|---|---|---|
| $t_{0{,}025;\,k}$ | $2{,}571$ | $2{,}262$ | $2{,}145$ | $2{,}086$ | $2{,}042$ | $1{,}960$ |

:::retenir Plus l'échantillon est petit, plus l'intervalle est large
Avec $n=10$ ($k=9$), on multiplie l'erreur-type par $2{,}262$ au lieu de $1{,}96$ : c'est le prix de l'ignorance de $\sigma$.
:::

## 2.3.4 La loi de Fisher-Snedecor

- Définie sur $[0,+\infty[$, asymétrique ;
- dépend de **deux** ddl : $d_1$ (numérateur) et $d_2$ (dénominateur) ;
- si $F\sim F_{d_1,d_2}$, alors $1/F\sim F_{d_2,d_1}$.

Valeurs critiques pour $d_1=9$ et $d_2=14$ :

| Risque | Valeur critique |
|---|---|
| $F_{0{,}05;\,9,14}$ (unilatéral, 5 %) | $2{,}646$ |
| $F_{0{,}025;\,9,14}$ (bilatéral, 5 %) | $3{,}209$ |

## 2.3.5 Lire une table

1. Identifier la **loi** et ses **degrés de liberté** ;
2. choisir le **risque** $\alpha$ et se demander si le test est **unilatéral** ou **bilatéral** (dans ce dernier cas, on lit avec $\alpha/2$ par queue) ;
3. repérer la **valeur critique** qui sépare la zone « on garde $H_0$ » de la zone « on rejette ».

:::attention Piège sur les degrés de liberté
- Khi-deux d'adéquation : $k=$ nombre de catégories $-\,1$ (moins un par paramètre estimé) ;
- Student pour une moyenne : $k=n-1$ ;
- Fisher pour deux variances : $d_1=n_1-1$ et $d_2=n_2-1$.
:::

:::examen Question type
« Quelle valeur critique du khi-deux au risque de 5 % pour un tableau de 4 catégories ? » → $k=4-1=3$, $\chi^2_{0{,}05;3}=7{,}815$.
:::
