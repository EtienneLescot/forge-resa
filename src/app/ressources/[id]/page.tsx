import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { compteConnecte } from "@/auth/session-courante";
import { getDb } from "@/db/client";
import { decrireCreneau } from "@/reservation/heure-de-paris";
import { reservationsAVenir } from "@/reservation/reservations";
import { LIBELLES_TYPE, trouverRessource } from "@/reservation/ressources";
import { LiensDeConnexion } from "../../bandeau";
import { reserverCreneau } from "./actions";
import { FormulaireReservation } from "./formulaire-reservation";

export default function PageRessource({
  params,
}: PageProps<"/ressources/[id]">) {
  return (
    <main>
      <p>
        <Link href="/">← Toutes les ressources</Link>
      </p>
      <Suspense fallback={<p>Chargement de la ressource…</p>}>
        {params.then(({ id }) => (
          <FicheRessource id={id} />
        ))}
      </Suspense>
    </main>
  );
}

async function FicheRessource({ id }: { id: string }) {
  await connection();
  const db = getDb();
  const ressource = await trouverRessource(db, id);
  if (!ressource) notFound();
  const compte = await compteConnecte();
  const aVenir = await reservationsAVenir(db, ressource.id, new Date());
  return (
    <>
      <h1>{ressource.nom}</h1>
      <p className="type">{LIBELLES_TYPE[ressource.type]}</p>

      <section aria-labelledby="titre-reserver">
        <h2 id="titre-reserver">Réserver {ressource.nom}</h2>
        {compte ? (
          <>
            <p className="aide">
              Les heures sont celles de Paris. La réservation sera faite au nom
              de {compte.nom}.
            </p>
            <FormulaireReservation
              action={reserverCreneau.bind(null, ressource.id)}
              titre="titre-reserver"
            />
          </>
        ) : (
          <>
            <p>Connectez-vous pour réserver {ressource.nom}.</p>
            <LiensDeConnexion retour={`/ressources/${ressource.id}`} />
          </>
        )}
      </section>

      <section aria-labelledby="titre-a-venir">
        <h2 id="titre-a-venir">Réservations à venir</h2>
        {aVenir.length === 0 ? (
          <p>Aucune réservation à venir.</p>
        ) : (
          <ul aria-labelledby="titre-a-venir">
            {aVenir.map((reservation) => (
              <li key={reservation.id}>
                {decrireCreneau(reservation)}, au nom de {reservation.nom}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
