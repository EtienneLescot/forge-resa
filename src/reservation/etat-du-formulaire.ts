// L'état du formulaire de réservation, partagé entre le serveur et le navigateur.
// Ce module n'importe rien : il peut être chargé côté client sans la base.

/** Les valeurs saisies, renvoyées en cas de refus pour ne pas les perdre. */
export interface ValeursSaisies {
  jour: string;
  debut: string;
  fin: string;
  nom: string;
}

export type EtatDuFormulaire =
  | { statut: "vierge" }
  | { statut: "refusee"; message: string; valeurs: ValeursSaisies }
  | { statut: "enregistree"; message: string };

export const ETAT_VIERGE: EtatDuFormulaire = { statut: "vierge" };
