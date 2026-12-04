---
intention: https://github.com/EtienneLescot/forge-resa/issues/11
numero: 11
titre: "Intention : interdire la double réservation"
figee_le: 2026-12-04T10:20:24.531Z
issue_modifiee_le: 2026-12-01T16:41:03Z
proprietaire: "@EtienneLescot"
curseur: jalons
---

# Intention : interdire la double réservation

Copie figée de l'intention au démarrage du build. Ne pas modifier : c'est la référence de la revalidation.

### Le problème et la valeur attendue

Aujourd'hui, deux personnes peuvent réserver la même salle sur des créneaux qui se chevauchent, et découvrent le conflit sur place. Une fois en ligne, une ressource ne peut plus être réservée deux fois au même moment : la seconde demande est refusée et la personne sait pourquoi.

### Dans le périmètre

- Le refus d'une réservation qui chevauche une réservation existante de la même ressource.
- Un message qui indique le créneau déjà occupé.
- La garantie tenue même quand deux personnes réservent au même instant.

### Hors périmètre

- La proposition automatique d'un autre créneau ou d'une autre ressource.
- La liste d'attente.
- Le traitement des chevauchements déjà présents avant cette intention.

### Scénarios métier

Refuser un créneau qui chevauche
Étant donné que la salle Atlas est réservée demain de 10 h à 11 h
Quand je la réserve demain de 10 h 30 à 11 h 30
Alors la réservation est refusée et le message indique le créneau déjà occupé

Accepter un créneau qui suit immédiatement
Étant donné que la salle Atlas est réservée demain de 10 h à 11 h
Quand je la réserve demain de 11 h à 12 h
Alors la réservation est acceptée

Accepter le même créneau sur une autre ressource
Étant donné que la salle Atlas est réservée demain de 10 h à 11 h
Quand je réserve la salle Borée demain de 10 h à 11 h
Alors la réservation est acceptée

Départager deux réservations simultanées
Étant donné que la salle Atlas est libre demain de 14 h à 15 h
Quand deux personnes la réservent sur ce créneau au même instant
Alors une seule réservation est acceptée et l'autre est refusée avec le message du créneau occupé

### Critères de recette

- Un chevauchement, même partiel, est refusé avec un message clair.
- Deux créneaux qui se touchent sans se chevaucher sont acceptés.
- Deux réservations simultanées du même créneau n'en donnent jamais deux.

### Contraintes

- La règle est garantie par la base de données, pas seulement par l'interface.
- La migration ne doit pas échouer sur des réservations existantes.
- Interface en français, utilisable au clavier.

### Profil client

Standard

### Appétit : durée

2 h

### Appétit : coût IA

30 $

### Story map et maquettes

Aucun pour cette intention.
