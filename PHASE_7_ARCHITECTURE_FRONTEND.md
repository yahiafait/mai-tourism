# Phase 7 — Architecture frontend

## Organisation

- `src/main.tsx` ne contient plus que le démarrage de l'application : 14 lignes au lieu de 210.
- `src/app/Layout.tsx` porte le routage et le cadre du site ; `src/app/config.ts` regroupe la navigation et les services ; `src/app/query.ts` centralise le client TanStack Query et la session.
- `src/screens/Home.tsx`, `Catalogue.tsx` et `Service.tsx` isolent les pages publiques, le catalogue, les fiches et les formulaires.
- `src/features/auth/Account.tsx` isole l'authentification et l'espace client.
- Les écrans sont chargés à la demande avec `React.lazy` et `Suspense`. Les composants et formulaires partagés restent dans `src/components` et `src/forms.ts`.
- Après l'envoi d'une demande, l'historique client est actualisé via sa clé de requête actuelle.

Le dossier `screens` évite le conflit entre `src/pages` et le routage `app` de Next.js. React Router et TanStack Query sont conservés. La partie paiements n'a pas été modifiée.

## Vérification

- Build Next.js et vérification TypeScript stricte réussis localement et dans Docker.
- 3 tests frontend réussis.
- HTTP 200 sur `/`, `/offres`, `/contact`, `/espace-client` et `/admin`, ainsi que sur trois fichiers JavaScript générés.
- Le contrôle visuel automatisé n'a pas pu être exécuté : l'hôte navigateur était indisponible et le contrôle Windows a expiré avant l'ouverture de la fenêtre.

Site local : http://localhost:8080
