# Design

## Context

L'application est un socle vide : une page d'accueil statique, une route de santé, un schéma Drizzle sans table. C'est la première intention qui ajoute des données. La motivation est dans `proposal.md`, les exigences dans les deltas de spec.

Contraintes du socle : Next.js 16 avec Cache Components (toute lecture non mise en cache doit être sous `<Suspense>`), code métier hors des pages et testé sur PGlite, 80 % de couverture des lignes modifiées, migrations compatibles avec la version précédente.

## Goals / Non-Goals

**Goals:**

- Un modèle de données qui accueillera sans migration destructive les intentions suivantes (chevauchements, authentification).
- Une règle métier unique, testée sur une vraie base, qui décide d'accepter ou de refuser une réservation.
- Un parcours de réservation au clavier, sans JavaScript obligatoire pour soumettre.

**Non-Goals:**

- Empêcher les chevauchements : aucune contrainte d'exclusion n'est posée maintenant.
- Mettre en cache les listes : elles sont lues à chaque requête.

## Decisions

### Données

- Table `ressources` : identifiant texte lisible (`atlas`, `boree`…), nom, type (`salle` ou `materiel`). Le type est un texte contraint par une vérification SQL plutôt qu'un type énuméré PostgreSQL, plus simple à faire évoluer.
- Table `reservations` : identifiant généré, ressource, début et fin en `timestamptz`, nom, date de création. Une vérification SQL garantit `fin > debut`, en filet de sécurité de la règle métier. Un index sur (ressource, début) sert la liste des réservations à venir.
- Les cinq ressources de départ sont insérées par une migration SQL dédiée, générée avec `drizzle-kit generate --custom`. Elles existent ainsi dans toutes les bases : production, preview, E2E local et tests unitaires. Alternative écartée : un script de semis séparé, qu'il faudrait penser à lancer dans chaque environnement.

### Heure de Paris

- Le jour et les heures saisis sont des heures murales de Paris. Ils sont convertis en instant UTC par un petit utilitaire fondé sur `Intl.DateTimeFormat` avec le fuseau `Europe/Paris`, qui gère l'heure d'été. Aucune bibliothèque de dates n'est ajoutée.
- L'affichage passe par `Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris' })`, quel que soit le fuseau du serveur.

### Règles de refus

- Une seule fonction métier `reserver(db, demande, maintenant)` valide puis enregistre. `maintenant` est passé en paramètre pour rendre les tests déterministes.
- Ordre des contrôles : nom manquant ou trop long, jour ou heures illisibles, créneau incohérent, créneau passé, ressource inconnue. Un créneau à la fois incohérent et passé affiche le message d'incohérence.
- « Déjà passé » signifie que le début est antérieur à l'instant présent. Un créneau commencé mais non terminé est donc refusé.
- « À venir » signifie que la fin n'est pas encore atteinte : une réservation en cours reste affichée.

### Interface

- `/` : liste des ressources dans un tableau (nom, type), chaque nom mène à la page de la ressource.
- `/ressources/[id]` : nom et type, formulaire de réservation, réservations à venir. Le contenu dépend de l'identifiant et de la base : il est rendu sous `<Suspense>`, après `connection()`.
- Le formulaire est un composant client qui utilise `useActionState` avec une Server Action. L'action reçoit l'identifiant de la ressource par `bind`, appelle la fonction métier, puis `refresh()` en cas de succès pour mettre à jour la liste. Les valeurs saisies sont renvoyées en cas de refus, pour ne pas les perdre.
- Le message de refus est annoncé dans une zone `role="alert"`, la confirmation dans une zone `role="status"`. Chaque champ a un libellé explicite. Le champ jour n'a pas de minimum natif, pour que le refus d'un créneau passé soit expliqué par le message de l'application et non par une infobulle du navigateur.

## Risks / Trade-offs

- [Réservations qui se chevauchent acceptées] → assumé, c'est l'intention suivante ; l'index (ressource, début) la préparera.
- [Heure inexistante lors du passage à l'heure d'été, par exemple 2 h 30 fin mars] → convertie dans l'heure qui suit, sans erreur ; cas marginal, non couvert par un message.
- [Le test E2E de réservation peut tourner plusieurs fois sur la même base de preview] → il compare le nombre de réservations de Camille avant et après, au lieu de supposer une liste vide.
- [Pas d'authentification : n'importe qui réserve au nom de n'importe qui] → hors périmètre, assumé par l'intention.

## Migration Plan

- Deux migrations additives : création des tables, puis insertion des ressources de départ. La version précédente ignore ces tables, le retour arrière reste possible sans toucher au schéma.
