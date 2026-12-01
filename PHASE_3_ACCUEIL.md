# MAI Tourisme — phase 3, page d’accueil

## Réalisé

- Header sticky avec un menu de services accessible au clavier, indicateur de page active et menu mobile conservé.
- Hero avec l’image locale chargée via `next/image`, titre et actions principales. La recherche transmet destination, service, date minimale, nombre de voyageurs et budget à l’API existante.
- Destinations, offres et témoignages affichés depuis les contenus publiés en base. Les cartes d’offres présentent leur prix remisé, leur date et le nombre réel de places restantes au moment de la requête.
- Trois avantages décrivent des fonctions effectivement présentes dans l’application, sans statistique commerciale inventée.
- Carrousel manuel des témoignages approuvés, sans défilement automatique, avec contrôles et annonce accessible.
- Newsletter avec accord explicite, prévention des doublons par adresse unique et lien de désinscription à jeton. La migration ajoute `consentedAt`, `unsubscribeHash` et `source` sans supprimer les anciens enregistrements ; ceux-ci gardent `consentedAt` vide tant qu’aucun accord nouveau n’est donné.
- Footer enrichi de liens vers les services, sans liens sociaux ou documents légaux non validés.

## Vérifications

- Typage TypeScript frontend et backend : réussi.
- Build Docker frontend et backend : réussi ; migration appliquée sur l’instance locale.
- Tests frontend : 2/2. Tests d’intégration API : 7/7, dont consentement, doublon, désinscription et prix remisé.
- HTTP local : accueil, page de désinscription et image optimisée répondent 200 ; la santé API retourne `ok:true`.

## Limites à traiter ensuite

- Les textes des mentions légales, de confidentialité, des CGV et les réseaux sociaux restent en attente des éléments validés annoncés par le propriétaire du projet.
- L’inscription newsletter enregistre l’accord et fournit un lien de désinscription conservé dans le navigateur. Aucun e-mail de confirmation ni campagne n’est envoyé : cela demande la configuration SMTP et un parcours de confirmation par e-mail avant une utilisation publique.
- Les témoignages ne s’affichent que si un administrateur en publie ; aucun témoignage fictif n’a été ajouté.
- Le navigateur intégré était indisponible dans cette session. Les largeurs d’écran et la navigation clavier n’ont pas encore fait l’objet d’une vérification visuelle instrumentée.
