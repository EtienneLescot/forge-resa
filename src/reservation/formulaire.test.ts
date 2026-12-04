import { describe, expect, it } from "vitest";
import { baseDeTest, compteDeTest } from "@/db/test-db";
import { lireValeurs, traiterDemande } from "./formulaire";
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

  it("[reservation/refuser-un-creneau-qui-chevauche] refuse un créneau occupé en citant le créneau, et garde les valeurs saisies", async () => {
    const db = await baseDeTest();
    const camille = await compteDeTest(db, "Camille");
    const dominique = await compteDeTest(db, "Dominique");
    await traiterDemande(
      db,
      { ressourceId: "atlas", compte: camille },
      formulaire(saisie),
      MAINTENANT,
    );
    const valeurs = { ...saisie, debut: "10:30", fin: "11:30" };

    const etat = await traiterDemande(
      db,
      { ressourceId: "atlas", compte: dominique },
      formulaire(valeurs),
      MAINTENANT,
    );

    expect(etat).toEqual({
      statut: "refusee",
      message:
        "Ce créneau est déjà occupé : mercredi 2 décembre 2026, de 10:00 à 11:00. Choisissez un autre créneau.",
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
});
