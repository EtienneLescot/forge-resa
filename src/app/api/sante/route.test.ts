import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EtatSante } from "@/db/sante";

const etat = vi.hoisted(() => ({ valeur: { statut: "ok" } as EtatSante }));

vi.mock("next/server", () => ({ connection: () => Promise.resolve() }));
vi.mock("@/db/client", () => ({ getDb: () => ({}) }));
vi.mock("@/db/sante", () => ({
  verifierSante: () => Promise.resolve(etat.valeur),
}));

describe("GET /api/sante", () => {
  beforeEach(() => {
    etat.valeur = { statut: "ok" };
  });

  it("répond 200 quand la base répond", async () => {
    const { GET } = await import("./route");
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ statut: "ok" });
  });

  it("répond 503 quand la base est injoignable", async () => {
    etat.valeur = { statut: "degrade", raison: "base injoignable" };
    const { GET } = await import("./route");
    const res = await GET();
    expect(res.status).toBe(503);
  });
});
