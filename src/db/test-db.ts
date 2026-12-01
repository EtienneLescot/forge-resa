import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Db } from "./client";
import * as schema from "./schema";

/** Une base PostgreSQL en mémoire (PGlite), migrée, pour les tests unitaires. */
export async function baseDeTest(): Promise<Db> {
  const db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder: "drizzle" });
  return db as unknown as Db;
}

/** Un compte de test, créé directement en base (sans hachage, pour aller vite). */
export async function compteDeTest(
  db: Db,
  nom = "Camille",
): Promise<{ id: number; nom: string }> {
  const [compte] = await db
    .insert(schema.comptes)
    .values({
      nom,
      email: `${nom.toLowerCase()}.${crypto.randomUUID()}@exemple.fr`,
      empreinteMotDePasse: "aucune",
    })
    .returning({ id: schema.comptes.id, nom: schema.comptes.nom });
  return compte;
}
