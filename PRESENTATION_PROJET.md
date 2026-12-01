# Présentation du projet MAI Tourisme

## En bref

**MAI Tourisme** est une plateforme web de présentation et de gestion de voyages. Elle permet aux visiteurs de découvrir des destinations et des offres, de décrire leur projet de voyage et d'envoyer une demande à l'agence. Une interface réservée aux clients leur permet de suivre leurs demandes. Le back-office aide les administrateurs et les agents à traiter ces demandes et à gérer les contenus du site.

Le projet est actuellement utilisé comme **démonstration et prévisualisation**. Les offres, les tarifs et les disponibilités présentés à titre d'exemple doivent être confirmés par un conseiller avant toute réservation.

## À qui s'adresse la plateforme ?

- **Visiteurs** : consulter les destinations, offres, actualités et services, puis contacter l'agence ou demander un devis.
- **Clients** : créer un compte, vérifier leur adresse e-mail, envoyer et suivre leurs demandes depuis leur espace personnel.
- **Agents et administrateurs** : consulter les demandes entrantes, les traiter, suivre les réservations et publier les contenus autorisés.

## Ce que propose le site public

- Une page d'accueil avec une recherche et une sélection de destinations et d'offres.
- Des fiches de destination et d'offre avec descriptions, photographies et galeries.
- Des pages consacrées aux voyages, au Hadj et à la Omra, à l'événementiel et à la billetterie.
- Une demande de billetterie pour **l'avion, le train, le bus ou le transport maritime** : le visiteur indique son trajet, ses dates et ses préférences ; l'équipe recherche ensuite une proposition adaptée.
- Une rubrique **Croisières maritimes** avec un formulaire de voyage sur mesure et, lorsqu'elles sont publiées, des offres consultables.
- Des formulaires de devis et de contact.
- Une interface en **français et en anglais**. Les contenus anglais non encore traduits et approuvés peuvent rester en français ; aucune version arabe n'est prévue.

## Parcours d'une demande

1. Le visiteur choisit une destination ou décrit le voyage souhaité.
2. Il envoie un formulaire de devis, de billetterie, de croisière, de contact ou de réservation.
3. La demande est enregistrée et apparaît dans le back-office.
4. Un administrateur ou un agent examine la demande, recherche une solution et met à jour son statut.
5. Le client peut suivre les demandes liées à son compte depuis l'espace client. Les notifications et e-mails dépendent de la configuration de l'envoi de courrier.

Une demande envoyée sur le site **ne confirme pas automatiquement** un billet, une cabine, une place ou un tarif. La confirmation est effectuée par l'agence après vérification.

## Back-office

La rubrique `/admin` regroupe notamment le tableau de bord, les demandes, les contacts, les devis, la billetterie, les réservations, les paiements enregistrés, les destinations, les offres, les croisières, les médias, les actualités, les notifications et les e-mails. Les droits varient selon le rôle administrateur ou agent.

Les paiements sont actuellement **suivis manuellement** : le site ne prélève pas de carte bancaire et n'intègre pas de paiement en ligne.

## Fonctionnement technique

| Élément | Technologie | Rôle |
| --- | --- | --- |
| Site web | Next.js, React, TypeScript | Pages publiques, espace client et back-office |
| API | NestJS, TypeScript | Authentification, règles métier, demandes et contenus |
| Base de données | PostgreSQL, Prisma | Comptes, destinations, offres, demandes et suivi |
| Environnement local | Docker Compose | Démarrage du site, de l'API et de la base |
| E-mails de test | Mailpit | Consultation locale des messages envoyés par la démonstration |
| Prévisualisation externe | ngrok | Lien temporaire vers le site local pour recueillir des avis |

Le navigateur passe par l'API pour lire et modifier les données ; il ne se connecte pas directement à PostgreSQL.

## Consulter et tester le projet

Après démarrage de Docker Compose, les adresses locales sont :

- Site : <http://localhost:8080>
- Espace client : <http://localhost:8080/espace-client>
- Back-office : <http://localhost:8080/admin>
- Boîte e-mail de test : <http://localhost:8025>

Pour montrer le site à distance, lancer `ngrok http 8080` puis partager l'adresse HTTPS affichée par ngrok. Le lien fonctionne uniquement tant que l'ordinateur, Docker et ngrok restent allumés. La configuration de `PREVIEW_ORIGIN` doit correspondre à cette adresse pour que les liens envoyés par e-mail fonctionnent dans la prévisualisation.

Les instructions de démarrage, de configuration et de test détaillées se trouvent dans [README.md](README.md). Les étapes de réalisation sont décrites dans les fichiers `PHASE_*.md` à la racine du projet.

## Points à valider avant une mise en production

- Relire et approuver les textes, traductions, photos, offres et tarifs publiés.
- Configurer un vrai service SMTP pour les e-mails destinés aux clients et à l'agence.
- Définir l'adresse HTTPS définitive, les secrets de production et les sauvegardes de la base.
- Vérifier les coordonnées publiques de l'agence et les parcours métier avec l'équipe.

La procédure technique de déploiement et de sauvegarde est détaillée dans [PHASE_16_DEVOPS.md](PHASE_16_DEVOPS.md).
