# Tasks

## 1. Données

- [ ] 1.1 Ajouter les tables des comptes et des sessions et la colonne du compte sur les réservations, générer la migration avec `npm run db:generate` et vérifier qu'elle s'applique sur une base de test qui contient déjà des réservations

## 2. Comptes et sessions

- [ ] 2.1 Écrire le hachage et la vérification des mots de passe, et vérifier par des tests unitaires [comptes/creer-un-compte] que le mot de passe n'est jamais conservé en clair, que deux empreintes du même mot de passe diffèrent et que la vérification refuse un mauvais mot de passe
- [ ] 2.2 Écrire la création d'un compte et vérifier par un test unitaire [comptes/creer-un-compte] qu'elle enregistre le nom et l'adresse et refuse une adresse déjà prise, quelle que soit sa casse
- [ ] 2.3 Refuser un mot de passe trop court et vérifier par un test unitaire [comptes/refuser-un-mot-de-passe-trop-court] le message et l'absence de compte créé
- [ ] 2.4 Écrire la vérification des identifiants et vérifier par un test unitaire [comptes/se-connecter] qu'elle reconnaît le compte
- [ ] 2.5 Vérifier par un test unitaire [comptes/refuser-une-connexion-erronee-sans-rien-reveler] qu'un mauvais mot de passe et une adresse inconnue donnent le même refus
- [ ] 2.6 Écrire l'ouverture, la lecture et la fermeture d'une session, et vérifier par des tests unitaires [comptes/se-connecter] le cookie inaccessible au JavaScript et protégé contre les requêtes intersites, l'expiration, et [comptes/se-deconnecter] qu'une session fermée ne vaut plus rien
- [ ] 2.7 Écrire les actions de création de compte, de connexion et de déconnexion, et vérifier par des tests unitaires le cookie posé ou effacé, le retour vers la page d'origine et le refus d'une adresse de retour extérieure

## 3. Réservation

- [ ] 3.1 Faire réserver au nom du compte et vérifier par un test unitaire [reservation/reserver-sous-son-compte] que le nom enregistré est celui du compte, rattaché au compte
- [ ] 3.2 Vérifier par un test unitaire [reservation/voir-les-reservations-a-venir-d-une-ressource] qu'une réservation antérieure, à nom libre et sans compte, reste listée
- [ ] 3.3 Refuser la réservation sans session et vérifier par un test unitaire de l'action [reservation/reserver-sans-etre-connecte] qu'aucune réservation n'est enregistrée

## 4. Interface

- [ ] 4.1 Ajouter le bandeau de connexion et les pages « Se connecter » et « Créer un compte », et vérifier par des tests E2E [comptes/creer-un-compte], [comptes/refuser-un-mot-de-passe-trop-court], [comptes/se-connecter] et [comptes/refuser-une-connexion-erronee-sans-rien-reveler]
- [ ] 4.2 Retirer le champ du nom du formulaire de réservation et proposer la connexion aux visiteurs, et vérifier par des tests E2E [reservation/reserver-un-creneau], [reservation/reserver-sous-son-compte], [reservation/reserver-sans-etre-connecte] et [reservation/voir-les-reservations-a-venir-d-une-ressource] vu par un visiteur
- [ ] 4.3 Vérifier par un test E2E [comptes/se-deconnecter] qu'après la déconnexion la réservation n'est plus proposée
- [ ] 4.4 Adapter les tests E2E [reservation/refuser-un-creneau-incoherent] et [reservation/refuser-un-creneau-passe] à une personne connectée

## 5. Suites de la séance de questions d'experts

- [ ] 5.1 Afficher la mention d'information sur le formulaire de création de compte, et la vérifier par des tests unitaire et E2E [comptes/lire-l-usage-de-ses-donnees-en-creant-un-compte]
- [ ] 5.2 Refuser un nom trompeur, et le vérifier par des tests unitaire et E2E [comptes/refuser-un-nom-avec-des-caracteres-invisibles]
- [ ] 5.3 Vérifier par un test E2E permanent que trois personnes connectées ou non ne voient jamais la session d'une autre [comptes/se-connecter]
- [ ] 5.4 Vérifier par un test E2E permanent tout le parcours au clavier seul, de la création du compte à la déconnexion en passant par une réservation [comptes/creer-un-compte]

## 6. Vérification

- [ ] 6.1 `npm run verifier` et `npm run e2e` sont verts

## Workflow follow-up

- Archiver le changement avec `npx openspec archive authentifier-pour-reserver --yes`, puis `npx openspec validate --all --strict`.
- Livrer avec la skill « livrer ».
