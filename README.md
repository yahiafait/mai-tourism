# MAI Tourisme

Contrôle avant livraison : [rapport du 26 novembre 2026](RAPPORT_PRE_LIVRAISON_2026-11-26.md).

Plateforme web en français pour présenter les destinations et les offres, recueillir les demandes, suivre les réservations et administrer l’activité. Le site Next.js appelle le service API NestJS, qui accède à PostgreSQL avec Prisma. Le navigateur n’accède pas directement à la base.

## Démarrage local

Prérequis : Docker avec Compose v2 et le port local 8080 disponible.

1. Copiez `.env.example` en `.env` à la racine du projet.
2. Renseignez `POSTGRES_PASSWORD` avec une chaîne URL-safe (par exemple, une valeur aléatoire hexadécimale). Renseignez `JWT_SECRET` avec un autre secret aléatoire d’au moins 32 caractères.
3. Pour charger la démonstration, définissez `DEMO_ADMIN_PASSWORD` et `DEMO_CLIENT_PASSWORD` avec des valeurs distinctes. Ces identifiants sont réservés à la démonstration locale. Les nouvelles inscriptions et réinitialisations demandent toujours au moins 12 caractères.
4. Exécutez les commandes suivantes à la racine du projet.

```sh
docker compose config --quiet
docker compose up --build -d
docker compose logs api
docker compose exec api npm run seed
```

Ouvrez [le site local](http://localhost:8080), [le back-office](http://localhost:8080/admin), [la boîte e-mail locale](http://localhost:8025) ou [Swagger](http://localhost:8080/api/v1/docs/). L’API fournit également `GET /api/v1/health`, qui vérifie l’accès à la base.

Les comptes du seed sont `admin@example.test`, `agent@example.test` et `client@example.test`. Le seed utilise `DEMO_ADMIN_PASSWORD` pour les deux premiers et `DEMO_CLIENT_PASSWORD` pour le troisième. Un nouveau seed préserve les contenus et les comptes déjà présents. Les offres et demandes du seed sont fictives.

En local, Docker démarre Mailpit et configure l’API pour déposer les e-mails dans la boîte de test sur le port 8025. Après une inscription, ouvrez le message de vérification et suivez son lien, puis connectez-vous. Une nouvelle inscription avec les mêmes identifiants renvoie un lien si le compte n’a pas encore été vérifié. Pour envoyer les e-mails vers de vraies adresses, définissez `SMTP_URL` et `MAIL_FROM` dans `.env` ; les liens utilisent `PREVIEW_ORIGIN` s’il est renseigné, sinon `PUBLIC_ORIGIN`. Sans SMTP, les nouveaux comptes restent en attente de vérification.

La newsletter suit aussi une confirmation par e-mail : l’adresse n’apparaît dans la liste des abonnés qu’après validation du lien reçu. Un second message remet le lien personnel de désinscription. Si SMTP n’est pas configuré, l’inscription à la newsletter est temporairement indisponible.

### Prévisualisation avec ngrok

Avec le site local démarré, lancez `ngrok http 8080` et partagez l’URL HTTPS affichée. L’ordinateur, Docker et ngrok doivent rester allumés pour que le lien fonctionne. Renseignez l’origine HTTPS exacte dans `PREVIEW_ORIGIN` du fichier `.env`, puis appliquez-la avec `docker compose up -d --force-recreate api` pour que les formulaires et les liens de validation fonctionnent depuis ngrok. Le formulaire **Contact** permet de recueillir les remarques dans le back-office. La boîte Mailpit sur le port 8025 reste locale et n’est pas exposée par le tunnel du site.

Les nouvelles demandes, les affectations et les changements de statut créent des notifications dans l’espace client ou le back-office selon le destinataire. Un e-mail de réception est ajouté à la file persistante pour chaque nouvelle demande, et les administrateurs reçoivent une alerte pour les demandes entrantes. Sans SMTP, ces messages restent en attente dans **Back-office → E-mails** et seront traités après configuration de `SMTP_URL` et `MAIL_FROM` et redémarrage de l’API. Un administrateur peut relancer un échec définitif. Les liens de vérification et de réinitialisation sont chiffrés dans cette file : gardez `JWT_SECRET` stable tant que des messages sont en attente. Le traitement SMTP vérifie la livraison acceptée par le serveur avant de marquer un message comme envoyé.

Pour notifier l’agence d’une nouvelle demande de contact, configurez aussi `CONTACT_NOTIFICATION_TO`. La demande est enregistrée en base même si la notification SMTP échoue ; l’interface annonce uniquement l’enregistrement. Le consentement de contact est horodaté.

## Parcours de démonstration

Les photos fournies avant le déploiement illustrent Barcelone, Grenade, Agadir, Casablanca, Chefchaouen, Marrakech et Rabat. Les photos de Fès, Essaouira, Lisbonne et des Dolomites sont documentées dans `frontend/public/images/destinations/SOURCES.md`. La photo du siège figure sur `/presentation`. Pour charger les destinations et leurs textes FR/EN dans un autre environnement, exécutez `docker compose exec -T api npm run populate:catalogue` avec le projet Compose visé. La commande préserve les données existantes et ne crée aucun prix ou séjour fictif pour les nouvelles villes.

- En tant que visiteur, filtrez les offres, consultez une fiche et envoyez un devis ou une demande de contact.
- Dans **Billetterie**, choisissez avion, train, bus ou croisière, puis indiquez le trajet, les dates, le confort souhaité et le nombre de voyageurs. La demande arrive au back-office sous « Billetterie · [mode] » ; un conseiller confirme ensuite disponibilités et tarifs.
- La page **Croisières maritimes** (`/croisieres`) affiche uniquement les offres publiées depuis **Administration → Croisières maritimes**. L’administrateur y renseigne la compagnie, le navire, les ports, les escales, les dates, les cabines, les photographies et, s’il existe, le tarif vérifié. Le visiteur filtre les offres, consulte leur fiche et envoie une demande liée à la croisière choisie. Aucune disponibilité ou réservation n’est confirmée automatiquement.
- En tant que client, ouvrez une offre, demandez une réservation puis retrouvez-la dans l’espace client. Les demandes envoyées sans session entrent dans la file du back-office.
- En tant qu’administrateur, retrouvez la demande dans **Demandes**, affectez-la à un agent et modifiez son statut. Un agent ne voit que ses propres affectations.
- Pour suivre une conversion, associez la référence d’un devis du même client à une réservation. La conversion est comptée à la confirmation.
- Pour constater un paiement externe après confirmation, copiez la référence de réservation dans **Paiements**, puis indiquez le montant, le moyen et le statut. Le formulaire ne collecte aucune donnée bancaire.
- Pour éditer les contenus, créez un brouillon, ajoutez une image depuis **Médias**, puis cochez la publication après validation. Les programmes de Hadj et Omra sont des offres du service correspondant. Les FAQ de ce service se gèrent séparément.
- Une offre conserve sa date unique historique tant qu’aucun départ distinct n’a été créé. Dans l’éditeur d’une offre existante, ajoutez des départs datés avec leurs capacités, puis publiez-les. Les nouvelles réservations désignent alors un départ ; les réservations historiques restent liées à l’offre.

## Organisation et commandes

- `frontend/src/main.tsx` contient les pages et formulaires publics ainsi que l’espace client. `frontend/src/admin.tsx` contient le back-office, chargé à l’ouverture de sa route.
- `backend/src/main.ts` contient l’API, organisée en contrôleurs publics, privés et d’authentification. `backend/src/rules.ts` contient les règles de prix, de capacité et de taille des mots de passe.
- `backend/prisma/schema.prisma` et `backend/prisma/migrations` définissent le schéma et la migration initiale. Les demandes de contact, devis, billetterie et réservation utilisent une table commune typée.
- `frontend/next.config.ts` transmet `/api` et le sitemap au service API. Compose démarre `web`, `api` et `db`.
- `backend/test` et `frontend/test` contiennent les tests automatisés.

En développement hors conteneurs, utilisez Node 22, une instance PostgreSQL, les fichiers `.env.example` comme références et des variables exportées dans l’environnement du processus. Pour Next.js, utilisez `PUBLIC_ORIGIN=http://localhost:3001` côté API.

```sh
# Dans backend/
npm ci
npx prisma generate
npx prisma migrate deploy
npm run lint
npm test
npm start

# Dans frontend/
npm ci
npm run lint
npm test
npm run build
npm run dev
```

La commande `lint` vérifie les types avec TypeScript. Pour créer une migration à partir d’une modification locale du schéma, utilisez `npx prisma migrate dev --name NOM` dans `backend/`. Pour relancer le seed hors conteneurs, compilez puis exécutez `npm run seed` dans ce même dossier.

Pour lancer toute la campagne QA sur Windows, exécutez `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/qa.ps1` depuis la racine. Le script démarre une base temporaire distincte, exécute 20 parcours API et 4 contrôles HTTP du site, puis arrête les conteneurs de test. `-KeepRunning` conserve l’environnement QA sur `http://localhost:18080` pour une inspection manuelle ; arrêtez-le ensuite avec `docker compose -f compose.qa.yml down`.

Les tests d’intégration API modifient les données. Leur exécution directe exige `TEST_API_URL` pointant vers une instance QA locale isolée et `TEST_ALLOW_MUTATIONS=1`, ainsi que les mots de passe du seed. Ils refusent de démarrer sans ces paramètres. Les contrôles HTTP du frontend sont en lecture seule et utilisent `TEST_WEB_URL` (par défaut `http://localhost:18080`).

## Indicateurs

Les périodes vont de la date de début incluse à la date de fin exclue, en UTC. Une destination est comptée pour chaque demande, devis ou réservation qui lui est associé. Le chiffre d’affaires encaissé additionne les paiements réussis sur la période, pour les réservations actuellement confirmées. Les consultations de fiches d’offres sont des compteurs cumulés. Le délai de traitement correspond au temps entre la création et le premier passage à un état terminal. Les alertes de capacité commencent à 80 % des places confirmées.

## Déploiement et paramètres métier

Pour montrer le design directement depuis ce dépôt, [GitHub Pages publie un aperçu statique](GITHUB_PAGES.md). Cette présentation utilise les images et contenus du projet ; la recherche SerpApi, les formulaires et l'administration restent réservés à l'application avec serveur.

La procédure de mise en service, de sauvegarde, de restauration et de retour arrière est détaillée dans [PHASE_16_DEVOPS.md](PHASE_16_DEVOPS.md). `compose.prod.yml` prépare une pile HTTPS distincte ; aucune mise en production n'est déclenchée par ce dépôt.

Compose publie le frontend uniquement sur l’interface locale. Pour une mise en service, placez-le derrière un reverse proxy HTTPS, définissez `PUBLIC_ORIGIN` avec l’origine HTTPS publique et configurez les secrets, SMTP et les sauvegardes PostgreSQL. Le cookie de session devient alors `Secure` et Swagger est désactivé. L’API doit rester accessible uniquement via le proxy. L’option `TRUST_PROXY=1` suppose un unique relais de confiance qui remplace l’en-tête d’adresse IP.

Créez le premier administrateur en lançant `npm run create-admin` dans l’environnement de l’API avec `INITIAL_ADMIN_EMAIL` et `INITIAL_ADMIN_PASSWORD` injectés comme secrets temporaires. En production, utilisez une base vierge et vos contenus validés.

Renseignez `NEXT_PUBLIC_WHATSAPP_NUMBER` avec le numéro international approuvé avant le build pour afficher le bouton WhatsApp. L’adresse et l’e-mail de l’agence sont ceux du brief. Les documents de référence indiquent des numéros différents. Les horaires, les réseaux sociaux et le numéro public restent à confirmer.

Les deux logos proviennent du dossier fourni. Les photographies de démonstration sont des images Unsplash, identifiants `1476514525535-07fb3b4ae5f1`, `1516483638261-f4dbaf036963` et `1524231757912-21f4fe3a7200`. Les textes commerciaux et tarifs du seed servent à tester les parcours.

## Limites de la livraison

- Le paiement est un registre manuel des règlements, prêt à être relié à un prestataire. Le statut « Confirmé » représente la confirmation par l’agence.
- Le programme de voyage est stocké en texte. Les offres gèrent les départs multiples, les galeries et la capacité par date ; les textes commerciaux du seed restent des données de démonstration.
- Les endpoints de demandes partagent le préfixe `/requests` et les indicateurs sont regroupés dans `/dashboard/overview`. Le CSV exporte les lignes de la page filtrée affichée.
- Les pages publiques ont un contenu initial et des métadonnées côté serveur. La version anglaise est un aperçu non indexé tant que ses traductions n’ont pas été relues et publiées ; une mesure Lighthouse en navigateur reste à réaliser. Le site ne propose pas de traduction arabe.
