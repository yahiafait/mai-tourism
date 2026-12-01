# MAI Tourisme — contrôle avant livraison

**Date :** 26 novembre 2026  
**Décision :** version de démonstration validée localement ; ouverture de production **en attente** des contrôles d'exploitation ci-dessous.

## Périmètre et méthode

Revue du code et de la configuration, vérification des dépendances de production avec `npm audit --omit=dev`, compilation et tests locaux, puis exécution de la pile QA Docker isolée. Les thèmes suivis sont l'authentification, les droits d'accès, les entrées et fichiers, les secrets, la journalisation et le déploiement, conformément à l'approche de vérification [OWASP ASVS](https://asvs.owasp.org/). Ce contrôle ne constitue pas une certification ASVS ni un test d'intrusion externe.

## Résultats exécutés

| Contrôle | Résultat |
| --- | --- |
| API : TypeScript, compilation, tests unitaires | Réussi ; 9 tests |
| Interface : TypeScript, tests unitaires, build Next.js | Réussi ; 7 tests |
| API : parcours d'intégration sur PostgreSQL QA | Réussi ; 24 tests |
| Site : contrôles HTTP sur la pile QA | Réussi ; 5 tests |
| Arrêt de la pile QA après les tests | Réussi |
| Dépendances de production API | 5 avis modérés ; 0 élevé ; 0 critique |
| Dépendances de production interface | 4 avis modérés ; 0 élevé ; 0 critique |

Les parcours QA couvrent notamment l'inscription, la vérification par email via Mailpit, la connexion, la rotation/révocation de session, les rôles administrateur/agent/client, les données limitées au propriétaire, la réservation, le catalogue, les médias, les traductions et les notifications internes. Les tests HTTP vérifient l'accueil, l'anglais, les fiches publiées, les pages privées et les erreurs 404.

## Sécurité observée

- Le backend exige une session pour les routes privées et applique les contrôles de rôle dans les services. Les tests QA vérifient le refus d'accès pour un client ou un agent non autorisé.
- Les mots de passe sont hachés ; les jetons de rafraîchissement sont stockés sous forme d'empreinte, tournent et peuvent être révoqués. Le cookie est `HttpOnly`, `SameSite=Strict` et `Secure` quand l'origine publique est en HTTPS.
- L'API utilise Helmet, une liste d'origines autorisées, une validation des corps et des limites de débit. L'upload admin est limité à 4 Mo, avec vérification de signature PNG/JPEG/WebP.
- La configuration de production isole PostgreSQL du réseau exposé, fait passer le site par Caddy en HTTPS et lit les secrets principaux depuis des fichiers Docker. Les journaux API ne consignent ni corps ni paramètres de requête.
- La clé SerpApi locale est présente dans `.env`, fichier ignoré par le projet. Sa valeur n'est pas reproduite ici. Comme elle a été communiquée dans la conversation, elle doit être **révoquée puis remplacée** avant livraison, selon la pratique de [rotation des secrets OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).

## Changements réalisés pendant ce contrôle

- Le workflow `.github/workflows/ci.yml` exécute désormais `npm audit --omit=dev --audit-level=high` pour l'API et l'interface ; le seuil a été vérifié localement. Une dépendance de niveau élevé ou critique fait échouer la CI.
- `scripts/qa.ps1` génère des identifiants QA aléatoires lorsqu'ils ne sont pas fournis dans l'environnement, puis restaure l'environnement initial après l'arrêt de la pile. Sa syntaxe et la génération aléatoire ont été vérifiées.

## Avis de dépendances à traiter

`npm audit` signale des avis **modérés** pour NestJS / `file-type` côté API et React Router / `uuid` (via ExcelJS) côté interface. La tentative de `npm audit fix` côté API n'a pas éliminé les avis. Les correctifs proposés pour NestJS et React Router impliquent des versions majeures ; ne pas utiliser `--force` sans migration et tests complets. Le composant `file-type` concerne l'analyse de fichiers malformés ; l'upload du projet limite la taille et les formats, mais cet avis reste ouvert. Le détail est disponible via `npm audit --omit=dev` dans chaque dossier. [Documentation npm audit](https://docs.npmjs.com/getting-started/running-a-security-audit/).

## Conditions avant remise pour mise en production

1. **Secrets :** révoquer la clé SerpApi divulguée et générer une nouvelle clé ; créer des mots de passe uniques pour PostgreSQL, JWT, SMTP et les comptes administrateurs. Ne pas transférer `.env` ni les comptes de démonstration au client.
2. **Emails :** configurer un vrai fournisseur SMTP, puis tester sur staging une inscription, une vérification, une réinitialisation et une notification de demande, en contrôlant aussi la réception côté destinataire. Aucun SMTP réel n'était configuré ; Mailpit valide uniquement le parcours technique.
3. **Staging :** déployer sur un domaine et un hôte de test, confirmer HTTPS, cookies sécurisés, en-têtes, restrictions CORS, santé des conteneurs et affichage sur mobile et ordinateur. Aucun certificat réel ni serveur client n'a été testé ici.
4. **Sauvegarde :** créer une sauvegarde externe chiffrée, exécuter une restauration de contrôle sur un environnement de test et définir la rétention et les alertes.
5. **Dépendances :** examiner les 9 avis modérés, planifier les migrations NestJS / React Router / ExcelJS et faire accepter explicitement le risque restant par le responsable technique avant l'ouverture publique.
6. **Vols :** si la recherche de vols en direct fait partie du périmètre livré, configurer le fournisseur dans l'environnement de production et vérifier une recherche réelle avec quota. `compose.prod.yml` ne transmet actuellement aucune clé SerpApi ou Duffel ; le formulaire de demande manuelle reste disponible.
7. **Exploitation :** exécuter la CI sur le dépôt du client, contrôler les journaux et alertes, puis faire une revue de confidentialité et des contenus contractuels avec la société.

Le passage en production demande une validation sur l'infrastructure réelle après ces étapes. La pile QA locale et les tests automatisés ne peuvent pas prouver la délivrabilité des emails, la restauration sur l'hôte cible ou l'absence de toutes vulnérabilités.
