# MAI Tourisme — phase 4, pages intérieures

## Réalisé

- Catalogue des destinations avec recherche, pays, région, fourchette de prix, durée, tri et pagination de neuf éléments. Le prix utilisé pour le filtre est celui après réduction des offres publiées.
- Fiche destination avec galerie administrable, points d’intérêt, informations pratiques, offres associées, demande de devis et suggestions du même pays. Les champs éditoriaux restent vides tant que l’agence ne les renseigne pas.
- Offres avec galerie, programme, hébergement, inclusions, exclusions, conditions et départs multiples. Chaque nouveau départ porte sa date, sa publication et sa capacité. Les réservations récentes peuvent choisir un départ ; les offres et réservations historiques à date unique continuent de fonctionner.
- Présentation recentrée sur les informations et parcours présents dans le projet, sans histoire ou garantie non validée.
- Pages Billetterie, Hadj et Omra, Voyages et Événementiel enrichies avec leurs programmes ou types de demande ; la billetterie reste une demande suivie, sans confirmation aérienne simulée.
- Contact avec sujet et consentement explicite validés côté client et serveur, horodatage en base, protection antipourriel existante, suivi au back-office et notification facultative si SMTP et `CONTACT_NOTIFICATION_TO` sont configurés.
- Les migrations sont additives ; les données précédentes sont conservées. La partie paiements n’a pas été modifiée.

## Vérifications

- Typage frontend et backend, build Docker et migrations locales : réussis.
- Tests frontend : 3/3. Tests d’intégration API : 12/12, dont consentement, billetterie, capacité par départ, destination filtrée et demande événementielle. Après l’ajout de la galerie des offres, son test ciblé passe également (1/1).
- Le client de test attend le délai annoncé par le rate limiter quand il atteint la limite ; le rate limiting de l’API reste actif.

## Limites

- Les textes institutionnels détaillés, informations réglementaires Hadj/Omra et conditions commerciales doivent être validés par l’agence avant publication.
- La recherche de destinations charge actuellement les destinations publiées puis calcule les filtres prix/durée côté API avant pagination. Une pagination directement en base sera utile quand le catalogue grossira.
- La galerie utilise des URL d’images administrées ; la validation des droits et de la qualité des visuels reste éditoriale.
- La notification de contact utilise SMTP sans file d’attente ; la phase notifications traitera les reprises et échecs. Aucun e-mail n’a été envoyé pendant les tests locaux.
- Le navigateur intégré était indisponible dans cette session : les largeurs d’écran et le parcours clavier restent à contrôler visuellement.
