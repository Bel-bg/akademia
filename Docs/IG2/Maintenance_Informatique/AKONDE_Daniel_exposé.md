---
title: "AKONDE_Daniel_exposé"
source: "Maintenance_Informatique/AKONDE_Daniel_exposé.pptx"
format: "PPTX"
extraction_status: "extracted"
---

# AKONDE_Daniel_exposé

## Diapositive 1

Thème
 : Mise en place d’une DMZ et sécurisation d’un réseau d’entreprise avec contrôle d’accès interne et externe

Filière:
 I
G2/A
Etudiant:
 Mr
AKONDE A. D.
 Daniel
Sous la supervision de
Mr Onésime
Mellon BOKO
ANNEE ACADEMIQUE
 : 2025 - 2026

## Diapositive 2

Plan
1.Introduction
2.Architecture physique
3.Plan d’adressage IP
4.Création,C
onfiguration
 et  Routage

4.Tests et Résultats
5.
Difficult
é
s rencontr
es
6.
Conclusion

## Diapositive 3

1.Introduction
Avec l’évolution rapide de la technologie et la multiplication des menaces externes visant les réseaux des entreprise ,il est devenu indispensable de mettre en place des mécanismes de sécurité. Parmi ces mécanismes, on retrouve la mise en oeuvre d’une zone démilitarisée DMZ (Demilitarized Zone) ainsi que l’utilisation de listes de contrôles d’Accès ACL (Access Control List), permettant  de contrôler et filtrer les flux réseau. Dans notre exposé, nous présenterons un cas pratique inspiré d’une architecture fréquemment rencontrée en entreprise, intégrant la mise en place de VLAN, DMZ et ACL afin d’assurer un contrôle interne et externe efficace.

## Diapositive 4

2.Architecture physique
Mat
é
riel utilis
1 Routeur Cisco
1 Switch
2 PC internes
1 Serveur DMZ
1 PC Internet
06 Câbles droits
                Internet
                   |
               Routeur g0/2
           ---------------------
           |                   |
        Switch              Serveur DMZ
       /      \
PC1
(VLAN10)  PC2(VLAN20)
Topologie du r
seau
Connexions physiques et interfaces
🔹

Connexions du routeur
G0/0
→
 connect
 au Switch (lien trunk pour les VLAN)
G0/1
 au Serveur DMZ
G0/2
 au r
seau Internet
Connexions du Switch
Fa0/1
 PC1 (VLAN10 – COMPTA)
Fa0/2
 PC2 (VLAN20 – RH)
Fa0/24 (exemple)
 au Routeur (trunk)
NB
 :
Le port du switch connect
 au routeur
sera
  configur
 en mode trunk afin de transporter les VLAN 10 et 20 via l’encapsulation 802.1Q.

## Diapositive 5

3.Plan d’adressage IP
VLAN20 —
 RH
R
é
seau : 192.168.20.0/24
PC2 : 192.168.20.10
Gateway : 192.168.20.1
Masque : 255.255.255.0
DMZ
seau : 192.168.30.0/24
Serveur : 192.168.30.10
Gateway : 192.168.30.1
Internet
seau : 200.0.0.0/24
Routeur : 200.0.0.1
VLAN10 — COMPTA
seau : 192.168.10.0/24
PC1 : 192.168.10.10
Gateway : 192.168.10.1
Chaque r
seau est s
par
 pour limiter les risques.

## Diapositive 6

4.Création,C
onfiguration
 et  Routage

É
tape A : Cr
é
ation des VLAN (Switch)
enable
configure terminal
vlan 10
name COMPTA
vlan 20
name RH
interface fa0/1
switchport mode access
switchport access vlan 10
interface fa0/2
switchport access vlan 20
Explication ligne par ligne
vlan 10
→
 cr
ation VLAN COMPTA
vlan 20
ation VLAN RH
switchport access vlan X
 affectation du port au VLAN
R
sultat :
✔
️
 PC1 et PC2 sont isol
s au niveau switch

## Diapositive 7

É
tape B : Trunk + Routage Inter-VLAN (Routeur)
Configuration du trunk vers le switch
interface g0/0
no shutdown
Sous-interface VLAN10
interface g0/0.10
encapsulation dot1Q 10
ip address 192.168.10.1 255.255.255.0
Sous-interface VLAN20
interface g0/0.20
encapsulation dot1Q 20
ip address 192.168.20.1 255.255.255.0
Explication
encapsulation dot1Q
→
 permet au routeur de reconna
î
tre les VLAN
ip address
 devient la passerelle des PC

## Diapositive 8

É
tape C : Configuration DMZ
interface g0/2
ip address 200.0.0.1 255.255.255.0
no shutdown
Explication :
g0/1 connect
é
e au serveur DMZ
192.168.30.1 = passerelle du serveur
Objectif :
✔
️
 Rendre le serveur accessible depuis Internet
 Prot
ger le r
seau interne

## Diapositive 9

É
tape D : Connexion Internet
interface g0/2
ip address 200.0.0.1 255.255.255.0
no shutdown
Explication :
Interface vers Internet
Permet communication externe

## Diapositive 10

É
tape E
 : S
é
curisation avec ACL
Bloquer VLAN10 vers VLAN20
ip access-list extended VLAN10_ACL
deny ip 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255
permit ip any any
interface g0/0.10
ip access-group VLAN10_ACL in
Bloquer VLAN20 vers VLAN10
ip access-list extended VLAN20_ACL
deny ip 192.168.20.0 0.0.0.255 192.168.10.0 0.0.0.255
interface g0/0.20
ip access-group VLAN20_ACL in

## Diapositive 11

Prot
é
ger les VLAN depuis Internet
ip access-list extended INTERNET_ACL
deny ip any 192.168.10.0 0.0.0.255
deny ip any 192.168.20.0 0.0.0.255
permit ip any 192.168.30.0 0.0.0.255
permit ip any any
interface g0/2
ip access-group INTERNET_ACL in

## Diapositive 12

4.Tests et Résultats
Tests et R
é
sultats
Test
Résultat
PC1 → PC2
❌ Bloqué
PC2 → PC1
PC1 → DMZ
✅ Autorisé
Internet → DMZ
Internet → VLAN10
Explique :
👉
 Les ACL fonctionnent selon la politique de s
curit
 d
finie.
PC1 (VLAN10 – COMPTA) :
ping 192.168.20.10  #
❌

É
chec
ping 192.168.30.10  #
✅
 Succ
è
s
ping 200.0.0.10     #
PC2 (VLAN20 – RH) :
ping 192.168.10.10  #
Internet
→
 DMZ :

## Diapositive 13

5.
Difficult
é
s rencontr
es
ACL mal appliqu
es sur mauvaise interface
Oubli de "permit ip any any"
Mauvais masque wildcard
Probl
è
mes de gateway mal configur
e

C
es erreurs
ont permis de :
✔
️
 Comprendre le fonctionnement r
el des ACL
 Apprendre le diagnostic r
seau

## Diapositive 14

6.Conclusion
En somme, la mise en place de ces mécanismes de sécurité dans cette entreprise simulée nous a permis de mieux comprendre le fonctionnement des VLAN à travers la segmantation du réseau interne  entraînant l’isolement  des département.L’ajout des ACL a renforcé cette isolation  en contrôlant précisément les communications entre les différents segments du réseau. Par ailleurs,la mise en place d’une DMZ a permis d’exposer un serveur un serveur à internet tout en assurant la protection du réseau local (LAN). Ainsi, les accès internes et externes sont contrôlés conformément aux bonnes pratiques de sécurité.
