# CLAUDE CODE — VAVOU COIFFURE V2 — TRAVAIL LOCAL UNIQUEMENT

Tu travailles sur une copie locale, sans accès en écriture à GitHub, Vercel, Make ni Airtable.

## À LIRE IMPÉRATIVEMENT AVANT DE CODER
Ce ZIP contient une archive locale antérieure de VAVOU V2, PAS un export certifié du tout dernier code du site. La nouvelle page Frontier (fichier `public/frontier-preview.html`) et les dernières améliorations de navigation ne sont PAS présentes dans cette archive.

La référence visuelle déjà approuvée est disponible en lecture à :
https://vavou-reservation-v2.vercel.app/frontier-preview.html

Si tu disposes d'un accès réseau, récupère le HTML public de cette page pour travailler sur la version approuvée. Vérifie ses dépendances CSS/JS et utilise les ressources locales de ce dossier. Sinon, demande à l'utilisatrice la version récente du fichier `public/frontier-preview.html` avant de changer l'introduction ou les menus.

NE remplace JAMAIS le frontend actuel en production par les anciens fichiers de ce ZIP : plusieurs fichiers sont antérieurs aux modifications publiées. Ne fais ni push, ni commit, ni pull request, ni déploiement ; l'utilisatrice fera seule la mise à jour après validation.

## Mission
Poursuivre la refonte purement visuelle de VAVOU en conservant l'introduction Frontier sombre (courbes champagne animées, « La beauté en mouvement »), logo VAVOU, navigation premium en haut, et Studio Couleur immédiatement après l'introduction.

Refondre les sections suivantes, avec photographies VRAIMENT nouvelles, variées, légalement réutilisables et des compositions uniques :
- L'univers VAVOU — salon luxueux ;
- Les rituels — coupes, soins, prestations ;
- Les signatures — portraits des vrais membres de l'équipe (ne pas les remplacer par des portraits générés) ;
- Studio Couleur — portraits et 18 nuances, sans toucher au moteur de simulation ;
- La parenthèse — café et détente ;
- Le miroir des envies — mosaïque d'inspirations capillaires ;
- Les métamorphoses — avant/après, légendés comme illustrations si fictifs ;
- Les privilèges — univers premium sans promesses commerciales inventées.

Palette : #171310, #342B24, #D6CABE, #F6F1E9, #A18A72, #86725F, #C9AC86.

Conserver les menus La maison, Votre beauté, Inspirations, Privilèges, Réserver mon instant ; fermer les menus à la sortie de la souris, au clic extérieur et à la sélection, sans superposition.

## Périmètre strict
NE PAS TOUCHER aux répertoires `api/`, `worker/`, ni aux fichiers de réservation/planification, aux variables d'environnement, aux données, au système de réservation, au simulateur de coloration, aux webhooks, aux emails, à l'espace gérante, à Make ou Airtable. Les vraies prestations, équipes, durées et prix doivent être conservés.

Travaille uniquement en local dans les pages frontend, styles et ressources visuelles. Teste visuellement en local sans provoquer de réservation ni de requête Make. À la fin, donne la liste exacte des fichiers à remplacer ou ajouter, leurs licences photo, et attends que l'utilisatrice publie elle-même sur GitHub.

IMPORTANT : tu ne dois pas utiliser le site https://vavou-coiffure.pages.dev/essayer comme référence, ni le copier ou le modifier.
