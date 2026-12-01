import { drizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";
import * as schema from "./schema";

/** Une base Drizzle, quel que soit le pilote : PostgreSQL en ligne, PGlite dans les tests. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

let instance: Db | undefined;

export function getDb(): Db {
  if (!instance) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL n'est pas définie.");
    }
    instance = drizzle(new Pool({ connectionString, max: 5 }), { schema });
  }
  return instance;
}
