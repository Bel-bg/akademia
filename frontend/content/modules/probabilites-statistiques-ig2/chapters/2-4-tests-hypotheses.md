## 2.4.1 Le principe d'un test d'hypothèses

Un **test** décide, à partir d'un échantillon, entre deux affirmations sur la population :

- l'**hypothèse nulle** $H_0$ : l'affirmation de départ (« rien de spécial », « la moyenne est de 500 ») ;
- l'**hypothèse alternative** $H_1$ : ce qu'on cherche à mettre en évidence.

On suppose $H_0$ vraie et on se demande si les données observées sont **trop improbables** sous $H_0$ pour qu'on continue à y croire.

## 2.4.2 Les erreurs possibles

| | $H_0$ est vraie | $H_0$ est fausse |
|---|---|---|
| **On rejette $H_0$** | Erreur de **1ʳᵉ espèce** (probabilité $\alpha$) | Bonne décision (puissance $1-\beta$) |
| **On ne rejette pas $H_0$** | Bonne décision | Erreur de **2ᵉ espèce** (probabilité $\beta$) |

Le **niveau de signification** $\alpha$ (souvent 5 %) est le risque de rejeter à tort une hypothèse nulle vraie. On le fixe **avant** de regarder les données.

## 2.4.3 La démarche en cinq étapes

:::retenir La méthode
1. **Formuler** $H_0$ et $H_1$ ;
2. **Fixer** le niveau $\alpha$ ;
3. **Calculer** la statistique de test à partir de l'échantillon ;
4. **Comparer** avec la valeur critique lue dans la table (ou avec la p-valeur) ;
5. **Conclure** en une phrase, dans le vocabulaire du problème.
:::

Règle de décision : si la statistique tombe dans la **zone de rejet** (au-delà de la valeur critique), on **rejette $H_0$** ; sinon on **ne rejette pas $H_0$**.

:::attention « Ne pas rejeter » n'est pas « prouver »
On ne dit jamais « on a prouvé que $H_0$ est vraie » mais « les données ne permettent pas de rejeter $H_0$ au risque de 5 % ». Un échantillon peut simplement être trop petit pour détecter un écart.
:::

La **p-valeur** est la probabilité, sous $H_0$, d'obtenir un résultat au moins aussi extrême que celui observé. Si p-valeur $<\alpha$, on rejette $H_0$.

## 2.4.4 Test d'adéquation du khi-deux

Il compare des effectifs **observés** $O_i$ à des effectifs **attendus** $E_i$ sous une loi théorique :

$$\chi^2=\sum_i\frac{(O_i-E_i)^2}{E_i}\qquad\text{ddl}=\text{nombre de catégories}-1$$

On rejette $H_0$ si $\chi^2>\chi^2_{\alpha;\,\text{ddl}}$.

:::exemple Les couleurs de fleurs d'un jardin
| Couleur | Observée $O$ | Attendue $E$ | $\dfrac{(O-E)^2}{E}$ |
|---|---|---|---|
| Rouge | 50 | 45 | $0{,}556$ |
| Jaune | 30 | 35 | $0{,}714$ |
| Bleu | 20 | 20 | $0$ |
| Blanc | 10 | 10 | $0$ |

1. $H_0$ : les observations suivent la distribution théorique ; $H_1$ : elles ne la suivent pas ;
2. $\alpha=5\ \%$ ;
3. $\chi^2=0{,}556+0{,}714=1{,}27$ ;
4. ddl $=4-1=3$ et valeur critique $\chi^2_{0{,}05;3}=7{,}815$ ;
5. $1{,}27<7{,}815$ : on **ne rejette pas $H_0$**. Rien ne prouve que la répartition observée diffère de la répartition attendue.
:::

## 2.4.5 Comparer deux variances : le test de Fisher

$$F=\frac{s_1^2}{s_2^2}\quad\text{(on met la plus grande variance au numérateur)}\qquad d_1=n_1-1,\ d_2=n_2-1$$

:::exemple Deux échantillons indépendants
Échantillon 1 : $n_1=10$, $s_1^2=20$ ; échantillon 2 : $n_2=15$, $s_2^2=10$. On teste $H_0:\sigma_1^2=\sigma_2^2$ contre $H_1:\sigma_1^2\ne\sigma_2^2$ au risque de 5 %.

1. $F=\dfrac{20}{10}=2$ avec $d_1=9$ et $d_2=14$ ;
2. test bilatéral : valeur critique $F_{0{,}025;\,9,14}\approx 3{,}21$ ;
3. $2<3{,}21$ : on **ne rejette pas $H_0$**. Aucune preuve que les variances diffèrent.
:::

:::attention Une erreur dans le corrigé d'origine
Le corrigé divise le rapport des variances par $d_1/d_2$ et obtient $F\approx3{,}11$. Ce n'est pas la statistique de Fisher : **$F$ est simplement le rapport des variances**, soit $2$. La conclusion (ne pas rejeter $H_0$) reste la même, mais le calcul correct donne $F=2$.
:::

## 2.4.6 Test sur une moyenne

Pour tester $H_0:\mu=\mu_0$, la statistique est

$$z=\frac{\bar x-\mu_0}{s/\sqrt n}\quad(n\ge30)\qquad\text{ou}\qquad t=\frac{\bar x-\mu_0}{s/\sqrt n}\quad\text{(Student, ddl }n-1\text{)}$$

:::exemple Des sachets de 500 g (exemple d'application)
Une machine doit remplir des sachets de 500 g. Sur $n=36$ sachets : $\bar x=496$ g et $s=12$ g. Au risque de 5 %, la machine est-elle déréglée ?

1. $H_0:\mu=500$ ; $H_1:\mu\ne500$ (test bilatéral) ;
2. $z=\dfrac{496-500}{12/\sqrt{36}}=\dfrac{-4}{2}=-2$ ;
3. valeur critique $z_{0{,}975}=1{,}96$ ; $|-2|>1{,}96$ : on **rejette $H_0$**. La p-valeur vaut $2\bigl(1-\Pi(2)\bigr)\approx 0{,}046$.

Conclusion : au risque de 5 %, la machine semble déréglée. Au risque de 1 % (valeur critique $2{,}576$) on ne rejetterait pas $H_0$ : la décision dépend du niveau choisi.
:::

## 2.4.7 Lien avec les intervalles de confiance

Un test bilatéral de $H_0:\mu=\mu_0$ au risque $\alpha$ est équivalent à regarder si $\mu_0$ appartient à l'intervalle de confiance de niveau $1-\alpha$ : $\mu_0$ à l'intérieur, on ne rejette pas ; à l'extérieur, on rejette.

:::examen Question type
« Un fabricant annonce 5 % de défauts. Sur 400 pièces, on en trouve 32 défectueuses. Test au risque de 5 %. » → $\hat p=0{,}08$ ; $z=\frac{0{,}08-0{,}05}{\sqrt{0{,}05\times0{,}95/400}}=\frac{0{,}03}{0{,}0109}\approx2{,}75>1{,}96$ : on rejette $H_0$ (test bilatéral), les défauts sont plus nombreux qu'annoncé.
:::
