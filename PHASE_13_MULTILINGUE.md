# Phase 13 — préparation multilingue

Date : 14 novembre 2026.

## Livré

- Deux dictionnaires séparés structurent les libellés de l’interface : français et anglais. Un bouton FR/EN dans la barre de navigation reste visible sur mobile, conserve le choix pendant un an dans un cookie et synchronise `lang` sur le document.
- Les prix en MAD et les dates utilisent la locale sélectionnée (`fr-MA` ou `en-US`). Le changement de langue recharge les contenus publics actifs.
- Le CMS permet de rédiger des brouillons anglais pour l’accueil, les destinations, les offres, les articles, les FAQ et les témoignages. Un clic de publication exige une confirmation de relecture et tous les champs obligatoires. Les brouillons ne sont jamais servis au public.
- L’API choisit une traduction publiée selon `Accept-Language`. Si elle manque, elle sert le texte français et indique `contentLanguage: fr`. Les contenus supprimés effacent leurs traductions associées.
- Le HTML initial reçoit la langue du cookie. L’aperçu anglais porte `noindex` et sa métadonnée indique qu’il s’agit d’une traduction en préparation. Les contenus encore français sont marqués avec `lang="fr"` dans les principaux parcours publics.
- À la demande du propriétaire du projet, l’arabe a été retiré du sélecteur, des dictionnaires, des formats, du RTL et du CMS. L’API rejette les traductions arabes, et une migration les supprime et limite la table aux traductions anglaises.

## Vérifications

Les compilations TypeScript frontend et backend réussissent. Les cinq tests frontend et les dix-huit tests d’intégration API réussissent, dont un parcours couvrant brouillon, refus de publication sans relecture, publication anglaise, refus d’une traduction arabe et retour au français. Les réponses HTTP locales sont vérifiées pour `fr`, `en` et un ancien cookie `ar` ; ce dernier revient au français.

## Avant une publication multilingue officielle

Les principales pages publiques, les filtres, les formulaires, la newsletter et l’espace client affichent maintenant leurs commandes en anglais. L’accueil utilise un texte générique anglais quand aucun contenu anglais n’est publié. Les descriptions des offres, destinations, actualités, FAQ et témoignages restent en français jusqu’à publication d’une traduction relue. Il faut faire relire ces textes par l’équipe métier, puis donner à l’anglais une URL distincte avec un lien `hreflang` avant son indexation. Le sélecteur indique donc un aperçu anglais, pas encore une version éditoriale officielle complète.

L’usage asynchrone du cookie côté serveur suit la [documentation Next.js](https://nextjs.org/docs/app/api-reference/functions/cookies).
