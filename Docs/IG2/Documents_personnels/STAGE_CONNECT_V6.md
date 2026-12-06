---
title: "STAGE_CONNECT_V6"
source: "Documents_personnels/STAGE_CONNECT_V6.pdf"
format: "PDF"
extraction_status: "extracted"
---

# STAGE_CONNECT_V6

REPUBLIQUE DU BENIN


    MINISTERE DE L’ENSEIGNEMENT SUPERIEUR ET DE LA
                RECHERCHE SCIENTIFIQUE
            UNIVERSITE D’ABOMEY CALAVI (UAC)
Ecole Nationale d’Economie Appliquée et du Management (ENEAM)
             Filière : Informatique de gestion (IG2-B)


                              Thème


          Plateforme de gestion de recherche de stages


                           Réalisé par :
DEGLA Kurt M. S.                &          BAWA SACCA Hamid G. F.


                         Maitre de stage :
                          Mr TAIO Sylvain


                   Année académique : 2024-2025
                                 0
SOMMAIRE
RESUME .................................................................................................................... 6
ABSTRACT ................................................................................................................ 6
INTRODUCTION ........................................................................................................ 7
CHAPITRE I : DEROULEMENT DU STAGE ............................................................. 9
CHAPITRE II : PROJET DE PROGRAMMATION ................................................... 13
CHAPITRE III : RESULTATS OBTENUS ................................................................ 27
CONCLUSION ET PERSPECTIVES ....................................................................... 32
REFERENCES BIBLIOGRAPHIQUES .................................................................... 33
ANNEXES ................................................................................................................ 33
TABLE DES MATIERES .......................................................................................... 35


                                                             1
DEDICACES
À mon père, Abdoulaye BAWA SACCA, pour avoir toujours cru en moi, pour ses
sacrifices silencieux mais immenses, et pour être resté présent à chaque étape de
mon parcours.
À ma mère, Jocelyne PARAISO, pour son amour constant, son soutien sans faille et
ses paroles réconfortantes dans les moments les plus difficiles.
Merci à vous deux pour tout ce que vous m’avez donné : votre amour, vos
encouragements, vos conseils.
C’est grâce à votre présence, vos prières et votre foi en moi que je peux continuer
d'aller aussi loin. Que Dieu vous bénisse abondamment.
Hamid Gildas F. BAWA SACCA


A mon père Euloge DEGLA qui a nourri mes ambitions ; pour les multiples sacrifices
consentis pour ma formation et pour être rester à mes côtés.
A ma mère Josette M. AHOUANVOEDO qui m’a toujours soutenue.
Merci à vous pour pour tout votre soutien, vos conseils et l’amour que vous me porter.
Votre présence active, grâce à Dieu, me permet de réussir tout ce que j’entreprends.
Kurt Merry S. DEGLA


                                          2
REMERCIEMENTS


Nous tenons à exprimer notre gratitude à :
   -   Monsieur Elie HOUESSOU PDG de HE Systems pour nous avoir permis de
       faire ce stage dans sa structure et pour ses conseils avisés ;
   -   Monsieur Mr Sylvain TAIO notre maitre de stage pour son accompagnement et
       sa disponibilité constante tout au long de ce stage ;
   -   Toute l’équipe pédagogique de l’ENEAM et les enseignants de la filière
       Informatique de gestion, en particulier le chef du Département pour le suivi ;
   -   Tout le personnel de HE Systems pour son accueil, les conseils et le partage
       de compétences techniques afin de faciliter notre intégration au sein de
       l’équipe ;
   -   Tous ceux qui ont participé à la réalisation de ce travail.
Merci du fond du cœur et que DIEU vous bénisse.


                                          3
LISTE DES FIGURES

Figure 1 : Organigramme de HE Systems ................................................................ 10
Figure 2 : Diagramme de cas d’utilisation ................................................................. 15
Figure 3 : Diagramme de classes ............................................................................. 21
Figure 4 : Diagramme d’objet ................................................................................... 22
Figure 5 : Diagramme de séquence « Ajouter une offre » ........................................ 23
Figure 6 : Diagramme de séquence « Postuler à une offre » ................................... 24
Figure 7 : Page d’accueil .......................................................................................... 27
Figure 8 : Espace candidature d’un etudiant réalisé avec Figma ............................. 28
Figure 9 : Tableau de bord d’une entreprise ............................................................. 28
Figure 10 : Tableau de bord d’un administrateur ...................................................... 29
Figure 11 : Liste des offres disponibles pour un étudiant.......................................... 29
Figure 12 : Détails d’une offre................................................................................... 30


LISTE DES TABLEAUX
Tableau 1 : Identification des cas d’utilisations et acteurs……………………………..14


                                                          4
SIGLES ET ABREVIATIONS

CSS      :   Cascading Style Sheets
ENEAM    :   Ecole Nationale d’Economie Appliquée et de Management
HTML     :   HyperText Markup Languages
HTTPS    :   HyperText Transfer Protocol Secure
SQL      :   Structured Query Languages
UML      :   Unified Modeling Languages
API      :   Application Programming Interface
JSON     :   JavaScript Object Notation
PHP      :   HyperText Preprocessor


                                  5
RESUME
Face aux difficultés que rencontrent les étudiants pour trouver des stages adaptés à
leur formation et aux défis des entreprises pour identifier les profils correspondant à
leurs besoins, nous avons développé dans le cadre de notre stage académique une
plateforme web pour remédier à ce problème. Le projet a débuté par une analyse
comparative des plateformes existantes, notamment StageBenin. Suite à cette étude,
nous avons procédé à une phase de modélisation UML du projet puis la conception
de la base de données. La réalisation technique s'est axée autour du développement
d'une API avec Laravel (PHP) pour le backend et d'une interface moderne avec Vue.js
pour le frontend. Ce projet représente une solution moderne pour digitaliser les
processus de recherche de stage, réduire les délais de recherche pour les étudiants
et optimiser le recrutement pour les entreprises, tout en facilitant les connexions entre
le monde académique et professionnel.


ABSTRACT
Facing the difficulties students encounter in finding internships suited to their studies
and the challenges companies face in identifying profiles that match their needs, we
developed a web platform during our academic internship to facilitate these
connections. The project began with a comparative analysis of existing platforms,
particularly StageBenin. Following this study, we proceeded with a UML modeling
phase of the project and then designed the database. The technical implementation
focused on developing an API with Laravel (PHP) for the backend and a modern
interface with Vue.js for the frontend. This project represents a modern solution to
digitize internship research processes, reduce search time for students and optimize
recruitment for companies, while facilitating connections between the academic and
professional worlds.


                                           6
INTRODUCTION
        La formation pratique constitue un pilier fondamental dans le parcours
académique des étudiants, permettant l'acquisition de compétences professionnelles
et l'application concrète des connaissances théoriques acquises en cours. Les stages
représentent ainsi un pont essentiel entre le monde académique et le monde
professionnel, offrant aux étudiants l'opportunité de développer leur expertise dans un
environnement réel et concurrentiel.
Cependant, la recherche de stages s'avère complexe et souvent fastidieuse pour les
différents acteurs : les entreprises d'accueil peinent à identifier les bons profils, et les
étudiants rencontrent des difficultés à trouver des lieux de stages. Ces défis incluent
la gestion du grand nombre de demandeurs de stage et l'établissement d'une
communication fluide entre ces derniers et les entreprises, nécessitant une
optimisation des processus dédiés à cette étape cruciale. Face à ces défis, la mise en
place d'un système de gestion performant devient indispensable pour simplifier et
optimiser le processus de recherche et d'attribution des stages, garantissant ainsi une
meilleure adéquation entre les besoins des entreprises et les aspirations des étudiants.

Ainsi dans le cadre de notre formation, nous avons effectué un stage d'une durée de
six (06) semaines au sein de l'entreprise HE Systems, située à Djidjè qui nous a permis
de réaliser ce projet dénommé ‘Stageconnect’’. Ce stage, réalisé du 26 mai au 04 juillet
2025, s'inscrit dans notre cursus académique et constitue une étape cruciale de notre
parcours d’apprenants.
HE Systems est une entreprise spécialisée dans le développement de solutions
informatiques innovantes. L'entreprise se distingue par son expertise dans la
conception et la mise en œuvre de systèmes de gestion adaptés aux besoins
spécifiques de ses clients. Grâce à son équipe de professionnels expérimentés et à
sa maîtrise des technologies modernes, HE Systems accompagne les organisations
dans leur transformation digitale et l'optimisation de leurs processus métier.

Le projet Stageconnect consiste à concevoir et à mettre en œuvre un système pour
simplifier et optimiser les opérations quotidiennes liées à la recherche des stages. Ce
système offrira une plateforme interactive visant à faciliter l'accès aux opportunités
pour les étudiants.
Les objectifs principaux de ce projet sont la centralisation, l'automatisation de la
gestion des informations relatives aux stages, et la facilitation significative de la
recherche de stages et de la communication entre les différents acteurs (étudiants,
entreprises).
Ce mini-mémoire explore en détail le processus de conception, de développement et
d'implémentation de cette application web de gestion de stage en mettant l'accent sur
les technologies web modernes, les principes de conception centrés utilisateur et la
sécurité des données.
Le présent rapport, structuré en trois parties principales, a pour objectif de présenter
le travail effectué durant notre stage chez HE Systems. Après avoir présenté le
déroulement du stage au sein de HE Systems, incluant une description détaillée de
l'entreprise, de son environnement technologique et des missions qui nous ont été
confiées, nous avons abordé la description et l'analyse conceptuelle qui ont permis

                                             7
l'aboutissement du projet. Nous y présentons l'étude des besoins, l'analyse
fonctionnelle, ainsi que la modélisation du système à travers les divers diagrammes
UML (cas d'utilisation, classes, séquences, etc.). Enfin nous avons présenté les étapes
de l'implémentation proprement dite du système, les choix technologiques effectués,
les difficultés rencontrées et les solutions apportées, ainsi que les résultats obtenus et
les perspectives d'amélioration.


                                            8
CHAPITRE I : DEROULEMENT DU STAGE
       Durant six (06) semaines, notre stage chez HE Systems nous a permis de
développer nos compétences personnelles et professionnelles, tout en surmontant
diverses difficultés. Ce chapitre présente en premier lieu HE Systems et son mode de
fonctionnement, puis décrit les tâches qui nous ont été assignées. Il se termine par
une analyse des avantages tirés de cette expérience et des challenges relevés.

I.1- Présentation de la structure
  I.1.1-Historique

HE Systems est une société béninoise spécialisée dans les services et solutions
informatiques dirigée par Mr. Elie HOUESSOU. Fondée en 2007 en tant
qu’établissement, elle s’est progressivement imposée dans le paysage numérique
local grâce à des prestations sur mesure orientées développement web, intégration de
systèmes et accompagnement digital. Elle est devenue une SARL U, depuis l’année
2013. Depuis sa création, HE Systems s’appuie sur une équipe composée de
développeurs, ingénieurs réseaux, experts sécurité et chefs de projet, pour répondre
aux besoins croissants de modernisation numérique des organisations béninoises et
sous-régionale

  I.1.2-Raison d’être
HE Systems est une société béninoise d’ingénierie informatique spécialisée dans la
conception, le développement et l’intégration de solutions numériques destinées aux
entreprises et institutions. Elle repose sur une équipe de professionnels expérimentés
intervenant dans plusieurs secteurs de l’ingénierie logicielle et du numérique.
HE Systems intervient notamment dans les domaines suivants :

   •   Ingénierie & Sécurité Electronique, Informatique, Télécoms

   •   Protection incendie-intrusion

   •   Vidéo surveillance & Contrôle d’accès

   •   Développement web, applications, logiciels

   •   E-money

   •   Etudes, Audit, Contrôle et Formation

   •   Evènementiel & services connexes – BTP etc..


À travers ces services, HE Systems s’engage à fournir des outils fiables, adaptés au
contexte local et pensés pour l’avenir, tout en participant activement à la montée en
compétence des jeunes professionnels béninois.


                                          9
    I.1.3-Objectifs
Faire du client le centre de ses priorités constitue l’objectif fondamental de HE
Systems. L’entreprise se donne pour mission d’accompagner chaque organisation
dans la prise de décisions efficientes, en instaurant un système d'information fiable et
performant, où le pilotage des performances devient central. HE Systems place
l’humain au cœur de ses interventions, privilégiant la relation de confiance à une
simple logique contractuelle

I.2-Organisation technique et managériale
    I.2.1-Structure organisationnelle
Pour l’atteinte de cet objectif, HE Systems est structuré en trois (06) grands
départements :
o   La Direction
o   Le Secrétariat Général
o   La Direction Commerciale
o   La Direction des Etudes
o   La Direction Technique
o   La Direction Administrative

La figure 1 ci-dessous présente l’organigramme de HE Systems


                      Figure 1 : Organigramme de HE Systems


                                           10
I.3-Travaux effectues
Durant notre stage à HE Systems, nous avons concentré nos efforts sur le
développement de notre projet de programmation. Au début du stage, une réunion
générale a été organisée dans le but de nous présenter le personnel et de nous faire
connaître le fonctionnement de l'entreprise. À la suite de cela, il nous a été demandé
de définir les technologies que nous souhaiterions utiliser pour la réalisation de notre
système de gestion de stage. Ce choix nous a amenés à nous perfectionner dans les
technologies web modernes, notamment Laravel pour le backend et Vue.js pour le
frontend.
Dans le cadre de notre projet, nous avons d'abord été initiés à l'usage de Figma pour
la conception de maquettes et de prototypes. Cette étape nous a permis de structurer
l'interface utilisateur et de valider les fonctionnalités avant le développement
proprement dit. La réalisation de ces maquettes s'est faite en collaboration avec notre
encadrant technique, nous permettant d'acquérir une approche méthodologique de la
conception d'interfaces.
Pendant ce stage, nous avons également été sensibilisés aux bonnes pratiques de
développement, à l'importance de la phase de conception, et à la rigueur des tests
pour assurer la qualité d'un projet informatique. En allant au-delà du simple
développement, nous avons eu l'opportunité de pousser notre projet jusqu'à la phase
de déploiement permettant ainsi de maîtriser l'ensemble du cycle de vie d'une
application web, de sa conception à sa mise à disposition en ligne.

I.4-Apport du stage sur le plan professionnel
Sur le plan professionnel, ce stage chez HE Systems a été particulièrement formateur
et enrichissant. Il nous a permis de découvrir plusieurs réalités du monde de
l’entreprise, notamment l’importance de l’assiduité, de la ponctualité, du respect des
délais et du savoir-être en milieu professionnel. Nous avons également compris de
manière concrète les différentes étapes de gestion d’un projet informatique, depuis la
modélisation initiale jusqu’au déploiement final, en apprenant à travailler de façon
structurée, à documenter nos choix techniques, à collaborer efficacement avec nos
encadrants et à adapter notre rythme de travail aux exigences du projet. Cette
immersion a par ailleurs fortement renforcé nos compétences techniques en
développement web, notamment dans l’utilisation du framework Laravel pour le
backend, de Vue.js pour le frontend, ainsi que dans l’intégration de Firebase pour
l’authentification. Elle nous a également permis de consolider notre maîtrise des API,
de GitHub pour le versionnement, et de la structuration complète d’un projet web
professionnel.

I.5-Difficultés rencontrées
      Au cours de ce stage, nous avons été confrontés à plusieurs difficultés qui ont
nécessité des efforts d’adaptation. L’un des premiers défis a été l’assimilation rapide
de nouveaux outils et frameworks tels que Vue.js, Laravel Sanctum ou encore


                                          11
Firebase, qui nous étaient partiellement inconnus au départ. Nous avons également
rencontré des blocages techniques liés à la configuration de l’authentification avec
Firebase et à son intégration sécurisée avec Laravel, ce qui a nécessité de
nombreuses recherches et ajustements.
        À cela se sont ajoutées des erreurs lors de la communication entre le frontend
et le backend, notamment autour de la gestion des tokens, de l’autorisation Bearer et
des réponses JSON.
       Enfin, la gestion du temps a parfois été difficile, notamment lors des phases de
test, de débogage et de déploiement, où nous avons dû faire face à des retards
imprévus et à la pression des délais de livraison.
       Le stage réalisé chez HE Systems a été une expérience très enrichissante,
aussi bien sur le plan professionnel que personnel. Il nous a permis de mettre en
pratique nos connaissances, d’en acquérir de nouvelles et de mieux comprendre le
fonctionnement d’un environnement de travail réel. Même si certaines difficultés ont
été rencontrées au cours du projet, elles nous ont poussés à nous organiser, à
chercher des solutions et à progresser. Ce stage a été une étape formatrice et utile
dans la suite de notre parcours.


                                          12
CHAPITRE II : PROJET DE PROGRAMMATION

II.1-Présentation du projet de programmation
       La recherche de stages académiques constitue un problème majeur pour les
étudiants, particulièrement dans le contexte béninois où l'accès aux opportunités de
stage reste limité et peu structuré. Les méthodes traditionnelles de recherche de
stages (contacts personnels, démarchage direct, annonces dispersées) ne sont
efficaces, ce qui pénalisent les étudiants. StageConnect est une plateforme Web
conçue pour rendre plus efficace ce processus.

II.2-Présentation de la solution
      Pour répondre à la problématique de facilitation de l'accès aux stages pour les
étudiants et d'optimisation du processus de recrutement pour les entreprises, nous
proposons le développement d'une plateforme web complète utilisant les technologies
Laravel et Vue.js. Cette solution technique moderne vise à créer un écosystème
numérique qui révolutionne la mise en relation entre les étudiants en recherche de
stages et les entreprises offrant des opportunités professionnelles

II.3-Analyse et modélisation
  II.3.1-Choix technique
        L'un des choix technologiques fondamentaux pour ce projet est l'intégration de
Visual Paradigm, un outil robuste spécifiquement conçu pour la modélisation UML . Il
nous permet de bâtir une architecture logicielle cohérente grâce à une gamme étendue
de diagrammes UML (cas d'utilisation, séquence, classe, activité), qui sont cruciaux
pour la planification et la visualisation des interactions et des composants de notre
application. Visual Paradigm offre également des capacités de génération de code
(forward engineering) vers des langages comme Java ou C++, directement depuis nos
modèles, et de rétro-ingénierie (reverse engineering) pour transformer le code existant
en diagrammes, garantissant ainsi une synchronisation constante entre la conception
et l'implémentation.
  II.3.2-Etude de l’existant
La plateforme StagesBENIN propose des offres de stage, un accompagnement à
l’insertion professionnelle, ainsi que des services comme le coaching, les formations,
ou encore l’accès à une CVthèque. Elle s’adresse à un public assez large, incluant les
étudiants, les jeunes diplômés et parfois même des personnes en reconversion. Le
fonctionnement repose surtout sur la publication d’offres, la candidature en ligne et
des services additionnels souvent payants.
De son côté, StageConnect se concentre uniquement sur les étudiants en formation
ou en fin de cycle universitaire. La plateforme vise à simplifier le lien direct entre les
étudiants et les entreprises, sans système d’intermédiaire ni accompagnement
externe. Elle propose des profils complets, un tableau de bord clair pour suivre les
candidatures, et une messagerie interne pour échanger directement. Les
                                           13
établissements ne sont pas impliqués comme acteurs actifs, mais juste enregistrés
comme informations liées au profil étudiant. StageConnect veut ainsi offrir un outil
simple, ciblé et 100 % orienté vers le stage universitaire.

  II.3.3-Insuffisances
La plupart des plateformes existantes de gestion de stages ou de postes présentent
plusieurs limites, malgré leurs outils. D’abord, beaucoup sont trop généralistes : elles
s’adressent à tout type de public (jeunes diplômés, professionnels, reconversions), ce
qui réduit l’attention portée aux étudiants en formation universitaire. Ensuite, elles sont
souvent complexes à utiliser, avec des interfaces surchargées, des processus de
candidature longs, ou des fonctionnalités inutiles pour un étudiant qui cherche
simplement un stage clair et rapide.
Certaines plateformes, comme StagesBENIN, ajoutent des services payants, des
programmes de coaching ou d'accompagnement, qui ne sont pas toujours accessibles
à tous et peuvent ralentir l’accès direct à une opportunité. De plus, peu d’entre elles
proposent une interaction simple et fluide entre l’étudiant et l’entreprise : pas de suivi
de candidature clair, peu de communication directe, et très peu d’adaptabilité aux
besoins réels des universités.
Notre plateforme se positionne donc comme une alternative simple, ciblée et efficace,
qui recentre le processus sur l’essentiel : permettre à un étudiant en formation ou en
fin de cycle de trouver et suivre un stage facilement, avec une messagerie directe, un
tableau de bord clair, et sans s’éparpiller dans des services complexes ou coûteux.
  II.3.4-Représentation de la modélisation
     II.3.4.1-Diagramme de cas d’utilisation

 ACTEURS                                 CAS D’UTILISATION
 Utilisateur                                 •   S’authentifier
                                             •   Modifier ses informations
                                             •   Envoyer des messages
                                             •   Recevoir des notifications
                                             •   Consulter la liste des offres

 Etudiant                                    •   Rechercher des offres
                                             •   Suivre ses candidatures
                                             •   Confirmer choix
                                             •   Postuler à une offre

 Entreprises                                 •   Ajouter une offre
                                             •   Gérer les candidatures
                                             •   Accepter une candidature
                                             •   Refuser une candidature


                                            14
Service d’authentification Google        •   S’authentifier
(secondaire)
Admin                                    •   Administrer les comptes utilisateurs
                                         •   Ajouter des filières
                                         •   Ajouter des établissements


           Tableau 1 : Identification des cas d’utilisations et acteurs


                  Figure 2 : Diagramme de cas d’utilisation


                                        15
     II.3.4.1.1-Description Textuelle du Cas d'Utilisation : Ajouter une offre
         II.3.4.1.1.1-Identification
•   Objectif : Permettre à une entreprise de publier une offre de stage sur la
    plateforme StageConnect afin qu'elle soit visible et consultable par les
    étudiants.
•   Acteur principal : Utilisateur Entreprise
•   Date : 05/07/2025
•   Responsables : BAWA SACCA Hamid et DEGLA Kurt
•   Version : 1.0
        II.3.4.1.1.2-Séquencement
•   Le cas d'utilisation commence lorsque l'utilisateur Entreprise, après connexion,
    désire ajouter une nouvelle offre de stage.
        II.3.4.1.1.3-Précondition
•   L'utilisateur Entreprise doit être authentifié sur la plateforme StageConnect
    (connexion via Google réussie).
•   L'utilisateur Entreprise doit être redirigé vers son tableau de bord.
        II.3.4.1.1.4-Scénario
•   Enchaînement nominal
       1. L'utilisateur Entreprise, depuis son tableau de bord, se dirige vers
          l'espace dédié à la gestion de ses offres, intitulé "Nos offres de stage".
       2. Il clique sur le bouton ou l'option désignée pour créer une nouvelle offre
          "Ajouter une offre".
       3. Le système présente un formulaire de saisie des détails de l'offre de
          stage.
       4. L'utilisateur Entreprise renseigne tous les champs requis du formulaire :
              ▪     Titre de l'offre
              ▪     Description détaillée du poste et des missions
              ▪     Date d'expiration de l'offre
              ▪     Date de début du stage
              ▪     Domaine(s) d'activité concerné(s)
              ▪     Adresse du lieu de stage
       5. Une fois toutes les informations saisies, l'utilisateur soumet le
          formulaire.

                                          16
       6. Le système affiche un message de confirmation à l'utilisateur, indiquant
          que l'offre a été ajoutée avec succès.
•   Enchaînement alternatif
       1. En (4) Si l'utilisateur tente de soumettre le formulaire sans avoir rempli
          tous les champs obligatoires ou si des données sont dans un format
          incorrect , le système affiche un message d'erreur et met en évidence
          les champs à corriger, demandant à l'utilisateur de compléter ou de
          corriger les informations nécessaires avant une nouvelle soumission.
        II.3.4.1.1.5-Post-condition
•   L'offre de stage est enregistrée dans le système avec un statut "Disponible" et
    un identifiant unique.
•   L'offre est désormais visible dans la section "Nos offres de stage" de
    l'entreprise.
•   L'offre est rendue disponible et consultable par les étudiants sur la plateforme.
     II.3.4.1.2-Description Textuelle du Cas d'Utilisation : Postuler à une offre
         II.3.4.1.2.1-Identification
•   Objectif : Permettre à un étudiant de soumettre sa candidature pour une offre
    de stage spécifique publiée sur la plateforme StageConnect, en incluant une
    lettre de motivation personnalisée.
•   Acteur : Utilisateur Étudiant
•   Date : 05/07/2025
•   Responsables : BAWA SACCA Hamid et DEGLA Kurt
•   Version : 1.0
        II.3.4.1.2.2-Séquencement
•   Le cas d'utilisation commence lorsque l'utilisateur Étudiant, après connexion,
    désire postuler à une offre de stage qu'il a trouvée sur la plateforme.
        II.3.4.1.2.3-Précondition
•   L'utilisateur Étudiant doit être authentifié sur la plateforme StageConnect
    (connexion via Google réussie).
•   L'utilisateur Étudiant doit être redirigé vers son tableau de bord.
•   L'utilisateur Étudiant a identifié une offre de stage à laquelle il souhaite postuler.
        II.3.4.1.2.4-Scénario
•   Enchaînement nominal


                                          17
       1. L'utilisateur Étudiant, depuis son tableau de bord, accède à l'espace de
          recherche d'offres de stage, intitulé "Recherche de stage".
       2. Le système affiche la liste des offres disponibles.
       3. L'utilisateur Étudiant navigue parmi les offres et clique sur le bouton
          "Détails" de celle qui l'intéresse pour consulter ses détails.
       4. Le système affiche une page détaillée de l'offre.
       5. Sur cette page, l'utilisateur observe un bouton "Postuler".
       6. L'utilisateur Étudiant clique sur le bouton "Postuler".
       7. Le système présente un champ de texte (ou paragraphe) intitulé "Lettre
          de motivation". Le bouton "Envoyer la candidature" est initialement
          désactivé.
       8. L'utilisateur Étudiant rédige sa lettre de motivation dans le champ de
          texte, s'assurant qu'elle contient un minimum de 50 caractères.
       9. Dès que le contenu de la lettre de motivation atteint le minimum requis
          de 50 caractères, le bouton "Envoyer la candidature" s'active.
       10. L'utilisateur Étudiant clique sur le bouton "Envoyer la candidature".
       11. Le système affiche un message de confirmation à l'utilisateur
       12. Le système envoie une notification à l'entreprise émettrice de l'offre pour
           l'informer d'une nouvelle candidature.
•   Enchaînement alternatif
       1. En (6) Si l'étudiant a déjà postulé à cette offre : Le bouton "Postuler" sur
          la page de détails de l'offre est désactivé et son texte est affiché comme
          "Déjà Postulé". L'étudiant ne peut pas soumettre une nouvelle
          candidature.
       2. En (9) Si l'utilisateur tente de soumettre la lettre de motivation avant
          d'atteindre le minimum de 50 caractères : Le bouton "Envoyer
          candidature" reste désactivé, et le système affiche un message
          d'information à côté du champ de texte indiquant le minimum requis.
       3. En (11) Si une erreur survient lors de l'enregistrement de la candidature
          (erreur serveur) : Le système affiche un message d'erreur à l'utilisateur
          et ne modifie pas le statut du bouton.
       II.3.4.1.2.5-Post-condition
•   Une nouvelle candidature est créée dans le système, associée à l'étudiant et à
    l'offre de stage.
•   La candidature est enregistrée avec le statut "En attente".
•   La lettre de motivation rédigée par l'étudiant est stockée avec la candidature.

                                        18
   •    L'entreprise est notifiée de la nouvelle candidature et peut la consulter.
   •    L'étudiant peut voir le statut "Déjà Postulé" pour cette offre et peut suivre sa
        candidature via son tableau de bord personnel.
       II.3.4.2-Diagramme de classes
            II.3.4.2.1-Identification des classes
   -    Utilisateur
   -    Etablissement
   -    Entreprise
   -    Etudiant
   -    Offres
   -    Candidature
   -    Stage
   -    Secteur_activité
   -    Villes
   -    Année_etude
   -    Filière
   -    Notification
   -    Message
   -    Admin
            II.3.4.2.2-Clarification notionnelle
       Un diagramme de classes est un diagramme UML (Unified Modeling Language)
qui représente la structure statique d'un système logiciel en modélisant les classes
avec leurs attributs, méthodes et les relations qui les lient. Chaque classe est
visualisée sous forme d'un rectangle divisé en trois sections (nom, attributs, méthodes)
avec des symboles indiquant la visibilité des éléments. Les relations entre classes
(association, héritage, composition, agrégation, etc.) sont représentées par différents
types de flèches et de lignes. Ce diagramme constitue un outil fondamental en
conception orientée objet pour visualiser l'architecture du système, documenter la
conception, faciliter la communication entre développeurs et servir de base pour la
génération de code.
            II.3.4.2.3-Règle de gestions
 Utilisateur
   •    Un Utilisateur peut avoir plusieurs rôles ou profils (ex. : Étudiant, Entreprise).
   •    Un Utilisateur peut recevoir plusieurs notifications.

                                             19
Étudiant
•   Un Étudiant appartient à une Filière
•   Un Étudiant est inscrit dans une seule Année d’étude.
•   Un Étudiant est lié à un Établissement.
•   Un Étudiant peut soumettre plusieurs candidatures mais pour une offre
    soumettre une et une seule candidature.
•   Un Étudiant peut confirmer une seule offre.
•   Un Étudiant peut être lié à plusieurs Stages au fil du temps.

Entreprise
•   Une Entreprise peut poster plusieurs offres.
•   Une Entreprise appartient à un seul Secteur d’activité.
•   Une Entreprise est située dans une seule Ville.
•   Une Entreprise peut recevoir plusieurs candidatures via ses offres.
•   Une Entreprise peut être associée à plusieurs Stages.

Offres
•   Une Offre est liée à une seule entreprise.
•   Une Offre peut recevoir plusieurs candidatures.
•   Une Offre peut aboutir à un Stage si la candidature est acceptée et confirmée.

Candidature
•   Une Candidature est toujours liée à un Étudiant et à une Offre.
•   Une Candidature a un statut évolutif (en attente, acceptée, refusée…).

Stage
•   Un Stage est lié à un Étudiant, une Offre, et une Entreprise.
•   Un Stage est unique et démarre quand un étudiant confirme une offre acceptée.

Un Etudiant et une Entreprise peuvent s’envoyer des messages


                                       20
Figure 3 : Diagramme de classes


                   21
II.3.4.3-Diagramme d’objet


                   Figure 4 : Diagramme d’objet


                                     22
II.3.4.4-Diagrammes de séquence


      Figure 5 : Diagramme de séquence « Ajouter une offre »


                                  23
Figure 6 : Diagramme de séquence « Postuler à une offre »


                          24
II.4-Outils utilisés
La conception de cette plateforme de gestion de stage repose sur une architecture
moderne, caractérisée par une nette séparation entre le frontend et le backend.
  II.4.1-Matériels utilisés
Pour réaliser ce projet nous avons eu à utiliser deux ordinateurs portables dont un
Dell Latitude 7480 avec les caractéristiques suivantes :
    o   Processeur : Intel® Core(TM) i7-6600U CPU @ 2.60GHz 2.80 GHz
    o   Mémoire : 8 Go de RAM
    o   Disque dur : 237 Go (Module SSD)
    o   Système d’exploitation : Windows 11 (64 bits)

Le second quant à lui est un HP ayant les caractéristiques suivantes :

    o   Processeur : Intel® Core(TM) i7-1255U CPU
    o   Mémoire : 16 Go de RAM
    o   Disque dur : 512 Go (Module SSD)
    o   Système d’exploitation : Windows 11 (64 bits)

  II.4.2-Frontend
   •    HTML (HyperText Markup Language):
           o   Ce langage de balisage est utilisé pour structurer le contenu fondamental
               de toutes les pages web. Il définit l'organisation des titres, paragraphes,
               formulaires et autres éléments constitutifs de l'interface.
   •    CSS (Cascading Style Sheets):
           o   Le CSS est employé pour la mise en forme visuelle de l'application. Il
               permet de contrôler les aspects esthétiques tels que les couleurs, les
               polices de caractères, les agencements et la présentation générale,
               assurant une expérience utilisateur cohérente et attrayante.
   •    Vue.js:
           o   Ce framework JavaScript est déployé pour créer une interface utilisateur
               dynamique et réactive, typique des Single-Page Applications (SPA).
               Vue.js facilite le développement de composants interactifs et la gestion
               efficace de l'état de l'application côté client, améliorant ainsi l'interactivité
               et la fluidité de l'expérience utilisateur.
  II.4.3-Backend (API et Logique Métier)
   •    Laravel:
           o   Ce framework PHP est le pilier du backend de l'application, servant de
               base pour l'API RESTful. Il est responsable de la gestion de la logique
               métier, de l'interaction avec la base de données pour la persistance des
               données (stockage et récupération d'informations), et de la gestion de


                                              25
           l'authentification des utilisateurs, incluant l'intégration via des services
           externes comme Google et Firebase.
II.4.4-Environnement de Développement Local
•   WampServer (pour Windows) / XAMPP (multi-plateforme):
       o   Ces environnements logiciels intégrés fournissent les composants
           nécessaires pour un développement local complet, incluant un serveur
           web (Apache), un système de gestion de base de données (MySQL) et
           l'environnement d'exécution PHP. Ils sont essentiels pour le test et le
           fonctionnement de l'application Laravel durant la phase de
           développement.
II.4.5-Outils de Test
•   Postman:
       o   Cet outil est utilisé pour la validation et le test des différentes routes et
           fonctionnalités de l'API backend. Il permet d'envoyer des requêtes HTTP
           personnalisées et d'analyser les réponses, garantissant ainsi le bon
           fonctionnement et la conformité des services API.
II.4.6-Déploiement (Mise en Production)
•   Hostinger:
       o   Ce fournisseur d'hébergement web est la plateforme choisie pour le
           déploiement du backend Laravel (l'API), assurant son accessibilité
           publique sur internet.
•   FileZilla:
       o   Logiciel client FTP/SFTP, FileZilla est employé pour le transfert sécurisé
           des fichiers de l'application backend depuis l'environnement de
           développement local vers le serveur d'Hostinger.
•   Netlify:
       o   Cette plateforme d'hébergement est dédiée au déploiement du frontend
           Vue.js. Elle optimise la mise en ligne des Single-Page Applications et
           offre des fonctionnalités de déploiement continu, facilitant les mises à
           jour et la gestion des versions


                                         26
CHAPITRE III : RESULTATS OBTENUS
Ce chapitre présente les résultats techniques obtenus lors du développement de notre
application. Il met en avant les outils utilisés, l’architecture mise en place, les mesures
de sécurité appliquées, ainsi que certaines interfaces illustrant le fonctionnement
global de la plateforme, disponible à l’adresse suivante : https://stagec.netlify.app

III.1-Présentation de quelques interfaces de l’application
  III.1.1-Page d’accueil
La Figure 7 ci-dessous représente la page d’accueil des visiteurs de notre plateforme.
Elle est composée de quatres (04) sections et d’un bouton d’authentification via
Google Firebase pour inciter les visiteurs à se connecter ou à parcourir la page.


                               Figure 7 : Page d’accueil


                                            27
  III.1.2-Tableaux de bord
-La figure 8 présente l’espace candidature d’un étudiant réalisé avec Figma


        Figure 8 : Espace candidature d’un étudiant réalisé avec Figma


-La figure 9 présente le tableau de bord d’une entreprise


                   Figure 9 : Tableau de bord d’une entreprise


                                          28
-La figure 10 présente le tableau de bord d’un administrateur


                 Figure 10 : Tableau de bord d’un administrateur


  III.1.3- Interface liés aux offres de stages
-La figure 11 présente la liste des offres du point de vue d’un étudiant


            Figure 11 : Liste des offres disponibles pour un étudiant


                                           29
-La figure 12 présente les détails d’une offre


                            Figure 12 : Détails d’une offre


III.2-Système de gestion de bases de données
      Pour notre projet, nous avons utilisé MySQL comme système de gestion de
base de données relationnelle (SGBDR), intégré via XAMPP. MySQL est un moteur
robuste, développé par Oracle, qui repose sur le langage SQL (Structured Query
Language) pour manipuler les données.
Une base de données est une collection structurée d’informations. Dans notre
application, elle permet de gérer efficacement les utilisateurs, les rôles, les offres, les
candidatures, et bien d’autres entités métiers. Le modèle relationnel repose sur
l’organisation des données en tables composées de lignes et de colonnes, avec des
relations logiques précises entre ces entités.
L’utilisation de XAMPP facilite le développement en local, en fournissant un
environnement complet incluant Apache, PHP et MySQL, ce qui permet de simuler le
comportement du serveur en production dès la phase de développement.
Enfin, Laravel interagit directement avec MySQL grâce à Eloquent, son ORM intégré,
qui permet de manipuler les données de manière simple, sécurisée et orientée objet.


                                            30
III.3-Protocole de sécurité
       La sécurité a été au cœur de notre démarche de développement. Pour garantir
la protection des utilisateurs et des données, plusieurs mesures ont été mises en
œuvre à différents niveaux de l’application.
Authentification Firebase (Google)
Nous avons délégué l’authentification des utilisateurs à Firebase Authentification.
L'utilisateur se connecte via son compte Google. À chaque connexion réussie,
Firebase génère un ID Token signé, que nous transmettons au backend Laravel pour
vérification.
Le token est vérifié côté Laravel via le SDK Firebase Admin, garantissant que seule
une personne authentifiée peut accéder aux services sécurisés de l’API.
Gestion des rôles et autorisations (Laravel)
Une fois l’utilisateur identifié, Laravel gère les autorisations grâce à un système basé
sur les rôles (étudiant, entreprise). Chaque route protégée de l’API vérifie le rôle de
l’utilisateur, empêchant toute action non autorisée.

III.4-Protection des données et communication sécurisée
• Toutes les requêtes vers l’API sont envoyées via HTTPS, assurant la confidentialité
des échanges entre le frontend (Vue.js) et le backend (Laravel).
• Les injections SQL sont évitées grâce à l’ORM Eloquent, qui protège
automatiquement les requêtes contre ces attaques.
• Les tokens Firebase sont stockés côté client de manière sécurisée, et ne sont jamais
exposés dans des requêtes non sécurisées.

III.5-Sécurité via Firebase et bonnes pratiques
       Firebase applique également ses propres mesures :
• Authentification via OAuth 2.0 et HTTPS ;
• Expiration automatique des tokens et mécanismes de rafraîchissement ;
• Contrôle des accès aux services Firebase selon les règles définies dans la console.
Grâce à la combinaison de Firebase, Laravel et Vue.js, notre application bénéficie
d’une architecture sécurisée et moderne, adaptée aux standards du développement
web actuel.
Ce chapitre a permis de présenter les principaux résultats techniques de notre projet,
incluant les choix d’architecture, les outils utilisés, ainsi que certaines interfaces de la
plateforme. Dans l’ensemble, les objectifs de développement ont été atteints, tant en
matière de fonctionnalités que de performance et de sécurité.


                                            31
CONCLUSION ET PERSPECTIVES
       Le développement de la plateforme StageConnect a été une aventure
professionnelle et humaine particulièrement riche, marquée par de nombreux
apprentissages techniques et une forte volonté de répondre à un besoin réel : simplifier
et structurer la gestion des stages académiques. De la phase de conception à la mise
en ligne, chaque étape du projet nous a permis de renforcer notre savoir-faire en
matière de développement web, tout en plaçant l’expérience utilisateur et la sécurité
au cœur de nos priorités.
Basée sur une architecture robuste combinant Laravel API et Vue.js, StageConnect
propose une interface moderne, intuitive et fluide. L’authentification et la gestion des
accès sont assurées via Laravel Sanctum, garantissant que seules les personnes
autorisées — étudiants, entreprises, établissements ou tuteurs — peuvent accéder
aux fonctionnalités qui leur sont destinées. Les routes sensibles sont protégées, les
données sécurisées et les échanges chiffrés via HTTPS, assurant un haut niveau de
confidentialité.
En parallèle, nous avons pris en compte les perspectives d’évolution de la plateforme.
Parmi elles, l’intégration d’un moyen de paiement au moment de l’inscription des
étudiants fait partie des pistes sérieusement envisagées, notamment pour financer
certaines fonctionnalités avancées ou services premium. Ce module, s’il est
implémenté, reposera sur une API de paiement sécurisée compatible avec les
exigences locales.
StageConnect n’est pas une fin en soi, mais une base solide sur laquelle nous
comptons construire encore davantage. Nous envisageons d’intégrer de nouvelles
fonctionnalités : un fil d’actualités interactif, des systèmes de notification intelligents,
des outils statistiques pour les établissements, et des canaux de communication plus
dynamiques entre les différentes parties prenantes.
En définitive, StageConnect est une solution concrète au service des étudiants et des
structures d’accueil, qui s’inscrit dans une dynamique d’innovation, d’impact social et
de modernisation des processus éducatifs. Nous restons pleinement engagés à faire
évoluer cette plateforme pour qu’elle continue de répondre, de manière pertinente et
durable, aux besoins du monde académique et professionnel.


                                            32
REFERENCES BIBLIOGRAPHIQUES

[1] Laravel Socialite - Laravel 12.x - The PHP Framework For Web Artisans. Consulter
en juin 2025 sur https://laravel.com/docs/12.x/socialite

[2] Firebase Admin SDK for PHP — Firebase Admin SDK for PHP Documentation.
Consulter en juin 2025 sur : firebase-php.readthedocs.io

[3] Using Sanctum to authenticate a React SPA. Consulter en juin 2025 sur :
https://laravel-news.com/using-sanctum-to-authenticate-a-react-spa

[4] Vue.js Documentation. Consulter en juin 2025 2024 sur : https://vuejs.org

[5] Full Laravel VueJS Tutorial: CRUD with Authentication. Consulter en juin 2025 sur :
https://youtu.be/4Re7hZdsoOI?si=-VL94aYC9da3XBkI

[6] Code de statut HTTP. Consulté en Juin 2025 :
https://developer.mozilla.org/fr/docs/Web/HTTP/Reference/Status

ANNEXES

    1. Extrait du code pour l’ajout d’une offre


                                          33
2. Code de source de la soumission d’une candidature


                                34
TABLE DES MATIERES
SOMMAIRE ................................................................................................................ 1
DEDICACES............................................................................................................... 2
REMERCIEMENTS .................................................................................................... 3
LISTE DES FIGURES ................................................................................................ 4
LISTE DES TABLEAUX.............................................................................................. 4
SIGLES ET ABREVIATIONS ...................................................................................... 5
RESUME .................................................................................................................... 6
ABSTRACT ................................................................................................................ 6
INTRODUCTION ........................................................................................................ 7
CHAPITRE I : DEROULEMENT DU STAGE .............................................................. 9
   I.1- Présentation de la structure .............................................................................. 9
      I.1.1-Historique ..................................................................................................... 9
      I.1.2-Raison d’être ................................................................................................ 9
      I.1.3-Objectifs ..................................................................................................... 10
   I.2-Organisation technique et managériale ............................................................ 10
      I.2.1-Structure organisationnelle ........................................................................ 10
                  Figure 1 : Organigramme de HE Systems ............................................ 10
   I.3-Travaux effectues............................................................................................. 11
   I.4-Apport du stage sur le plan professionnel ........................................................ 11
   I.5-Difficultés rencontrées ...................................................................................... 11
CHAPITRE II : PROJET DE PROGRAMMATION .................................................... 13
   II.1-Présentation du projet de programmation ....................................................... 13
   II.2-Présentation de la solution .............................................................................. 13
   II.3-Analyse et modélisation .................................................................................. 13
      II.3.1-Choix technique ........................................................................................ 13
      II.3.2-Etude de l’existant..................................................................................... 13
      II.3.3-Insuffisances ............................................................................................. 14
      II.3.4-Représentation de la modélisation ............................................................ 14
         II.3.4.1-Diagramme de cas d’utilisation ........................................................... 14
                  Figure 2 : Diagramme de cas d’utilisation ............................................. 15
            II.3.4.1.1-Description Textuelle du Cas d'Utilisation : Ajouter une offre ....... 16
               II.3.4.1.1.1-Identification ........................................................................... 16
               II.3.4.1.1.2-Séquencement ....................................................................... 16
               II.3.4.1.1.3-Précondition ........................................................................... 16

                                                             35
              II.3.4.1.1.4-Scénario ................................................................................. 16
              II.3.4.1.1.5-Post-condition ........................................................................ 17
           II.3.4.1.2-Description Textuelle du Cas d'Utilisation : Postuler à une offre .. 17
              II.3.4.1.2.1-Identification ........................................................................... 17
              II.3.4.1.2.2-Séquencement ....................................................................... 17
              II.3.4.1.2.3-Précondition ........................................................................... 17
              II.3.4.1.2.4-Scénario ................................................................................. 17
              II.3.4.1.2.5-Post-condition ........................................................................ 18
        II.3.4.2-Diagramme de classes ....................................................................... 19
              II.3.4.2.1-Identification des classes .......................................................... 19
              II.3.4.2.2-Clarification notionnelle ............................................................. 19
              II.3.4.2.3-Règle de gestions ..................................................................... 19
                 Figure 3 : Diagramme de classes ......................................................... 21
        II.3.4.3-Diagramme d’objet.............................................................................. 22
        ........................................................................................................................ 22
                 Figure 4 : Diagramme d’objet ................................................................ 22
        II.3.4.4-Diagrammes de séquence .................................................................. 23
                 .............................................................................................................. 23
                 Figure 5 : Diagramme de séquence « Ajouter une offre » .................... 23
                 Figure 6 : Diagramme de séquence « Postuler à une offre » ................ 24
  II.4-Outils utilisés ................................................................................................... 25
     II.4.1-Matériels utilisés ....................................................................................... 25
     II.4.2-Frontend ................................................................................................... 25
     II.4.3-Backend (API et Logique Métier) .............................................................. 25
     II.4.4-Environnement de Développement Local ................................................. 26
     II.4.5-Outils de Test ............................................................................................ 26
     II.4.6-Déploiement (Mise en Production) ............................................................ 26
CHAPITRE III : RESULTATS OBTENUS ................................................................. 27
  III.1-Présentation de quelques interfaces de l’application ..................................... 27
     III.1.1-Page d’accueil.......................................................................................... 27
                 Figure 7 : Page d’accueil ...................................................................... 27
     III.1.2-Tableaux de bord ..................................................................................... 28
                 Figure 8 : Espace candidature d’un étudiant réalisé avec Figma .......... 28
                 Figure 9 : Tableau de bord d’une entreprise ......................................... 28
                 Figure 10 : Tableau de bord d’un administrateur .................................. 29

                                                               36
     III.1.3- Interface liés aux offres de stages .......................................................... 29
                 Figure 11 : Liste des offres disponibles pour un étudiant ...................... 29
                 Figure 12 : Détails d’une offre ............................................................... 30
  III.2-Système de gestion de bases de données .................................................... 30
  III.3-Protocole de sécurité ..................................................................................... 31
  III.4-Protection des données et communication sécurisée .................................... 31
  III.5-Sécurité via Firebase et bonnes pratiques ..................................................... 31
CONCLUSION ET PERSPECTIVES ........................................................................ 32
REFERENCES BIBLIOGRAPHIQUES ..................................................................... 33
ANNEXES ................................................................................................................ 33
     1.    Extrait du code pour l’ajout d’une offre ........................................................ 33
     2.    Code de source de la soumission d’une candidature .................................. 34
TABLE DES MATIERES........................................................................................... 35


                                                            37
