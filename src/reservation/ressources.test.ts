import { describe, expect, it } from "vitest";
import { baseDeTest } from "@/db/test-db";
import {
  LIBELLES_TYPE,
  listerRessources,
  trouverRessource,
} from "./ressources";

describe("ressources réservables", () => {
  it("[ressources/trouver-les-cinq-ressources-de-depart] propose trois salles et deux matériels dès la mise en service", async () => {
    const db = await baseDeTest();
    const liste = await listerRessources(db);
    expect(liste.map((r) => [r.nom, LIBELLES_TYPE[r.type]])).toEqual([
      ["Atlas", "Salle"],
      ["Borée", "Salle"],
      ["Cassiopée", "Salle"],
      ["Caméra", "Matériel"],
      ["Vidéoprojecteur", "Matériel"],
    ]);
  });

  it("[ressources/voir-les-ressources-reservables] donne le nom et le type de chaque ressource", async () => {
    const db = await baseDeTest();
    const liste = await listerRessources(db);
    expect(liste.length).toBeGreaterThan(0);
    for (const ressource of liste) {
      expect(ressource.nom).not.toBe("");
      expect(LIBELLES_TYPE[ressource.type]).toMatch(/^(Salle|Matériel)$/);
    }
  });

  it("retrouve une ressource par son identifiant", async () => {
    const db = await baseDeTest();
    expect(await trouverRessource(db, "atlas")).toEqual({
      id: "atlas",
      nom: "Atlas",
      type: "salle",
    });
    expect(await trouverRessource(db, "inconnue")).toBeUndefined();
  });
});
