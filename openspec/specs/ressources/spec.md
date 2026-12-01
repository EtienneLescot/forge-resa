# ressources Specification

## Purpose

Montrer à chacun les ressources qu'il peut réserver, salles et matériel, pour qu'il sache ce qui est proposé sans passer par l'accueil.

## Requirements

### Requirement: Consulter les ressources réservables

L'application SHALL afficher, dès sa page d'accueil, la liste des ressources proposées à la réservation. Chaque ressource MUST y apparaître avec son nom et son type, « Salle » ou « Matériel ».

#### Scenario: Voir les ressources réservables

- **GIVEN** des salles et du matériel sont proposés à la réservation
- **WHEN** j'ouvre l'application
- **THEN** je vois la liste des ressources réservables
- **AND** chaque ressource y figure avec son nom et son type

### Requirement: Ressources de départ

L'application SHALL proposer dès sa mise en service cinq ressources de départ : trois salles, Atlas, Borée et Cassiopée, et deux matériels, Vidéoprojecteur et Caméra.

#### Scenario: Trouver les cinq ressources de départ

- **GIVEN** aucune ressource n'a été ajoutée depuis la mise en service
- **WHEN** j'ouvre l'application
- **THEN** je vois les salles Atlas, Borée et Cassiopée, de type « Salle »
- **AND** je vois le Vidéoprojecteur et la Caméra, de type « Matériel »
