import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ETAT_VIERGE } from "./etat-du-compte";
import {
  ChampsDeCompte,
  FormulaireDeCompte,
  USAGE_DES_DONNEES,
} from "./formulaire-de-compte";

describe("formulaire de compte", () => {
  it("présente, pour créer un compte, le nom, l'adresse et un nouveau mot de passe avec son aide", () => {
    const html = renderToStaticMarkup(
      <FormulaireDeCompte
        mode="creation"
        action={() => Promise.resolve(ETAT_VIERGE)}
        retour="/ressources/atlas"
        titre="titre-creation"
      />,
    );

    expect(html).toContain('aria-labelledby="titre-creation"');
    expect(html).toContain('<label for="nom">Votre nom</label>');
    expect(html).toContain('<label for="email">Adresse e-mail</label>');
    expect(html).toContain('<label for="motDePasse">Mot de passe</label>');
    expect(html).toContain('autoComplete="new-password"');
    expect(html).toContain('aria-describedby="aide-mot-de-passe"');
    expect(html).toContain("Au moins 12 caractères.");
    expect(html).not.toContain("minLength");
    expect(html).toContain('name="retour" value="/ressources/atlas"');
    expect(html).toContain(">Créer mon compte</button>");
  });

  it("[comptes/lire-l-usage-de-ses-donnees-en-creant-un-compte] dit, avant l'envoi, que le nom sera visible par tous et que l'adresse ne sert qu'à se connecter", () => {
    const creation = renderToStaticMarkup(
      <ChampsDeCompte
        mode="creation"
        etat={ETAT_VIERGE}
        enCours={false}
        retour="/"
      />,
    );
    const connexion = renderToStaticMarkup(
      <ChampsDeCompte
        mode="connexion"
        etat={ETAT_VIERGE}
        enCours={false}
        retour="/"
      />,
    );

    expect(USAGE_DES_DONNEES).toContain(
      "Votre nom sera visible par tous, y compris par les visiteurs non connectés, sur chacune de vos réservations.",
    );
    expect(USAGE_DES_DONNEES).toContain(
      "Votre adresse e-mail sert uniquement à vous connecter",
    );
    expect(creation).toContain('<p id="usage-des-donnees" class="aide">');
    expect(creation.indexOf("usage-des-donnees")).toBeLessThan(
      creation.indexOf("<button"),
    );
    expect(creation).toContain('aria-describedby="usage-des-donnees"');
    expect(connexion).not.toContain("usage-des-donnees");
  });

  it("présente, pour se connecter, l'adresse et le mot de passe actuel, sans le nom", () => {
    const html = renderToStaticMarkup(
      <ChampsDeCompte
        mode="connexion"
        etat={ETAT_VIERGE}
        enCours={false}
        retour="/"
      />,
    );

    expect(html).not.toContain('id="nom"');
    expect(html).toContain('autoComplete="current-password"');
    expect(html).not.toContain("aria-describedby");
    expect(html).toContain(">Se connecter</button>");
  });

  it("affiche le motif d'un refus et garde l'adresse saisie, jamais le mot de passe", () => {
    const html = renderToStaticMarkup(
      <ChampsDeCompte
        mode="creation"
        enCours
        retour="/"
        etat={{
          statut: "refusee",
          message: "Le mot de passe doit faire au moins 12 caractères.",
          valeurs: { nom: "Camille", email: "camille@exemple.fr" },
        }}
      />,
    );

    expect(html).toContain(
      '<p role="alert" class="refus">Le mot de passe doit faire au moins 12 caractères.</p>',
    );
    expect(html).toContain('value="Camille"');
    expect(html).toContain('value="camille@exemple.fr"');
    expect(html).toMatch(/type="password"(?![^>]*value=)/);
    expect(html).toContain("disabled");
    expect(html).toContain("Création en cours…");
  });
});
