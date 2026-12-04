# reservation Specification

## Purpose

Permettre à chacun de réserver seul une ressource sur un créneau, et de voir les réservations à venir de chaque ressource, sans passer par l'accueil.

## Requirements

### Requirement: Réserver une ressource sur un créneau

L'application SHALL permettre à une personne connectée de réserver une ressource sur un créneau défini par un jour, une heure de début et une heure de fin. La réservation MUST être faite au nom du compte connecté, sans que la personne ait à le saisir. Les jours et les heures saisis MUST être lus à l'heure de Paris. Une réservation acceptée MUST être confirmée par un message.

#### Scenario: Réserver un créneau

- **GIVEN** je suis connecté
- **AND** la salle Atlas est proposée à la réservation
- **WHEN** je la réserve demain de 10 h à 11 h
- **THEN** la réservation est confirmée
- **AND** elle apparaît dans les réservations à venir de la salle Atlas, avec le jour et les heures de début et de fin

#### Scenario: Réserver sous son compte

- **GIVEN** je suis connecté
- **WHEN** je réserve la salle Atlas demain de 10 h à 11 h
- **THEN** la réservation apparaît à mon nom, sans que je l'aie saisi

### Requirement: Réservations à venir d'une ressource

Chaque ressource SHALL avoir une page, ouverte à tous, y compris sans être connecté, qui affiche ses réservations dont le créneau n'est pas terminé, de la plus proche à la plus lointaine, chacune avec son jour, ses heures de début et de fin à l'heure de Paris, et le nom de la personne qui a réservé. Les réservations faites avant l'arrivée des comptes MUST rester affichées, avec le nom saisi à l'époque.

#### Scenario: Voir les réservations à venir d'une ressource

- **GIVEN** la salle Atlas a une réservation demain de 10 h à 11 h au nom de Camille
- **AND** je ne suis pas connecté
- **WHEN** j'ouvre la page de la salle Atlas
- **THEN** je vois cette réservation dans ses réservations à venir, avec le jour, les heures de début et de fin, et le nom de Camille

### Requirement: Refuser un créneau incohérent

L'application MUST refuser une réservation dont l'heure de fin n'est pas strictement après l'heure de début. Elle SHALL afficher un message qui explique pourquoi, et MUST n'enregistrer aucune réservation.

#### Scenario: Refuser un créneau incohérent

- **GIVEN** je réserve la salle Atlas
- **WHEN** l'heure de fin n'est pas après l'heure de début
- **THEN** la réservation est refusée
- **AND** un message explique que l'heure de fin doit être après l'heure de début

### Requirement: Refuser un créneau passé

L'application MUST refuser une réservation dont le début est déjà passé à l'heure de Paris. Elle SHALL afficher un message qui explique pourquoi, et MUST n'enregistrer aucune réservation.

#### Scenario: Refuser un créneau passé

- **GIVEN** je réserve la salle Atlas
- **WHEN** le créneau choisi est déjà passé
- **THEN** la réservation est refusée
- **AND** un message explique que le créneau est déjà passé

### Requirement: Réservation réservée aux personnes connectées

L'application MUST refuser d'enregistrer une réservation demandée par une personne qui n'est pas connectée. À la place du formulaire de réservation, elle SHALL proposer à cette personne de se connecter ou de créer un compte.

#### Scenario: Réserver sans être connecté

- **GIVEN** je ne suis pas connecté
- **WHEN** je veux réserver une ressource
- **THEN** on me propose de me connecter ou de créer un compte
- **AND** aucune réservation n'est enregistrée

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
