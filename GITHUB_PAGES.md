# Présentation MAI Tourisme sur GitHub Pages

Le dépôt publie un aperçu visuel à l'adresse `https://yahiafait.github.io/mai-tourism/` via `.github/workflows/pages.yml`. L'aperçu reprend les photos et les principaux écrans de l'application, avec une courte introduction et une navigation adaptée au téléphone. Les pages sont générées depuis `preview/` et les images de `frontend/public/images` par `node scripts/build-pages.mjs`.

Dans les paramètres du dépôt GitHub, ouvrir **Settings → Pages**, puis choisir **GitHub Actions** comme source de publication. Le workflow se déclenche à chaque push sur `main` et peut aussi être lancé manuellement depuis **Actions**. Vérifier le lien affiché par le job de déploiement ; l'adresse ci-dessus suppose le nom de compte et de dépôt actuels.

GitHub Pages ne fait fonctionner ni NestJS, ni PostgreSQL, ni SerpApi. La recherche de vol affiche donc explicitement un message de démonstration et aucun résultat fictif. Les formulaires de demandes, l'authentification et l'administration ne sont pas publiés dans cet aperçu. La clé SerpApi reste hors du dépôt et ne doit jamais être ajoutée au workflow ou au JavaScript du navigateur.
