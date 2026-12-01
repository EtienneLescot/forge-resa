Intention : #10

# Proposal

## Why

Aujourd'hui, n'importe qui peut réserver au nom de n'importe qui : il suffit de taper un nom, et personne ne peut savoir qui a vraiment réservé. Ce changement donne à chacun un compte : on réserve sous son propre compte, et la réservation porte son nom sans qu'on ait à le saisir.

## What Changes

- Une personne peut créer un compte avec son nom, son adresse e-mail et un mot de passe d'au moins 12 caractères. Elle est alors connectée et son nom s'affiche.
- Un mot de passe trop court est refusé, avec un message qui explique pourquoi.
- Une personne qui a un compte peut se connecter avec son adresse e-mail et son mot de passe, puis se déconnecter.
- Une connexion avec un mauvais mot de passe ou une adresse inconnue est refusée avec le même message, pour ne pas révéler si l'adresse a un compte.
- **BREAKING** : réserver demande d'être connecté. Le champ « Votre nom » disparaît du formulaire : la réservation est faite au nom du compte connecté.
- Une personne non connectée qui veut réserver se voit proposer de se connecter ou de créer un compte.
- La liste des ressources et les réservations à venir restent visibles par tous, y compris les réservations faites avant ce changement à un nom libre.
- Le formulaire de création de compte indique que le nom sera visible par tous sur les réservations, et que l'adresse e-mail sert uniquement à se connecter.
- Un nom qui contient des caractères invisibles ou qui inversent le sens de l'écriture est refusé, pour qu'un nom affiché ne puisse pas en imiter un autre.
- Les mots de passe ne sont jamais conservés en clair, et la session tient dans un cookie inaccessible au JavaScript de la page et protégé contre les requêtes intersites.

## Capabilities

### New Capabilities

- `comptes` : la création d'un compte, la connexion et la déconnexion, avec la protection des mots de passe et de la session.

### Modified Capabilities

- `reservation` : la réservation est réservée aux personnes connectées et faite au nom de leur compte ; la consultation des réservations à venir reste ouverte à tous.

## Hors périmètre

Repris de l'intention :

- Le mot de passe oublié et la vérification de l'adresse e-mail.
- La connexion par un fournisseur d'identité (Google, Microsoft).
- Les rôles et l'administration des comptes.
- La double authentification.

L'intention ne limite pas non plus le nombre de tentatives de connexion : ce changement n'en ajoute pas.

## Impact

- Chemin sensible : authentification et données personnelles (nom, adresse e-mail).
- Base de données : deux nouvelles tables (comptes, sessions) et une colonne facultative qui rattache une réservation à un compte. Migration additive, compatible avec la version précédente : les réservations existantes sont conservées telles quelles.
- Interface : un bandeau en haut de chaque page (nom de la personne connectée et déconnexion, ou liens de connexion et de création de compte) ; deux nouvelles pages, « Se connecter » et « Créer un compte » ; le formulaire de réservation perd le champ du nom.
- Aucune dépendance ajoutée : le hachage des mots de passe utilise ce que fournit déjà la plateforme.
