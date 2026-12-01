# Phase 5 — Back-office

## Livré

- Tableau de bord : comparaison des demandes et nouveaux clients avec la période précédente de même durée, actualisation manuelle et indicateurs existants calculés depuis PostgreSQL.
- Demandes : filtres de priorité et d'agent, statut, notes internes, historique des mises à jour, export de toutes les lignes filtrées en CSV ou XLSX (limite de 5 000 lignes).
- Clients : liste paginée, fiches avec historique des demandes et notes internes réservées aux administrateurs.
- Destinations : archivage avec dépublication, champs de titre et description SEO utilisés sur la page publique.
- Accueil et footer : édition des textes, image principale et coordonnées avec brouillon et publication explicite. Le site public affiche uniquement la version publiée.
- FAQ, témoignages, actualités, offres, départs et médias : outils d'administration existants conservés.

La partie paiements n'a pas été modifiée, conformément à la demande. Les textes juridiques et liens sociaux attendront les contenus validés par le propriétaire du site.

## Vérification

- Compilation frontend et backend réussie.
- Migration Prisma appliquée dans Docker ; schéma à jour.
- Tests unitaires : 3/3 réussis.
- Tests d'intégration : 15/15 réussis.
- Site local : HTTP 200 sur `http://localhost:8080`.

## Accès

- Site : http://localhost:8080
- Back-office : http://localhost:8080/admin
- Demandes : http://localhost:8080/admin/demandes
- Clients : http://localhost:8080/admin/clients
- Contenu de l'accueil : http://localhost:8080/admin/accueil

Les comptes de démonstration sont décrits dans le README ; leurs mots de passe restent dans le fichier `.env` local.
