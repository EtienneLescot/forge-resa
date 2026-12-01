import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { ressources, TYPES_RESSOURCE } from "@/db/schema";

export type Ressource = typeof ressources.$inferSelect;
export type TypeRessource = Ressource["type"];

/** Le libellé de chaque type de ressource, tel qu'il est affiché. */
export const LIBELLES_TYPE: Record<TypeRessource, string> = {
  salle: "Salle",
  materiel: "Matériel",
};

/** Les ressources réservables : les salles d'abord, puis le matériel, chacun par nom. */
export async function listerRessources(db: Db): Promise<Ressource[]> {
  const toutes = await db.select().from(ressources);
  return toutes.sort(
    (a, b) =>
      TYPES_RESSOURCE.indexOf(a.type) - TYPES_RESSOURCE.indexOf(b.type) ||
      a.nom.localeCompare(b.nom, "fr"),
  );
}

/** La ressource d'identifiant donné, si elle est proposée à la réservation. */
export async function trouverRessource(
  db: Db,
  id: string,
): Promise<Ressource | undefined> {
  const [ressource] = await db
    .select()
    .from(ressources)
    .where(eq(ressources.id, id));
  return ressource;
}
