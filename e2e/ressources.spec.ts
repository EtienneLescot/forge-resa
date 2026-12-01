import { expect, test } from "@playwright/test";

const RESSOURCES_DE_DEPART = [
  ["Atlas", "Salle"],
  ["Borée", "Salle"],
  ["Cassiopée", "Salle"],
  ["Caméra", "Matériel"],
  ["Vidéoprojecteur", "Matériel"],
];

test("[ressources/voir-les-ressources-reservables] j'ouvre l'application et je vois les ressources avec leur nom et leur type", async ({
  page,
}) => {
  await page.goto("/");

  const tableau = page.getByRole("table", { name: "Ressources réservables" });
  await expect(tableau.getByRole("columnheader")).toHaveText(["Nom", "Type"]);
  const lignes = tableau.locator("tbody").getByRole("row");
  await expect(lignes).not.toHaveCount(0);
  for (const ligne of await lignes.all()) {
    await expect(ligne.getByRole("rowheader")).not.toBeEmpty();
    await expect(ligne.getByRole("cell")).toHaveText(/^(Salle|Matériel)$/);
  }
});

test("[ressources/trouver-les-cinq-ressources-de-depart] les trois salles et les deux matériels de départ sont visibles dès l'ouverture", async ({
  page,
}) => {
  await page.goto("/");

  const tableau = page.getByRole("table", { name: "Ressources réservables" });
  for (const [nom, type] of RESSOURCES_DE_DEPART) {
    await expect(
      tableau.getByRole("row", { name: `${nom} ${type}`, exact: true }),
    ).toBeVisible();
  }
});
