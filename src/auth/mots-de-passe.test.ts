import { describe, expect, it } from "vitest";
import { hacherMotDePasse, verifierMotDePasse } from "./mots-de-passe";

const MOT_DE_PASSE = "correct cheval pile agrafe";

describe("mots de passe", () => {
  it("[comptes/creer-un-compte] ne conserve jamais le mot de passe en clair : seulement une empreinte scrypt salée", async () => {
    const empreinte = await hacherMotDePasse(MOT_DE_PASSE);

    expect(empreinte).not.toContain(MOT_DE_PASSE);
    const [algorithme, n, r, p, sel, cle] = empreinte.split("$");
    expect(algorithme).toBe("scrypt");
    // Réglages recommandés par l'OWASP pour scrypt : N = 2^15, r = 8, p = 3.
    expect([Number(n), Number(r), Number(p)]).toEqual([2 ** 15, 8, 3]);
    expect(Buffer.from(sel, "base64")).toHaveLength(16);
    expect(Buffer.from(cle, "base64")).toHaveLength(64);
  });

  it("[comptes/creer-un-compte] tire un sel différent à chaque fois : deux empreintes du même mot de passe diffèrent", async () => {
    const premiere = await hacherMotDePasse(MOT_DE_PASSE);
    const seconde = await hacherMotDePasse(MOT_DE_PASSE);
    expect(premiere).not.toBe(seconde);
  });

  it("reconnaît le bon mot de passe et refuse les autres", async () => {
    const empreinte = await hacherMotDePasse(MOT_DE_PASSE);

    expect(await verifierMotDePasse(MOT_DE_PASSE, empreinte)).toBe(true);
    expect(
      await verifierMotDePasse("Correct cheval pile agrafe", empreinte),
    ).toBe(false);
    expect(await verifierMotDePasse(`${MOT_DE_PASSE} `, empreinte)).toBe(false);
  });

  it.each([
    ["vide", ""],
    ["d'un autre algorithme", "md5$abc"],
    ["aux paramètres illisibles", "scrypt$x$8$3$AAAA$AAAA"],
    ["à la clé tronquée", "scrypt$32768$8$3$AAAAAAAAAAAAAAAAAAAAAA==$AAAA"],
    [
      "aux paramètres refusés par scrypt",
      `scrypt$3$8$3$AAAAAAAAAAAAAAAAAAAAAA==$${"A".repeat(86)}==`,
    ],
  ])("refuse une empreinte %s", async (_cas, empreinte) => {
    expect(await verifierMotDePasse(MOT_DE_PASSE, empreinte)).toBe(false);
  });
});
