# VAVOU Coiffure | SPEC V0

Le salon est ouvert du mardi au samedi, de 9 h à 19 h. Vavou, 34 ans, l’a fondé et le dirige. Son énergie, le funk et le disco donnent le ton de l’interface. Le corail `#EE6F51` apporte de la chaleur et le vert sauge `#8FA88A` adoucit la page. La phrase du salon est « Un salon qui ne rit pas, c’est un salon qui ne coupe pas bien. »

## Résultat attendu

Le client peut choisir une prestation, un coiffeur ou « Peu importe le coiffeur », une date et une heure, puis indiquer son nom, son téléphone et son e-mail. La soumission enregistre la demande dans le navigateur. Dans la page « Espace salon », Vavou voit immédiatement une nouvelle ligne avec le créneau, la prestation, le coiffeur attribué, les coordonnées et le tarif.

Critère de validation V0 : faire une réservation devant Vavou et retrouver la ligne correspondante dans l’Espace salon, même après actualisation.

## Catalogue et tarifs publics

| Prestation | Durée | Tarif de base | Pôles compatibles |
|---|---:|---:|---|
| Coupe femme | 45 min | 42 € | Coupe & Brushing |
| Coupe homme | 30 min | 28 € | Coupe & Brushing, Barbier |
| Brushing | 30 min | 25 € | Coupe & Brushing |
| Couleur racine | 1 h 15 | 55 € | Couleur & Technique |
| Balayage | 2 h 30 | 95 € | Couleur & Technique |
| Coupe barbe | 20 min | 18 € | Barbier |
| Coupe + barbe | 45 min | 40 € | Barbier |

Le supplément de 10 € s’applique uniquement à Couleur racine et Balayage si le client indique que ses cheveux dépassent les omoplates. La durée reste celle de la prestation. Le récapitulatif présente le tarif final avant la soumission.

## Parcours client

1. Choisir une prestation et voir son prix, sa durée et les pôles compatibles.
2. Choisir un coiffeur compatible ou laisser le salon attribuer un coiffeur disponible.
3. Sélectionner une date et un horaire disponible.
4. Renseigner le nom, le téléphone et l’e-mail. Pour la démo, utiliser des coordonnées fictives.
5. Envoyer la demande, puis afficher son récapitulatif avec la mention « Demande enregistrée ».

## Modèle de données de la réservation V0

| Champ | Type | Règle |
|---|---|---|
| Prestation | Choix unique | Prestation du catalogue. |
| Coiffeur attribué | Choix unique | Coiffeur compatible sélectionné par le client ou attribué par l’application. |
| Date | Date | Jour d’ouverture à venir ou jour même si un créneau reste disponible. |
| Heure de début | Heure | Créneau disponible, en heure de Paris. |
| Nom du client | Texte | Obligatoire. |
| Téléphone | Téléphone | Obligatoire. |
| E-mail | E-mail | Obligatoire. |

L’application calcule l’heure de fin et le tarif final, puis enregistre ces valeurs avec une référence de réservation.

## Règles SI / ALORS

- Si le jour est un dimanche ou un lundi, proposer une autre date.
- Du mardi au samedi, proposer les départs à partir de 9 h par pas de 15 minutes, en heure de Paris. Exclure les départs passés et les créneaux dont la prestation se termine après 19 h.
- Si le client choisit un coiffeur, vérifier que son pôle correspond à la prestation. Les deux pôles de la coupe homme sont autorisés.
- Si le client laisse le choix au salon, attribuer un coiffeur compatible disponible sur toute la durée.
- Si un rendez-vous chevauche le créneau d’un coiffeur, exclure ce coiffeur. Un rendez-vous peut commencer au moment exact où le précédent se termine si l’heure respecte le pas de 15 minutes.
- Si le client soumet la demande, vérifier de nouveau le créneau, les coordonnées et le tarif avant de sauvegarder. Afficher la confirmation visuelle après la sauvegarde.

## Données et intégrations

- Dans la V0, les rendez-vous sont stockés avec `localStorage`. Utiliser les mêmes pôles, prestations et prénoms que dans la base Airtable « VAVOU – Réservations ». Pour la simulation, les coiffeurs actifs sont considérés disponibles pendant les horaires d’ouverture, sous réserve des réservations enregistrées.
- La base Airtable contient les tables Coiffeurs, Prestations et Rendez-vous. L’heure de début correspond au champ « Date et heure » de Rendez-vous.
- Après validation de la V0, la cible est un webhook Make qui vérifie la disponibilité et crée la ligne Airtable, puis envoie un e-mail à Vavou et un e-mail de confirmation au client. L’interface V0 affiche seulement la confirmation visuelle.

## Hors périmètre de la V0

La réservation se fait sans paiement en ligne ni création de compte client. La V0 affiche une confirmation à l’écran. La synchronisation Airtable et les e-mails relèvent de la V1.

## Démo à préparer

1. Réserver une Coupe homme chez le Barbier un jour d’ouverture, avec des coordonnées fictives.
2. Ouvrir l’Espace salon et vérifier la ligne, puis actualiser la page.
3. Rechercher un créneau qui chevauche cette réservation chez le même coiffeur et vérifier qu’il est indisponible.
4. Choisir Balayage et cocher « Cheveux au-delà des omoplates ». Vérifier le total de 105 €. Si le coiffeur est libre, le dernier départ est à 16 h 30 et se termine à 19 h. Les créneaux de 16 h 45 et 18 h 30 doivent être absents.

## Prompt de reprise

Lis ce SPEC.md et implémente uniquement la V0 dans une page HTML autonome et responsive. Préserve le ton de Vavou et les règles SI / ALORS. Implémente le formulaire, la confirmation et l’Espace salon. Vérifie le scénario de démo avant de proposer une intégration à Make.
