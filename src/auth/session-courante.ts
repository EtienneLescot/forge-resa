// La session de la requête en cours, lue et écrite dans le cookie. Réservé au serveur.
import { cookies, headers } from "next/headers";
import { getDb } from "@/db/client";
import type { CompteConnecte } from "./comptes";
import {
  attributsDuCookie,
  compteDeLaSession,
  fermerSession,
  NOM_DU_COOKIE,
  ouvrirSession,
} from "./sessions";

/** Le compte de la personne connectée, ou rien. À relire dans chaque action qui en dépend. */
export async function compteConnecte(): Promise<CompteConnecte | null> {
  const jeton = (await cookies()).get(NOM_DU_COOKIE)?.value;
  return compteDeLaSession(getDb(), jeton, new Date());
}

/** Ouvre une nouvelle session pour le compte et la remet au navigateur dans le cookie. */
export async function connecter(compte: CompteConnecte): Promise<void> {
  const { jeton, expireLe } = await ouvrirSession(
    getDb(),
    compte.id,
    new Date(),
  );
  const hote = (await headers()).get("host");
  (await cookies()).set(
    NOM_DU_COOKIE,
    jeton,
    attributsDuCookie(hote, expireLe),
  );
}

/** Ferme la session en base et efface le cookie. */
export async function deconnecter(): Promise<void> {
  const magasin = await cookies();
  const jeton = magasin.get(NOM_DU_COOKIE)?.value;
  if (jeton) await fermerSession(getDb(), jeton);
  magasin.delete(NOM_DU_COOKIE);
}
