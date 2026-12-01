# Phase 8 — Architecture backend NestJS

Date : 12 novembre 2026.

## Résultat

- L'API conserve le préfixe `/api/v1` et ses routes existantes. `main.ts` ne porte plus les contrôleurs métier ; `app.module.ts` assemble les modules `auth`, `account`, `catalog`, `requests`, `content`, `users`, `dashboard`, `audit` et `payments`.
- Les domaines extraits disposent de contrôleurs, services et DTO distincts. La session, les permissions et les écritures administratives communes restent dans `common` ; Prisma reste dans `prisma/client.ts`.
- Les imports copiés pendant l'extraction ont été nettoyés dans les modules hors paiements. Le module paiements n'a pas été modifié, conformément au périmètre demandé.
- Les DTO d'authentification, de demandes, de catalogue, de contenu et de clients exposent maintenant leurs champs dans Swagger. Avant cette correction, le schéma `Credentials` était vide malgré la présence des routes.
- Les modifications d'une offre ou d'un départ qui contrôlent les places confirmées sont sérialisées avec les confirmations de réservation. Une modification concurrente rejetée renvoie une erreur explicite.

## Vérifications effectuées

- `npm test` dans `backend/` : compilation et 3 tests unitaires réussis après les modifications.
- `docker compose up --build -d api` : image reconstruite et API redémarrée ; conteneur sain.
- `npm run test:e2e` dans le conteneur API : 16 tests d'intégration réussis après l'extraction des modules, avant le nettoyage des imports et les annotations Swagger. Ces derniers changements ont ensuite passé la compilation et le contrôle HTTP de Swagger.
- Swagger local : 60 chemins exposés ; `Credentials` contient `email` et `password`, `Submission` contient 12 champs et `PackageInput` 19 champs. Les schémas étaient vides avant la correction.

## Limites restantes

- `common/runtime.ts` contient encore des instances globales de Prisma et JWT. Une injection de dépendances NestJS complète demanderait une extraction supplémentaire et des tests dédiés ; elle n'a pas été nécessaire pour maintenir les parcours existants dans cette phase.
- Le schéma Swagger des paiements reste vide, puisque ce module est exclu des améliorations actuelles.
- Le contrôle TypeScript `--noUnusedLocals --noUnusedParameters` ne signale plus d'imports inutilisés dans les modules nettoyés ; il échoue encore sur les imports du module paiements, laissé inchangé.
- Aucun test de concurrence réel n'a été exécuté pour deux confirmations et une réduction de capacité lancées simultanément. Les transactions sérialisables et le contrôle des places sont compilés ; le scénario mérite un test d'intégration isolé.

La phase suivante porte sur les modèles et migrations Prisma, avec conservation des données existantes.
