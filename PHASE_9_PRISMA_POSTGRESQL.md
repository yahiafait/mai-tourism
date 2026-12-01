# Phase 9 — Prisma et PostgreSQL

Date : 13 novembre 2026. Cette étape renforce les données existantes sans modifier les paiements.

## Constat et correction

Les modèles `Request` et `Departure` avaient chacun une relation valide vers `TravelPackage`, mais la base n'imposait pas qu'une demande et son départ désignent la **même** offre. L'API vérifiait ce lien à la création ; une importation ou une écriture directe en base pouvait néanmoins créer une association incohérente.

La migration `20261113000000_request_departure_integrity` ajoute une clé étrangère composite `(departureId, packageId)` vers `Departure(id, packageId)` et une contrainte empêchant un départ sans offre. Elle vérifie les anciennes lignes avant toute modification et s'arrête si une incohérence existe, afin de permettre une réparation ciblée. Aucune donnée n'est supprimée.

Trois index accompagnent les requêtes déjà présentes : recherche d'offres publiées, liste des demandes par statut et date, et calcul des places confirmées par offre et départ. L'ancien index simple sur `Request.packageId`, couvert par le préfixe du nouvel index composite, est retiré.

## Sauvegarde et application locale

- Avant migration : 16 demandes, 0 départ, 0 relation incohérente dans la base locale.
- Archive PostgreSQL au format personnalisé : `backend/backups/mai_phase9_20261113.dump` (58 226 octets). Le dossier est ignoré par Git. `pg_restore -l` a confirmé que l'archive est lisible et contient schéma et données.
- Application explicite avec `docker compose run --rm api npx prisma migrate deploy`, puis redémarrage de l'API. `prisma migrate status` indique que les huit migrations sont à jour.
- La lecture de `pg_constraint` et `pg_indexes` confirme la présence de la clé composite, du contrôle de présence de l'offre et des trois index.

Pour revenir à l'état antérieur **sur une copie isolée ou après arrêt des écritures**, restaurer l'archive avec `pg_restore` dans une base PostgreSQL vide, puis redéployer l'image API correspondant aux migrations antérieures. Cette restauration remplace l'état de la base à la date de la sauvegarde ; elle ne doit pas être lancée sur une base active sans procédure de reprise des écritures intervenues depuis. Aucun rollback n'a été exécuté sur la base locale.

## Vérifications

- `prisma validate` et `prisma generate` : réussis.
- Compilation TypeScript et 3 tests unitaires backend : réussis.
- Image Docker API reconstruite ; migration appliquée ; service redémarré.
- 16 tests d'intégration API : réussis sur la base migrée, dont le parcours des départs multiples.
- Les données de production ne sont pas concernées par cette application locale.

## Points encore ouverts

- Les modèles de notifications, versions de contenus et historique de prix attendent une règle métier et des usages concrets ; aucun champ fictif n'a été ajouté.
- Les catalogues et certains écrans restent limités à 100 lignes ou utilisent des filtres en mémoire. Leur pagination serveur mérite une mesure avec un volume représentatif avant optimisation.
- Une campagne de charge et un `EXPLAIN ANALYZE` sur des données représentatives restent nécessaires pour mesurer le gain des index ; la présence d'un index ne prouve pas à elle seule un gain de performance.
- Le contrôle SQL `Request_departure_requires_package` n'est pas exprimable directement dans le schéma Prisma ; il doit être préservé lors des futures migrations.
- Le démarrage Docker actuel exécute aussi `prisma migrate deploy`. Un déploiement de production devra séparer migration contrôlée, vérification et démarrage de l'API.
