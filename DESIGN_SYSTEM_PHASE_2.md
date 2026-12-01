# MAI Tourisme — design system, phase 2

La palette est une interprétation provisoire des deux logos fournis. Elle doit être comparée à la charte officielle avant publication institutionnelle. Les images `logo-color.png` et `logo-white.png` sont conservées sans modification.

## Fondations

- Couleurs : bleu profond `--navy` / `--navy-deep`, bleu pétrole `--teal` / `--teal-dark`, orange `--orange`, surfaces claires et textes `--muted`.
- Typographie : pile locale Segoe UI, Inter, system-ui ; titres à fort contraste et interlignage court, texte courant à 1,6.
- Espacements : échelle `--space-1` à `--space-7` ; largeur de contenu limitée à 1260 px.
- Formes : rayons `--radius-sm`, `--radius`, `--radius-lg` ; bordures sobres et ombre légère.
- États : focus visible, survol et pression des boutons, erreurs, succès et chargement. Les animations sont désactivées avec `prefers-reduced-motion`.

## Composants réutilisables

- `frontend/src/components/feedback.tsx` : erreur accessible et état de chargement annoncé.
- `frontend/src/components/public.tsx` : introduction de page et carte de contenu utilisée pour destinations, offres et actualités.

La feuille `frontend/src/style.css` centralise les tokens et les règles de présentation. Les sections apparaissent progressivement à l'écran via `IntersectionObserver`, avec affichage immédiat si l'utilisateur préfère réduire les animations.

## Limites de cette phase

Cette phase harmonise les éléments existants. Les contenus de la page d'accueil, le catalogue et la structure détaillée du back-office relèvent des phases suivantes. Le rendu navigateur n'a pas pu être inspecté automatiquement dans cette session, car l'hôte du navigateur intégré était indisponible ; les vérifications effectuées portent sur le build, le typage, les tests et la réponse HTTP locale.
