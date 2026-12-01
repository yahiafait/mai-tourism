# Phase 14 — notifications et communication

Date : 14 novembre 2026.

## Livré

- Une notification interne est enregistrée avec chaque nouvelle demande pour les administrateurs et, si la demande appartient à un compte, pour le client. Une affectation notifie l’agent choisi ; un changement de statut notifie le client. Les notifications sont liées à la demande et supprimées avec elle.
- La boîte de réception est disponible dans l’espace client et le back-office. Chaque utilisateur ne voit et ne marque comme lues que ses propres notifications. Le nombre de messages non lus est actualisé toutes les 30 secondes.
- Les e-mails de contact, de nouvelle réservation, d’affectation, de confirmation et d’annulation passent par une file persistante lorsque SMTP est configuré. Les e-mails de vérification d’adresse et de réinitialisation du mot de passe y passent aussi ; leurs liens sont chiffrés dans la base avec AES-256-GCM.
- Le traitement reprend les travaux interrompus et limite les envois à cinq tentatives automatiques, avec délai croissant. Le back-office présente le statut de livraison et permet à un administrateur de relancer un échec définitif. Le corps du message n’est pas exposé par l’API de suivi.
- Au démarrage, les messages placés en file avant l’ajout du chiffrement sont chiffrés en place, sans modifier leur statut ni leur destinataire.
- Les créations de demande, notifications et e-mails sont transactionnelles. Les statuts `SENT` ne sont enregistrés qu’après confirmation de l’envoi par le serveur SMTP.

## Vérifications

- Migration versionnée `20261115000000_notifications` appliquée sur l’instance locale par Docker Compose.
- TypeScript frontend et backend, tests unitaires et 19 tests d’intégration API réussis. Le nouveau parcours vérifie les destinataires, la lecture personnelle, l’affectation et l’absence de notification lors d’une simple note interne.
- Le test de chiffrement vérifie que le lien de vérification n’apparaît pas en clair dans la file et qu’une modification du contenu est détectée.
- Les dix messages de démonstration créés localement avant la configuration SMTP ont été conservés, chiffrés et placés en échec révisable pour éviter leur envoi tardif. Aucun contenu de message n’a été affiché pendant le contrôle.

## Limites

L’envoi SMTP réel n’a pas été testé faute de serveur SMTP configuré dans l’environnement local. Sans `SMTP_URL` et `MAIL_FROM`, les notifications internes fonctionnent, mais aucun e-mail n’est créé. L’envoi est au moins une fois : une interruption entre l’acceptation SMTP et la mise à jour de la base peut produire un doublon. Conserver `JWT_SECRET` pendant la durée de vie des e-mails en file, car cette clé sert aussi à déchiffrer leur corps. WhatsApp reste une intégration future.
