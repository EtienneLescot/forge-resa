// L'état des formulaires de connexion et de création de compte, partagé entre le serveur et le
// navigateur. Ce module n'importe rien : il peut être chargé côté client sans la base.

/** Les valeurs renvoyées en cas de refus, pour ne pas les perdre. Jamais le mot de passe. */
export interface ValeursDuCompte {
  nom: string;
  email: string;
}

export type EtatDuCompte =
  | { statut: "vierge" }
  | { statut: "refusee"; message: string; valeurs: ValeursDuCompte };

export const ETAT_VIERGE: EtatDuCompte = { statut: "vierge" };

/**
 * L'adresse où revenir après la connexion : un chemin de l'application, jamais un autre site.
 * Tout ce qui sort de l'application, ou ne se lit pas, renvoie à l'accueil.
 */
export function adresseDeRetour(valeur: string | undefined | null): string {
  if (!valeur?.startsWith("/")) return "/";
  const base = "https://application.invalid";
  try {
    const url = new URL(valeur, base);
    if (url.origin !== base) return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}

/** Le lien vers une page de compte, qui ramène ensuite à la page donnée. */
export function lienAvecRetour(page: string, retour: string): string {
  const chemin = adresseDeRetour(retour);
  return chemin === "/" ? page : `${page}?retour=${encodeURIComponent(chemin)}`;
}
