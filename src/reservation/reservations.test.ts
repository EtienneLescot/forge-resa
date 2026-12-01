import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { baseDeTest } from "@/db/test-db";
import {
  type DemandeDeReservation,
  MOTIFS_DE_REFUS,
  NOM_MAX,
  reservationsAVenir,
  reserver,
} from "./reservations";

// Le 1er décembre 2026 à 9 h, heure de Paris.
const MAINTENANT = new Date("2026-12-01T08:00:00.000Z");

const demain: DemandeDeReservation = {
  ressourceId: "atlas",
  jour: "2026-12-02",
  debut: "10:00",
  fin: "11:00",
  nom: "Camille",
};

describe("réservation d'un créneau", () => {
  let db: Db;

  beforeEach(async () => {
    db = await baseDeTest();
  });

  it("[reservation/reserver-un-creneau] enregistre la réservation au nom saisi, à l'heure de Paris", async () => {
    const resultat = await reserver(db, demain, MAINTENANT);

    expect(resultat).toMatchObject({
      acceptee: true,
      ressource: { nom: "Atlas" },
      reservation: {
        ressourceId: "atlas",
        nom: "Camille",
        debut: new Date("2026-12-02T09:00:00.000Z"),
        fin: new Date("2026-12-02T10:00:00.000Z"),
      },
    });
    expect(await reservationsAVenir(db, "atlas", MAINTENANT)).toHaveLength(1);
  });

  it("enlève les espaces autour du nom", async () => {
    const resultat = await reserver(
      db,
      { ...demain, nom: "  Camille  " },
      MAINTENANT,
    );
    expect(resultat).toMatchObject({ reservation: { nom: "Camille" } });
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
    ["sans nom", { nom: "   " }, MOTIFS_DE_REFUS.nomManquant],
    [
      "avec un nom trop long",
      { nom: "x".repeat(NOM_MAX + 1) },
      MOTIFS_DE_REFUS.nomTropLong,
    ],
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
