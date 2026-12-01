import { sql } from "drizzle-orm";
import type { Db } from "./client";

export type EtatSante =
  { statut: "ok" } | { statut: "degrade"; raison: string };

/** Vérifie que l'application joint sa base. */
export async function verifierSante(db: Db): Promise<EtatSante> {
  try {
    await db.execute(sql`select 1`);
    return { statut: "ok" };
  } catch {
    return { statut: "degrade", raison: "base injoignable" };
  }
}
