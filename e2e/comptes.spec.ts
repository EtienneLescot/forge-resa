import { expect, test } from "@playwright/test";
import {
  attendreConnexion,
  attendreVisiteur,
  bandeau,
  creerUnCompte,
  formulaireAtlas,
  nouvellePersonne,
  ouvrirAtlas,
  remplirConnexion,
  remplirCreation,
  sectionReserver,
  seDeconnecter,
} from "./aides";

const CONNEXION_REFUSEE = "Adresse e-mail ou mot de passe incorrect.";

test("[comptes/creer-un-compte] je crée un compte avec mon nom, mon adresse et un mot de passe de 12 caractères ou plus : je suis connecté et mon nom s'affiche", async ({
  page,
}) => {
  const camille = nouvellePersonne("Camille Martin");
  await page.goto("/");
  await attendreVisiteur(page);

  await bandeau(page).getByRole("link", { name: "Créer un compte" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Créer un compte" }),
  ).toBeVisible();
  await expect(page.getByText("Au moins 12 caractères.")).toBeVisible();
  await remplirCreation(page, camille);

  await attendreConnexion(page, "Camille Martin");
  await expect(page).toHaveURL("/");
});

test("[comptes/lire-l-usage-de-ses-donnees-en-creant-un-compte] en ouvrant le formulaire de création, je lis que mon nom sera visible par tous et que mon adresse ne sert qu'à me connecter", async ({
  page,
}) => {
  await page.goto("/");
  await bandeau(page).getByRole("link", { name: "Créer un compte" }).click();

  const formulaire = page.getByRole("form", { name: "Créer un compte" });
  const usage =
    "Votre nom sera visible par tous, y compris par les visiteurs non connectés, sur chacune de vos réservations. Votre adresse e-mail sert uniquement à vous connecter : elle n'est montrée à personne.";
  await expect(formulaire.getByText(usage)).toBeVisible();
  await expect(formulaire.getByLabel("Votre nom")).toHaveAccessibleDescription(
    usage,
  );
});

test("[comptes/refuser-un-nom-avec-des-caracteres-invisibles] un nom qui contient un caractère invisible ou qui inverse le sens de l'écriture est refusé avec un message, et le compte n'est pas créé", async ({
  page,
}) => {
  const camille = nouvellePersonne("Camille Martin");

  for (const nom of ["Camille\u200B Martin", "\u202Enitram ellimac"]) {
    await page.goto("/creer-un-compte");
    const formulaire = await remplirCreation(page, { ...camille, nom });
    await expect(formulaire.getByRole("alert")).toHaveText(
      "Le nom ne doit contenir que des caractères visibles.",
    );
    await attendreVisiteur(page);
  }

  // La même adresse est encore libre : aucun compte n'a été créé.
  await page.goto("/creer-un-compte");
  await remplirCreation(page, camille);
  await attendreConnexion(page, "Camille Martin");
});

test("[comptes/refuser-un-mot-de-passe-trop-court] un mot de passe de moins de 12 caractères est refusé avec un message, et le compte n'est pas créé", async ({
  page,
}) => {
  const camille = nouvellePersonne("Camille Martin");
  await page.goto("/creer-un-compte");

  const formulaire = await remplirCreation(page, {
    ...camille,
    motDePasse: "onze-signes",
  });

  await expect(formulaire.getByRole("alert")).toHaveText(
    "Le mot de passe doit faire au moins 12 caractères.",
  );
  await expect(formulaire.getByLabel("Adresse e-mail")).toHaveValue(
    camille.email,
  );
  await expect(formulaire.getByLabel("Mot de passe")).toHaveValue("");
  await attendreVisiteur(page);

  // La même adresse est encore libre : le premier essai n'a créé aucun compte.
  await remplirCreation(page, camille);
  await attendreConnexion(page, "Camille Martin");
});

test("[comptes/se-connecter] j'ai un compte, je me connecte avec mon adresse et mon mot de passe : je suis connecté et mon nom s'affiche", async ({
  page,
  context,
}) => {
  const dominique = nouvellePersonne("Dominique Bernard");
  await creerUnCompte(page, dominique);
  await seDeconnecter(page);

  await bandeau(page).getByRole("link", { name: "Se connecter" }).click();
  await remplirConnexion(page, dominique);

  await attendreConnexion(page, "Dominique Bernard");
  // La session tient dans un cookie inaccessible au JavaScript de la page,
  // que le navigateur n'envoie pas avec une requête intersites qui modifie quelque chose.
  const session = (await context.cookies()).find((c) => c.name === "session");
  expect(session).toMatchObject({ httpOnly: true, sameSite: "Lax" });
  expect(await page.evaluate(() => document.cookie)).not.toContain("session");
});

test("[comptes/refuser-une-connexion-erronee-sans-rien-reveler] un mauvais mot de passe et une adresse inconnue donnent le même message", async ({
  page,
}) => {
  const dominique = nouvellePersonne("Dominique Bernard");
  await creerUnCompte(page, dominique);
  await seDeconnecter(page);
  await page.goto("/connexion");

  const formulaire = await remplirConnexion(page, {
    email: dominique.email,
    motDePasse: "pas le bon mot de passe",
  });
  await expect(formulaire.getByRole("alert")).toHaveText(CONNEXION_REFUSEE);
  await attendreVisiteur(page);

  // Formulaire rouvert à vide : le second message est bien celui de la seconde tentative.
  await page.goto("/connexion");
  await expect(formulaire.getByRole("alert")).toBeEmpty();
  await remplirConnexion(page, {
    email: nouvellePersonne("Inconnu").email,
    motDePasse: dominique.motDePasse,
  });
  await expect(formulaire.getByRole("alert")).toHaveText(CONNEXION_REFUSEE);
  await attendreVisiteur(page);
});

test("[comptes/se-deconnecter] je me déconnecte : je ne peux plus réserver sans me reconnecter", async ({
  page,
}) => {
  const camille = nouvellePersonne("Camille Martin");
  await creerUnCompte(page, camille);
  await ouvrirAtlas(page);
  await expect(formulaireAtlas(page)).toBeVisible();

  await seDeconnecter(page);

  await expect(formulaireAtlas(page)).toHaveCount(0);
  await expect(sectionReserver(page)).toContainText(
    "Connectez-vous pour réserver Atlas.",
  );
  await page.reload();
  await attendreVisiteur(page);
  await expect(formulaireAtlas(page)).toHaveCount(0);
});
