import { describe, expect, it } from "vitest";
import { baseDeTest, compteDeTest } from "@/db/test-db";
import { decrireCreneau, lireValeurs, traiterDemande } from "./formulaire";
import { MOTIFS_DE_REFUS } from "./reservations";

const MAINTENANT = new Date("2026-12-01T08:00:00.000Z");

function formulaire(champs: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [nom, valeur] of Object.entries(champs)) {
    formData.set(nom, valeur);
  }
  return formData;
}

const saisie = {
  jour: "2026-12-02",
  debut: "10:00",
  fin: "11:00",
};

describe("formulaire de réservation", () => {
  it("confirme une réservation acceptée avec la ressource, le créneau et le nom du compte", async () => {
    const db = await baseDeTest();
    const compte = await compteDeTest(db, "Camille");
    const etat = await traiterDemande(
      db,
      { ressourceId: "atlas", compte },
      formulaire({ ...saisie, nom: "Quelqu'un d'autre" }),
      MAINTENANT,
    );
    expect(etat).toEqual({
      statut: "enregistree",
      message:
        "Réservation enregistrée : Atlas, mercredi 2 décembre 2026, de 10:00 à 11:00, au nom de Camille.",
    });
  });

  it("renvoie le motif du refus et les valeurs saisies", async () => {
    const db = await baseDeTest();
    const compte = await compteDeTest(db);
    const valeurs = { ...saisie, debut: "11:00", fin: "10:00" };
    const etat = await traiterDemande(
      db,
      { ressourceId: "atlas", compte },
      formulaire(valeurs),
      MAINTENANT,
    );
    expect(etat).toEqual({
      statut: "refusee",
      message: MOTIFS_DE_REFUS.creneauIncoherent,
      valeurs,
    });
  });

  it("lit un champ absent ou qui n'est pas du texte comme vide", () => {
    const formData = formulaire({ jour: "2026-12-02" });
    formData.set("fin", new Blob(["11:00"]));
    expect(lireValeurs(formData)).toEqual({
      jour: "2026-12-02",
      debut: "",
      fin: "",
    });
  });

  it("décrit un créneau en clair, à l'heure de Paris", () => {
    expect(
      decrireCreneau({
        debut: new Date("2026-07-14T08:00:00.000Z"),
        fin: new Date("2026-07-14T09:30:00.000Z"),
      }),
    ).toBe("mardi 14 juillet 2026, de 10:00 à 11:30");
  });
});
