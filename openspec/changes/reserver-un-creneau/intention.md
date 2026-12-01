---
intention: https://github.com/EtienneLescot/forge-resa/issues/2
numero: 2
titre: "Intention : consulter les ressources et réserver un créneau"
figee_le: 2026-12-01T09:45:36.457Z
issue_modifiee_le: 2026-12-01T08:55:33Z
proprietaire: "@EtienneLescot"
curseur: tout-automatique
---

# Intention : consulter les ressources et réserver un créneau

Copie figée de l'intention au démarrage du build. Ne pas modifier : c'est la référence de la revalidation.

### Le problème et la valeur attendue

Aujourd'hui, réserver une salle ou du matériel passe par l'accueil, par mail ou par téléphone. Personne ne voit ce qui est libre, et des demandes se perdent. Une fois en ligne, chacun voit les ressources réservables et réserve seul un créneau, en moins d'une minute.

### Dans le périmètre

- La liste des ressources réservables, salles et matériel, avec leur nom et leur type.
- La réservation d'une ressource sur un créneau (jour, heure de début, heure de fin), au nom de la personne qui réserve.
- Les réservations à venir de chaque ressource.
- Un jeu de ressources de départ : trois salles (Atlas, Borée, Cassiopée) et deux matériels (vidéoprojecteur, caméra).

### Hors périmètre

- L'authentification : la personne saisit son nom (intention suivante).
- L'interdiction des réservations qui se chevauchent (intention suivante).
- L'annulation et la modification d'une réservation.
- L'administration des ressources.

### Scénarios métier

Voir les ressources réservables
Étant donné que des salles et du matériel sont proposés à la réservation
Quand j'ouvre l'application
Alors je vois la liste des ressources avec leur nom et leur type

Réserver un créneau
Étant donné que la salle Atlas est proposée à la réservation
Quand je la réserve demain de 10 h à 11 h au nom de Camille
Alors la réservation apparaît dans les réservations à venir de la salle Atlas, avec le créneau et le nom

Refuser un créneau incohérent
Étant donné que je réserve la salle Atlas
Quand l'heure de fin n'est pas après l'heure de début
Alors la réservation est refusée et un message explique pourquoi

Refuser un créneau passé
Étant donné que je réserve la salle Atlas
Quand le créneau choisi est déjà passé
Alors la réservation est refusée et un message explique pourquoi

### Critères de recette

- Les cinq ressources de départ sont visibles dès l'ouverture.
- On réserve une salle en moins d'une minute, sans aide.
- Un créneau incohérent ou passé est refusé avec un message clair.

### Contraintes

- Interface en français, utilisable au clavier, avec des libellés explicites.
- Les heures sont celles de Paris.

### Profil client

Standard

### Appétit : durée

2 h

### Appétit : coût IA

30 $

### Story map et maquettes

Aucun pour cette première intention.
