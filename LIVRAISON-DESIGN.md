# VAVOU Coiffure — Livraison de la refonte visuelle (frontend)

Travail réalisé **en local uniquement**. Pas de commit, de push ni de déploiement. Aucune réservation réelle n'a été envoyée.

## Visualiser le résultat en local

Depuis le dossier du projet :

```bash
python -m http.server 8000 --directory public
```

Puis ouvrir **http://localhost:8000/frontier-preview.html**.

Le formulaire de réservation appelle `/api/planning` en lecture. En local, sans les API Vercel, le formulaire indique « planning indisponible ». C'est le comportement attendu.

## Fichiers à remplacer ou à ajouter (dossier `public/`)

| Fichier | Statut | Rôle |
|---|---|---|
| `frontier-preview.html` | **remplacé** | Page principale : intro validée conservée à l'identique, puis toutes les rubriques |
| `color-lab.html` | **modifié (habillage seulement)** | Basé sur la version publiée. Script du moteur strictement identique (vérifié). Ajouts : feuille `maison-studio.css`, libellé « Importer mon portrait », présélection de la nuance via `?nuance=` |
| `maison.css` | nouveau | Direction artistique complète |
| `maison-ui.mjs` | nouveau | Menus, Studio Couleur (vitrine), comparateurs, catalogue, diagnostic, galerie, animations |
| `maison-studio.css` | nouveau | Habillage sombre et champagne de la page Studio Couleur |
| `credits-photos.html` | nouveau | Page publique des crédits photographiques |
| `images/maison/*.webp` | nouveau (54 fichiers, environ 3,3 Mo) | Nouvelles photographies WebP, plus le masque capillaire de la vitrine Studio Couleur |
| `fonts/*.woff2` + `fonts/OFL-*.txt` | nouveau | Cormorant Garamond et Manrope auto-hébergées, avec leurs licences OFL |

À la racine du projet :
- `CREDITS-PHOTOS.md` : source et licence de chaque photo.
- `LIVRAISON-DESIGN.md` : ce document.
- `captures/` : captures d'écran.

**Non modifiés :** `app.mjs`, `booking-display.mjs`, `style.css`, `motion.css`, `api/`, `worker/`, `gerante-demo.html`, `salon.*`, `index*.html`, ainsi que toute la logique de réservation, de tarifs et de disponibilités.

## Ordre des rubriques

1. Introduction validée : fond sombre, courbes champagne, « La beauté en mouvement », bouton « Entrer dans l'univers VAVOU ».
2. **Studio Couleur**, immédiatement après l'introduction :
   - deux portraits, brune et cuivrée ;
   - les 18 pastilles réparties en trois collections ;
   - l'indication de la nuance sélectionnée et un réglage d'intensité ;
   - un aperçu teinté en direct avec curseur avant/après ;
   - le bouton « Importer mon portrait », qui ouvre le Studio avec la nuance déjà choisie.
3. Index des univers (aperçu photo au survol).
4. L'univers VAVOU : panorama en parallaxe, citation de la fondatrice tirée du SPEC, mosaïque de détails.
5. Les rituels : 7 cartes illustrées construites à partir des prestations, durées et tarifs d'`app.mjs`, avec filtres et un bouton « Réserver ce rituel » qui présélectionne la prestation. Suivies de la bande « Soins capillaires ».
6. Les signatures : trois pôles et six profils.
7. La parenthèse : cappuccino, fauteuil, lumière, céramiques.
8. Le miroir des envies : mosaïque asymétrique de 7 photos, effets de survol et visionneuse plein écran.
9. Les métamorphoses : 4 comparateurs à curseur (coupe, coloration, style, soin), avec un avertissement « illustration ».
10. L'atelier des saisons (automne-hiver, trois nuances à essayer).
11. Mon diagnostic : trois questions qui orientent vers un rituel existant. Rien n'est enregistré ni envoyé.
12. Les secrets VAVOU : conseils généraux.
13. Le journal VAVOU : deux articles internes et un « à paraître ».
14. Privilèges : attentions déjà disponibles, puis le Cercle et Mon espace beauté signalés « En préparation » et « À venir ».
15. Votre visite : horaires, jour courant mis en avant, déroulé.
16. Bandeau final et pied de page complet.

## Équipe : changement demandé en cours de mission

Conformément à votre demande, la vitrine n'utilise plus les anciens portraits (`motion-photos/`) ni les anciens prénoms. Elle présente six **profils fictifs**, illustrés par des photos libres Pexels et clairement signalés « Profil fictif » :

- Margaux et Inès : Coupe & Brushing ;
- Léonie et Célia : Couleur & Technique ;
- Matthias et Raphaël : Barbier.

Aucune coordonnée personnelle n'est affichée.

⚠️ **Point à valider :** le menu « Coiffeur » du formulaire de réservation et le récapitulatif affichent toujours les prénoms d'origine. Ils viennent de `booking-display.mjs`, qui alimente la logique de réservation et les envois vers Airtable et Make. Ce fichier est hors périmètre, je ne l'ai donc pas modifié.

## Bilan des tests frontend (Playwright / Chromium)

33 vérifications automatiques, **33 réussies** :

**Menus (ordinateur)**
- Ouverture au survol et au clic.
- Un seul menu ouvert à la fois.
- Fermeture à la sortie de la souris, au clic extérieur, à la touche Échap et après la sélection d'une rubrique.

**Navigation et liens**
- Toutes les ancres de la page existent.
- Aucune ressource en erreur.

**Mobile (iPhone 13) et tablette (iPad Mini)**
- Menu plein écran en accordéon, qui se ferme après sélection.
- Aucun défilement horizontal.

**Studio Couleur**
- 18 pastilles présentes.
- La sélection met à jour le libellé et le lien vers le Studio.
- La page Studio présélectionne la nuance passée dans l'adresse.

**Rituels et réservation**
- 7 cartes construites, tarifs conformes (42, 28, 25, 55, 95, 18 et 40 €).
- Les filtres fonctionnent.
- Le bouton de réservation présélectionne la prestation.

**Autres modules**
- Le diagnostic renvoie la bonne suggestion.
- La visionneuse s'ouvre et se ferme.
- Toutes les images se chargent.

**Sécurité et erreurs**
- Les appels `/api/*` ont été interceptés. Seuls deux GET `/api/planning` en lecture ont eu lieu, **aucun POST**.
- Aucune erreur JavaScript, ni sur la page principale ni dans le Studio Couleur.

**Accessibilité et performances**
- Navigation au clavier, attributs `aria-expanded`, textes alternatifs et lien d'évitement.
- Respect de `prefers-reduced-motion`.
- Images WebP en chargement différé, polices préchargées.

## Remarques

- Les photos d'ambiance, d'inspiration, de prestations et de l'équipe sont des **illustrations**. Elles sont signalées comme telles sur la page et sur `credits-photos.html`.
- `facade.webp`, visuel existant, est utilisé dans « Votre visite » avec la mention « visuel d'illustration ».
- `scripts/build.mjs` (ancien empaquetage V0) lit `public/` sans gérer les sous-dossiers. Il échouait donc déjà sur `motion-photos/`, et c'est aussi le cas pour `images/` et `fonts/`. Il ne concerne pas l'hébergement Vercel, qui sert directement `public/`.
