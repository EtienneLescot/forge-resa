import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { sessions } from "@/db/schema";
import { baseDeTest } from "@/db/test-db";
import { type CompteConnecte, creerCompte } from "./comptes";
import {
  attributsDuCookie,
  compteDeLaSession,
  DUREE_DE_SESSION_MS,
  fermerSession,
  ouvrirSession,
  servieSurLePoste,
} from "./sessions";

const MAINTENANT = new Date("2026-12-01T08:00:00.000Z");

describe("sessions", () => {
  let db: Db;
  let camille: CompteConnecte;

  beforeEach(async () => {
    db = await baseDeTest();
    const resultat = await creerCompte(db, {
      nom: "Camille",
      email: "camille@exemple.fr",
      motDePasse: "correct cheval pile agrafe",
    });
    if (!resultat.cree) throw new Error(resultat.motif);
    camille = resultat.compte;
  });

  it("[comptes/se-connecter] ouvre une session qui donne le compte, sans enregistrer le jeton tel quel", async () => {
    const { jeton, expireLe } = await ouvrirSession(db, camille.id, MAINTENANT);

    expect(jeton).toMatch(/^[\w-]{43}$/);
    expect(expireLe).toEqual(
      new Date(MAINTENANT.getTime() + DUREE_DE_SESSION_MS),
    );
    expect(await compteDeLaSession(db, jeton, MAINTENANT)).toEqual(camille);
    const enregistrees = await db.select().from(sessions);
    expect(JSON.stringify(enregistrees)).not.toContain(jeton);
  });

  it("donne un jeton différent à chaque connexion", async () => {
    const premiere = await ouvrirSession(db, camille.id, MAINTENANT);
    const seconde = await ouvrirSession(db, camille.id, MAINTENANT);
    expect(premiere.jeton).not.toBe(seconde.jeton);
    expect(await compteDeLaSession(db, premiere.jeton, MAINTENANT)).toEqual(
      camille,
    );
  });

  it("ne reconnaît ni un jeton absent, ni un jeton inventé, ni une session expirée", async () => {
    const { jeton, expireLe } = await ouvrirSession(db, camille.id, MAINTENANT);

    expect(await compteDeLaSession(db, undefined, MAINTENANT)).toBeNull();
    expect(await compteDeLaSession(db, "invente", MAINTENANT)).toBeNull();
    expect(await compteDeLaSession(db, jeton, expireLe)).toBeNull();
  });

  it("oublie les sessions expirées du compte à la connexion suivante", async () => {
    await ouvrirSession(db, camille.id, MAINTENANT);
    const huitJoursPlusTard = new Date(
      MAINTENANT.getTime() + DUREE_DE_SESSION_MS + 1,
    );

    await ouvrirSession(db, camille.id, huitJoursPlusTard);

    expect(await db.select().from(sessions)).toHaveLength(1);
  });

  it("[comptes/se-deconnecter] une session fermée ne vaut plus rien, même si son jeton a été copié", async () => {
    const { jeton } = await ouvrirSession(db, camille.id, MAINTENANT);

    await fermerSession(db, jeton);

    expect(await compteDeLaSession(db, jeton, MAINTENANT)).toBeNull();
    expect(await db.select().from(sessions)).toEqual([]);
  });

  it("[comptes/se-connecter] pose un cookie inaccessible au JavaScript, protégé contre les requêtes intersites et réservé à HTTPS", () => {
    const expireLe = new Date("2026-12-08T08:00:00.000Z");

    expect(attributsDuCookie("resa.exemple.fr", expireLe)).toEqual({
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: "/",
      expires: expireLe,
    });
    expect(attributsDuCookie("localhost:3000", expireLe)).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      secure: false,
    });
  });

  it.each([
    ["localhost:3000", true],
    ["LOCALHOST", true],
    ["127.0.0.1:3100", true],
    ["[::1]:3000", true],
    ["resa.exemple.fr", false],
    ["localhost.exemple.fr", false],
    ["192.168.1.10:3000", false],
    [null, false],
  ])("juge que l'hôte %s est le poste : %s", (hote, attendu) => {
    expect(servieSurLePoste(hote)).toBe(attendu);
  });
});
