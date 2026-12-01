import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db/client";
import { baseDeTest } from "@/db/test-db";
import { ETAT_VIERGE } from "@/reservation/etat-du-formulaire";
import { reservationsAVenir } from "@/reservation/reservations";

const base = vi.hoisted(() => ({ db: undefined as unknown as Db }));
const refresh = vi.hoisted(() => vi.fn());

vi.mock("next/cache", () => ({ refresh }));
vi.mock("@/db/client", () => ({ getDb: () => base.db }));

function formulaire(champs: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [nom, valeur] of Object.entries(champs)) {
    formData.set(nom, valeur);
  }
  return formData;
}

describe("action de réservation", () => {
  beforeEach(async () => {
    base.db = await baseDeTest();
    refresh.mockClear();
  });

  it("enregistre la réservation et rafraîchit la page", async () => {
    const { reserverCreneau } = await import("./actions");
    const etat = await reserverCreneau(
      "atlas",
      ETAT_VIERGE,
      formulaire({
        jour: "2999-01-15",
        debut: "10:00",
        fin: "11:00",
        nom: "Camille",
      }),
    );

    expect(etat.statut).toBe("enregistree");
    expect(refresh).toHaveBeenCalledOnce();
    expect(await reservationsAVenir(base.db, "atlas", new Date())).toHaveLength(
      1,
    );
  });

  it("ne rafraîchit pas la page quand la réservation est refusée", async () => {
    const { reserverCreneau } = await import("./actions");
    const etat = await reserverCreneau(
      "atlas",
      ETAT_VIERGE,
      formulaire({
        jour: "2000-01-15",
        debut: "10:00",
        fin: "11:00",
        nom: "Camille",
      }),
    );

    expect(etat.statut).toBe("refusee");
    expect(refresh).not.toHaveBeenCalled();
  });
});
