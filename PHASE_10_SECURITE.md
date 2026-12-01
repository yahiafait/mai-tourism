# Phase 10 — Sécurité

Date : 13 novembre 2026. Périmètre : authentification, sessions, upload et dépendances. Le métier des paiements n'a pas été modifié.

## Défaut confirmé et correction

Auparavant, `POST /auth/logout` supprimait le refresh token en base mais le JWT d'accès correspondant restait accepté jusqu'à son expiration (10 minutes). La rotation d'un refresh token et la réinitialisation du mot de passe avaient la même limite pour les JWT déjà émis.

Chaque JWT d'accès contient maintenant l'empreinte de son refresh token. À chaque requête privée, l'API vérifie que cette session existe encore, appartient au compte, n'est pas expirée et que le compte est vérifié. La rotation, la déconnexion, la réinitialisation du mot de passe et la révocation des sessions lors d'un changement de rôle invalident ainsi les JWT liés. Les anciens JWT émis avant cette modification demandent un renouvellement ou une reconnexion ; les routes et les formats des réponses restent identiques.

Le test d'intégration vérifie qu'un ancien JWT reçoit `401` après rotation et après déconnexion. Il vérifie aussi qu'un nouveau JWT fonctionne avant sa révocation.

## Dépendances

- API : overrides ciblés vers `body-parser 1.20.9`, `multer 2.5.0`, `qs 6.17.1`, `js-yaml 4.3.2` et `lodash 4.18.1` ; Nodemailer passe à `10.5.x`. Ces versions sont verrouillées dans `backend/package-lock.json`.
- Frontend : Zod passe à `4.6.x` et `@hookform/resolvers` à `7.0.x`. Un test ajouté a d'abord reproduit l'échec du resolver précédent sur une valeur invalide, puis a réussi avec le resolver mis à jour.
- Les audits `npm audit --omit=dev --audit-level=high` ne signalent plus d'avis de gravité élevée dans l'API ou le frontend. Ils signalent encore cinq avis modérés côté API (NestJS et `file-type`) et quatre côté frontend (React Router et `uuid` via ExcelJS). Ces avis demandent une évaluation de migration majeure ou de leur chemin d'exploitation ; aucun `audit fix --force` n'a été appliqué.

Les avis qui ont motivé les mises à jour sont consultables dans les [advisories body-parser](https://github.com/expressjs/body-parser/security/advisories), les [advisories Multer](https://github.com/expressjs/multer/security/advisories), le [journal Nodemailer](https://github.com/nodemailer/nodemailer/blob/master/CHANGELOG.md) et l'[avis Zod](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5).

## Contrôles existants vérifiés dans le code

- Cookie de renouvellement `HttpOnly`, `SameSite=Strict` et `Secure` lorsque l'origine publique est HTTPS.
- JWT signé en HS256, secret exigé d'au moins 32 caractères, durée de 10 minutes, refresh token aléatoire stocké sous empreinte et tourné à chaque renouvellement.
- Rôles et périmètres vérifiés côté API ; validation des DTO ; requêtes SQL paramétrées par Prisma ; limites de débit sur l'authentification, les demandes et la newsletter.
- Images limitées à 4 Mo, type MIME et signature PNG/JPEG/WebP vérifiés avant l'enregistrement. Un nouveau test vérifie l'accès refusé sans session et le rejet d'un faux PNG.
- Aucun usage de `dangerouslySetInnerHTML`, `eval`, `$queryRawUnsafe` ou `$executeRawUnsafe` trouvé dans les sources inspectées. Les secrets locaux restent dans `.env`, ignoré par Git.

## Vérifications exécutées

- API : compilation et quatre tests unitaires réussis, dont un test de construction d'e-mail sans SMTP externe.
- API Docker avec les versions corrigées : 17 tests d'intégration réussis après les correctifs de session, de Multer et de Nodemailer. Après les deux overrides Swagger, l'image a été reconstruite ; santé HTTP `200` et 60 routes Swagger disponibles.
- Frontend : quatre tests de formulaire réussis, vérification TypeScript et build Next.js réussis. Site Docker reconstruit ; `/`, `/contact`, `/espace-client` et `/api/v1/health` répondent `200`.

## Limites restantes

- Les avis modérés npm restent visibles. La migration majeure de NestJS, React Router et ExcelJS doit être traitée séparément avec des tests de non-régression.
- Aucun SMTP réel n'était configuré pour tester la livraison des e-mails. La gestion fiable des échecs et des renvois relève de la phase 14.
- Les limites de débit sont définies par adresse IP ; une protection supplémentaire contre les tentatives distribuées et une surveillance des abus restent à concevoir pour la production.
- L'origine HTTP locale permet des cookies non `Secure`. La mise en service doit employer une origine HTTPS et un proxy de confiance configuré, conformément à la phase 16.
