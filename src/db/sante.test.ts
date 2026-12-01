import { describe, expect, it } from "vitest";
import type { Db } from "./client";
import { verifierSante } from "./sante";
import { baseDeTest } from "./test-db";

describe("santé de l'application", () => {
  it("répond ok quand la base répond", async () => {
    const db = await baseDeTest();
    expect(await verifierSante(db)).toEqual({ statut: "ok" });
  });

  it("signale une base injoignable", async () => {
    const enPanne = {
      execute: () => Promise.reject(new Error("connexion refusée")),
    } as unknown as Db;
    expect(await verifierSante(enPanne)).toEqual({
      statut: "degrade",
      raison: "base injoignable",
    });
  });
});
