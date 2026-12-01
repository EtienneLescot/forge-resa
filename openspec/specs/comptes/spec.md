# comptes Specification

## Purpose

Donner à chaque personne un compte à son nom, pour qu'elle réserve sous son propre compte et que chacun sache qui a vraiment réservé.

## Requirements

### Requirement: Créer un compte

L'application SHALL permettre de créer un compte avec un nom, une adresse e-mail et un mot de passe. Le nom et l'adresse e-mail MUST être renseignés, et une adresse MUST n'avoir qu'un seul compte. Le mot de passe MUST n'être jamais conservé en clair, seulement sous une forme hachée et salée par un algorithme lent. Une fois le compte créé, la personne SHALL être connectée et son nom SHALL s'afficher.

#### Scenario: Créer un compte

- **GIVEN** je n'ai pas de compte
- **WHEN** je crée un compte avec mon nom, mon adresse e-mail et un mot de passe d'au moins 12 caractères
- **THEN** je suis connecté
- **AND** mon nom s'affiche

### Requirement: Refuser un mot de passe trop court

L'application MUST refuser de créer un compte dont le mot de passe fait moins de 12 caractères. Elle SHALL afficher un message qui explique pourquoi, et MUST ne créer aucun compte.

#### Scenario: Refuser un mot de passe trop court

- **GIVEN** je crée un compte
- **WHEN** mon mot de passe fait moins de 12 caractères
- **THEN** le compte n'est pas créé
- **AND** un message explique que le mot de passe doit faire au moins 12 caractères

### Requirement: Se connecter

L'application SHALL permettre à une personne qui a un compte de se connecter avec son adresse e-mail et son mot de passe. Une fois connectée, son nom SHALL s'afficher. La session MUST tenir dans un cookie inaccessible au JavaScript de la page et protégé contre les requêtes intersites.

#### Scenario: Se connecter

- **GIVEN** j'ai un compte
- **WHEN** je me connecte avec mon adresse e-mail et mon mot de passe
- **THEN** je suis connecté
- **AND** mon nom s'affiche

### Requirement: Refuser une connexion erronée sans rien révéler

L'application MUST refuser une connexion dont le mot de passe est faux ou dont l'adresse e-mail n'a pas de compte. Elle SHALL afficher le même message dans les deux cas, pour ne pas révéler si l'adresse a un compte.

#### Scenario: Refuser une connexion erronée sans rien révéler

- **GIVEN** j'ai un compte
- **WHEN** je me connecte avec un mauvais mot de passe, ou avec une adresse inconnue
- **THEN** la connexion est refusée
- **AND** le message est le même dans les deux cas

### Requirement: Se déconnecter

L'application SHALL permettre à une personne connectée de se déconnecter. Après la déconnexion, sa session MUST ne plus être valable, et la personne MUST se reconnecter pour réserver.

#### Scenario: Se déconnecter

- **GIVEN** je suis connecté
- **WHEN** je me déconnecte
- **THEN** je ne peux plus réserver sans me reconnecter
