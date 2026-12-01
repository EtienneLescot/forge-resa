import { expect, type Locator, type Page, test } from "@playwright/test";

/** Un jour relatif à aujourd'hui, à Paris : sa valeur de saisie et son libellé affiché. */
function jourAParis(decalage: number) {
  const aujourdhui = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
  }).format(new Date());
  const [annee, mois, quantieme] = aujourdhui.split("-").map(Number);
  const jour = new Date(Date.UTC(annee, mois - 1, quantieme + decalage, 12));
  return {
    valeur: jour.toISOString().slice(0, 10),
    libelle: new Intl.DateTimeFormat("fr-FR", {
      timeZone: "UTC",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(jour),
  };
}

async function ouvrirAtlas(page: Page): Promise<Locator> {
  await page.goto("/");
  await page.getByRole("link", { name: "Atlas", exact: true }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Atlas" }),
  ).toBeVisible();
  return page.getByRole("form", { name: "Réserver Atlas" });
}

async function remplir(
  formulaire: Locator,
  saisie: { jour: string; debut: string; fin: string; nom: string },
) {
  await formulaire.getByLabel("Jour").fill(saisie.jour);
  await formulaire.getByLabel("Heure de début").fill(saisie.debut);
  await formulaire.getByLabel("Heure de fin").fill(saisie.fin);
  await formulaire.getByLabel("Votre nom").fill(saisie.nom);
}

function reservationsAVenir(page: Page): Locator {
  return page
    .getByRole("list", { name: "Réservations à venir" })
    .getByRole("listitem");
}

test("[reservation/reserver-un-creneau] je réserve la salle Atlas demain de 10 h à 11 h au nom de Camille", async ({
  page,
}) => {
  const demain = jourAParis(1);
  const formulaire = await ouvrirAtlas(page);
  const deCamille = reservationsAVenir(page).filter({
    hasText: `${demain.libelle}, de 10:00 à 11:00, au nom de Camille`,
  });
  const avant = await deCamille.count();

  await remplir(formulaire, {
    jour: demain.valeur,
    debut: "10:00",
    fin: "11:00",
    nom: "Camille",
  });
  await formulaire.getByLabel("Votre nom").press("Enter");

  await expect(formulaire.getByRole("status")).toHaveText(
    `Réservation enregistrée : Atlas, ${demain.libelle}, de 10:00 à 11:00, au nom de Camille.`,
  );
  await expect(deCamille).toHaveCount(avant + 1);
});

test("[reservation/voir-les-reservations-a-venir-d-une-ressource] la page de la salle Atlas montre sa réservation de demain, avec le créneau et le nom", async ({
  page,
}) => {
  const demain = jourAParis(1);
  const formulaire = await ouvrirAtlas(page);
  await remplir(formulaire, {
    jour: demain.valeur,
    debut: "10:00",
    fin: "11:00",
    nom: "Camille",
  });
  await formulaire.getByRole("button", { name: "Réserver" }).click();
  await expect(formulaire.getByRole("status")).not.toBeEmpty();

  await ouvrirAtlas(page);

  await expect(
    reservationsAVenir(page)
      .filter({
        hasText: `${demain.libelle}, de 10:00 à 11:00, au nom de Camille`,
      })
      .first(),
  ).toBeVisible();
});

test("[reservation/refuser-un-creneau-incoherent] une heure de fin avant l'heure de début est refusée avec un message", async ({
  page,
}) => {
  const formulaire = await ouvrirAtlas(page);
  await remplir(formulaire, {
    jour: jourAParis(1).valeur,
    debut: "11:00",
    fin: "10:00",
    nom: "Dominique",
  });
  await formulaire.getByRole("button", { name: "Réserver" }).click();

  await expect(formulaire.getByRole("alert")).toHaveText(
    "L'heure de fin doit être après l'heure de début.",
  );
  await expect(formulaire.getByRole("status")).toBeEmpty();
  await expect(formulaire.getByLabel("Votre nom")).toHaveValue("Dominique");
  await expect(
    reservationsAVenir(page).filter({ hasText: "Dominique" }),
  ).toHaveCount(0);
});

test("[reservation/refuser-un-creneau-passe] un créneau déjà passé est refusé avec un message", async ({
  page,
}) => {
  const formulaire = await ouvrirAtlas(page);
  await remplir(formulaire, {
    jour: jourAParis(-1).valeur,
    debut: "10:00",
    fin: "11:00",
    nom: "Dominique",
  });
  await formulaire.getByRole("button", { name: "Réserver" }).click();

  await expect(formulaire.getByRole("alert")).toHaveText(
    "Ce créneau est déjà passé : choisissez un jour et une heure à venir.",
  );
  await expect(formulaire.getByRole("status")).toBeEmpty();
  await expect(
    reservationsAVenir(page).filter({ hasText: "Dominique" }),
  ).toHaveCount(0);
});
