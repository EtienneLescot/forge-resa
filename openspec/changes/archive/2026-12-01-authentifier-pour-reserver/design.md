# Design

## Context

L'application liste les ressources et permet de réserver un créneau au nom saisi dans le formulaire (intention #2). Il n'y a ni compte ni session. La motivation est dans `proposal.md`, les exigences dans les deltas de spec.

Contraintes du socle : Next.js 16 avec Cache Components (toute lecture de la requête, cookies compris, doit être sous `<Suspense>`), code métier hors des pages et testé sur PGlite, 80 % de couverture des lignes modifiées, 3 % de duplication au plus, migrations compatibles avec la version précédente. Contraintes de l'intention : chemin sensible, mots de passe hachés et salés par un algorithme lent, cookie de session inaccessible au JavaScript et protégé contre les requêtes intersites, réservations existantes conservées.

## Goals / Non-Goals

**Goals:**

- Des comptes et des sessions sans dépendance ajoutée, avec des choix de sécurité explicites et testés.
- Un contrôle d'accès fait côté serveur, au moment d'enregistrer la réservation, et pas seulement dans l'interface.
- Tout le code d'authentification regroupé dans `src/auth/`, pour qu'il soit repéré comme chemin sensible.

**Non-Goals:**

- Limiter le nombre de tentatives de connexion : l'intention ne le demande pas, l'opérateur l'a accepté.
- Mot de passe oublié, vérification de l'adresse, fournisseur d'identité, rôles, double authentification : hors périmètre.
- Supprimer ou modifier un compte.

## Decisions

### Données

- Table `comptes` : identifiant généré, nom, adresse e-mail, empreinte du mot de passe, date de création. L'adresse est enregistrée sans espaces autour et en minuscules ; un index unique garantit un seul compte par adresse, y compris quand deux créations arrivent en même temps.
- Table `sessions` : l'identifiant est l'empreinte SHA-256 du jeton remis au navigateur, jamais le jeton lui-même ; compte, date d'expiration, date de création. Si la base fuit, ses lignes ne permettent pas d'ouvrir une session. Les sessions d'un compte sont supprimées avec lui.
- Table `reservations` : nouvelle colonne facultative qui rattache la réservation au compte. Le nom reste copié dans la réservation au moment où elle est faite. Les réservations antérieures gardent leur nom libre et n'ont pas de compte : elles restent affichées sans traitement particulier.

### Mots de passe

- Hachage par scrypt, fourni par Node.js : aucune dépendance ajoutée. Paramètres N = 2^15, r = 8, p = 3 (32 Mio de mémoire), qui figurent parmi les réglages recommandés par l'OWASP pour scrypt. Sel aléatoire de 16 octets par mot de passe, empreinte de 64 octets.
- L'empreinte enregistrée porte l'algorithme et ses paramètres, pour pouvoir les renforcer plus tard sans invalider les comptes existants.
- La comparaison se fait en temps constant.
- Longueur : au moins 12 caractères, au plus 256 pour borner le coût du hachage. Le mot de passe n'est ni tronqué ni débarrassé de ses espaces.
- Alternative écartée : Argon2id, recommandé en premier par l'OWASP, mais encore expérimental dans Node.js et sinon disponible seulement par une dépendance native.

### Connexion

- Une adresse inconnue et un mauvais mot de passe donnent exactement le même message : « Adresse e-mail ou mot de passe incorrect. »
- Pour une adresse inconnue, le serveur vérifie quand même le mot de passe contre une empreinte factice, pour que le temps de réponse ne trahisse pas l'existence du compte.
- Chaque connexion et chaque création de compte ouvre une nouvelle session, avec un nouveau jeton aléatoire de 32 octets. Les sessions expirées du compte sont supprimées à cette occasion.

### Session et cookie

- Le cookie `session` porte le jeton. Il est `HttpOnly` (inaccessible au JavaScript de la page) et `SameSite=Lax` (le navigateur ne l'envoie pas avec une requête intersites qui modifie quelque chose, comme l'envoi d'un formulaire depuis un autre site). Les actions serveur de Next.js vérifient en plus que l'origine de la requête est l'application elle-même.
- `SameSite=Lax` plutôt que `Strict` : avec `Strict`, une personne qui arrive par un lien depuis sa messagerie semblerait déconnectée à la première page. `Lax` ne laisse passer le cookie que sur une simple navigation, qui ne modifie rien.
- Le cookie est `Secure` (envoyé seulement en HTTPS) sauf quand l'application est servie sur le poste lui-même (`localhost`), où le trafic ne quitte pas la machine et où certains navigateurs refusent un cookie `Secure` en HTTP.
- La session dure 7 jours, sans prolongation. La déconnexion supprime la session en base et le cookie : un jeton copié avant la déconnexion ne sert plus à rien.

### Contrôle d'accès

- L'action de réservation lit la session côté serveur. Sans session valable, elle refuse sans rien enregistrer, même si quelqu'un envoie le formulaire à la main.
- La fonction métier de réservation exige un compte : on ne peut pas l'appeler sans. Le nom enregistré est celui du compte, jamais une valeur envoyée par le navigateur.
- Le champ « Votre nom » disparaît du formulaire.

### Interface

- Un bandeau en haut de chaque page : « Connecté en tant que <nom> » et un bouton « Se déconnecter », ou les liens « Se connecter » et « Créer un compte ». Il lit la session sous `<Suspense>`.
- `/connexion` et `/creer-un-compte` : un formulaire chacun, avec des libellés explicites, les bonnes valeurs d'auto-complétion (nom, e-mail, mot de passe actuel ou nouveau) et l'aide « Au moins 12 caractères ». Le refus est annoncé dans une zone `role="alert"`. L'adresse saisie est conservée en cas de refus, jamais le mot de passe.
- Le champ du mot de passe n'a pas de longueur minimale native, pour que le refus soit expliqué par le message de l'application et non par une infobulle du navigateur.
- Sur la page d'une ressource, une personne non connectée voit, à la place du formulaire, « Connectez-vous pour réserver <ressource>. » avec les deux liens. Après la connexion ou la création du compte, elle revient sur la page de la ressource. L'adresse de retour n'accepte qu'un chemin de l'application, pour qu'un lien piégé ne puisse pas renvoyer vers un autre site.
- Après la déconnexion, la page courante est rafraîchie : le formulaire de réservation laisse la place à la proposition de connexion.

### Suites de la séance de questions d'experts

Ajoutées à la demande de l'opérateur après la séance du 01/12/2026, qui est consignée dans le journal de la PR :

- Le formulaire de création de compte affiche une mention : le nom sera visible par tous, y compris des visiteurs, sur chaque réservation ; l'adresse e-mail sert uniquement à se connecter et n'est montrée à personne.
- Un nom qui contient un caractère de contrôle, un caractère de mise en forme invisible (espace sans largeur, marques et contrôles de direction d'écriture) ou un séparateur de ligne ou de paragraphe est refusé. Les lettres accentuées, les espaces ordinaires et les signes diacritiques restent acceptés. Le même message sert pour tous ces cas.
- Deux tests E2E permanents, sans nouveau scénario : trois personnes ouvrent les mêmes pages en même temps et ne voient jamais la session d'une autre ; une personne fait tout le parcours au clavier seul. Ils sont rangés dans un fichier joué avant les autres, pour que les vidéos de démonstration du dossier restent celles des scénarios principaux.

### Tests

- Tests unitaires sur PGlite pour les mots de passe, les comptes, les sessions, les actions et la réservation.
- Les scénarios E2E créent des comptes à adresse unique, parce que la base de preview peut être réutilisée.

## Risks / Trade-offs

- [Pas de limite au nombre de tentatives de connexion : un mot de passe peut être deviné par essais répétés] → accepté par l'opérateur dans l'intention ; le hachage lent ralentit chaque essai, sans l'empêcher.
- [La création d'un compte révèle qu'une adresse a déjà un compte, par le message « Un compte existe déjà avec cette adresse e-mail. »] → inévitable sans vérification de l'adresse, hors périmètre ; la connexion, elle, ne révèle rien.
- [Le hachage lent consomme du processeur et 32 Mio de mémoire par connexion] → acceptable au volume attendu ; à revoir avec une limite de tentatives.
- [Un compte ne peut être ni supprimé ni modifié] → hors périmètre (administration des comptes) ; à traiter avant d'ouvrir l'application largement, au titre du RGPD.
- [Sessions expirées d'un compte inactif conservées en base] → supprimées à la prochaine connexion du compte ; volume négligeable.

## Migration Plan

- Une migration additive : création des tables `comptes` et `sessions`, ajout d'une colonne facultative à `reservations`. La version précédente ignore les nouvelles tables et la nouvelle colonne : le retour arrière reste possible sans toucher au schéma. Après un retour arrière, la réservation redevient ouverte à tous, au nom saisi.
