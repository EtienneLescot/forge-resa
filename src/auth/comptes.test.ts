import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db/client";
import { comptes } from "@/db/schema";
import { baseDeTest } from "@/db/test-db";
import {
  creerCompte,
  type DemandeDeCompte,
  emailPlausible,
  MOT_DE_PASSE_MAX,
  MOTIFS_DE_REFUS,
  NOM_MAX,
  verifierIdentifiants,
} from "./comptes";
import * as motsDePasse from "./mots-de-passe";

const camille: DemandeDeCompte = {
  nom: "Camille Martin",
  email: "camille@exemple.fr",
  motDePasse: "correct cheval pile agrafe",
};

describe("comptes", () => {
  let db: Db;

  beforeEach(async () => {
    db = await baseDeTest();
    vi.restoreAllMocks();
  });

  it("[comptes/creer-un-compte] crée le compte avec le nom et l'adresse, et ne conserve que l'empreinte du mot de passe", async () => {
    const resultat = await creerCompte(db, {
      ...camille,
      nom: "  Camille Martin ",
      email: " Camille@Exemple.FR ",
    });

    expect(resultat).toMatchObject({
      cree: true,
      compte: { nom: "Camille Martin" },
    });
    const enregistres = await db.select().from(comptes);
    expect(enregistres).toHaveLength(1);
    expect(enregistres[0]).toMatchObject({
      nom: "Camille Martin",
      email: "camille@exemple.fr",
    });
    expect(enregistres[0].empreinteMotDePasse).toMatch(/^scrypt\$/);
    expect(JSON.stringify(enregistres)).not.toContain(camille.motDePasse);
  });

  it("[comptes/creer-un-compte] refuse une adresse qui a déjà un compte, quelle que soit sa casse", async () => {
    await creerCompte(db, camille);

    const resultat = await creerCompte(db, {
      ...camille,
      nom: "Quelqu'un d'autre",
      email: "CAMILLE@exemple.fr",
    });

    expect(resultat).toEqual({
      cree: false,
      motif: MOTIFS_DE_REFUS.emailDejaPris,
    });
    expect(await db.select().from(comptes)).toHaveLength(1);
  });

  it.each([
    ["de 11 caractères", "onze-signes"],
    ["vide", ""],
  ])(
    "[comptes/refuser-un-mot-de-passe-trop-court] refuse un mot de passe %s, avec un message, sans créer de compte",
    async (_cas, motDePasse) => {
      const hacher = vi.spyOn(motsDePasse, "hacherMotDePasse");

      const resultat = await creerCompte(db, { ...camille, motDePasse });

      expect(resultat).toEqual({
        cree: false,
        motif: "Le mot de passe doit faire au moins 12 caractères.",
      });
      expect(await db.select().from(comptes)).toEqual([]);
      expect(hacher).not.toHaveBeenCalled();
    },
  );

  it("accepte un mot de passe d'exactement 12 caractères, espaces et accents compris", async () => {
    const resultat = await creerCompte(db, {
      ...camille,
      motDePasse: "été à l'île ",
    });
    expect(resultat.cree).toBe(true);
  });

  it.each([
    ["un espace sans largeur", "Camille\u200B Martin"],
    ["un contrôle qui inverse le sens de l'écriture", "\u202Enitram ellimac"],
    ["un isolant de direction", "Camille \u2066Martin\u2069"],
    ["une marque de direction", "Camille\u200F Martin"],
    ["un retour à la ligne", "Camille\nMartin"],
    ["une tabulation", "Camille\tMartin"],
    ["un séparateur de ligne", "Camille\u2028Martin"],
  ])(
    "[comptes/refuser-un-nom-avec-des-caracteres-invisibles] refuse un nom qui contient %s, avec un message, sans créer de compte",
    async (_cas, nom) => {
      const resultat = await creerCompte(db, { ...camille, nom });

      expect(resultat).toEqual({
        cree: false,
        motif: "Le nom ne doit contenir que des caractères visibles.",
      });
      expect(await db.select().from(comptes)).toEqual([]);
    },
  );

  it.each([
    ["accentué", "Éloïse Côté-Müller"],
    [
      "avec une apostrophe et une espace insécable",
      "Jean-Noël d'Arc\u00A0Durand",
    ],
    ["avec des signes diacritiques combinés", "Zoe\u0301 Martin"],
    ["dans une autre écriture", "李小龍"],
  ])("accepte un nom %s", async (_cas, nom) => {
    const resultat = await creerCompte(db, { ...camille, nom });
    expect(resultat).toMatchObject({ cree: true, compte: { nom } });
  });

  it.each([
    ["sans nom", { nom: "  " }, MOTIFS_DE_REFUS.nomManquant],
    [
      "avec un nom trop long",
      { nom: "x".repeat(NOM_MAX + 1) },
      MOTIFS_DE_REFUS.nomTropLong,
    ],
    ["sans adresse", { email: "" }, MOTIFS_DE_REFUS.emailInvalide],
    [
      "avec une adresse invalide",
      { email: "camille.exemple.fr" },
      MOTIFS_DE_REFUS.emailInvalide,
    ],
    [
      "avec un mot de passe trop long",
      { motDePasse: "x".repeat(MOT_DE_PASSE_MAX + 1) },
      MOTIFS_DE_REFUS.motDePasseTropLong,
    ],
  ])("refuse une demande %s", async (_cas, ecart, motif) => {
    const resultat = await creerCompte(db, { ...camille, ...ecart });
    expect(resultat).toEqual({ cree: false, motif });
    expect(await db.select().from(comptes)).toEqual([]);
  });

  it.each([
    ["camille@exemple.fr", true],
    ["c.martin+resa@sous.exemple.fr", true],
    ["camille@exemple", false],
    ["camille@@exemple.fr", false],
    ["@exemple.fr", false],
    ["camille@exemple..fr", false],
    ["camille martin@exemple.fr", false],
    [`${"x".repeat(250)}@exemple.fr`, false],
  ])("juge l'adresse %s plausible : %s", (email, attendu) => {
    expect(emailPlausible(email)).toBe(attendu);
  });

  it("[comptes/se-connecter] reconnaît le compte à son adresse, quelle que soit sa casse, et à son mot de passe", async () => {
    await creerCompte(db, camille);

    const compte = await verifierIdentifiants(db, {
      email: "  CAMILLE@exemple.fr",
      motDePasse: camille.motDePasse,
    });

    expect(compte).toEqual({ id: expect.any(Number), nom: "Camille Martin" });
  });

  it("[comptes/refuser-une-connexion-erronee-sans-rien-reveler] refuse un mauvais mot de passe et une adresse inconnue de la même façon, après le même calcul", async () => {
    await creerCompte(db, camille);
    const verifier = vi.spyOn(motsDePasse, "verifierMotDePasse");

    const mauvaisMotDePasse = await verifierIdentifiants(db, {
      email: camille.email,
      motDePasse: "pas le bon mot de passe",
    });
    const adresseInconnue = await verifierIdentifiants(db, {
      email: "inconnu@exemple.fr",
      motDePasse: camille.motDePasse,
    });

    expect(mauvaisMotDePasse).toBeNull();
    expect(adresseInconnue).toBeNull();
    // Une adresse inconnue est vérifiée elle aussi, contre une empreinte factice.
    expect(verifier).toHaveBeenCalledTimes(2);
    expect(verifier.mock.calls[1][1]).toMatch(/^scrypt\$32768\$8\$3\$/);
  });
});
