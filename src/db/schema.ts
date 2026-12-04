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
  uniqueIndex,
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

/**
 * Le compte d'une personne. L'adresse est enregistrée en minuscules, et le mot de passe
 * seulement sous forme d'empreinte (voir src/auth/mots-de-passe.ts).
 */
export const comptes = pgTable(
  "comptes",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    nom: text("nom").notNull(),
    email: text("email").notNull(),
    empreinteMotDePasse: text("empreinte_mot_de_passe").notNull(),
    creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("comptes_email").on(t.email)],
);

/** Une session ouverte. Son identifiant est l'empreinte du jeton remis au navigateur, jamais le jeton. */
export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  compteId: integer("compte_id")
    .notNull()
    .references(() => comptes.id, { onDelete: "cascade" }),
  expireLe: timestamp("expire_le", { withTimezone: true }).notNull(),
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Une réservation d'une ressource sur un créneau, au nom d'une personne.
 * Les réservations faites avant l'arrivée des comptes n'ont pas de compte : leur nom a été saisi.
 * Deux réservations de la même ressource ne peuvent plus se chevaucher : la base le vérifie à chaque
 * enregistrement, par un déclencheur que Drizzle ne décrit pas (migration 0003). Les chevauchements
 * enregistrés avant cette règle sont conservés.
 */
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
    compteId: integer("compte_id").references(() => comptes.id),
    creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("creneau_coherent", sql`${t.fin} > ${t.debut}`),
    index("reservations_ressource_debut").on(t.ressourceId, t.debut),
  ],
);
