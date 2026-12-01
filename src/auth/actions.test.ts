import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db/client";
import { baseDeTest } from "@/db/test-db";
import { creerCompte, MOTIFS_DE_REFUS } from "./comptes";
import { ETAT_VIERGE } from "./etat-du-compte";
import { compteDeLaSession } from "./sessions";

interface CookiePose {
  valeur: string;
  attributs?: Record<string, unknown>;
}

const requete = vi.hoisted(() => ({
  db: undefined as unknown as Db,
  cookies: new Map<string, CookiePose>(),
  hote: "resa.exemple.fr",
}));
const refresh = vi.hoisted(() => vi.fn());

class Redirection extends Error {
  constructor(readonly vers: string) {
    super(`redirection vers ${vers}`);
  }
}

vi.mock("next/cache", () => ({ refresh }));
vi.mock("next/navigation", () => ({
  redirect: (vers: string) => {
    throw new Redirection(vers);
  },
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (nom: string) => {
      const cookie = requete.cookies.get(nom);
      return cookie && { name: nom, value: cookie.valeur };
    },
    set: (nom: string, valeur: string, attributs: Record<string, unknown>) =>
      requete.cookies.set(nom, { valeur, attributs }),
    delete: (nom: string) => requete.cookies.delete(nom),
  }),
  headers: async () => new Headers({ host: requete.hote }),
}));
vi.mock("@/db/client", () => ({ getDb: () => requete.db }));

const MOT_DE_PASSE = "correct cheval pile agrafe";

function formulaire(champs: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [nom, valeur] of Object.entries(champs)) {
    formData.set(nom, valeur);
  }
  return formData;
}

async function redirectionDe(promesse: Promise<unknown>): Promise<string> {
  const erreur = await promesse.catch((e: unknown) => e);
  if (!(erreur instanceof Redirection)) {
    throw new Error(`Pas de redirection : ${JSON.stringify(erreur)}`);
  }
  return erreur.vers;
}

async function compteDuCookie() {
  const jeton = requete.cookies.get("session")?.valeur;
  return compteDeLaSession(requete.db, jeton, new Date());
}

describe("actions de compte", () => {
  beforeEach(async () => {
    requete.db = await baseDeTest();
    requete.cookies.clear();
    requete.hote = "resa.exemple.fr";
    refresh.mockClear();
  });

  it("[comptes/creer-un-compte] crée le compte, connecte la personne et la ramène à la page d'où elle venait", async () => {
    const { creerUnCompte } = await import("./actions");

    const vers = await redirectionDe(
      creerUnCompte(
        ETAT_VIERGE,
        formulaire({
          nom: "Camille",
          email: "camille@exemple.fr",
          motDePasse: MOT_DE_PASSE,
          retour: "/ressources/atlas",
        }),
      ),
    );

    expect(vers).toBe("/ressources/atlas");
    expect(await compteDuCookie()).toMatchObject({ nom: "Camille" });
    expect(requete.cookies.get("session")?.attributs).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      secure: true,
    });
  });

  it("[comptes/refuser-un-mot-de-passe-trop-court] renvoie le motif et les valeurs saisies, sans le mot de passe, et ne connecte personne", async () => {
    const { creerUnCompte } = await import("./actions");

    const etat = await creerUnCompte(
      ETAT_VIERGE,
      formulaire({
        nom: "Camille",
        email: "camille@exemple.fr",
        motDePasse: "trop court",
      }),
    );

    expect(etat).toEqual({
      statut: "refusee",
      message: "Le mot de passe doit faire au moins 12 caractères.",
      valeurs: { nom: "Camille", email: "camille@exemple.fr" },
    });
    expect(requete.cookies.size).toBe(0);
  });

  it("[comptes/se-connecter] connecte la personne, sans cookie Secure sur le poste, et ne la renvoie jamais vers un autre site", async () => {
    await creerCompte(requete.db, {
      nom: "Camille",
      email: "camille@exemple.fr",
      motDePasse: MOT_DE_PASSE,
    });
    requete.hote = "localhost:3000";
    const { seConnecter } = await import("./actions");

    const vers = await redirectionDe(
      seConnecter(
        ETAT_VIERGE,
        formulaire({
          email: "camille@exemple.fr",
          motDePasse: MOT_DE_PASSE,
          retour: "https://piege.exemple/",
        }),
      ),
    );

    expect(vers).toBe("/");
    expect(await compteDuCookie()).toMatchObject({ nom: "Camille" });
    expect(requete.cookies.get("session")?.attributs).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      secure: false,
    });
  });

  it("[comptes/refuser-une-connexion-erronee-sans-rien-reveler] donne le même refus pour un mauvais mot de passe et une adresse inconnue", async () => {
    await creerCompte(requete.db, {
      nom: "Camille",
      email: "camille@exemple.fr",
      motDePasse: MOT_DE_PASSE,
    });
    const { seConnecter } = await import("./actions");

    const mauvaisMotDePasse = await seConnecter(
      ETAT_VIERGE,
      formulaire({ email: "camille@exemple.fr", motDePasse: "pas le bon" }),
    );
    const adresseInconnue = await seConnecter(
      ETAT_VIERGE,
      formulaire({ email: "inconnu@exemple.fr", motDePasse: MOT_DE_PASSE }),
    );

    expect(mauvaisMotDePasse).toMatchObject({
      statut: "refusee",
      message: MOTIFS_DE_REFUS.connexionRefusee,
    });
    expect(adresseInconnue).toMatchObject({
      statut: "refusee",
      message: MOTIFS_DE_REFUS.connexionRefusee,
    });
    expect(requete.cookies.size).toBe(0);
  });

  it("[comptes/se-deconnecter] ferme la session, efface le cookie et rafraîchit la page", async () => {
    const { creerUnCompte, seDeconnecter } = await import("./actions");
    await redirectionDe(
      creerUnCompte(
        ETAT_VIERGE,
        formulaire({
          nom: "Camille",
          email: "camille@exemple.fr",
          motDePasse: MOT_DE_PASSE,
        }),
      ),
    );
    const jeton = requete.cookies.get("session")?.valeur;

    await seDeconnecter();

    expect(requete.cookies.has("session")).toBe(false);
    expect(await compteDeLaSession(requete.db, jeton, new Date())).toBeNull();
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("[comptes/se-connecter] reconnaît la personne connectée à chaque requête suivante, et personne sans cookie", async () => {
    const { compteConnecte } = await import("./session-courante");
    expect(await compteConnecte()).toBeNull();
    const { creerUnCompte } = await import("./actions");
    await redirectionDe(
      creerUnCompte(
        ETAT_VIERGE,
        formulaire({
          nom: "Camille",
          email: "camille@exemple.fr",
          motDePasse: MOT_DE_PASSE,
        }),
      ),
    );

    expect(await compteConnecte()).toMatchObject({ nom: "Camille" });
  });

  it("déconnecte sans erreur une personne qui n'avait pas de session", async () => {
    const { seDeconnecter } = await import("./actions");
    await seDeconnecter();
    expect(refresh).toHaveBeenCalledOnce();
  });
});
