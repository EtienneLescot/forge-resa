# Design

## Context

Depuis l'intention #10, une personne connectée réserve une ressource sur un créneau, à son nom. Rien n'empêche aujourd'hui deux réservations de la même ressource de se chevaucher. La motivation est dans `proposal.md`, les exigences dans le delta de spec.

Contraintes de l'intention : la règle est garantie par la base de données, pas seulement par l'interface ; la migration ne doit pas échouer sur des réservations existantes ; le traitement des chevauchements déjà présents est hors périmètre.

Contraintes du socle : code métier hors des pages et testé sur PGlite, migrations compatibles avec la version précédente pour le retour arrière, aucune dépendance ajoutée sans raison. La production tourne sur le poste avec PGlite (via `pglite-server`), la preview de la CI avec PostgreSQL 17.

## Goals / Non-Goals

**Goals:**

- Une règle tenue par la base : aucune voie d'enregistrement, même hors de l'application, ne peut créer un nouveau chevauchement.
- Une garantie qui tient quand deux personnes réservent au même instant.
- Une migration qui réussit sur une base qui contient déjà des réservations qui se chevauchent, sans les modifier.
- Un message de refus qui donne le jour et les heures du créneau déjà occupé.

**Non-Goals:**

- Proposer un autre créneau ou une autre ressource, ou mettre en liste d'attente.
- Corriger, supprimer ou signaler les chevauchements enregistrés avant ce changement.

## Decisions

### Ce qu'est un chevauchement

Un créneau va de son début inclus à sa fin exclue. Deux réservations de la même ressource se chevauchent quand chacune commence avant la fin de l'autre. Ainsi, 10 h à 11 h et 11 h à 12 h se touchent sans se chevaucher : les deux sont acceptées. Deux ressources différentes ne se gênent jamais.

### Une règle posée dans la base, au moment de chaque enregistrement

La base vérifie chaque nouvelle réservation, et chaque modification du créneau ou de la ressource d'une réservation, avant de l'enregistrer. Elle la compare à toutes les réservations déjà enregistrées pour la même ressource, et la refuse s'il y a chevauchement. Cette vérification est un déclencheur de la base, écrit dans la migration `0003`.

Alternatives écartées :

- **La contrainte d'exclusion de PostgreSQL**, la voie habituelle pour interdire des intervalles qui se chevauchent. Elle vérifie toutes les lignes existantes au moment où on l'ajoute, et PostgreSQL ne permet pas de l'ajouter sans cette vérification. La migration échouerait donc sur une base qui contient déjà un chevauchement, ce que l'intention interdit. La restreindre aux nouvelles réservations ne suffit pas : elle ne comparerait plus une nouvelle réservation aux anciennes. Elle demande en outre l'extension `btree_gist`, que la base de production du poste (PGlite) ne charge pas.
- **Une vérification par l'application seule**, avant l'enregistrement. Deux demandes simultanées pourraient toutes deux passer la vérification avant que l'une soit enregistrée. Et l'intention exige que la base tienne la règle.

### Deux demandes au même instant

Avant de comparer, la vérification verrouille la ligne de la ressource jusqu'à la fin de l'enregistrement. Deux demandes simultanées sur la même ressource passent donc l'une après l'autre : la seconde attend que la première soit enregistrée, puis la voit et est refusée. Des demandes sur des ressources différentes ne s'attendent pas.

Cela repose sur le niveau d'isolation par défaut de PostgreSQL : chaque requête de la vérification voit ce qui a été enregistré avant elle. L'application ne change pas ce niveau.

### Les réservations antérieures

La vérification ne s'exécute qu'à l'enregistrement d'une réservation. La migration se contente de la poser : elle ne lit ni ne modifie aucune réservation existante, et réussit même si certaines se chevauchent. Ces réservations restent affichées comme avant.

Une nouvelle réservation est comparée à toutes les réservations de la ressource, anciennes comprises : elle est refusée si elle chevauche l'une d'elles. La garantie porte donc sur les nouvelles réservations ; les anciens doublons restent visibles tant que personne ne les traite, ce qui est hors périmètre.

### Le refus côté application

- L'application enregistre directement la réservation. Elle ne vérifie pas le chevauchement d'abord : la base est le seul juge, dans le cas ordinaire comme dans le cas simultané. Il n'y a donc qu'une règle, à un seul endroit.
- La base refuse avec le code d'erreur standard d'une violation d'exclusion, et le nom `reservations_sans_chevauchement`. L'application reconnaît ce refus précis ; toute autre erreur remonte comme avant.
- Sur ce refus, l'application relit les réservations de la ressource qui chevauchent le créneau demandé, et compose le message : « Ce créneau est déjà occupé : jeudi 3 décembre 2026, de 10:00 à 11:00. Choisissez un autre créneau. » Si plusieurs créneaux sont en cause, ils sont tous cités. Le nom de la personne qui a réservé n'est pas répété : il figure déjà dans la liste des réservations à venir.
- Les vérifications existantes (créneau illisible, incohérent, passé, ressource inconnue) restent faites avant, par l'application, avec leurs messages.
- La description d'un créneau en clair passe du module du formulaire au module de l'heure de Paris, pour être partagée par le message de refus et la page, sans dépendance circulaire.

### Tests

- Tests unitaires sur PGlite : chevauchement partiel et total, créneaux qui se touchent, autre ressource, deux demandes lancées en même temps, et un enregistrement direct en base, sans passer par l'application, refusé lui aussi.
- Test de migration : une base migrée jusqu'à `0002`, puis remplie de deux réservations qui se chevauchent, puis migrée jusqu'au bout. La migration réussit, les deux réservations restent listées, et une nouvelle réservation qui chevauche l'une d'elles est refusée. Ce scénario n'a pas de test E2E : l'interface ne peut plus créer de chevauchement, et la preview part d'une base vide déjà migrée.
- Tests E2E sur la preview (PostgreSQL 17) : un par scénario visible, dont deux personnes connectées dans deux navigateurs qui envoient le même créneau au même moment.
- Les scénarios E2E partagent la base de la preview pendant un passage. Ceux d'avant ce changement réservaient tous la salle Atlas demain de 10 h à 11 h, et seraient désormais refusés les uns après les autres. Chaque scénario qui réserve reçoit donc son propre jour à venir, et une nouvelle tentative du même scénario prend un autre jour.

## Risks / Trade-offs

- [PGlite, en tests et en production sur le poste, n'exécute qu'une requête à la fois] → la simultanéité y est sérialisée d'office. La preuve d'une vraie concurrence vient du scénario E2E joué sur PostgreSQL 17 dans la preview.
- [Retour arrière vers la version précédente] → la base garde la règle. La version précédente enregistre normalement les réservations libres ; sur un chevauchement, la base refuse et la personne voit une page d'erreur au lieu du message. Aucune donnée n'est perdue ni faussée.
- [Les réservations d'une même ressource s'enregistrent une à une] → l'attente ne dure que le temps d'un enregistrement, négligeable pour quelques ressources réservées à la main.
- [Les anciens chevauchements restent en base et affichés] → c'est voulu par l'intention ; ils pourront être traités par une intention dédiée.
- [Les réservations ne sont jamais modifiées aujourd'hui] → si l'on modifie un jour le créneau d'une ancienne réservation en chevauchement, la règle s'appliquera à cette modification.

## Migration Plan

1. La migration `0003` crée la fonction de vérification et le déclencheur sur les réservations. Elle est écrite à la main : l'outil de génération ne connaît pas les déclencheurs.
2. Elle est appliquée avant la mise en service, comme les précédentes. Elle ne touche à aucune donnée et ne peut pas échouer à cause des réservations existantes.
3. Retour arrière : la version précédente de l'application fonctionne avec la base migrée (voir les risques). Aucune migration inverse n'est nécessaire.

## Open Questions

Aucune.
