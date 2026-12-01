import { and, asc, eq, gt } from "drizzle-orm";
import type { CompteConnecte } from "@/auth/comptes";
import type { Db } from "@/db/client";
import { reservations } from "@/db/schema";
import { instantDeParis } from "./heure-de-paris";
import { type Ressource, trouverRessource } from "./ressources";

export type Reservation = typeof reservations.$inferSelect;

/**
 * Ce que la personne connectée saisit : le jour et les heures sont ceux de Paris.
 * Le nom n'est pas saisi : c'est celui du compte.
 */
export interface DemandeDeReservation {
  ressourceId: string;
  jour: string;
  debut: string;
  fin: string;
  compte: CompteConnecte;
}

export type ResultatDeReservation =
  | { acceptee: true; reservation: Reservation; ressource: Ressource }
  | { acceptee: false; motif: string };

export const MOTIFS_DE_REFUS = {
  connexionRequise: "Connectez-vous pour réserver.",
  creneauIllisible: "Indiquez un jour, une heure de début et une heure de fin.",
  creneauIncoherent: "L'heure de fin doit être après l'heure de début.",
  creneauPasse:
    "Ce créneau est déjà passé : choisissez un jour et une heure à venir.",
  ressourceInconnue: "Cette ressource n'est pas proposée à la réservation.",
} as const;

type Creneau = { debut: Date; fin: Date };

function refus(motif: string): ResultatDeReservation {
  return { acceptee: false, motif };
}

function lireCreneau(
  demande: DemandeDeReservation,
  maintenant: Date,
): Creneau | string {
  const debut = instantDeParis(demande.jour, demande.debut);
  const fin = instantDeParis(demande.jour, demande.fin);
  if (!debut || !fin) return MOTIFS_DE_REFUS.creneauIllisible;
  if (fin.getTime() <= debut.getTime()) {
    return MOTIFS_DE_REFUS.creneauIncoherent;
  }
  if (debut.getTime() < maintenant.getTime()) {
    return MOTIFS_DE_REFUS.creneauPasse;
  }
  return { debut, fin };
}

/**
 * Réserve une ressource sur un créneau, au nom du compte connecté.
 * Refuse, avec un motif lisible, un créneau incohérent ou déjà passé.
 */
export async function reserver(
  db: Db,
  demande: DemandeDeReservation,
  maintenant: Date,
): Promise<ResultatDeReservation> {
  const creneau = lireCreneau(demande, maintenant);
  if (typeof creneau === "string") return refus(creneau);
  const ressource = await trouverRessource(db, demande.ressourceId);
  if (!ressource) return refus(MOTIFS_DE_REFUS.ressourceInconnue);
  const [reservation] = await db
    .insert(reservations)
    .values({
      ressourceId: ressource.id,
      ...creneau,
      nom: demande.compte.nom,
      compteId: demande.compte.id,
    })
    .returning();
  return { acceptee: true, reservation, ressource };
}

/** Les réservations d'une ressource dont le créneau n'est pas terminé, de la plus proche à la plus lointaine. */
export async function reservationsAVenir(
  db: Db,
  ressourceId: string,
  maintenant: Date,
): Promise<Reservation[]> {
  return db
    .select()
    .from(reservations)
    .where(
      and(
        eq(reservations.ressourceId, ressourceId),
        gt(reservations.fin, maintenant),
      ),
    )
    .orderBy(asc(reservations.debut), asc(reservations.id));
}
