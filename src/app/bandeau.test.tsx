import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BandeauDeConnexion, LiensDeConnexion } from "./bandeau";

const deconnexion = () => Promise.resolve();

describe("bandeau de connexion", () => {
  it("[comptes/se-connecter] affiche le nom de la personne connectée et le bouton de déconnexion", () => {
    const html = renderToStaticMarkup(
      <BandeauDeConnexion
        compte={{ id: 1, nom: "Camille" }}
        deconnexion={deconnexion}
      />,
    );

    expect(html).toContain('aria-label="Compte"');
    expect(html).toContain("Bonjour, <strong>Camille</strong>");
    expect(html).toContain(">Se déconnecter</button>");
    expect(html).not.toContain("Créer un compte");
  });

  it("propose à un visiteur de se connecter ou de créer un compte", () => {
    const html = renderToStaticMarkup(
      <BandeauDeConnexion compte={null} deconnexion={deconnexion} />,
    );

    expect(html).toContain('<a href="/connexion">Se connecter</a>');
    expect(html).toContain('<a href="/creer-un-compte">Créer un compte</a>');
    expect(html).not.toContain("Se déconnecter");
  });

  it("[reservation/reserver-sans-etre-connecte] mène à la connexion et à la création de compte, puis ramène à la ressource", () => {
    const html = renderToStaticMarkup(
      <LiensDeConnexion retour="/ressources/atlas" />,
    );

    expect(html).toContain(
      '<a href="/connexion?retour=%2Fressources%2Fatlas">Se connecter</a>',
    );
    expect(html).toContain(
      '<a href="/creer-un-compte?retour=%2Fressources%2Fatlas">Créer un compte</a>',
    );
  });
});
