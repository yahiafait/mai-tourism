# Phase 15 — tests et assurance qualité

Date : 14 novembre 2026.

## Changements

- `compose.qa.yml` lance un environnement distinct sur `http://localhost:18080`. Sa base PostgreSQL est en mémoire et disparaît à l’arrêt ; elle ne partage aucun volume avec le site local.
- `scripts/qa.ps1` construit cet environnement, applique les migrations au démarrage, charge le seed, exécute les tests API et HTTP, puis arrête les conteneurs QA. L’option `-KeepRunning` permet de garder le site ouvert pour une inspection manuelle.
- Les tests d’intégration API refusent désormais de s’exécuter sans `TEST_API_URL` local et `TEST_ALLOW_MUTATIONS=1`. Cette protection rend explicite le fait qu’ils créent et modifient des données.
- Quatre tests HTTP vérifient le rendu serveur des pages publiques et des fiches, les langues FR/EN, le retour au français d’un ancien cookie arabe, `noindex` pour l’aperçu anglais et les pages privées, les routes 404, `robots.txt` et le sitemap.
- Deux tests ciblent les messages d’erreur réseau et API. L’interface anglaise affiche maintenant des messages anglais pour la perte de connexion, l’expiration de session, les droits insuffisants et les principales erreurs de saisie.

## Résultats exécutés

- Backend : 5 tests unitaires réussis.
- Frontend : 7 tests unitaires réussis.
- API sur le bac QA : 19 tests d’intégration réussis.
- Site sur le bac QA : 4 tests HTTP réussis.
- Vérifications TypeScript frontend et backend, build Next.js et migration Prisma : réussis.
- Conteneurs QA arrêtés après la campagne. Le site local sur le port 8080 et sa base restent séparés.

## Limites et anomalies à suivre

- Les interactions dans un vrai navigateur, les cinq largeurs d’écran et la navigation au clavier n’ont pas pu être automatisées dans cette session : l’accès au navigateur était indisponible. Les tests CSS existants contrôlent les grilles, mais ne remplacent pas une vérification visuelle.
- Aucun SMTP réel n’est configuré pour tester la réception d’e-mails. Le chiffrement, les notifications internes et les parcours API ont été testés ; la livraison SMTP de bout en bout reste à valider sur un environnement de staging.
- Pendant le build, `npm ci` a signalé 4 avis de sévérité modérée dans le frontend et 5 dans le backend. Ces avis nécessitent une analyse des dépendances avant une mise en production ; aucune mise à niveau majeure n’a été appliquée dans cette phase.
- La suite API attend environ une minute pendant le test de limitation de débit de la newsletter. Cette attente est volontaire et vérifie le comportement réel du service.
