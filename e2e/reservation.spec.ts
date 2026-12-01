import { expect, type Page, test } from "@playwright/test";
import {
  attendreConnexion,
  creerUnCompte,
  formulaireAtlas,
  jourAParis,
  nouvellePersonne,
  ouvrirAtlas,
  remplirCreation,
  remplirCreneau,
  reservationsAVenir,
  sectionReserver,
  seDeconnecter,
} from "./aides";

/** Crée un compte au nom donné, puis ouvre la salle Atlas : la personne est connectée. */
async function connecteSurAtlas(page: Page, nom: string) {
  await creerUnCompte(page, nouvellePersonne(nom));
  await ouvrirAtlas(page);
  return formulaireAtlas(page);
}

test("[reservation/reserver-un-creneau] connecté, je réserve la salle Atlas demain de 10 h à 11 h : la réservation est confirmée et apparaît avec le jour et les heures", async ({
  page,
}) => {
  const demain = jourAParis(1);
  const formulaire = await connecteSurAtlas(page, "Camille Martin");
  const deCamille = reservationsAVenir(page).filter({
    hasText: `${demain.libelle}, de 10:00 à 11:00, au nom de Camille Martin`,
  });
  const avant = await deCamille.count();

  await remplirCreneau(formulaire, {
    jour: demain.valeur,
    debut: "10:00",
    fin: "11:00",
  });
  await formulaire.getByLabel("Heure de fin").press("Enter");

  await expect(formulaire.getByRole("status")).toHaveText(
    `Réservation enregistrée : Atlas, ${demain.libelle}, de 10:00 à 11:00, au nom de Camille Martin.`,
  );
  await expect(deCamille).toHaveCount(avant + 1);
});

test("[reservation/reserver-sous-son-compte] connecté, je réserve sans saisir de nom : la réservation apparaît à mon nom", async ({
  page,
}) => {
  const demain = jourAParis(1);
  const formulaire = await connecteSurAtlas(page, "Dominique Bernard");
  await expect(formulaire.getByLabel("Votre nom")).toHaveCount(0);
  await expect(sectionReserver(page)).toContainText(
    "La réservation sera faite au nom de Dominique Bernard.",
  );
  const deDominique = reservationsAVenir(page).filter({
    hasText: `${demain.libelle}, de 10:00 à 11:00, au nom de Dominique Bernard`,
  });
  const avant = await deDominique.count();

  await remplirCreneau(formulaire, {
    jour: demain.valeur,
    debut: "10:00",
    fin: "11:00",
  });
  await formulaire.getByRole("button", { name: "Réserver" }).click();

  await expect(formulaire.getByRole("status")).toContainText(
    "au nom de Dominique Bernard.",
  );
  await expect(deDominique).toHaveCount(avant + 1);
});

test("[reservation/voir-les-reservations-a-venir-d-une-ressource] sans être connecté, la page de la salle Atlas montre sa réservation de demain, avec le créneau et le nom", async ({
  page,
}) => {
  const demain = jourAParis(1);
  const formulaire = await connecteSurAtlas(page, "Camille Martin");
  await remplirCreneau(formulaire, {
    jour: demain.valeur,
    debut: "10:00",
    fin: "11:00",
  });
  await formulaire.getByRole("button", { name: "Réserver" }).click();
  await expect(formulaire.getByRole("status")).not.toBeEmpty();
  await seDeconnecter(page);

  await ouvrirAtlas(page);

  await expect(
    reservationsAVenir(page)
      .filter({
        hasText: `${demain.libelle}, de 10:00 à 11:00, au nom de Camille Martin`,
      })
      .first(),
  ).toBeVisible();
});

test("[reservation/reserver-sans-etre-connecte] sans être connecté, je vois les ressources et les réservations, et on me propose de me connecter ou de créer un compte pour réserver", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("table", { name: "Ressources réservables" }),
  ).toBeVisible();

  await ouvrirAtlas(page);

  await expect(
    page.getByRole("heading", { level: 2, name: "Réservations à venir" }),
  ).toBeVisible();
  await expect(formulaireAtlas(page)).toHaveCount(0);
  const section = sectionReserver(page);
  await expect(section).toContainText("Connectez-vous pour réserver Atlas.");
  await expect(
    section.getByRole("link", { name: "Se connecter" }),
  ).toBeVisible();

  // Le lien de création de compte ramène à la salle Atlas, où le formulaire est alors proposé.
  await section.getByRole("link", { name: "Créer un compte" }).click();
  await remplirCreation(page, nouvellePersonne("Alex Petit"));
  await attendreConnexion(page, "Alex Petit");
  await expect(
    page.getByRole("heading", { level: 1, name: "Atlas" }),
  ).toBeVisible();
  await expect(formulaireAtlas(page)).toBeVisible();
});

test("[reservation/refuser-un-creneau-incoherent] une heure de fin avant l'heure de début est refusée avec un message", async ({
  page,
}) => {
  const formulaire = await connecteSurAtlas(page, "Dominique Bernard");
  const avant = await reservationsAVenir(page).count();
  await remplirCreneau(formulaire, {
    jour: jourAParis(1).valeur,
    debut: "11:00",
    fin: "10:00",
  });
  await formulaire.getByRole("button", { name: "Réserver" }).click();

  await expect(formulaire.getByRole("alert")).toHaveText(
    "L'heure de fin doit être après l'heure de début.",
  );
  await expect(formulaire.getByRole("status")).toBeEmpty();
  await expect(formulaire.getByLabel("Heure de début")).toHaveValue("11:00");
  await expect(reservationsAVenir(page)).toHaveCount(avant);
});

test("[reservation/refuser-un-creneau-passe] un créneau déjà passé est refusé avec un message", async ({
  page,
}) => {
  const formulaire = await connecteSurAtlas(page, "Dominique Bernard");
  const avant = await reservationsAVenir(page).count();
  await remplirCreneau(formulaire, {
    jour: jourAParis(-1).valeur,
    debut: "10:00",
    fin: "11:00",
  });
  await formulaire.getByRole("button", { name: "Réserver" }).click();

  await expect(formulaire.getByRole("alert")).toHaveText(
    "Ce créneau est déjà passé : choisissez un jour et une heure à venir.",
  );
  await expect(formulaire.getByRole("status")).toBeEmpty();
  await expect(reservationsAVenir(page)).toHaveCount(avant);
});
