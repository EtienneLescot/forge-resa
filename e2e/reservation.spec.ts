import { expect, type Locator, type Page, test } from "@playwright/test";
import {
  attendreConnexion,
  creerUnCompte,
  formulaireAtlas,
  formulaireDe,
  jourAParis,
  jourDuScenario,
  messageCreneauOccupe,
  nouvellePersonne,
  ouvrirAtlas,
  ouvrirRessource,
  remplirCreation,
  remplirCreneau,
  reservationsAVenir,
  reserverEtConfirmer,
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
  const jour = jourDuScenario("reservation/reserver-un-creneau");
  const formulaire = await connecteSurAtlas(page, "Camille Martin");
  const deCamille = reservationsAVenir(page).filter({
    hasText: `${jour.libelle}, de 10:00 à 11:00, au nom de Camille Martin`,
  });
  const avant = await deCamille.count();

  await remplirCreneau(formulaire, {
    jour: jour.valeur,
    debut: "10:00",
    fin: "11:00",
  });
  await formulaire.getByLabel("Heure de fin").press("Enter");

  await expect(formulaire.getByRole("status")).toHaveText(
    `Réservation enregistrée : Atlas, ${jour.libelle}, de 10:00 à 11:00, au nom de Camille Martin.`,
  );
  await expect(deCamille).toHaveCount(avant + 1);
});

test("[reservation/reserver-sous-son-compte] connecté, je réserve sans saisir de nom : la réservation apparaît à mon nom", async ({
  page,
}) => {
  const jour = jourDuScenario("reservation/reserver-sous-son-compte");
  const formulaire = await connecteSurAtlas(page, "Dominique Bernard");
  await expect(formulaire.getByLabel("Votre nom")).toHaveCount(0);
  await expect(sectionReserver(page)).toContainText(
    "La réservation sera faite au nom de Dominique Bernard.",
  );
  const deDominique = reservationsAVenir(page).filter({
    hasText: `${jour.libelle}, de 10:00 à 11:00, au nom de Dominique Bernard`,
  });
  const avant = await deDominique.count();

  await remplirCreneau(formulaire, {
    jour: jour.valeur,
    debut: "10:00",
    fin: "11:00",
  });
  await formulaire.getByRole("button", { name: "Réserver" }).click();

  await expect(formulaire.getByRole("status")).toContainText(
    "au nom de Dominique Bernard.",
  );
  await expect(deDominique).toHaveCount(avant + 1);
});

test("[reservation/voir-les-reservations-a-venir-d-une-ressource] sans être connecté, la page de la salle Atlas montre sa réservation à venir, avec le créneau et le nom", async ({
  page,
}) => {
  const jour = jourDuScenario(
    "reservation/voir-les-reservations-a-venir-d-une-ressource",
  );
  const formulaire = await connecteSurAtlas(page, "Camille Martin");
  await remplirCreneau(formulaire, {
    jour: jour.valeur,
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
        hasText: `${jour.libelle}, de 10:00 à 11:00, au nom de Camille Martin`,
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

/** Les réservations à venir affichées pour un jour donné. */
function reservationsDuJour(page: Page, jour: { libelle: string }) {
  return reservationsAVenir(page).filter({ hasText: jour.libelle });
}

test("[reservation/refuser-un-creneau-qui-chevauche] la salle Atlas est réservée de 10 h à 11 h : je la réserve de 10 h 30 à 11 h 30, la réservation est refusée et le message indique le créneau déjà occupé", async ({
  page,
}) => {
  const jour = jourDuScenario("reservation/refuser-un-creneau-qui-chevauche");
  const formulaire = await connecteSurAtlas(page, "Camille Martin");
  await reserverEtConfirmer(formulaire, {
    jour: jour.valeur,
    debut: "10:00",
    fin: "11:00",
  });
  await expect(reservationsDuJour(page, jour)).toHaveCount(1);

  await remplirCreneau(formulaire, {
    jour: jour.valeur,
    debut: "10:30",
    fin: "11:30",
  });
  await formulaire.getByRole("button", { name: "Réserver" }).click();

  await expect(formulaire.getByRole("alert")).toHaveText(
    messageCreneauOccupe(jour, "10:00", "11:00"),
  );
  await expect(formulaire.getByRole("status")).toBeEmpty();
  await expect(formulaire.getByLabel("Heure de début")).toHaveValue("10:30");
  await page.reload();
  await expect(reservationsDuJour(page, jour)).toHaveCount(1);
  await expect(reservationsDuJour(page, jour)).toContainText(
    "de 10:00 à 11:00",
  );
});

test("[reservation/accepter-un-creneau-qui-suit-immediatement] la salle Atlas est réservée de 10 h à 11 h : je la réserve de 11 h à 12 h, la réservation est acceptée", async ({
  page,
}) => {
  const jour = jourDuScenario(
    "reservation/accepter-un-creneau-qui-suit-immediatement",
  );
  const formulaire = await connecteSurAtlas(page, "Camille Martin");
  await reserverEtConfirmer(formulaire, {
    jour: jour.valeur,
    debut: "10:00",
    fin: "11:00",
  });

  await remplirCreneau(formulaire, {
    jour: jour.valeur,
    debut: "11:00",
    fin: "12:00",
  });
  await formulaire.getByRole("button", { name: "Réserver" }).click();

  await expect(formulaire.getByRole("status")).toHaveText(
    `Réservation enregistrée : Atlas, ${jour.libelle}, de 11:00 à 12:00, au nom de Camille Martin.`,
  );
  await expect(formulaire.getByRole("alert")).toBeEmpty();
  await expect(reservationsDuJour(page, jour)).toHaveText([
    `${jour.libelle}, de 10:00 à 11:00, au nom de Camille Martin`,
    `${jour.libelle}, de 11:00 à 12:00, au nom de Camille Martin`,
  ]);
});

test("[reservation/accepter-le-meme-creneau-sur-une-autre-ressource] la salle Atlas est réservée de 10 h à 11 h : je réserve la salle Borée sur le même créneau, la réservation est acceptée", async ({
  page,
}) => {
  const jour = jourDuScenario(
    "reservation/accepter-le-meme-creneau-sur-une-autre-ressource",
  );
  const creneau = { jour: jour.valeur, debut: "10:00", fin: "11:00" };
  await reserverEtConfirmer(
    await connecteSurAtlas(page, "Camille Martin"),
    creneau,
  );

  await ouvrirRessource(page, "Borée");
  const formulaire = formulaireDe(page, "Borée");
  await remplirCreneau(formulaire, creneau);
  await formulaire.getByRole("button", { name: "Réserver" }).click();

  await expect(formulaire.getByRole("status")).toHaveText(
    `Réservation enregistrée : Borée, ${jour.libelle}, de 10:00 à 11:00, au nom de Camille Martin.`,
  );
  await expect(formulaire.getByRole("alert")).toBeEmpty();
  await expect(reservationsDuJour(page, jour)).toHaveCount(1);
});

/** Attend la réponse du formulaire après l'envoi : la confirmation ou le refus, selon le cas. */
async function reponseDu(formulaire: Locator) {
  const reponse = { confirmation: "", refus: "" };
  await expect
    .poll(async () => {
      reponse.confirmation =
        (await formulaire.getByRole("status").textContent()) ?? "";
      reponse.refus = (await formulaire.getByRole("alert").textContent()) ?? "";
      return reponse.confirmation + reponse.refus;
    })
    .not.toBe("");
  return reponse;
}

test("[reservation/departager-deux-reservations-simultanees] la salle Atlas est libre de 14 h à 15 h : deux personnes la réservent au même instant, une seule réservation est acceptée et l'autre est refusée avec le message du créneau occupé", async ({
  page,
  browser,
  baseURL,
}) => {
  const jour = jourDuScenario(
    "reservation/departager-deux-reservations-simultanees",
  );
  const creneau = { jour: jour.valeur, debut: "14:00", fin: "15:00" };
  const autreNavigateur = await browser.newContext({
    baseURL,
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
  });
  const pageDeBob = await autreNavigateur.newPage();
  const formulaires = [
    await connecteSurAtlas(page, "Alice Durand"),
    await connecteSurAtlas(pageDeBob, "Bob Lefort"),
  ];
  await expect(reservationsDuJour(page, jour)).toHaveCount(0);
  for (const formulaire of formulaires) {
    await remplirCreneau(formulaire, creneau);
  }

  await Promise.all(
    formulaires.map((formulaire) =>
      formulaire.getByRole("button", { name: "Réserver" }).click(),
    ),
  );
  const reponses = await Promise.all(formulaires.map(reponseDu));

  const confirmations = reponses.filter((r) => r.confirmation);
  const refus = reponses.filter((r) => r.refus);
  expect(confirmations).toHaveLength(1);
  expect(confirmations[0].confirmation).toMatch(
    /^Réservation enregistrée : Atlas, .*, de 14:00 à 15:00, au nom de (Alice Durand|Bob Lefort)\.$/,
  );
  expect(refus).toEqual([
    {
      confirmation: "",
      refus: messageCreneauOccupe(jour, "14:00", "15:00"),
    },
  ]);
  await page.reload();
  await expect(reservationsDuJour(page, jour)).toHaveCount(1);
  await expect(reservationsDuJour(page, jour)).toContainText(
    "de 14:00 à 15:00",
  );
  await autreNavigateur.close();
});
