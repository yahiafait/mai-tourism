# Démonstration Render depuis le dépôt GitHub

Le fichier `render.yaml` configure deux services Web et une base PostgreSQL à partir du même dépôt `yahiafait/mai-tourism`. Le service Web sert l'interface Next.js et relaie `/api` vers l'API NestJS. La base reçoit le catalogue de démonstration au démarrage ; les offres et prix de ce catalogue sont explicitement indicatifs. Aucun compte administrateur de démonstration n'est créé.

## Mise en ligne

1. Pousser `render.yaml` et les changements associés dans le dépôt GitHub.
2. Dans [Render](https://dashboard.render.com/), créer **New → Blueprint**, connecter le dépôt `yahiafait/mai-tourism`, puis choisir `render.yaml` sur la branche `main`.
3. Au moment de la création, renseigner `SERPAPI_API_KEY` dans le champ secret de Render. Ne pas recopier la clé dans GitHub, dans `render.yaml` ou dans une issue. Utiliser une nouvelle clé si l'ancienne a été partagée dans une conversation.
4. Lancer la création et attendre que `mai-tourisme-api`, `mai-tourisme-web` et `mai-tourisme-db` soient opérationnels. Ouvrir l'URL HTTPS du service `mai-tourisme-web` affichée par Render.
5. Vérifier `/`, `/destinations`, `/billetterie`, `/api/v1/health` et `/api/v1/flights/status`. La dernière route doit indiquer `liveAvailable: true` et `serpapi: enabled` avant une recherche de vol.

Les modifications poussées sur `main` ne sont déployées qu'après réussite de la CI. La clé SerpApi reste dans les variables d'environnement privées de Render. Le plafond local de recherches fournisseur est de 100 par mois. Les prix SerpApi sont des résultats de recherche indicatifs ; l'agence confirme le tarif et la disponibilité avant toute proposition.

## Limites de cette démonstration gratuite

Render arrête les services Web gratuits après une période d'inactivité ; la première ouverture peut être lente. La base PostgreSQL gratuite expire après 30 jours et ne dispose pas de sauvegardes gérées. Cette configuration sert à présenter l'application, pas à conserver durablement des demandes clients. L'envoi d'e-mails n'est pas configuré ; l'inscription avec validation par e-mail et la newsletter ne sont donc pas prêtes pour un usage public réel. Pour une mise en production, choisir une base durable avec sauvegardes, configurer un fournisseur d'e-mails et retirer `DEMO_PREVIEW=1` après publication de contenus validés.

Si Render ne résout pas les URLs croisées des deux services lors de la première synchronisation, définir dans le tableau de bord `PUBLIC_ORIGIN` de l'API avec l'URL HTTPS du service Web et `API_INTERNAL_ORIGIN` du service Web avec l'URL HTTPS de l'API, puis relancer les déploiements. Les URLs doivent être celles réellement attribuées par Render.
