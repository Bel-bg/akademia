## 1.4.1. La facture : support des opérations courantes

L'essentiel de l'activité d'une entreprise commerciale se traduit par des **achats** et des **ventes** de marchandises, matérialisés par une **facture**. La facture détaille le montant brut, les éventuelles réductions, et la taxe applicable.

## 1.4.2. Les réductions sur facture

Une facture peut comporter deux grandes familles de réductions, qu'il ne faut pas confondre.

| Type | Nature | Exemples | Comptabilisation |
|---|---|---|---|
| **Réductions commerciales** (rabais, remise, ristourne) | Liées à la relation commerciale (qualité, quantité, fidélité) | Remise pour grosse quantité, rabais pour défaut de qualité | Jamais enregistrées séparément : elles viennent directement diminuer le montant brut, **avant** calcul de la TVA |
| **Réductions financières** (escompte) | Liées à un paiement anticipé (avant l'échéance normale) | Escompte de règlement pour paiement comptant | Enregistrées dans un compte spécifique (produit financier chez le vendeur, charge financière chez l'acheteur) |

:::attention L'ordre des déductions compte
Les réductions commerciales en cascade (rabais puis remise puis ristourne) s'appliquent successivement sur le montant restant, et aboutissent au **net commercial**. L'escompte (réduction financière), lui, s'applique **après** le net commercial, et ne réduit jamais le montant sur lequel la TVA est calculée.
:::

## 1.4.3. Le mécanisme de la TVA

La **Taxe sur la Valeur Ajoutée** (TVA) est un impôt indirect collecté par les entreprises pour le compte de l'État, à chaque étape du circuit économique. L'entreprise n'en supporte jamais le coût final : elle agit comme un simple intermédiaire de collecte.

- À l'**achat**, l'entreprise paie une TVA à son fournisseur : c'est la **TVA déductible** (récupérable).
- À la **vente**, l'entreprise facture une TVA à son client : c'est la **TVA collectée** (due à l'État).

$$\text{TVA à décaisser (ou à reverser)} = \text{TVA collectée} - \text{TVA déductible}$$

Si ce solde est négatif (TVA déductible supérieure à la TVA collectée), l'entreprise dispose au contraire d'un **crédit de TVA**, récupérable ou reportable sur la période suivante.

:::exemple Calculer la TVA à reverser
Une entreprise facture 5 900 000 F de ventes TTC sur un mois, avec une TVA à 18 % (soit une TVA collectée de 900 000 F pour 5 000 000 F HT). Sur la même période, ses achats s'élèvent à 2 360 000 F TTC (soit 360 000 F de TVA déductible). La TVA à reverser à l'État est $900\,000 - 360\,000 = 540\,000$ F.
:::

## 1.4.4. Comptabiliser un achat de marchandises

Pour un achat de marchandises à crédit de 1 000 000 F HT, avec une TVA de 18 % :

```
601  Achats de marchandises        1 000 000
4452 État, TVA déductible            180 000
      401  Fournisseurs                      1 180 000
```

Le compte « Achats » (charge) est débité du montant **hors taxe** (HT) : la TVA n'est jamais une charge pour l'entreprise, elle transite par un compte de tiers (4452, TVA déductible) avant d'être récupérée.

## 1.4.5. Comptabiliser une vente de marchandises

Symétriquement, pour une vente à crédit de 1 500 000 F HT, TVA à 18 % :

```
411  Clients                        1 770 000
      701  Ventes de marchandises            1 500 000
      4431 État, TVA collectée                270 000
```

Le compte « Ventes » (produit) est crédité du montant **hors taxe** ; la TVA collectée est logée dans un compte de tiers (4431), en attendant d'être reversée à l'État.

:::retenir À retenir du chapitre
Les réductions commerciales réduisent le montant avant TVA ; l'escompte (réduction financière) se comptabilise séparément ; la TVA n'est ni une charge ni un produit pour l'entreprise — seule la différence entre TVA collectée et TVA déductible doit être reversée à l'État (ou donne lieu à un crédit de TVA).
:::
