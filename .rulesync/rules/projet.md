---
root: false
targets: ["*"]
description: "La stack de forge-resa et ses conventions"
globs: ["**/*"]
---

# forge-resa : la stack

- **Next.js 16** (App Router, `src/app`), React 19, TypeScript strict. Cette version de Next.js diffère de ce que tu connais : lis le guide concerné dans `node_modules/next/dist/docs/` avant d'écrire du code.
- **PostgreSQL** avec Drizzle ORM. Le schéma est dans `src/db/schema.ts`. Après une modification du schéma, génère la migration avec `npm run db:generate`. Elle est appliquée avant chaque mise en service ; elle doit rester compatible avec la version précédente, pour que le retour arrière fonctionne.
- **Les règles de qualité** : ESLint avec les règles SonarJS (bugs, code smells, complexité), 80 % de couverture sur les lignes modifiées, 3 % de duplication au plus.
- **Le code métier vit hors des pages**, dans `src/` (par exemple `src/reservation/`), sous forme de fonctions qui reçoivent la base (`Db`) en paramètre. Les tests unitaires les vérifient sur une base PostgreSQL en mémoire (`baseDeTest()` de `src/db/test-db.ts`).
- **Les pages restent minces.** Elles sont couvertes par les scénarios E2E dans `e2e/`, pas par les tests unitaires.
- **Les scénarios E2E** tournent en local avec `npm run e2e`, qui démarre une base PGlite et un serveur. En CI, ils tournent sur la preview.
- **Interface** : en français, accessible (libellés, rôles, contrastes), sans dépendance d'interface ajoutée sans raison.
