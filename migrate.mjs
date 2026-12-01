// Applique les migrations de ./drizzle. Lancé par la CI avant chaque déploiement,
// avec la clé de la CI : l'application, elle, n'a pas le droit de modifier le schéma.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL n'est pas définie.");
  process.exit(1);
}
const pool = new pg.Pool({ connectionString, max: 1 });
try {
  await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  console.log("Migrations appliquées.");
} finally {
  await pool.end();
}
