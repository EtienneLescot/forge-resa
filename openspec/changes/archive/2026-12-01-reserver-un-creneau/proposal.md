Intention : #2

# Proposal

## Why

Réserver une salle ou du matériel passe aujourd'hui par l'accueil, le mail ou le téléphone : personne ne voit ce qui est réservable et des demandes se perdent. Ce changement met en ligne la liste des ressources et la réservation en libre-service d'un créneau, pour que chacun réserve seul en moins d'une minute.

## What Changes

- Dès l'ouverture, l'application affiche la liste des ressources réservables, avec leur nom et leur type (salle ou matériel).
- L'application est livrée avec un jeu de ressources de départ : trois salles (Atlas, Borée, Cassiopée) et deux matériels (Vidéoprojecteur, Caméra).
- Chaque ressource a sa page, qui montre ses réservations à venir et permet d'en réserver une sur un créneau : un jour, une heure de début, une heure de fin, et le nom de la personne qui réserve.
- Une réservation dont l'heure de fin n'est pas après l'heure de début est refusée, avec un message qui explique pourquoi.
- Une réservation sur un créneau déjà passé est refusée, avec un message qui explique pourquoi.
- Les jours et les heures saisis et affichés sont ceux de Paris.

## Capabilities

### New Capabilities

- `ressources` : le catalogue des ressources réservables (salles et matériel), leur consultation et le jeu de ressources de départ.
- `reservation` : la réservation d'une ressource sur un créneau, ses règles de refus et les réservations à venir de chaque ressource.

### Modified Capabilities

Aucune.

## Hors périmètre

Repris de l'intention :

- L'authentification : la personne saisit son nom (intention suivante).
- L'interdiction des réservations qui se chevauchent (intention suivante).
- L'annulation et la modification d'une réservation.
- L'administration des ressources.

## Impact

- Base de données : deux nouvelles tables (ressources, réservations) et une migration qui insère les cinq ressources de départ. Migration additive, compatible avec la version précédente.
- Interface : la page d'accueil liste les ressources ; une nouvelle page par ressource porte le formulaire de réservation et les réservations à venir.
- Aucune dépendance ajoutée.
