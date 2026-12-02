# Billetterie aérienne : intégration et activation

État au 25 novembre 2026. Cette note décrit ce qui est intégré dans MAI Tourisme et ce qui exige encore un accès fournisseur. Aucun abonnement n'a été souscrit et aucune clé API n'est enregistrée dans le dépôt.

## Choix du fournisseur

| Solution | Données et accès | Décision |
| --- | --- | --- |
| [Duffel](https://duffel.com/docs/api/offer-requests) | Recherche d'offres de compagnies, détails de vols, prix et récupération d'une offre avant la demande. [Le mode test n'a pas de prix réels](https://help.duffel.com/hc/en-gb/articles/4410085835282-Are-the-flight-prices-in-test-mode-sandbox-real). L'accès réel demande l'activation d'un compte. | Adaptateur intégré, désactivé par défaut. |
| [Amadeus Self-Service](https://developers.amadeus.com/api-catalog) | Le portail Self-Service a été fermé aux nouveaux usages le 17 juillet ; la documentation historique sur les quotas gratuits ne décrit plus une option d'inscription actuelle. | Non retenu comme nouveau fournisseur. |
| [SerpApi Google Flights](https://serpapi.com/google-flights-api) | Résultats de recherche Google Flights avec [plan gratuit de 250 recherches par mois](https://serpapi.com/pricing). Les prix affichés proviennent de Google Flights, mais ne constituent pas une offre directement réservable par MAI. | Adaptateur de recherche intégré, avec demande de proposition traitée par l'agence. |
| [Travelpayouts / Aviasales](https://support.travelpayouts.com/hc/en-us/articles/203956163-Aviasales-Data-API) | Les prix de la Data API viennent d'un cache de recherches, avec conditions d'accès et d'affichage. | Non retenu pour des disponibilités à revérifier avant demande. |
| [Fast Flights](https://github.com/AWeirdDev/flights) | Projet open source non officiel autour de Google Flights. | Non retenu comme source commerciale fiable et contractuelle. |
| Royal Air Maroc | Aucun accès public à une API de réservation officielle n'a pu être confirmé dans la documentation publique consultée. | À étudier directement avec la compagnie ou un partenaire agréé. |

Duffel permet la recherche de vols et la réévaluation d'une offre. **Ce n'est pas une source gratuite garantie** : sa [grille tarifaire](https://duffel.com/pricing) prévoit notamment des frais pour les recherches dépassant un ratio de 1 500 recherches par commande confirmée, ainsi que des frais sur les commandes. SerpApi est ajouté pour consulter de vrais résultats Google Flights dans le cadre du quota gratuit. La couverture de Royal Air Maroc, d'Air France, d'Emirates ou de Turkish Airlines sur chaque itinéraire dépend des résultats effectivement retournés. L'interface ne promet pas une compagnie précise.

## Fonctionnalités intégrées

- `POST /api/v1/flights/search` : validation du trajet, des dates, des passagers et de la cabine, puis recherche auprès des fournisseurs actifs. Les offres en mode test ou expirées sont rejetées.
- `GET /api/v1/flights/offers/:id` : récupération d'une offre actualisée. L'envoi d'une demande associée à un vol utilise aussi cette vérification côté serveur.
- `GET /api/v1/flights/status` : indique seulement si la recherche réelle est disponible, sans révéler de clé.
- Cache en mémoire de 60 secondes pour les recherches identiques, limite de quatre appels de recherche par minute, cinq recherches fournisseur par visiteur sur 24 heures et quinze par mois. Le plafond global mensuel est réservé atomiquement en base avant chaque appel fournisseur. L’adresse IP n’est pas conservée en clair : seul un condensat HMAC est enregistré.
- Page `/billetterie` : recherche par codes IATA avec suggestions, aller simple ou aller-retour, adultes, âges des enfants et bébés, cabine et vol direct. Résultats avec transporteur, horaires, escales, prix fournisseur, taxes et conditions quand le fournisseur les renseigne. Tri, filtre par compagnie et comparaison de trois offres.
- Les résultats SerpApi sont clairement indiqués comme des prix Google Flights **indicatifs**. Pour un aller-retour, la première requête présente les vols aller ; le vol retour reste à choisir par l'agence. Le montant affiché ne constitue pas un prix final confirmé.
- Bouton « Demander une réservation » : l'offre est revérifiée, puis une demande est créée dans la billetterie du back-office avec sa référence interne. Elle n'émet aucun billet.
- Pour un résultat SerpApi, le bouton « Demander une proposition » crée une demande manuelle contenant l'itinéraire souhaité et le prix indicatif. SerpApi ne fournit pas une offre réservable directement par l'agence ; aucune revérification automatique du prix sélectionné n'est prétendue dans ce parcours.
- Si le tarif ou la devise a changé depuis la sélection, la demande est refusée avec une invitation à relancer la recherche. L'accès public à la récupération d'une offre est limité à douze requêtes par minute.
- Page `/admin/vols` : état de la connexion, compteur de recherches, appels fournisseur, demandes et trajets recherchés. Le détail des demandes reste dans `/admin/demandes?kind=BILLETTERIE`.

Les prix s'affichent dans **la devise réellement renvoyée**. La conversion en MAD et les commissions ne sont pas appliquées tant qu'aucune source de change et aucune règle tarifaire validées ne sont configurées. Il n'y a donc pas de taux ou de frais inventés. Les bagages et règles absents de la réponse sont indiqués comme indisponibles.

## Activation des offres réelles

### Google Flights via SerpApi

1. Créer un compte [SerpApi](https://serpapi.com/) et obtenir sa clé privée.
2. Placer la clé uniquement dans le fichier `.env` local du serveur : `SERPAPI_API_KEY=...` et `FLIGHT_LIVE_SEARCH_ENABLED=1`. Ne jamais placer la clé dans le code public.
3. Redémarrer l'API avec `docker compose up -d --force-recreate api`, puis vérifier `/api/v1/flights/status` et rechercher un aller simple sur `/billetterie`.
4. Suivre le quota SerpApi dans son compte. Le plan gratuit annonce 250 recherches mensuelles ; le projet limite localement à 100 recherches mensuelles par défaut. SerpApi peut renvoyer une réponse mise en cache pendant une heure.

En production avec `compose.prod.yml`, renseigner `SERPAPI_API_KEY` dans le fichier d'environnement privé utilisé au déploiement, puis définir `FLIGHT_LIVE_SEARCH_ENABLED=1`. Garder `FLIGHT_MONTHLY_SEARCH_CAP=100` ou choisir une limite adaptée au quota souscrit. Le fichier `.env.production.example` est un modèle sans clé ; ne jamais y inscrire un secret réel. Après redémarrage de l'API, vérifier `/api/v1/flights/status` et effectuer une recherche sur `/billetterie`.

### Offres Duffel réévaluables

1. Créer un compte auprès de [Duffel](https://duffel.com/docs/guides/getting-started-with-the-dashboard) et examiner avec l'agence les conditions commerciales, la couverture souhaitée et les coûts.
2. Obtenir un **jeton live** après activation. Un jeton `duffel_test_` est volontairement refusé par le site public.
3. Ajouter dans le fichier `.env` local du serveur, sans copier le jeton dans le code :

   ```env
   DUFFEL_ACCESS_TOKEN=jeton_live_fourni_par_duffel
   FLIGHT_LIVE_SEARCH_ENABLED=1
   FLIGHT_MONTHLY_SEARCH_CAP=100
   ```

4. Redémarrer l'API : `docker compose up -d --force-recreate api`.
5. Vérifier `/api/v1/flights/status`, puis effectuer des recherches réelles sur `/billetterie`. Vérifier aussi les coûts et quotas dans le tableau de bord Duffel.

`FLIGHT_LIVE_SEARCH_ENABLED=0` est la valeur par défaut. Sans jeton live, le site affiche un message clair et conserve le formulaire de demande manuelle. Aucun résultat fictif n'est présenté comme un vol réel. Le plafond local protège contre une partie des appels accidentels, mais il ne remplace pas le suivi des frais chez Duffel.

## Limites et étapes suivantes

- La disponibilité et les tarifs réels n'ont pas pu être testés sans jeton live. Les tests automatisés utilisent des réponses simulées et vérifient le refus des offres de test, les champs normalisés et la validation des critères.
- La liste de suggestions IATA est volontairement courte. Un catalogue géographique officiel ou une API de lieux pourra l'étendre.
- Les filtres de recherche et de comparaison sont une première version ; les filtres horaires, de prix par devise, de bagages et de durée peuvent être enrichis après observation de vraies réponses fournisseur.
- La configuration des fournisseurs, des frais et des commissions se fait actuellement sur le serveur. Un éditeur de règles dans l'administration nécessitera une validation métier et des contrôles d'accès supplémentaires.
- Aucune commande, aucun paiement, aucune émission de billet et aucune confirmation automatique ne sont effectués. Pour cela, il faudra le contrat et les droits adaptés, l'identité complète des voyageurs, les règles de paiement, la gestion des changements et annulations, puis des tests contractuels avec le fournisseur.

## Vérifications locales du 25 novembre 2026

- API : compilation TypeScript et 8 tests réussis. Interface : vérification TypeScript et 7 tests réussis.
- Images Docker `api` et `web` reconstruites ; migration Prisma appliquée ; API saine et page `/billetterie` servie en HTTP 200.
- Sans jeton live : `/api/v1/flights/status` indique `liveAvailable: false` et `/api/v1/flights/search` répond 503. L'administration des vols répond 401 sans session.
- Les itinéraires Casablanca–Paris, Casablanca–Istanbul et Marrakech–Londres n'ont pas été interrogés auprès de Duffel : un jeton live est indispensable pour vérifier la couverture et les tarifs réels.

## Vérification SerpApi du 25 novembre 2026

- La clé SerpApi fournie a été placée dans le fichier local `.env`, ignoré par le dépôt. Elle ne figure pas dans ce document ni dans le code de l'interface.
- Après reconstruction des services, `/api/v1/flights/status` indique que SerpApi est actif.
- Une recherche réelle Casablanca (CMN) → Paris (CDG), aller simple le 10 décembre 2026, a renvoyé 9 résultats en MAD, dont des vols Royal Air Maroc. Ces prix sont des résultats Google Flights consultés au moment du test ; ils peuvent changer.
- La même recherche avec retour demandé le 17 décembre a renvoyé 8 résultats aller, tous marqués « retour à choisir ». La page `/billetterie` répond HTTP 200.
- Les tests automatisés passent : 9 tests serveur et 7 tests interface. La sélection d'un résultat SerpApi ouvre une demande de proposition manuelle ; les tarifs SerpApi ne sont pas présentés comme des offres Duffel confirmables.
