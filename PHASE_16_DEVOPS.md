# Phase 16 — déploiement et exploitation

Date : 14 novembre 2026.

Cette phase prépare le déploiement. Aucun serveur de production n'a été configuré ou démarré. Le développement reste sur `compose.yml`, les tests sur `compose.qa.yml`, et staging/production utilisent chacun `compose.prod.yml` avec un projet Compose, un hôte, un domaine et des secrets distincts.

## Préparer un hôte staging ou production

1. Installer Docker avec Compose v2, autoriser les ports entrants 80 et 443 et pointer le DNS du domaine vers cet hôte. Prévoir un hôte par environnement, car chaque proxy occupe ces ports.
2. Copier le projet sur l'hôte. Copier `.env.production.example` vers `.env.production` et renseigner `SITE_DOMAIN`, `MAIL_FROM`, `CONTACT_NOTIFICATION_TO` et, si validé, le numéro WhatsApp. Ce fichier ne contient aucun mot de passe.
3. Créer trois fichiers de secrets hors du dépôt : `DB_PASSWORD_FILE` (chaîne aléatoire hexadécimale), `JWT_SECRET_FILE` (au moins 32 caractères aléatoires) et `SMTP_URL_FILE` (URL SMTP du fournisseur). Les chemins sont relatifs au dossier du projet dans l'exemple. Limiter leur lecture aux personnes et processus nécessaires. Ne jamais placer de vrais secrets dans `.env.production.example`, Git ou les journaux.
4. Préparer une sauvegarde externe chiffrée et une rétention adaptée avant de charger des données réelles. Le volume PostgreSQL local ne constitue pas une sauvegarde.

Exemple PowerShell pour générer les deux secrets aléatoires :

```powershell
$dbSecret = [BitConverter]::ToString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32)).Replace('-', '').ToLowerInvariant()
$jwtSecret = [BitConverter]::ToString([Security.Cryptography.RandomNumberGenerator]::GetBytes(48)).Replace('-', '').ToLowerInvariant()
[IO.File]::WriteAllText('secrets/db_password', $dbSecret)
[IO.File]::WriteAllText('secrets/jwt_secret', $jwtSecret)
```

Créer séparément `secrets/smtp_url` avec l'URL SMTP réelle, puis appliquer des permissions système adaptées. La base est privée sur le réseau interne Compose. Seul Caddy publie des ports. Caddy utilise le domaine pour gérer HTTPS et conserve ses données de certificat dans `caddy_data`.

## Mise en service manuelle

Depuis la racine du projet, sur l'hôte désigné :

```powershell
docker compose --env-file .env.production -f compose.prod.yml -p mai-production config --quiet
docker compose --env-file .env.production -f compose.prod.yml -p mai-production build
docker compose --env-file .env.production -f compose.prod.yml -p mai-production up -d
docker compose --env-file .env.production -f compose.prod.yml -p mai-production ps
docker compose --env-file .env.production -f compose.prod.yml -p mai-production logs --tail=100 api proxy
```

Utiliser un autre nom de projet, domaine, hôte et secrets pour staging. L'entrée API applique `prisma migrate deploy` après que PostgreSQL est prêt. Le proxy attend les contrôles de santé de l'API et du site. Après démarrage, vérifier `https://DOMAINE/`, `https://DOMAINE/api/v1/health`, une inscription et un envoi SMTP sur staging. Créer le premier administrateur avec les variables temporaires `INITIAL_ADMIN_EMAIL` et `INITIAL_ADMIN_PASSWORD` selon le README, puis retirer ces variables.

Avant toute mise à jour avec migration, produire et tester une sauvegarde, puis examiner la migration Prisma et son effet sur les données. `migrate deploy` n'annule pas automatiquement une migration incompatible.

## Sauvegarde et restauration

Sur l'hôte Windows, le script crée une archive PostgreSQL au format custom, vérifie que `pg_restore` peut la lire et compare son SHA-256 après copie :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/backup-db.ps1 -ComposeFile compose.prod.yml -Project mai-production -OutputDirectory D:/sauvegardes/mai
```

Le script suppose que le projet Compose est lancé avec le même nom. Conserver une copie hors de l'hôte, chiffrée et surveillée. Planifier son exécution et contrôler les échecs dans le système de supervision de l'hôte. Le contrôle de restauration fourni opère **uniquement sur QA** : démarrer la pile QA, y charger le seed, lancer `scripts/backup-db.ps1` avec les paramètres QA, puis `scripts/restore-check-qa.ps1 -BackupPath CHEMIN`. Ce dernier restaure dans une base temporaire QA, vérifie trois tables, puis supprime cette base temporaire.

Pour restaurer une production après incident : arrêter les écritures applicatives, garder une copie de la base actuelle, créer une base/volume de remplacement sur un hôte de secours, restaurer l'archive avec `pg_restore --exit-on-error --no-owner --no-acl`, vérifier les comptes et demandes, puis basculer l'application. Ne jamais lancer la restauration QA sur la base de production.

## Retour arrière et surveillance

Conserver la version précédente du code et des images ainsi que la sauvegarde prise avant migration. En cas d'échec, revenir au code précédent. Si le schéma a changé de façon incompatible, restaurer la sauvegarde dans une nouvelle base avant de relancer l'ancienne version ; prévoir les écritures intervenues entre la sauvegarde et l'incident.

Les services `db`, `api` et `web` ont des contrôles de santé et une politique de redémarrage. Les journaux Docker sont limités en taille ; l'API enregistre méthode, route, statut, durée et identifiant de requête, sans corps ni paramètres d'URL. `X-Request-Id` permet de retrouver une erreur côté serveur. Vérifier régulièrement `docker compose ... ps`, les logs, l'espace disque, le taux d'échec SMTP et l'état de `GET /api/v1/health`. Raccorder ces signaux et le succès des sauvegardes à l'outil de supervision choisi avant l'ouverture publique.

## CI et état de validation

`.github/workflows/ci.yml` lance les types, les tests unitaires, le build et l'intégration sur une base QA jetable lors des pushes et pull requests. Les secrets QA sont générés pour chaque exécution. Le workflow n'utilise aucune clé de production et ne déploie pas. La livraison continue vers staging/production reste à raccorder au dépôt et à l'hôte retenus, après revue et validation explicite de la mise en production.

Vérifié localement : syntaxe Compose et Caddy, lecture des secrets par l'utilisateur non privilégié de l'API, migrations et contrôles de santé dans une pile de production simulée, puis réponse 200 de l'accueil et de l'API avec une base vierge. Le rendu serveur accepte désormais la réponse vide du contenu d'accueil avant sa première publication. La sauvegarde QA a passé sa vérification SHA-256 et sa restauration (`3|3|3` lignes dans les tables contrôlées). Les 20 tests API et 4 tests HTTP du site passent dans la pile QA. Les deux piles temporaires ont été arrêtées et leurs volumes de test supprimés. La CI GitHub, l'obtention d'un certificat réel, le SMTP réel et les alarmes externes ne peuvent être validés sans dépôt distant, domaine, serveur et fournisseur configurés.
