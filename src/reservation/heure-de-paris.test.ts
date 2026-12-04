import { describe, expect, it } from "vitest";
import {
  decrireCreneau,
  formaterHeure,
  formaterJour,
  instantDeParis,
} from "./heure-de-paris";

describe("heure de Paris", () => {
  it("lit un jour et une heure d'hiver à l'heure de Paris", () => {
    expect(instantDeParis("2026-12-02", "10:00")?.toISOString()).toBe(
      "2026-12-02T09:00:00.000Z",
    );
  });

  it("lit un jour et une heure d'été à l'heure de Paris", () => {
    expect(instantDeParis("2026-07-14", "10:00")?.toISOString()).toBe(
      "2026-07-14T08:00:00.000Z",
    );
  });

  it("suit le passage à l'heure d'été dans la journée", () => {
    expect(instantDeParis("2026-03-29", "01:00")?.toISOString()).toBe(
      "2026-03-29T00:00:00.000Z",
    );
    expect(instantDeParis("2026-03-29", "04:00")?.toISOString()).toBe(
      "2026-03-29T02:00:00.000Z",
    );
  });

  it.each([
    ["", "10:00"],
    ["2026-12-02", ""],
    ["02/12/2026", "10:00"],
    ["2026-02-30", "10:00"],
    ["2026-13-01", "10:00"],
    ["2026-00-10", "10:00"],
    ["2026-12-02", "24:00"],
    ["2026-12-02", "10:60"],
  ])("rejette un jour ou une heure illisible (%s %s)", (jour, heure) => {
    expect(instantDeParis(jour, heure)).toBeNull();
  });

  it("affiche le jour et l'heure à l'heure de Paris", () => {
    const instant = new Date("2026-12-01T23:30:00.000Z");
    expect(formaterJour(instant)).toBe("mercredi 2 décembre 2026");
    expect(formaterHeure(instant)).toBe("00:30");
  });

  it("décrit un créneau en clair, à l'heure de Paris", () => {
    expect(
      decrireCreneau({
        debut: new Date("2026-07-14T08:00:00.000Z"),
        fin: new Date("2026-07-14T09:30:00.000Z"),
      }),
    ).toBe("mardi 14 juillet 2026, de 10:00 à 11:30");
  });
});
