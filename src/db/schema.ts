// Le schéma de la base. Chaque intention qui ajoute des données l'étend,
// puis génère sa migration avec `npm run db:generate`.
import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const TYPES_RESSOURCE = ["salle", "materiel"] as const;

/** Les ressources proposées à la réservation : salles et matériel. */
export const ressources = pgTable(
  "ressources",
  {
    id: text("id").primaryKey(),
    nom: text("nom").notNull(),
    type: text("type", { enum: TYPES_RESSOURCE }).notNull(),
  },
  (t) => [check("type_connu", sql`${t.type} in ('salle', 'materiel')`)],
);

/** Une réservation d'une ressource sur un créneau, au nom d'une personne. */
export const reservations = pgTable(
  "reservations",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    ressourceId: text("ressource_id")
      .notNull()
      .references(() => ressources.id),
    debut: timestamp("debut", { withTimezone: true }).notNull(),
    fin: timestamp("fin", { withTimezone: true }).notNull(),
    nom: text("nom").notNull(),
    creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("creneau_coherent", sql`${t.fin} > ${t.debut}`),
    index("reservations_ressource_debut").on(t.ressourceId, t.debut),
  ],
);
