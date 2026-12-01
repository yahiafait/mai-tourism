# Phase 11 — SEO et performance

Date : 13 novembre 2026.

## Réalisations

- Les pages publiques servent désormais un titre, une description, une URL canonique et des balises Open Graph adaptés à leur URL. Les fiches lisent les titres et descriptions SEO publiés dans le catalogue.
- La réponse HTML contient immédiatement un titre et un résumé lisible. Les catalogues contiennent les liens et descriptions de leurs éléments publiés. L’application interactive remplace cet aperçu après son chargement.
- Les fiches inexistantes répondent en HTTP 404. Les routes privées et de gestion de compte portent `noindex` ; `robots.txt` référence le sitemap avec l’origine publique configurée.
- Les trois photos locales utilisées dans les cartes et les fiches disposent de variantes WebP. Les images des cartes sont chargées à la demande et leurs dimensions sont déclarées.
- `PUBLIC_ORIGIN` est transmis au service web par Compose pour produire des URL publiques correctes. En production, il doit être défini avec l’origine HTTPS réelle.

## Mesures et vérifications

- `hero` : 539 640 octets en JPEG, 301 832 octets en WebP (44 % de moins).
- `istanbul` : 126 064 octets en JPEG, 72 358 octets en WebP (43 % de moins).
- `italie` : 326 747 octets en JPEG, 201 494 octets en WebP (38 % de moins).

Au total, ces trois fichiers passent de 992 451 à 575 684 octets, soit 42 % de moins. Il s’agit du poids des fichiers, pas d’une mesure de temps de chargement.

Le contrôle TypeScript et le build Next.js 16 réussissent. Les quatre tests frontend réussissent. Après reconstruction de Compose, les réponses HTTP des pages d’accueil, de catalogue et de fiches contiennent les titres et URL canoniques attendus ; `/admin` porte `noindex`, une offre inexistante répond en 404, le WebP est servi et `robots.txt` pointe vers le sitemap. Le sitemap contient 17 URL publiées dans cette base locale.

## Limites

La page d’accueil et les pages de service servent un résumé initial ; leurs contenus complets et les formulaires restent dans l’application JavaScript. Les indicateurs Lighthouse et Core Web Vitals n’ont pas été mesurés dans un navigateur avec un environnement réseau représentatif. Une telle mesure est nécessaire avant d’affirmer un gain de vitesse perçu.
