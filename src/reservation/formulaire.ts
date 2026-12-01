import type { CompteConnecte } from "@/auth/comptes";
import type { Db } from "@/db/client";
import type { EtatDuFormulaire, ValeursSaisies } from "./etat-du-formulaire";
import { formaterHeure, formaterJour } from "./heure-de-paris";
import { reserver } from "./reservations";

/** Le créneau en clair, par exemple « mercredi 2 décembre 2026, de 10:00 à 11:00 ». */
export function decrireCreneau(creneau: { debut: Date; fin: Date }): string {
  return `${formaterJour(creneau.debut)}, de ${formaterHeure(creneau.debut)} à ${formaterHeure(creneau.fin)}`;
}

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
