import { describe, expect, it } from "vitest";
import { adresseDeRetour, lienAvecRetour } from "./etat-du-compte";

describe("adresse de retour après la connexion", () => {
  it.each([
    ["/ressources/atlas", "/ressources/atlas"],
    [
      "/ressources/atlas?vue=semaine#a-venir",
      "/ressources/atlas?vue=semaine#a-venir",
    ],
    ["/", "/"],
  ])("garde un chemin de l'application : %s", (valeur, attendu) => {
    expect(adresseDeRetour(valeur)).toBe(attendu);
  });

  it.each([
    ["absente", undefined],
    ["vide", ""],
    ["vers un autre site", "https://piege.exemple/"],
    ["sans protocole vers un autre site", "//piege.exemple/"],
    ["avec une barre inverse vers un autre site", "/\\piege.exemple/"],
    ["en JavaScript", "javascript:alert(1)"],
    ["relative", "ressources/atlas"],
    ["illisible", "//[piege"],
    // Des chemins qui, une fois nettoyés, deviennent « //piege.exemple » : un autre site.
    ["qui mène ailleurs une fois nettoyée (/.//)", "/.//piege.exemple/"],
    ["qui mène ailleurs une fois nettoyée (/%2e//)", "/%2e//piege.exemple/"],
    ["qui mène ailleurs une fois nettoyée (/a/..//)", "/a/..//piege.exemple/"],
    ["qui mène ailleurs une fois nettoyée (/./\\)", "/./\\piege.exemple/"],
  ])("renvoie à l'accueil une adresse %s", (_cas, valeur) => {
    expect(adresseDeRetour(valeur)).toBe("/");
  });

  it("construit le lien vers une page de compte qui ramène à la ressource", () => {
    expect(lienAvecRetour("/connexion", "/ressources/atlas")).toBe(
      "/connexion?retour=%2Fressources%2Fatlas",
    );
    expect(lienAvecRetour("/creer-un-compte", "/")).toBe("/creer-un-compte");
    expect(lienAvecRetour("/connexion", "https://piege.exemple/")).toBe(
      "/connexion",
    );
  });
});
