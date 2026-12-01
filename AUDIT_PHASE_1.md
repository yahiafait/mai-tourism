# MAI Tourisme — audit du dépôt, phase 1

Date : 12 novembre 2026. Périmètre : code présent dans ce dossier, exécution locale Docker et tests existants. Les constats sont classés « confirmé » lorsqu'ils sont visibles dans le code ou reproduits par un test ; « risque » lorsqu'une vérification supplémentaire est nécessaire.

À la demande du propriétaire du projet, les paiements sont exclus des améliorations pour le moment. Le comportement et les tests préexistants de ce module sont conservés.

## État réel et forces

- Le frontend utilise **Next.js 16, React 19 et TypeScript**, avec React Router dans une application chargée côté client. Le prompt initial mentionne Vite et React 18, mais ces versions ne correspondent pas à `frontend/package.json` et `frontend/app/[[...slug]]/client.tsx`.
- L'API NestJS 10 utilise Prisma, PostgreSQL et des migrations versionnées. Docker Compose démarre la base, l'API et le site avec des contrôles de santé.
- Les routes privées vérifient le compte en base après validation du JWT. Les refresh tokens sont stockés sous forme de hash, tournent à chaque renouvellement, et la déconnexion les révoque. Les écritures administrateur passent par un helper qui contrôle le rôle et crée un journal d'audit (`backend/src/main.ts:126-168`, `:189-205`, `:493-508`).
- Les contrôles de validation DTO, la limite de taille des images, les contrôles de capacité à la confirmation et plusieurs scénarios d'intégration existent déjà. Les contenus publiés et les comptes de démonstration sont séparés des brouillons.

## Constats et corrections proposées

| Gravité | État | Problème et impact | Preuve | Correction proposée |
| --- | --- | --- | --- | --- |
| Haute | Confirmé, corrigé dans cette phase | La recherche d'offres retenait une offre si sa capacité totale suffisait, même si des réservations confirmées occupaient des places. Résultat trompeur pour le voyageur. | `backend/src/main.ts:264-270` avant correction ; test d'intégration ajouté, échec avant et réussite après. | Soustraire la somme des places confirmées pendant le filtrage ; conserver le contrôle transactionnel à la confirmation. |
| Haute | Confirmé | L'inscription newsletter n'enregistre aucun consentement et ne fournit pas de désinscription. Un doublon est absorbé par `upsert`, mais le cycle de vie de l'abonnement manque. | `frontend/src/main.tsx:53-64`, `backend/src/main.ts:287-290`, `backend/prisma/schema.prisma:156-159`. | Ajouter consentement explicite, date et source, jeton de désinscription et migration ; valider les textes métier avant publication. |
| Haute | Confirmé | Toutes les pages publiques sont rendues dans une application client avec `ssr:false`. Les titres et descriptions des fiches sont modifiés après chargement par effet React. Le HTML initial des fiches ne contient pas leur contenu propre. | `frontend/app/[[...slug]]/client.tsx:1-5`, `frontend/src/main.tsx:88-106`. | Migrer progressivement les pages indexables vers le rendu serveur Next.js et générer leurs métadonnées côté serveur, en gardant les routes. |
| Moyenne | Confirmé | Un unique fichier frontend regroupe navigation, catalogue, fiches, services, formulaires et espace client ; le back-office et l'API sont aussi monolithiques. Cela augmente le coût des modifications et la portée des régressions. | `frontend/src/main.tsx` (186 lignes très denses, 27 Ko), `frontend/src/admin.tsx` (25 Ko), `backend/src/main.ts` (plus de 560 lignes, 35 Ko). | Extraire par domaine et par route progressivement, avec tests de non-régression sur les API et parcours. |
| Moyenne | Confirmé | Le modèle d'offre ne représente qu'une seule date de départ, une seule image et une capacité globale. Il ne peut pas exprimer plusieurs départs avec disponibilité propre. | `backend/prisma/schema.prisma:76-100`. | Ajouter un modèle `Departure` et une migration compatible ; rattacher progressivement les réservations à un départ. |
| Moyenne | Confirmé | La liste publique applique un plafond de 100 destinations/offres/articles et le frontend affiche « plus » uniquement parmi les éléments déjà reçus. Des contenus au-delà de 100 ne sont pas accessibles dans le catalogue. | `backend/src/main.ts:256-285`, `frontend/src/main.tsx:70-86`. | Pagination API avec total et curseur ou page ; pagination accessible côté frontend. |
| Moyenne | Confirmé | La recherche par budget compare le prix brut et ignore la remise affichée. Une offre promotionnelle peut donc disparaître alors que son prix remisé respecte le budget. | `backend/src/main.ts:264-270`, `frontend/src/main.tsx:67-68`. | Filtrer sur le prix réellement affiché et tester prix/remise aux bornes. |
| Moyenne | Confirmé | Le formulaire de contact et la newsletter n'ont pas de case de consentement. Le sujet du contact est un détail libre ; aucune notification de nouvelle demande n'est envoyée. | `frontend/src/main.tsx:129-147`, `backend/src/main.ts:292-317`, `:155-164`. | Ajouter le consentement et une politique de conservation ; traiter la notification avec suivi d'échec. |
| Moyenne | Confirmé | La création d'offres accepte une capacité inférieure aux places déjà confirmées et aucun départ multiple n'existe. Le contrôle de capacité ne s'applique qu'au moment où une demande passe à `CONFIRME`. | `backend/src/main.ts:361-365`, `:481-485`, `backend/prisma/schema.prisma:76-100`. | Refuser la réduction sous le nombre de places confirmées et tester la modification concurrente. |
| Moyenne | Confirmé | Les composants de formulaire affichent des erreurs, mais les champs n'ont pas systématiquement `aria-invalid`, `aria-describedby` ou d'identifiant d'erreur. Les tableaux du back-office reposent sur le défilement horizontal. | `frontend/src/main.tsx:129-147`, `frontend/src/admin.tsx:79-82`, `frontend/src/style.css:91`. | Lier erreurs et champs, contrôler le clavier et adapter les tableaux aux petits écrans. |
| Moyenne | Confirmé | Le frontend ne possède que deux tests de validation du formulaire ; l'API a des tests de règles et des parcours d'intégration, mais pas de tests de rendu, de navigation mobile, de SEO ou de newsletter. | `frontend/test/forms.test.mjs`, `backend/test/rules.test.mjs`, `backend/test/platform.test.mjs`. | Ajouter des tests ciblés par fonctionnalité et des parcours navigateur, en commençant par les fonctions modifiées. |
| Moyenne | Risque | Le démarrage de production exécute automatiquement les migrations au lancement de l'API. Aucun processus de sauvegarde/restauration et aucune CI ne figurent dans le dépôt. | `backend/Dockerfile`, `docker-compose.yml`, fichiers présents à la racine. | Créer une procédure de migration contrôlée, une sauvegarde et une restauration testée avant déploiement. |
| Faible | Confirmé | Le menu mobile existe et les animations respectent `prefers-reduced-motion`, mais le header n'est pas sticky et aucun test aux largeurs demandées n'est présent. | `frontend/src/style.css:18-25`, `:117-145`. | Mesurer sur 320, 375, 768, 1024 et 1440 px puis ajuster les débordements constatés. |

### Points à vérifier pendant les phases suivantes

- L'identité visuelle exacte, les textes institutionnels, les coordonnées, les mentions légales et les horaires doivent être validés par l'organisation avant publication. Le code en contient certains en dur (`frontend/src/main.tsx:31-45`, `:108`).
- Les alertes de dépendances émises par `npm ci` lors de la construction Docker demandent une analyse détaillée par paquet avant mise en production ; cet audit n'attribue pas de vulnérabilité exploitable sans cette analyse.
- Les Core Web Vitals, les contrastes et la navigation au lecteur d'écran n'ont pas encore été mesurés. Les observations de responsive et d'accessibilité ci-dessus reposent sur le code, pas sur une campagne navigateur complète.
- Ce dossier n'est pas un dépôt Git initialisé dans l'environnement fourni (`git status` échoue). Les corrections sont directement dans les fichiers de travail.

## Architecture cible, par extraction progressive

- **Frontend** : conserver Next.js et React Router tant que les routes client existantes ne sont pas migrées. Extraire `src/components` (layout et UI), `src/features` (catalogue, demandes, auth, admin), `src/services` (API) et `src/pages` ; déplacer les pages publiques indexables vers les routes serveur Next.js une par une.
- **Backend** : conserver `/api/v1` ; isoler `auth`, `catalogue`, `requests`, `dashboard`, `media` et `cms` en modules NestJS avec contrôleurs, services et DTO. Mutualiser Prisma, permissions et journal d'audit.
- **Données** : partir des migrations existantes ; ajouter les départs multiples, le consentement newsletter, l'historique de statut et les paramètres éditoriaux avec des migrations versionnées et une stratégie de reprise des données.

## Ordre d'exécution proposé

1. **Phase 1 — stabilité et audit** : correction de la disponibilité dans la recherche et rapport de référence (réalisés). Ensuite, chaque phase est traitée séparément.
2. **Phase 2 — design system** : tokens, composants et états communs ; garder les deux logos.
3. **Phases 3 et 4 — pages publiques** : accueil, catalogues et formulaires reliés aux vraies données ; informations commerciales validées.
4. **Phases 5 et 6 — back-office et espace client** : CRM, contenus, suivi client et accès ; paiements hors périmètre pour le moment.
5. **Phases 7 à 10 — architecture et sécurité** : extraction progressive frontend/backend, migrations, tests de permissions.
6. **Phases 11 à 13 — SEO, performance, accessibilité et langues** : mesures avant/après et validation des traductions.
7. **Phases 14 à 16 — notifications, QA et déploiement** : file d'envoi, tests navigateur, sauvegarde/restauration, CI et documentation.
8. **Phase 17 — fonctions avancées** : uniquement après stabilisation et validation métier. La phase 18 définit la méthode de vérification appliquée à chacune.

## Vérifications exécutées

- Avant correction : `npm run lint` frontend/backend, tests unitaires frontend (2/2), tests unitaires backend (3/3), intégration API (4/4), build Docker et santé HTTP (200, `/api/v1/health` renvoie `ok:true`).
- Test de régression ajouté : échec reproduit sur la recherche d'offres (l'offre occupée restait visible pour sa capacité totale).
- Après correction : `npm run lint` backend, reconstruction de l'API Docker et tests d'intégration (5/5 après retrait du test ajouté sur les paiements).
