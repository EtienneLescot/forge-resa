import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CompteConnecte } from "@/auth/comptes";
import type { Db } from "@/db/client";
import { reservations } from "@/db/schema";
import { baseDeTest, compteDeTest } from "@/db/test-db";
import {
  type DemandeDeReservation,
  estUnChevauchement,
  MOTIFS_DE_REFUS,
  motifCreneauOccupe,
  reservationsAVenir,
  reserver,
} from "./reservations";

// Le 1er décembre 2026 à 9 h, heure de Paris.
const MAINTENANT = new Date("2026-12-01T08:00:00.000Z");

describe("réservation d'un créneau", () => {
  let db: Db;
  let camille: CompteConnecte;
  let demain: DemandeDeReservation;

  beforeEach(async () => {
    db = await baseDeTest();
    camille = await compteDeTest(db, "Camille");
    demain = {
      ressourceId: "atlas",
      jour: "2026-12-02",
      debut: "10:00",
      fin: "11:00",
      compte: camille,
    };
  });

  it("[reservation/reserver-un-creneau] enregistre la réservation sur le créneau, à l'heure de Paris", async () => {
    const resultat = await reserver(db, demain, MAINTENANT);

    expect(resultat).toMatchObject({
      acceptee: true,
      ressource: { nom: "Atlas" },
      reservation: {
        ressourceId: "atlas",
        debut: new Date("2026-12-02T09:00:00.000Z"),
        fin: new Date("2026-12-02T10:00:00.000Z"),
      },
    });
    expect(await reservationsAVenir(db, "atlas", MAINTENANT)).toHaveLength(1);
  });

  it("[reservation/reserver-sous-son-compte] enregistre la réservation au nom du compte connecté, rattachée à ce compte", async () => {
    const dominique = await compteDeTest(db, "Dominique");

    await reserver(db, demain, MAINTENANT);
    await reserver(
      db,
      { ...demain, debut: "14:00", fin: "15:00", compte: dominique },
      MAINTENANT,
    );

    const aVenir = await reservationsAVenir(db, "atlas", MAINTENANT);
    expect(aVenir.map((r) => [r.nom, r.compteId])).toEqual([
      ["Camille", camille.id],
      ["Dominique", dominique.id],
    ]);
  });

  it("[reservation/voir-les-reservations-a-venir-d-une-ressource] liste les créneaux non terminés de la ressource, du plus proche au plus lointain", async () => {
    await reserver(db, { ...demain, debut: "14:00", fin: "15:00" }, MAINTENANT);
    await reserver(db, demain, MAINTENANT);
    await reserver(db, { ...demain, ressourceId: "boree" }, MAINTENANT);
    await reserver(db, { ...demain, debut: "08:00", fin: "09:00" }, MAINTENANT);

    // Le 2 décembre à 9 h 30 : le créneau de 8 h à 9 h est terminé.
    const plusTard = new Date("2026-12-02T08:30:00.000Z");
    const aVenir = await reservationsAVenir(db, "atlas", plusTard);

    expect(aVenir.map((r) => r.debut.toISOString())).toEqual([
      "2026-12-02T09:00:00.000Z",
      "2026-12-02T13:00:00.000Z",
    ]);
  });

  it("[reservation/voir-les-reservations-a-venir-d-une-ressource] garde les réservations faites avant les comptes, avec leur nom saisi", async () => {
    // Une réservation de l'intention #2 : un nom libre, aucun compte.
    await db.insert(reservations).values({
      ressourceId: "atlas",
      debut: new Date("2026-12-02T07:00:00.000Z"),
      fin: new Date("2026-12-02T08:00:00.000Z"),
      nom: "Alex (saisi à la main)",
    });
    await reserver(db, demain, MAINTENANT);

    const aVenir = await reservationsAVenir(db, "atlas", MAINTENANT);

    expect(aVenir.map((r) => [r.nom, r.compteId])).toEqual([
      ["Alex (saisi à la main)", null],
      ["Camille", camille.id],
    ]);
  });

  it("garde dans les réservations à venir un créneau en cours", async () => {
    await reserver(db, demain, MAINTENANT);
    const pendant = new Date("2026-12-02T09:30:00.000Z");
    expect(await reservationsAVenir(db, "atlas", pendant)).toHaveLength(1);
  });

  it.each([
    ["finit avant de commencer", "11:00", "10:00"],
    ["finit à l'heure où il commence", "10:00", "10:00"],
  ])(
    "[reservation/refuser-un-creneau-incoherent] refuse un créneau qui %s",
    async (_cas, debut, fin) => {
      const resultat = await reserver(
        db,
        { ...demain, debut, fin },
        MAINTENANT,
      );

      expect(resultat).toEqual({
        acceptee: false,
        motif: MOTIFS_DE_REFUS.creneauIncoherent,
      });
      expect(await reservationsAVenir(db, "atlas", MAINTENANT)).toEqual([]);
    },
  );

  it.each([
    ["un jour passé", "2026-11-30", "10:00", "11:00"],
    ["une heure passée du jour même", "2026-12-01", "08:00", "10:00"],
  ])(
    "[reservation/refuser-un-creneau-passe] refuse %s",
    async (_cas, jour, debut, fin) => {
      const resultat = await reserver(
        db,
        { ...demain, jour, debut, fin },
        MAINTENANT,
      );

      expect(resultat).toEqual({
        acceptee: false,
        motif: MOTIFS_DE_REFUS.creneauPasse,
      });
      expect(await reservationsAVenir(db, "atlas", new Date(0))).toEqual([]);
    },
  );

  it("accepte un créneau qui commence à l'instant même", async () => {
    const resultat = await reserver(
      db,
      { ...demain, jour: "2026-12-01", debut: "09:00", fin: "10:00" },
      MAINTENANT,
    );
    expect(resultat.acceptee).toBe(true);
  });

  it.each([
    ["sans jour", { jour: "" }, MOTIFS_DE_REFUS.creneauIllisible],
    ["sans heure de fin", { fin: "" }, MOTIFS_DE_REFUS.creneauIllisible],
    [
      "sur une ressource inconnue",
      { ressourceId: "inconnue" },
      MOTIFS_DE_REFUS.ressourceInconnue,
    ],
  ])("refuse une demande %s", async (_cas, ecart, motif) => {
    const resultat = await reserver(db, { ...demain, ...ecart }, MAINTENANT);
    expect(resultat).toEqual({ acceptee: false, motif });
  });
});

describe("refus d'une réservation qui chevauche", () => {
  let db: Db;
  let camille: CompteConnecte;
  let dominique: CompteConnecte;
  // La salle Atlas est réservée demain, le 2 décembre 2026, de 10 h à 11 h.
  const atlasDeDixAOnze = {
    ressourceId: "atlas",
    jour: "2026-12-02",
    debut: "10:00",
    fin: "11:00",
  };
  const MESSAGE_ATLAS_DE_DIX_A_ONZE =
    "Ce créneau est déjà occupé : mercredi 2 décembre 2026, de 10:00 à 11:00. Choisissez un autre créneau.";

  beforeEach(async () => {
    db = await baseDeTest();
    camille = await compteDeTest(db, "Camille");
    dominique = await compteDeTest(db, "Dominique");
    const resultat = await reserver(
      db,
      { ...atlasDeDixAOnze, compte: camille },
      MAINTENANT,
    );
    expect(resultat.acceptee).toBe(true);
  });

  it.each([
    ["qui commence pendant", "10:30", "11:30"],
    ["qui finit pendant", "09:30", "10:30"],
    ["identique", "10:00", "11:00"],
    ["qui l'englobe", "09:00", "12:00"],
    ["qui y est inclus", "10:15", "10:45"],
  ])(
    "[reservation/refuser-un-creneau-qui-chevauche] refuse un créneau %s, cite le créneau occupé et n'enregistre rien",
    async (_cas, debut, fin) => {
      const resultat = await reserver(
        db,
        { ...atlasDeDixAOnze, debut, fin, compte: dominique },
        MAINTENANT,
      );

      expect(resultat).toEqual({
        acceptee: false,
        motif: MESSAGE_ATLAS_DE_DIX_A_ONZE,
      });
      const aVenir = await reservationsAVenir(db, "atlas", MAINTENANT);
      expect(aVenir.map((r) => r.nom)).toEqual(["Camille"]);
    },
  );

  it("[reservation/refuser-un-creneau-qui-chevauche] cite tous les créneaux occupés quand la demande en chevauche plusieurs", async () => {
    await reserver(
      db,
      { ...atlasDeDixAOnze, debut: "11:30", fin: "12:00", compte: camille },
      MAINTENANT,
    );

    const resultat = await reserver(
      db,
      { ...atlasDeDixAOnze, debut: "10:30", fin: "11:45", compte: dominique },
      MAINTENANT,
    );

    expect(resultat).toEqual({
      acceptee: false,
      motif:
        "Ce créneau est déjà occupé : mercredi 2 décembre 2026, de 10:00 à 11:00 et mercredi 2 décembre 2026, de 11:30 à 12:00. Choisissez un autre créneau.",
    });
  });

  it.each([
    ["qui suit immédiatement", "11:00", "12:00"],
    ["qui précède immédiatement", "09:00", "10:00"],
  ])(
    "[reservation/accepter-un-creneau-qui-suit-immediatement] accepte un créneau %s",
    async (_cas, debut, fin) => {
      const resultat = await reserver(
        db,
        { ...atlasDeDixAOnze, debut, fin, compte: dominique },
        MAINTENANT,
      );

      expect(resultat.acceptee).toBe(true);
      expect(await reservationsAVenir(db, "atlas", MAINTENANT)).toHaveLength(2);
    },
  );

  it("[reservation/accepter-le-meme-creneau-sur-une-autre-ressource] accepte le même créneau sur la salle Borée", async () => {
    const resultat = await reserver(
      db,
      { ...atlasDeDixAOnze, ressourceId: "boree", compte: dominique },
      MAINTENANT,
    );

    expect(resultat).toMatchObject({
      acceptee: true,
      ressource: { nom: "Borée" },
    });
    expect(await reservationsAVenir(db, "boree", MAINTENANT)).toHaveLength(1);
    expect(await reservationsAVenir(db, "atlas", MAINTENANT)).toHaveLength(1);
  });

  it("[reservation/departager-deux-reservations-simultanees] deux demandes lancées en même temps sur un créneau libre : une seule est acceptée, l'autre est refusée avec le créneau occupé", async () => {
    const quatorzeAQuinze = {
      ...atlasDeDixAOnze,
      debut: "14:00",
      fin: "15:00",
    };

    const resultats = await Promise.all([
      reserver(db, { ...quatorzeAQuinze, compte: camille }, MAINTENANT),
      reserver(db, { ...quatorzeAQuinze, compte: dominique }, MAINTENANT),
    ]);

    expect(resultats.filter((r) => r.acceptee)).toHaveLength(1);
    expect(resultats.filter((r) => !r.acceptee)).toEqual([
      {
        acceptee: false,
        motif:
          "Ce créneau est déjà occupé : mercredi 2 décembre 2026, de 14:00 à 15:00. Choisissez un autre créneau.",
      },
    ]);
    const aVenir = await reservationsAVenir(db, "atlas", MAINTENANT);
    expect(aVenir.map((r) => r.debut.toISOString())).toEqual([
      "2026-12-02T09:00:00.000Z",
      "2026-12-02T13:00:00.000Z",
    ]);
  });

  it("[reservation/departager-deux-reservations-simultanees] la base refuse elle-même un chevauchement enregistré sans passer par l'application", async () => {
    const directement = db.insert(reservations).values({
      ressourceId: "atlas",
      debut: new Date("2026-12-02T09:30:00.000Z"),
      fin: new Date("2026-12-02T10:30:00.000Z"),
      nom: "Saisi en base",
    });

    const erreur = await directement.then(
      () => null,
      (e: unknown) => e,
    );
    expect(estUnChevauchement(erreur)).toBe(true);
    expect(await reservationsAVenir(db, "atlas", MAINTENANT)).toHaveLength(1);
  });

  it("la base refuse aussi de déplacer une réservation sur un créneau occupé", async () => {
    const [autre] = await db
      .insert(reservations)
      .values({
        ressourceId: "boree",
        debut: new Date("2026-12-02T09:00:00.000Z"),
        fin: new Date("2026-12-02T10:00:00.000Z"),
        nom: "Dominique",
      })
      .returning();

    const deplacement = db
      .update(reservations)
      .set({ ressourceId: "atlas" })
      .where(eq(reservations.id, autre.id));

    const erreur = await deplacement.then(
      () => null,
      (e: unknown) => e,
    );
    expect(estUnChevauchement(erreur)).toBe(true);
  });

  it("laisse remonter une erreur de la base qui n'est pas un chevauchement", async () => {
    vi.spyOn(db, "insert").mockImplementation(() => {
      throw Object.assign(new Error("base indisponible"), { code: "57P01" });
    });

    await expect(
      reserver(
        db,
        { ...atlasDeDixAOnze, debut: "14:00", fin: "15:00", compte: camille },
        MAINTENANT,
      ),
    ).rejects.toThrow("base indisponible");
  });
});

describe("motif d'un créneau occupé", () => {
  it("reste clair si la base refuse sans qu'aucun créneau occupé ne soit retrouvé", () => {
    expect(motifCreneauOccupe([])).toBe(
      "Ce créneau est déjà occupé. Choisissez un autre créneau.",
    );
  });

  it.each([
    ["rien", null],
    [
      "un autre refus de la base",
      { code: "23505", constraint: "comptes_email" },
    ],
    [
      "une exclusion d'une autre règle",
      { code: "23P01", constraint: "une_autre_regle" },
    ],
  ])("ne prend pas %s pour un chevauchement", (_cas, erreur) => {
    expect(estUnChevauchement(erreur)).toBe(false);
  });

  it("reconnaît le refus de la base enveloppé dans une autre erreur", () => {
    const refus = {
      code: "23P01",
      constraint: "reservations_sans_chevauchement",
    };
    expect(
      estUnChevauchement(new Error("requête échouée", { cause: refus })),
    ).toBe(true);
  });
});
