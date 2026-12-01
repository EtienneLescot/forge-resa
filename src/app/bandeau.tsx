import Link from "next/link";
import type { CompteConnecte } from "@/auth/comptes";
import { lienAvecRetour } from "@/auth/etat-du-compte";

/** Les liens pour se connecter ou créer un compte, qui ramènent ensuite à la page donnée. */
export function LiensDeConnexion({ retour }: { retour: string }) {
  return (
    <ul className="liens-de-connexion">
      <li>
        <Link href={lienAvecRetour("/connexion", retour)}>Se connecter</Link>
      </li>
      <li>
        <Link href={lienAvecRetour("/creer-un-compte", retour)}>
          Créer un compte
        </Link>
      </li>
    </ul>
  );
}

/** Le bandeau du haut de page : le nom de la personne connectée et la déconnexion, ou les liens de connexion. */
export function BandeauDeConnexion({
  compte,
  deconnexion,
}: {
  compte: CompteConnecte | null;
  deconnexion: () => Promise<void>;
}) {
  return (
    <nav aria-label="Compte" className="bandeau">
      {compte ? (
        <>
          <p>
            Bonjour, <strong>{compte.nom}</strong>
          </p>
          <form action={deconnexion}>
            <button type="submit">Se déconnecter</button>
          </form>
        </>
      ) : (
        <LiensDeConnexion retour="/" />
      )}
    </nav>
  );
}
