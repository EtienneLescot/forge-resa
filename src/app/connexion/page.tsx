import Link from "next/link";
import { Suspense } from "react";
import { seConnecter } from "@/auth/actions";
import { adresseDeRetour, lienAvecRetour } from "@/auth/etat-du-compte";
import { FormulaireDeCompte } from "@/auth/formulaire-de-compte";

export default function PageConnexion({
  searchParams,
}: PageProps<"/connexion">) {
  return (
    <main>
      <h1 id="titre-connexion">Se connecter</h1>
      <Suspense fallback={<p>Chargement du formulaire…</p>}>
        {searchParams.then(({ retour }) => {
          const chemin = adresseDeRetour(
            typeof retour === "string" ? retour : undefined,
          );
          return (
            <>
              <FormulaireDeCompte
                mode="connexion"
                action={seConnecter}
                retour={chemin}
                titre="titre-connexion"
              />
              <p>
                Pas encore de compte ?{" "}
                <Link href={lienAvecRetour("/creer-un-compte", chemin)}>
                  Créer un compte
                </Link>
              </p>
            </>
          );
        })}
      </Suspense>
    </main>
  );
}
