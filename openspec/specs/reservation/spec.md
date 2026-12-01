# reservation Specification

## Purpose

Permettre à chacun de réserver seul une ressource sur un créneau, et de voir les réservations à venir de chaque ressource, sans passer par l'accueil.

## Requirements

### Requirement: Réserver une ressource sur un créneau

L'application SHALL permettre de réserver une ressource sur un créneau défini par un jour, une heure de début et une heure de fin, au nom saisi par la personne qui réserve. Le nom MUST être renseigné. Les jours et les heures saisis MUST être lus à l'heure de Paris. Une réservation acceptée MUST être confirmée par un message.

#### Scenario: Réserver un créneau

- **GIVEN** la salle Atlas est proposée à la réservation
- **WHEN** je la réserve demain de 10 h à 11 h au nom de Camille
- **THEN** la réservation est confirmée
- **AND** elle apparaît dans les réservations à venir de la salle Atlas, avec le jour, les heures de début et de fin, et le nom de Camille

### Requirement: Réservations à venir d'une ressource

Chaque ressource SHALL avoir une page qui affiche ses réservations dont le créneau n'est pas terminé, de la plus proche à la plus lointaine, chacune avec son jour, ses heures de début et de fin à l'heure de Paris, et le nom de la personne qui a réservé.

#### Scenario: Voir les réservations à venir d'une ressource

- **GIVEN** la salle Atlas a une réservation demain de 10 h à 11 h au nom de Camille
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
