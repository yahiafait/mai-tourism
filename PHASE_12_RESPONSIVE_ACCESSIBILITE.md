# Phase 12 — responsive et accessibilité

Date : 13 novembre 2026.

## Corrections

- La dernière règle de grille de la recherche écrasait les règles tablette : six colonnes restaient actives à 768 et 1024 px. La cascade définit maintenant trois colonnes à ces largeurs, deux à 580 px et une à 390 px.
- Les tableaux de gestion, déjà défilants, ont une région nommée et accessible au clavier. Leur conteneur est limité à la largeur disponible.
- Les erreurs des formulaires de demande et de compte sont associées aux champs par `aria-describedby`, avec `aria-invalid` et un message textuel. Les champs obligatoires sont indiqués comme tels.
- Le menu mobile se ferme avec Échap et rend le focus au bouton. Après une navigation interne, le focus passe au contenu principal ; le lien « Aller au contenu » reste disponible.
- Le carrousel de témoignages et le groupe de vignettes ont un rôle explicite pour leurs noms accessibles.
- Le texte d’exemple des champs utilise maintenant une couleur plus contrastée. Les contrastes calculés pour le corps, le texte secondaire, les liens, le bouton principal et les messages d’erreur sont au moins de 5,6:1 sur leurs fonds respectifs.
- L’en-tête du contenu initial côté serveur passe en colonne sur petit écran.

## Vérifications

Le test de cascade CSS couvre 320, 375, 768, 1024 et 1440 px pour la recherche, les filtres et les cartes. Les cinq tests frontend passent, de même que le contrôle TypeScript et le build Next.js. Les contrastes cités ont été calculés selon la formule des luminances relatives.

Le contrôle visuel du navigateur n’a pas abouti : le navigateur connecté était indisponible et le contrôle Edge a expiré. Ces tests ne prouvent donc pas l’absence de tout débordement horizontal ni la compatibilité avec un lecteur d’écran. Une vérification manuelle sur ces cinq largeurs, avec navigation clavier et lecteur d’écran, reste nécessaire avant de déclarer la conformité WCAG 2.2 AA. Les critères utilisés sont décrits par le [W3C pour le reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html), le [focus visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible) et [l’identification des erreurs](https://www.w3.org/WAI/WCAG22/Understanding/error-identification).
