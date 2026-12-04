import type { CompteConnecte } from "@/auth/comptes";
import type { Db } from "@/db/client";
import type { EtatDuFormulaire, ValeursSaisies } from "./etat-du-formulaire";
import { decrireCreneau } from "./heure-de-paris";
import { reserver } from "./reservations";

function champ(formData: FormData, nom: keyof ValeursSaisies): string {
  const valeur = formData.get(nom);
  return typeof valeur === "string" ? valeur : "";
}

export function lireValeurs(formData: FormData): ValeursSaisies {
  return {
    jour: champ(formData, "jour"),
    debut: champ(formData, "debut"),
    fin: champ(formData, "fin"),
  };
}

/** Traite le formulaire de réservation d'une ressource, au nom du compte connecté, et donne l'état à afficher. */
export async function traiterDemande(
  db: Db,
  demande: { ressourceId: string; compte: CompteConnecte },
  formData: FormData,
  maintenant: Date,
): Promise<EtatDuFormulaire> {
  const valeurs = lireValeurs(formData);
  const resultat = await reserver(db, { ...demande, ...valeurs }, maintenant);
  if (!resultat.acceptee) {
    return { statut: "refusee", message: resultat.motif, valeurs };
  }
  const { ressource, reservation } = resultat;
  return {
    statut: "enregistree",
    message: `Réservation enregistrée : ${ressource.nom}, ${decrireCreneau(reservation)}, au nom de ${reservation.nom}.`,
  };
}
