Intention : #11

# Proposal

## Why

Aujourd'hui, deux personnes peuvent réserver la même salle sur des créneaux qui se chevauchent, et découvrent le conflit sur place. Ce changement fait qu'une ressource ne peut plus être réservée deux fois au même moment : la seconde demande est refusée, et la personne voit quel créneau est déjà occupé.

## What Changes

- Une réservation qui chevauche, même en partie, une réservation existante de la même ressource est refusée. Rien n'est enregistré.
- Le message de refus indique le créneau déjà occupé : son jour, son heure de début et son heure de fin.
- Deux créneaux qui se touchent sans se chevaucher (par exemple 10 h à 11 h, puis 11 h à 12 h) sont acceptés.
- Le même créneau sur une autre ressource est accepté.
- Quand deux personnes réservent le même créneau au même instant, une seule réservation est acceptée ; l'autre est refusée avec le message du créneau occupé.
- La règle est tenue par la base de données, pas seulement par l'interface : aucune voie d'enregistrement ne peut la contourner.
- Les réservations enregistrées avant ce changement sont conservées telles quelles et restent affichées, même si certaines se chevauchent. La règle s'applique à chaque nouvelle réservation, y compris face à ces réservations antérieures.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `reservation` : refus d'une réservation qui chevauche une réservation existante de la même ressource, avec le créneau occupé dans le message, garanti même pour deux demandes simultanées ; conservation des réservations antérieures.

## Hors périmètre

Repris de l'intention :

- La proposition automatique d'un autre créneau ou d'une autre ressource.
- La liste d'attente.
- Le traitement des chevauchements déjà présents avant cette intention : ils ne sont ni supprimés, ni corrigés, ni signalés.

## Impact

- Base de données : une nouvelle règle sur les réservations, posée par une migration. Elle ne vérifie ni ne modifie les réservations déjà enregistrées : la migration réussit même si certaines se chevauchent. Aucune table ni colonne n'est ajoutée ou retirée.
- Chemin sensible : migration de données.
- Retour arrière : la version précédente de l'application reste compatible avec la base migrée. Elle continue d'enregistrer les réservations libres ; une réservation qui chevauche est refusée par la base, mais elle verrait une page d'erreur au lieu du message.
- Interface : un nouveau message de refus dans le formulaire de réservation. Pas de nouvelle page ni de nouveau champ.
- Aucune dépendance ajoutée.
