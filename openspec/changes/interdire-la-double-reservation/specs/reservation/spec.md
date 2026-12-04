## ADDED Requirements

### Requirement: Refuser une réservation qui chevauche

L'application MUST refuser une réservation dont le créneau chevauche, même en partie, celui d'une réservation déjà enregistrée pour la même ressource, et n'enregistrer aucune réservation. Elle SHALL afficher un message qui indique le jour et les heures du créneau déjà occupé. Deux créneaux qui se touchent sans se chevaucher, la fin de l'un étant le début de l'autre, MUST être acceptés, tout comme le même créneau sur une autre ressource.

#### Scenario: Refuser un créneau qui chevauche

- **GIVEN** la salle Atlas est réservée demain de 10 h à 11 h
- **WHEN** je la réserve demain de 10 h 30 à 11 h 30
- **THEN** la réservation est refusée
- **AND** le message indique le créneau déjà occupé, demain de 10 h à 11 h
- **AND** aucune nouvelle réservation n'apparaît dans les réservations à venir de la salle Atlas

#### Scenario: Accepter un créneau qui suit immédiatement

- **GIVEN** la salle Atlas est réservée demain de 10 h à 11 h
- **WHEN** je la réserve demain de 11 h à 12 h
- **THEN** la réservation est acceptée

#### Scenario: Accepter le même créneau sur une autre ressource

- **GIVEN** la salle Atlas est réservée demain de 10 h à 11 h
- **WHEN** je réserve la salle Borée demain de 10 h à 11 h
- **THEN** la réservation est acceptée

### Requirement: Départager des réservations simultanées

La règle du chevauchement MUST tenir quand plusieurs personnes réservent la même ressource au même instant : une seule des demandes qui se chevauchent SHALL être acceptée, et les autres MUST être refusées avec le message du créneau occupé. La règle MUST être garantie par la base de données, pas seulement par l'interface, pour qu'aucun chemin d'enregistrement ne puisse la contourner.

#### Scenario: Départager deux réservations simultanées

- **GIVEN** la salle Atlas est libre demain de 14 h à 15 h
- **WHEN** deux personnes la réservent sur ce créneau au même instant
- **THEN** une seule réservation est acceptée
- **AND** l'autre est refusée avec le message du créneau occupé
- **AND** une seule réservation de 14 h à 15 h apparaît dans les réservations à venir de la salle Atlas

### Requirement: Conserver les réservations enregistrées avant la règle

Les réservations enregistrées avant la mise en service de la règle du chevauchement MUST être conservées telles quelles et rester affichées dans les réservations à venir, même si certaines se chevauchent. La mise en service MUST réussir dans ce cas. Toute nouvelle réservation qui chevauche l'une de ces réservations antérieures MUST être refusée.

#### Scenario: Conserver les chevauchements enregistrés avant la règle

- **GIVEN** la salle Atlas a, depuis avant la règle, deux réservations demain qui se chevauchent, de 10 h à 11 h et de 10 h 30 à 11 h 30
- **WHEN** la règle est mise en service
- **THEN** la mise en service réussit
- **AND** les deux réservations restent affichées dans les réservations à venir de la salle Atlas
- **AND** une nouvelle réservation demain de 11 h à 12 h est refusée avec le message du créneau occupé
