import { and, asc, eq, gt, lt } from "drizzle-orm";
import type { CompteConnecte } from "@/auth/comptes";
import type { Db } from "@/db/client";
import { reservations } from "@/db/schema";
import { decrireCreneau, instantDeParis } from "./heure-de-paris";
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

/**
 * Le refus que la base oppose à une réservation qui en chevauche une autre de la même ressource
 * (migration 0003) : le code standard d'une violation d'exclusion, et le nom de la règle.
 */
const REFUS_DU_CHEVAUCHEMENT = {
  code: "23P01",
  constraint: "reservations_sans_chevauchement",
} as const;

function refus(motif: string): ResultatDeReservation {
  return { acceptee: false, motif };
}

/** Le motif d'un refus pour chevauchement, qui cite les créneaux déjà occupés. */
export function motifCreneauOccupe(occupes: Creneau[]): string {
  if (occupes.length === 0) {
    return "Ce créneau est déjà occupé. Choisissez un autre créneau.";
  }
  const creneaux = occupes.map(decrireCreneau).join(" et ");
  return `Ce créneau est déjà occupé : ${creneaux}. Choisissez un autre créneau.`;
}

/** Vrai si l'erreur, ou l'une de ses causes, est le refus d'un chevauchement par la base. */
export function estUnChevauchement(erreur: unknown): boolean {
  let courante = erreur;
  for (let profondeur = 0; profondeur < 5; profondeur++) {
    if (typeof courante !== "object" || courante === null) return false;
    const { code, constraint, cause } = courante as Record<string, unknown>;
    if (
      code === REFUS_DU_CHEVAUCHEMENT.code &&
      constraint === REFUS_DU_CHEVAUCHEMENT.constraint
    ) {
      return true;
    }
    courante = cause;
  }
  return false;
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
 * Refuse, avec un motif lisible, un créneau incohérent, déjà passé, ou qui chevauche une
 * réservation de la même ressource. Le chevauchement est jugé par la base seule, y compris
 * quand deux demandes arrivent au même instant.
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
  try {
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
  } catch (erreur) {
    if (!estUnChevauchement(erreur)) throw erreur;
    const occupes = await reservationsQuiChevauchent(db, ressource.id, creneau);
    return refus(motifCreneauOccupe(occupes));
  }
}

/** Les réservations d'une ressource dont le créneau chevauche celui donné, de la plus proche à la plus lointaine. */
export async function reservationsQuiChevauchent(
  db: Db,
  ressourceId: string,
  creneau: Creneau,
): Promise<Reservation[]> {
  return db
    .select()
    .from(reservations)
    .where(
      and(
        eq(reservations.ressourceId, ressourceId),
        lt(reservations.debut, creneau.fin),
        gt(reservations.fin, creneau.debut),
      ),
    )
    .orderBy(asc(reservations.debut), asc(reservations.id));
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
