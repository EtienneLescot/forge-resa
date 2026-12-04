// Deux preuves permanentes demandées après la séance de questions d'experts.
// Ce fichier est joué avant les autres : les vidéos de démonstration du dossier
// restent celles des scénarios principaux, qui citent les mêmes identifiants.
import { type Browser, expect, type Page, test } from "@playwright/test";
import {
  attendreConnexion,
  attendreVisiteur,
  bandeau,
  creerUnCompte,
  formulaireAtlas,
  jourAParis,
  nouvellePersonne,
  reservationsAVenir,
} from "./aides";

async function navigateur(browser: Browser, baseURL: string | undefined) {
  const contexte = await browser.newContext({
    baseURL,
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
  });
  return contexte.newPage();
}

test("[comptes/se-connecter] trois personnes, deux connectées et un visiteur, ouvrent les mêmes pages en même temps : aucune ne voit la session d'une autre", async ({
  browser,
  baseURL,
}) => {
  const alice = await navigateur(browser, baseURL);
  const bob = await navigateur(browser, baseURL);
  const visiteur = await navigateur(browser, baseURL);
  await creerUnCompte(alice, nouvellePersonne("Alice Durand"));
  await creerUnCompte(bob, nouvellePersonne("Bob Lefort"));

  for (let tour = 0; tour < 3; tour++) {
    for (const chemin of ["/ressources/atlas", "/"]) {
      await Promise.all([
        alice.goto(chemin),
        bob.goto(chemin),
        visiteur.goto(chemin),
      ]);
      await attendreConnexion(alice, "Alice Durand");
      await expect(bandeau(alice)).not.toContainText("Bob");
      await attendreConnexion(bob, "Bob Lefort");
      await expect(bandeau(bob)).not.toContainText("Alice");
      await attendreVisiteur(visiteur);
      if (chemin !== "/") {
        await expect(formulaireAtlas(alice)).toBeVisible();
        await expect(formulaireAtlas(bob)).toBeVisible();
        await expect(formulaireAtlas(visiteur)).toHaveCount(0);
      }
    }
  }
});

/** Appuie sur Tab, puis sur Maj+Tab, jusqu'à ce que le focus soit sur l'élément voulu. */
async function tabulerJusqua(page: Page, idOuTexte: string) {
  const atteint = () =>
    page.evaluate((cible) => {
      const el = document.activeElement as HTMLElement | null;
      return !!el && (el.id === cible || el.textContent?.trim() === cible);
    }, idOuTexte);
  if (await atteint()) return;
  for (const touche of ["Tab", "Shift+Tab"]) {
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press(touche);
      if (await atteint()) return;
    }
  }
  throw new Error(`« ${idOuTexte} » n'est pas atteignable au clavier`);
}

/**
 * Un jour à venir dont le quantième et le mois sont égaux (par exemple le 1er janvier) :
 * il se saisit de la même façon, que le sélecteur de date attende le jour ou le mois en premier.
 * Il est cherché au-delà des jours des autres scénarios qui réservent, avec lesquels il ne doit
 * pas entrer en conflit ; une nouvelle tentative le cherche plus loin encore.
 */
function jourSymetrique() {
  const depart = 60 + 400 * test.info().retry;
  for (let decalage = depart; decalage < depart + 400; decalage++) {
    const jour = jourAParis(decalage);
    const [annee, mois, quantieme] = jour.valeur.split("-");
    if (mois === quantieme)
      return { ...jour, frappe: `${quantieme}${mois}${annee}` };
  }
  throw new Error("Aucun jour symétrique dans l'année");
}

test("[comptes/creer-un-compte] [reservation/reserver-sous-son-compte] [comptes/se-deconnecter] tout le parcours se fait au clavier seul : créer son compte, réserver, se déconnecter", async ({
  page,
}) => {
  const personne = nouvellePersonne("Dominique Clavier");
  await page.goto("/");
  await attendreVisiteur(page);

  // Créer son compte, en passant par un refus.
  await tabulerJusqua(page, "Créer un compte");
  await page.keyboard.press("Enter");
  const creation = page.getByRole("form", { name: "Créer un compte" });
  await expect(creation.getByLabel("Votre nom")).toBeVisible();
  await tabulerJusqua(page, "nom");
  await page.keyboard.type(personne.nom);
  await page.keyboard.press("Tab");
  await page.keyboard.type(personne.email);
  await page.keyboard.press("Tab");
  await page.keyboard.type("trop court");
  await page.keyboard.press("Enter");
  await expect(creation.getByRole("alert")).toHaveText(
    "Le mot de passe doit faire au moins 12 caractères.",
  );
  await expect(creation.getByLabel("Mot de passe")).toBeFocused();
  await page.keyboard.type(personne.motDePasse);
  await page.keyboard.press("Enter");
  await attendreConnexion(page, personne.nom);

  // Réserver Atlas.
  await tabulerJusqua(page, "Atlas");
  await page.keyboard.press("Enter");
  const formulaire = formulaireAtlas(page);
  await expect(formulaire).toBeVisible();
  const jour = jourSymetrique();
  await tabulerJusqua(page, "jour");
  await page.keyboard.type(jour.frappe);
  await tabulerJusqua(page, "debut");
  await page.keyboard.type("1000AM");
  await tabulerJusqua(page, "fin");
  await page.keyboard.type("1100AM");
  await expect(formulaire.getByLabel("Jour")).toHaveValue(jour.valeur);
  await expect(formulaire.getByLabel("Heure de début")).toHaveValue("10:00");
  await expect(formulaire.getByLabel("Heure de fin")).toHaveValue("11:00");
  const aMonNom = reservationsAVenir(page).filter({
    hasText: `${jour.libelle}, de 10:00 à 11:00, au nom de ${personne.nom}`,
  });
  const avant = await aMonNom.count();
  await page.keyboard.press("Enter");
  await expect(formulaire.getByRole("status")).toHaveText(
    `Réservation enregistrée : Atlas, ${jour.libelle}, de 10:00 à 11:00, au nom de ${personne.nom}.`,
  );
  await expect(aMonNom).toHaveCount(avant + 1);

  // Se déconnecter.
  await tabulerJusqua(page, "Se déconnecter");
  await page.keyboard.press("Enter");
  await attendreVisiteur(page);
  await expect(formulaire).toHaveCount(0);
});
