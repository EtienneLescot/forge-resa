# Tasks

## 1. Données

- [ ] 1.1 Ajouter les tables des ressources et des réservations au schéma, générer la migration avec `npm run db:generate` et vérifier qu'elle s'applique sur une base de test
- [ ] 1.2 Ajouter la migration des cinq ressources de départ et vérifier par un test unitaire [ressources/trouver-les-cinq-ressources-de-depart] qu'elles sont présentes après migration

## 2. Règles métier

- [ ] 2.1 Écrire l'utilitaire de l'heure de Paris (conversion d'un jour et d'une heure en instant, formatage du jour et de l'heure) et vérifier par des tests unitaires l'heure d'hiver et l'heure d'été
- [ ] 2.2 Écrire la liste des ressources et vérifier par un test unitaire [ressources/voir-les-ressources-reservables] qu'elle donne le nom et le type de chaque ressource
- [ ] 2.3 Écrire la réservation d'un créneau et vérifier par un test unitaire [reservation/reserver-un-creneau] qu'elle est enregistrée au nom saisi
- [ ] 2.4 Écrire la liste des réservations à venir et vérifier par un test unitaire [reservation/voir-les-reservations-a-venir-d-une-ressource] qu'elle exclut les créneaux terminés et trie par début
- [ ] 2.5 Refuser un créneau incohérent et vérifier par un test unitaire [reservation/refuser-un-creneau-incoherent] le message et l'absence d'enregistrement
- [ ] 2.6 Refuser un créneau passé et vérifier par un test unitaire [reservation/refuser-un-creneau-passe] le message et l'absence d'enregistrement
- [ ] 2.7 Refuser un nom manquant, un jour ou des heures illisibles, une ressource inconnue, et le vérifier par des tests unitaires

## 3. Interface

- [ ] 3.1 Lister les ressources sur la page d'accueil et vérifier par un test E2E [ressources/voir-les-ressources-reservables] [ressources/trouver-les-cinq-ressources-de-depart]
- [ ] 3.2 Écrire l'action de réservation et le formulaire, et vérifier par des tests unitaires le passage des valeurs saisies et le rafraîchissement après succès
- [ ] 3.3 Créer la page d'une ressource avec le formulaire et les réservations à venir, et vérifier par un test E2E [reservation/reserver-un-creneau] [reservation/voir-les-reservations-a-venir-d-une-ressource]
- [ ] 3.4 Vérifier par des tests E2E [reservation/refuser-un-creneau-incoherent] et [reservation/refuser-un-creneau-passe] que le message de refus s'affiche

## 4. Vérification

- [ ] 4.1 `npm run verifier` et `npm run e2e` sont verts

## Workflow follow-up

- Archiver le changement avec `npx openspec archive reserver-un-creneau --yes`, puis `npx openspec validate --all --strict`.
- Livrer avec la skill « livrer ».
