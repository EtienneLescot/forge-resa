import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lte } from "drizzle-orm";
import type { Db } from "@/db/client";
import { comptes, sessions } from "@/db/schema";
import type { CompteConnecte } from "./comptes";

export const NOM_DU_COOKIE = "session";
export const DUREE_DE_SESSION_MS = 7 * 24 * 60 * 60 * 1000;

export interface SessionOuverte {
  /** Le jeton remis au navigateur, dans le cookie. Il n'est jamais enregistré tel quel. */
  jeton: string;
  expireLe: Date;
}

/** L'identifiant d'une session en base : l'empreinte SHA-256 de son jeton. */
function identifiant(jeton: string): string {
  return createHash("sha256").update(jeton).digest("hex");
}

/** Ouvre une session pour le compte, avec un nouveau jeton aléatoire, et oublie ses sessions expirées. */
export async function ouvrirSession(
  db: Db,
  compteId: number,
  maintenant: Date,
): Promise<SessionOuverte> {
  const jeton = randomBytes(32).toString("base64url");
  const expireLe = new Date(maintenant.getTime() + DUREE_DE_SESSION_MS);
  await db
    .delete(sessions)
    .where(
      and(eq(sessions.compteId, compteId), lte(sessions.expireLe, maintenant)),
    );
  await db
    .insert(sessions)
    .values({ id: identifiant(jeton), compteId, expireLe });
  return { jeton, expireLe };
}

/** Le compte d'une session ouverte et non expirée, ou rien. */
export async function compteDeLaSession(
  db: Db,
  jeton: string | undefined,
  maintenant: Date,
): Promise<CompteConnecte | null> {
  if (!jeton) return null;
  const [compte] = await db
    .select({ id: comptes.id, nom: comptes.nom })
    .from(sessions)
    .innerJoin(comptes, eq(sessions.compteId, comptes.id))
    .where(
      and(
        eq(sessions.id, identifiant(jeton)),
        gt(sessions.expireLe, maintenant),
      ),
    );
  return compte ?? null;
}

/** Ferme la session : son jeton ne vaut plus rien, même s'il a été copié. */
export async function fermerSession(db: Db, jeton: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.id, identifiant(jeton)));
}

const HOTES_DU_POSTE = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Vrai si l'application est servie sur le poste lui-même, d'après l'en-tête Host. */
export function servieSurLePoste(hote: string | null): boolean {
  if (!hote) return false;
  const nom = hote.startsWith("[")
    ? hote.slice(0, hote.indexOf("]") + 1)
    : hote.split(":")[0];
  return HOTES_DU_POSTE.has(nom.toLowerCase());
}

/**
 * Les attributs du cookie de session : inaccessible au JavaScript de la page (HttpOnly),
 * jamais envoyé avec une requête intersites qui modifie quelque chose (SameSite=Lax),
 * et réservé à HTTPS (Secure) sauf sur le poste lui-même.
 */
export function attributsDuCookie(hote: string | null, expireLe: Date) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: !servieSurLePoste(hote),
    path: "/",
    expires: expireLe,
  } as const;
}
