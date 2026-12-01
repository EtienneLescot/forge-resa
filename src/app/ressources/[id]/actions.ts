"use server";

import { refresh } from "next/cache";
import { getDb } from "@/db/client";
import type { EtatDuFormulaire } from "@/reservation/etat-du-formulaire";
import { traiterDemande } from "@/reservation/formulaire";

/** Réserve la ressource sur le créneau saisi, puis rafraîchit la page si la réservation est acceptée. */
export async function reserverCreneau(
  ressourceId: string,
  _etatPrecedent: EtatDuFormulaire,
  formData: FormData,
): Promise<EtatDuFormulaire> {
  const etat = await traiterDemande(getDb(), ressourceId, formData, new Date());
  if (etat.statut === "enregistree") refresh();
  return etat;
}
