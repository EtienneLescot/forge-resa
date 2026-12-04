# Tasks

## 1. Règle dans la base

- [ ] 1.1 Écrire la migration `0003` qui pose la vérification du chevauchement sur les réservations, avec le verrou de la ressource, sans toucher aux réservations existantes
- [ ] 1.2 Vérifier par un test unitaire [reservation/departager-deux-reservations-simultanees] qu'un enregistrement direct en base, sans passer par l'application, qui chevauche une réservation est refusé
- [ ] 1.3 Vérifier par un test de migration [reservation/conserver-les-chevauchements-enregistres-avant-la-regle] qu'une base qui contient deux réservations qui se chevauchent se migre sans erreur, que les deux restent listées, et qu'une nouvelle réservation qui chevauche l'une d'elles est refusée avec le message du créneau occupé

## 2. Refus côté application

- [ ] 2.1 Déplacer la description d'un créneau en clair dans le module de l'heure de Paris
- [ ] 2.2 Reconnaître le refus de la base, relire les créneaux occupés et composer le message, et vérifier par un test unitaire [reservation/refuser-un-creneau-qui-chevauche] le refus d'un chevauchement partiel ou total, le message qui cite le créneau occupé et l'absence de réservation enregistrée
- [ ] 2.3 Vérifier par un test unitaire [reservation/accepter-un-creneau-qui-suit-immediatement] que deux créneaux qui se touchent, avant ou après, sont acceptés
- [ ] 2.4 Vérifier par un test unitaire [reservation/accepter-le-meme-creneau-sur-une-autre-ressource] que le même créneau sur une autre ressource est accepté
- [ ] 2.5 Vérifier par un test unitaire [reservation/departager-deux-reservations-simultanees] que deux demandes lancées en même temps donnent une réservation acceptée et un refus avec le message du créneau occupé
- [ ] 2.6 Vérifier par un test unitaire du formulaire [reservation/refuser-un-creneau-qui-chevauche] que le refus garde les valeurs saisies

## 3. Interface et scénarios E2E

- [ ] 3.1 Donner à chaque scénario E2E qui réserve son propre jour à venir, pour que les scénarios ne se gênent pas dans la base partagée de la preview
- [ ] 3.2 Vérifier par un test E2E [reservation/refuser-un-creneau-qui-chevauche] le message du créneau occupé et l'absence de nouvelle réservation affichée
- [ ] 3.3 Vérifier par un test E2E [reservation/accepter-un-creneau-qui-suit-immediatement]
- [ ] 3.4 Vérifier par un test E2E [reservation/accepter-le-meme-creneau-sur-une-autre-ressource]
- [ ] 3.5 Vérifier par un test E2E [reservation/departager-deux-reservations-simultanees] avec deux personnes connectées dans deux navigateurs qui envoient le même créneau au même moment

## 4. Vérification

- [ ] 4.1 `npm run verifier` et `npm run e2e` sont verts

## Workflow follow-up

- Archiver le changement avec `npx openspec archive interdire-la-double-reservation --yes`, puis `npx openspec validate --all --strict`.
- Livrer avec la skill « livrer ».
