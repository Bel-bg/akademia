## 1.3.1. Le journal : enregistrer dans l'ordre chronologique

Le **journal** est le document comptable où toutes les opérations sont enregistrées **au jour le jour**, dans l'ordre chronologique, sous forme d'**écritures**. Chaque écriture respecte le principe de la partie double vu au chapitre précédent.

Une écriture comporte toujours : la date, les comptes débités et crédités (avec leurs numéros), les montants, et un **libellé** qui explique brièvement l'opération.

:::exemple Une écriture de journal
```
01/03/2024
601  Achats de marchandises        300 000
      401  Fournisseurs                    300 000
(Facture n°12, achat à crédit)
```
Le compte débité (601) s'écrit en premier, à gauche ; le compte crédité (401) est légèrement décalé vers la droite, précédé de son numéro. Le libellé explique la nature de l'opération.
:::

:::attention Le journal ne tolère aucune rature
Une écriture doit toujours être équilibrée (total débit = total crédit) et datée. Toute erreur se corrige par une **nouvelle écriture de régularisation**, jamais en effaçant l'écriture déjà passée : c'est une garantie de fiabilité et de traçabilité.
:::

## 1.3.2. Le grand livre : reclasser par compte

Le journal liste les opérations dans l'ordre du temps, mais il est difficile d'y suivre l'évolution d'**un seul compte** (par exemple, tout ce qui concerne la banque). Le **grand livre** reclasse les mêmes écritures, compte par compte : chaque compte y a sa propre page, avec tous ses mouvements au débit et au crédit.

Cette opération de recopie s'appelle le **report**. Report et enregistrement journalier décrivent donc les deux mêmes informations, simplement organisées différemment : chronologiquement au journal, par compte au grand livre.

## 1.3.3. Le solde d'un compte

Pour connaître la situation d'un compte à un instant donné, on calcule son **solde** : la différence entre le total de ses débits et le total de ses crédits.

$$\text{Solde} = \text{Total débit} - \text{Total crédit}$$

- Si le solde est positif, le compte est dit **débiteur** (soldé au débit).
- Si le solde est négatif (total crédit supérieur), le compte est dit **créditeur** (soldé au crédit).

:::exemple Calculer un solde
Le compte « Banque » a reçu 2 000 000 F de débits (encaissements) et 1 300 000 F de crédits (décaissements) depuis l'ouverture de l'exercice. Son solde est $2\,000\,000 - 1\,300\,000 = 700\,000$ F, **débiteur** : il reste 700 000 F disponibles sur ce compte.
:::

## 1.3.4. La balance : vérifier l'équilibre général

La **balance des comptes** est un tableau qui récapitule, pour chaque compte du grand livre, le total des débits, le total des crédits et le solde (débiteur ou créditeur). C'est l'outil de contrôle par excellence.

| N° compte | Intitulé | Total débit | Total crédit | Solde débiteur | Solde créditeur |
|---|---|---|---|---|---|
| 512 | Banque | … | … | … | — |
| 401 | Fournisseurs | … | … | — | … |
| … | … | … | … | … | … |
| | **Totaux** | **Σ débits** | **Σ crédits** | **Σ SD** | **Σ SC** |

Puisque toute écriture de journal respecte la partie double, deux égalités doivent **toujours** se vérifier dans une balance correctement établie :

$$\sum \text{Total débit} = \sum \text{Total crédit} \qquad\text{et}\qquad \sum \text{Solde débiteur} = \sum \text{Solde créditeur}$$

:::attention Une balance équilibrée ne garantit pas l'absence d'erreur
Si une opération a été enregistrée pour le même montant erroné au débit **et** au crédit (par exemple une erreur d'inversion entre deux comptes de même sens), ou si une écriture a été totalement oubliée, la balance reste malgré tout équilibrée. L'équilibre de la balance ne prouve donc que l'**absence d'erreur d'équilibrage**, pas l'absence de toute erreur.
:::

:::retenir À retenir du chapitre
Le journal enregistre chronologiquement ; le grand livre reclasse par compte (via le report) ; le solde d'un compte est débiteur ou créditeur selon son plus grand total ; la balance vérifie que la somme des débits égale la somme des crédits, et que la somme des soldes débiteurs égale celle des soldes créditeurs.
:::
