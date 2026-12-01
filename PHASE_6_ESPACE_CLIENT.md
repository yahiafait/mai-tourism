# Phase 6 — Espace client

## Livré

- Navigation dédiée avec vue d'ensemble, demandes, réservations et profil ; barre latérale sur ordinateur et navigation adaptée au mobile.
- Historique paginé des demandes et filtre des réservations, avec statut, date de création, dernière mise à jour et détail de chaque demande.
- Profil : modification du nom et du téléphone. L'adresse e-mail reste affichée en lecture seule afin d'éviter un changement sans vérification d'identité.
- Inscription, connexion, vérification d'e-mail, oubli et réinitialisation du mot de passe, ainsi que déconnexion sécurisée : parcours existants conservés et intégrés à l'espace client.
- Confidentialité : les nouveaux endpoints recherchent toujours les demandes par `clientId` issu de la session ; les notes internes ne sont pas renvoyées au client.

La partie paiements n'a pas été modifiée.

## Vérification

- Compilation frontend et backend réussie.
- Migration Prisma appliquée ; schéma PostgreSQL à jour.
- 16 tests d'intégration réussis, dont un test dédié au profil et à l'accès au détail des demandes.
- Page locale : HTTP 200 sur `http://localhost:8080/espace-client`.

## Accès

http://localhost:8080/espace-client
