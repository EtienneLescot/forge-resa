import Link from "next/link";
import { Suspense } from "react";
import { creerUnCompte } from "@/auth/actions";
import { adresseDeRetour, lienAvecRetour } from "@/auth/etat-du-compte";
import { FormulaireDeCompte } from "@/auth/formulaire-de-compte";

export default function PageCreerUnCompte({
  searchParams,
}: PageProps<"/creer-un-compte">) {
  return (
    <main>
      <h1 id="titre-creation">Créer un compte</h1>
      <Suspense fallback={<p>Chargement du formulaire…</p>}>
        {searchParams.then(({ retour }) => {
          const chemin = adresseDeRetour(
            typeof retour === "string" ? retour : undefined,
          );
          return (
            <>
              <FormulaireDeCompte
                mode="creation"
                action={creerUnCompte}
                retour={chemin}
                titre="titre-creation"
              />
              <p>
                Déjà un compte ?{" "}
                <Link href={lienAvecRetour("/connexion", chemin)}>
                  Se connecter
                </Link>
              </p>
            </>
          );
        })}
      </Suspense>
    </main>
  );
}
