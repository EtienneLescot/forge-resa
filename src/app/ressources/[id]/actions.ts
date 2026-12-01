"use server";

import { refresh } from "next/cache";
import { compteConnecte } from "@/auth/session-courante";
import { getDb } from "@/db/client";
import type { EtatDuFormulaire } from "@/reservation/etat-du-formulaire";
import { lireValeurs, traiterDemande } from "@/reservation/formulaire";
import { MOTIFS_DE_REFUS } from "@/reservation/reservations";

/**
 * Réserve la ressource sur le créneau saisi, au nom du compte connecté, puis rafraîchit la page
 * si la réservation est acceptée. Sans session valable, refuse sans rien enregistrer.
 */
export async function reserverCreneau(
  ressourceId: string,
  _etatPrecedent: EtatDuFormulaire,
  formData: FormData,
): Promise<EtatDuFormulaire> {
  const compte = await compteConnecte();
  if (!compte) {
    return {
      statut: "refusee",
      message: MOTIFS_DE_REFUS.connexionRequise,
      valeurs: lireValeurs(formData),
    };
  }
  const etat = await traiterDemande(
    getDb(),
    { ressourceId, compte },
    formData,
    new Date(),
  );
  if (etat.statut === "enregistree") refresh();
  return etat;
}
