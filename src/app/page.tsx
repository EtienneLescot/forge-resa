import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { LIBELLES_TYPE, listerRessources } from "@/reservation/ressources";

export default function Accueil() {
  return (
    <main>
      <h1>forge-resa</h1>
      <p>Réservez une salle ou du matériel en quelques clics.</p>
      <h2 id="titre-ressources">Ressources réservables</h2>
      <Suspense fallback={<p>Chargement des ressources…</p>}>
        <TableauDesRessources />
      </Suspense>
    </main>
  );
}

async function TableauDesRessources() {
  await connection();
  const ressources = await listerRessources(getDb());
  return (
    <table aria-labelledby="titre-ressources">
      <thead>
        <tr>
          <th scope="col">Nom</th>
          <th scope="col">Type</th>
        </tr>
      </thead>
      <tbody>
        {ressources.map((ressource) => (
          <tr key={ressource.id}>
            <th scope="row">
              <Link href={`/ressources/${ressource.id}`}>{ressource.nom}</Link>
            </th>
            <td>{LIBELLES_TYPE[ressource.type]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
