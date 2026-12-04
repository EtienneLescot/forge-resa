// La règle du chevauchement arrive sur une base qui a déjà des réservations, dont certaines
// peuvent se chevaucher. La migration doit réussir, les garder et les afficher, et la règle
// doit ensuite s'appliquer à toute nouvelle réservation, y compris face à ces anciennes.
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import * as schema from "@/db/schema";
import { compteDeTest } from "@/db/test-db";
import { reservationsAVenir, reserver } from "./reservations";

const MIGRATION_DE_LA_REGLE = "0003_reservations-sans-chevauchement";

// Le 1er décembre 2026 à 9 h, heure de Paris.
const MAINTENANT = new Date("2026-12-01T08:00:00.000Z");

let dossiers: string[] = [];

afterEach(() => {
  for (const dossier of dossiers) rmSync(dossier, { recursive: true });
  dossiers = [];
});

/** Une copie des migrations qui s'arrête juste avant la règle du chevauchement. */
function migrationsAvantLaRegle(): string {
  const dossier = mkdtempSync(join(tmpdir(), "migrations-avant-la-regle-"));
  dossiers.push(dossier);
  cpSync("drizzle", dossier, { recursive: true });
  const cheminDuJournal = join(dossier, "meta", "_journal.json");
  const journal = JSON.parse(readFileSync(cheminDuJournal, "utf8")) as {
    entries: { tag: string }[];
  };
  const rang = journal.entries.findIndex(
    (e) => e.tag === MIGRATION_DE_LA_REGLE,
  );
  expect(rang).toBeGreaterThan(0);
  journal.entries = journal.entries.slice(0, rang);
  writeFileSync(cheminDuJournal, JSON.stringify(journal));
  return dossier;
}

describe("mise en service de la règle du chevauchement", () => {
  it("[reservation/conserver-les-chevauchements-enregistres-avant-la-regle] réussit sur une base qui a déjà deux réservations qui se chevauchent, les garde affichées, puis refuse une nouvelle réservation qui chevauche l'une d'elles", async () => {
    const db = drizzle(new PGlite(), { schema }) as unknown as Db;
    await migrate(db as never, { migrationsFolder: migrationsAvantLaRegle() });
    // Demain, le 2 décembre 2026 : 10 h à 11 h et 10 h 30 à 11 h 30, enregistrées avant la règle.
    await db.insert(schema.reservations).values([
      {
        ressourceId: "atlas",
        debut: new Date("2026-12-02T09:00:00.000Z"),
        fin: new Date("2026-12-02T10:00:00.000Z"),
        nom: "Alex",
      },
      {
        ressourceId: "atlas",
        debut: new Date("2026-12-02T09:30:00.000Z"),
        fin: new Date("2026-12-02T10:30:00.000Z"),
        nom: "Sam",
      },
    ]);

    await expect(
      migrate(db as never, { migrationsFolder: "drizzle" }),
    ).resolves.toBeUndefined();

    const aVenir = await reservationsAVenir(db, "atlas", MAINTENANT);
    expect(aVenir.map((r) => r.nom)).toEqual(["Alex", "Sam"]);

    const camille = await compteDeTest(db, "Camille");
    const resultat = await reserver(
      db,
      {
        ressourceId: "atlas",
        jour: "2026-12-02",
        debut: "11:00",
        fin: "12:00",
        compte: camille,
      },
      MAINTENANT,
    );
    expect(resultat).toEqual({
      acceptee: false,
      motif:
        "Ce créneau est déjà occupé : mercredi 2 décembre 2026, de 10:30 à 11:30. Choisissez un autre créneau.",
    });
    expect(await reservationsAVenir(db, "atlas", MAINTENANT)).toHaveLength(2);
  });
});
