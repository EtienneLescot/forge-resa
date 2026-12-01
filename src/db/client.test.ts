import { afterEach, describe, expect, it, vi } from "vitest";

describe("connexion à la base", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("refuse de démarrer sans DATABASE_URL", async () => {
    vi.stubEnv("DATABASE_URL", "");
    const { getDb } = await import("./client");
    expect(() => getDb()).toThrow("DATABASE_URL n'est pas définie.");
  });

  it("réutilise la même connexion d'un appel à l'autre", async () => {
    vi.stubEnv("DATABASE_URL", "postgres://u:p@localhost:5432/db");
    const { getDb } = await import("./client");
    expect(getDb()).toBe(getDb());
  });
});
