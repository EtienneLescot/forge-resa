"use client";

import { useActionState } from "react";
import { ETAT_VIERGE, type EtatDuCompte } from "./etat-du-compte";

type ActionDeCompte = (
  etat: EtatDuCompte,
  formData: FormData,
) => Promise<EtatDuCompte>;

/** « creation » pour créer un compte, « connexion » pour se connecter. */
export type Mode = "creation" | "connexion";

/** Ce que la personne doit savoir de l'usage de ses données avant de créer son compte. */
export const USAGE_DES_DONNEES =
  "Votre nom sera visible par tous, y compris par les visiteurs non connectés, sur chacune de vos réservations. Votre adresse e-mail sert uniquement à vous connecter : elle n'est montrée à personne.";

const BOUTONS: Record<Mode, { libelle: string; enCours: string }> = {
  creation: { libelle: "Créer mon compte", enCours: "Création en cours…" },
  connexion: { libelle: "Se connecter", enCours: "Connexion en cours…" },
};

/** Le formulaire de création de compte ou de connexion, relié à son action serveur. */
export function FormulaireDeCompte({
  mode,
  action,
  retour,
  titre,
}: {
  mode: Mode;
  action: ActionDeCompte;
  retour: string;
  titre: string;
}) {
  const [etat, envoyer, enCours] = useActionState(action, ETAT_VIERGE);
  return (
    <form action={envoyer} aria-labelledby={titre}>
      <ChampsDeCompte
        mode={mode}
        etat={etat}
        enCours={enCours}
        retour={retour}
      />
    </form>
  );
}

/**
 * Les champs, le bouton et le message de refus, pour un état donné. Le mot de passe n'est jamais
 * réaffiché, et il n'a pas de longueur minimale native : le refus est expliqué par l'application.
 */
export function ChampsDeCompte({
  mode,
  etat,
  enCours,
  retour,
}: {
  mode: Mode;
  etat: EtatDuCompte;
  enCours: boolean;
  retour: string;
}) {
  const valeurs = etat.statut === "refusee" ? etat.valeurs : undefined;
  const creation = mode === "creation";
  const bouton = BOUTONS[mode];
  return (
    <>
      <input type="hidden" name="retour" value={retour} />
      {creation && (
        <>
          <p id="usage-des-donnees" className="aide">
            {USAGE_DES_DONNEES}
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
              aria-describedby="usage-des-donnees"
              defaultValue={valeurs?.nom}
            />
          </p>
        </>
      )}
      <p className="champ">
        <label htmlFor="email">Adresse e-mail</label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={valeurs?.email}
        />
      </p>
      <p className="champ">
        <label htmlFor="motDePasse">Mot de passe</label>
        <input
          id="motDePasse"
          name="motDePasse"
          type="password"
          required
          autoComplete={creation ? "new-password" : "current-password"}
          aria-describedby={creation ? "aide-mot-de-passe" : undefined}
        />
        {creation && (
          <span id="aide-mot-de-passe" className="aide">
            Au moins 12 caractères.
          </span>
        )}
      </p>
      <p>
        <button type="submit" disabled={enCours}>
          {enCours ? bouton.enCours : bouton.libelle}
        </button>
      </p>
      <p role="alert" className="refus">
        {etat.statut === "refusee" ? etat.message : null}
      </p>
    </>
  );
}
