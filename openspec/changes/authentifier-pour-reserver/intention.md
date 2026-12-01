---
intention: https://github.com/EtienneLescot/forge-resa/issues/10
numero: 10
titre: "Intention : s'authentifier pour réserver sous son compte"
figee_le: 2026-12-01T11:04:32.087Z
issue_modifiee_le: 2026-12-01T11:03:19Z
proprietaire: "@EtienneLescot"
curseur: jalons
---

# Intention : s'authentifier pour réserver sous son compte

Copie figée de l'intention au démarrage du build. Ne pas modifier : c'est la référence de la revalidation.

### Le problème et la valeur attendue

Aujourd'hui, n'importe qui peut réserver au nom de n'importe qui : il suffit de taper un nom. Personne ne peut savoir qui a vraiment réservé. Une fois en ligne, chaque personne réserve sous son propre compte, et les réservations portent son nom sans qu'elle ait à le saisir.

### Dans le périmètre

- La création d'un compte avec un nom, une adresse e-mail et un mot de passe.
- La connexion et la déconnexion.
- La réservation réservée aux personnes connectées, au nom de leur compte.
- La consultation des ressources et des réservations à venir, qui reste ouverte à tous.

### Hors périmètre

- Le mot de passe oublié et la vérification de l'adresse e-mail.
- La connexion par un fournisseur d'identité (Google, Microsoft).
- Les rôles et l'administration des comptes.
- La double authentification.

### Scénarios métier

Créer un compte
Étant donné que je n'ai pas de compte
Quand je crée un compte avec mon nom, mon adresse e-mail et un mot de passe d'au moins 12 caractères
Alors je suis connecté et mon nom s'affiche

Refuser un mot de passe trop court
Étant donné que je crée un compte
Quand mon mot de passe fait moins de 12 caractères
Alors le compte n'est pas créé et un message explique pourquoi

Se connecter
Étant donné que j'ai un compte
Quand je me connecte avec mon adresse e-mail et mon mot de passe
Alors je suis connecté et mon nom s'affiche

Refuser une connexion erronée sans rien révéler
Étant donné que j'ai un compte
Quand je me connecte avec un mauvais mot de passe, ou avec une adresse inconnue
Alors la connexion est refusée avec le même message dans les deux cas

Réserver sous son compte
Étant donné que je suis connecté
Quand je réserve la salle Atlas demain de 10 h à 11 h
Alors la réservation apparaît à mon nom, sans que je l'aie saisi

Réserver sans être connecté
Étant donné que je ne suis pas connecté
Quand je veux réserver une ressource
Alors on me propose de me connecter ou de créer un compte

Se déconnecter
Étant donné que je suis connecté
Quand je me déconnecte
Alors je ne peux plus réserver sans me reconnecter

### Critères de recette

- On crée un compte, on se déconnecte, on se reconnecte.
- Une réservation porte le nom du compte connecté.
- Un visiteur voit les ressources et les réservations, mais ne peut pas réserver.
- Un mauvais mot de passe et une adresse inconnue donnent le même message.

### Contraintes

- Chemin sensible : authentification et données personnelles (nom, e-mail).
- Les mots de passe ne sont jamais stockés en clair, seulement sous une forme hachée et salée, avec un algorithme lent.
- La session tient dans un cookie inaccessible au JavaScript de la page et protégé contre les requêtes intersites.
- Les réservations faites avant cette intention, saisies à un nom libre, restent visibles.
- Interface en français, utilisable au clavier.

### Profil client

Standard

### Appétit : durée

3 h

### Appétit : coût IA

40 $

### Story map et maquettes

Aucun pour cette intention.
