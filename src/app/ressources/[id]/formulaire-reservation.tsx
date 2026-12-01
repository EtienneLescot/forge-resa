"use client";

import { useActionState } from "react";
import {
  ETAT_VIERGE,
  type EtatDuFormulaire,
} from "@/reservation/etat-du-formulaire";

type ActionDeReservation = (
  etat: EtatDuFormulaire,
  formData: FormData,
) => Promise<EtatDuFormulaire>;

/** Le formulaire de réservation d'une ressource, relié à son action serveur. */
export function FormulaireReservation({
  action,
  titre,
}: {
  action: ActionDeReservation;
  titre: string;
}) {
  const [etat, envoyer, enCours] = useActionState(action, ETAT_VIERGE);
  return (
    <form action={envoyer} aria-labelledby={titre}>
      <ChampsDeReservation etat={etat} enCours={enCours} />
    </form>
  );
}

/** Les champs, le bouton et les messages du formulaire, pour un état donné. */
export function ChampsDeReservation({
  etat,
  enCours,
}: {
  etat: EtatDuFormulaire;
  enCours: boolean;
}) {
  const valeurs = etat.statut === "refusee" ? etat.valeurs : undefined;
  return (
    <>
      <p className="champ">
        <label htmlFor="jour">Jour</label>
        <input
          id="jour"
          name="jour"
          type="date"
          required
          defaultValue={valeurs?.jour}
        />
      </p>
      <p className="champ">
        <label htmlFor="debut">Heure de début</label>
        <input
          id="debut"
          name="debut"
          type="time"
          required
          defaultValue={valeurs?.debut}
        />
      </p>
      <p className="champ">
        <label htmlFor="fin">Heure de fin</label>
        <input
          id="fin"
          name="fin"
          type="time"
          required
          defaultValue={valeurs?.fin}
        />
      </p>
      <p className="champ">
        <label htmlFor="nom">Votre nom</label>
        <input
          id="nom"
          name="nom"
          type="text"
          required
          maxLength={100}
          autoComplete="name"
          defaultValue={valeurs?.nom}
        />
      </p>
      <p>
        <button type="submit" disabled={enCours}>
          {enCours ? "Réservation en cours…" : "Réserver"}
        </button>
      </p>
      <p role="alert" className="refus">
        {etat.statut === "refusee" ? etat.message : null}
      </p>
      <p role="status" className="confirmation">
        {etat.statut === "enregistree" ? etat.message : null}
      </p>
    </>
  );
}
