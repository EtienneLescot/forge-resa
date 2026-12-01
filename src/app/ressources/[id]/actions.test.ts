import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CompteConnecte } from "@/auth/comptes";
import type { Db } from "@/db/client";
import { baseDeTest, compteDeTest } from "@/db/test-db";
import { ETAT_VIERGE } from "@/reservation/etat-du-formulaire";
import {
  MOTIFS_DE_REFUS,
  reservationsAVenir,
} from "@/reservation/reservations";

const base = vi.hoisted(() => ({
  db: undefined as unknown as Db,
  compte: null as CompteConnecte | null,
}));
const refresh = vi.hoisted(() => vi.fn());

vi.mock("next/cache", () => ({ refresh }));
vi.mock("@/db/client", () => ({ getDb: () => base.db }));
vi.mock("@/auth/session-courante", () => ({
  compteConnecte: async () => base.compte,
}));

function formulaire(champs: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [nom, valeur] of Object.entries(champs)) {
    formData.set(nom, valeur);
  }
  return formData;
}

const demain = { jour: "2999-01-15", debut: "10:00", fin: "11:00" };

describe("action de réservation", () => {
  beforeEach(async () => {
    base.db = await baseDeTest();
    base.compte = await compteDeTest(base.db, "Camille");
    refresh.mockClear();
  });

  it("[reservation/reserver-sous-son-compte] enregistre la réservation au nom du compte, même si un autre nom est envoyé, et rafraîchit la page", async () => {
    const { reserverCreneau } = await import("./actions");
    const etat = await reserverCreneau(
      "atlas",
      ETAT_VIERGE,
      formulaire({ ...demain, nom: "Quelqu'un d'autre" }),
    );

    expect(etat.statut).toBe("enregistree");
    expect(refresh).toHaveBeenCalledOnce();
    const aVenir = await reservationsAVenir(base.db, "atlas", new Date());
    expect(aVenir.map((r) => r.nom)).toEqual(["Camille"]);
  });

  it("[reservation/reserver-sans-etre-connecte] refuse sans rien enregistrer quand personne n'est connecté, même si le formulaire est envoyé à la main", async () => {
    base.compte = null;
    const { reserverCreneau } = await import("./actions");

    const etat = await reserverCreneau(
      "atlas",
      ETAT_VIERGE,
      formulaire({ ...demain, nom: "Camille" }),
    );

    expect(etat).toEqual({
      statut: "refusee",
      message: MOTIFS_DE_REFUS.connexionRequise,
      valeurs: demain,
    });
    expect(refresh).not.toHaveBeenCalled();
    expect(await reservationsAVenir(base.db, "atlas", new Date())).toEqual([]);
  });

  it("ne rafraîchit pas la page quand la réservation est refusée", async () => {
    const { reserverCreneau } = await import("./actions");
    const etat = await reserverCreneau(
      "atlas",
      ETAT_VIERGE,
      formulaire({ ...demain, jour: "2000-01-15" }),
    );

    expect(etat.statut).toBe("refusee");
    expect(refresh).not.toHaveBeenCalled();
  });
});
