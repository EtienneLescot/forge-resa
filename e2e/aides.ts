// Les gestes communs aux scénarios E2E. La base de preview peut servir plusieurs fois :
// chaque compte créé ici a donc une adresse unique.
import { expect, type Locator, type Page, test } from "@playwright/test";

export const MOT_DE_PASSE = "correct cheval pile agrafe";

export interface Personne {
  nom: string;
  email: string;
  motDePasse: string;
}

/** Une personne qui n'a pas encore de compte, avec une adresse jamais utilisée. */
export function nouvellePersonne(nom: string): Personne {
  const prefixe = nom.toLowerCase().replaceAll(/[^a-z]+/g, ".");
  const unique = `${Date.now()}.${Math.random().toString(36).slice(2, 8)}`;
  return {
    nom,
    email: `${prefixe}.${unique}@exemple.fr`,
    motDePasse: MOT_DE_PASSE,
  };
}

/** Un jour relatif à aujourd'hui, à Paris : sa valeur de saisie et son libellé affiché. */
export function jourAParis(decalage: number) {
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

/**
 * Les scénarios qui réservent. Ils partagent la base de la preview pendant un passage, et une
 * ressource ne peut pas être réservée deux fois sur le même créneau : chacun a donc son propre jour.
 */
const SCENARIOS_QUI_RESERVENT = [
  "reservation/reserver-un-creneau",
  "reservation/reserver-sous-son-compte",
  "reservation/voir-les-reservations-a-venir-d-une-ressource",
  "reservation/refuser-un-creneau-qui-chevauche",
  "reservation/accepter-un-creneau-qui-suit-immediatement",
  "reservation/accepter-le-meme-creneau-sur-une-autre-ressource",
  "reservation/departager-deux-reservations-simultanees",
] as const;

/**
 * Le jour à venir propre à un scénario qui réserve : demain pour le premier de la liste, puis un
 * jour de plus par scénario. Une nouvelle tentative du même scénario passe à d'autres jours.
 */
export function jourDuScenario(
  scenario: (typeof SCENARIOS_QUI_RESERVENT)[number],
) {
  const rang = SCENARIOS_QUI_RESERVENT.indexOf(scenario);
  const tentative = test.info().retry;
  return jourAParis(1 + rang + SCENARIOS_QUI_RESERVENT.length * tentative);
}

/** Le bandeau du haut de page : nom de la personne connectée, ou liens de connexion. */
export function bandeau(page: Page): Locator {
  return page.getByRole("navigation", { name: "Compte" });
}

/** Vérifie que la personne est connectée : son nom s'affiche et elle peut se déconnecter. */
export async function attendreConnexion(page: Page, nom: string) {
  await expect(bandeau(page)).toContainText(`Bonjour, ${nom}`);
  await expect(
    bandeau(page).getByRole("button", { name: "Se déconnecter" }),
  ).toBeVisible();
}

/** Vérifie que personne n'est connecté : le bandeau propose de se connecter. */
export async function attendreVisiteur(page: Page) {
  await expect(
    bandeau(page).getByRole("link", { name: "Se connecter" }),
  ).toBeVisible();
  await expect(
    bandeau(page).getByRole("button", { name: "Se déconnecter" }),
  ).toHaveCount(0);
}

/** Remplit et envoie le formulaire de création de compte, déjà ouvert. */
export async function remplirCreation(page: Page, personne: Personne) {
  const formulaire = page.getByRole("form", { name: "Créer un compte" });
  await formulaire.getByLabel("Votre nom").fill(personne.nom);
  await formulaire.getByLabel("Adresse e-mail").fill(personne.email);
  await formulaire.getByLabel("Mot de passe").fill(personne.motDePasse);
  await formulaire.getByRole("button", { name: "Créer mon compte" }).click();
  return formulaire;
}

/** Remplit et envoie le formulaire de connexion, déjà ouvert. */
export async function remplirConnexion(
  page: Page,
  identifiants: { email: string; motDePasse: string },
) {
  const formulaire = page.getByRole("form", { name: "Se connecter" });
  await formulaire.getByLabel("Adresse e-mail").fill(identifiants.email);
  await formulaire.getByLabel("Mot de passe").fill(identifiants.motDePasse);
  await formulaire.getByRole("button", { name: "Se connecter" }).click();
  return formulaire;
}

/** Crée un compte depuis la page dédiée : la personne en ressort connectée. */
export async function creerUnCompte(page: Page, personne: Personne) {
  await page.goto("/creer-un-compte");
  await remplirCreation(page, personne);
  await attendreConnexion(page, personne.nom);
}

export async function seDeconnecter(page: Page) {
  await bandeau(page).getByRole("button", { name: "Se déconnecter" }).click();
  await attendreVisiteur(page);
}

/** Ouvre la page d'une ressource depuis l'accueil. */
export async function ouvrirRessource(page: Page, nom: string) {
  await page.goto("/");
  await page.getByRole("link", { name: nom, exact: true }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: nom }),
  ).toBeVisible();
}

/** Ouvre la page de la salle Atlas depuis l'accueil. */
export async function ouvrirAtlas(page: Page) {
  await ouvrirRessource(page, "Atlas");
}

/** La section « Réserver Atlas » : le formulaire pour une personne connectée, une proposition sinon. */
export function sectionReserver(page: Page): Locator {
  return page.getByRole("region", { name: "Réserver Atlas" });
}

/** Le formulaire de réservation d'une ressource, sur sa page. */
export function formulaireDe(page: Page, nom: string): Locator {
  return page.getByRole("form", { name: `Réserver ${nom}` });
}

export function formulaireAtlas(page: Page): Locator {
  return formulaireDe(page, "Atlas");
}

export function reservationsAVenir(page: Page): Locator {
  return page
    .getByRole("list", { name: "Réservations à venir" })
    .getByRole("listitem");
}

/** Remplit le créneau du formulaire de réservation, sans l'envoyer. */
export async function remplirCreneau(
  formulaire: Locator,
  creneau: { jour: string; debut: string; fin: string },
) {
  await formulaire.getByLabel("Jour").fill(creneau.jour);
  await formulaire.getByLabel("Heure de début").fill(creneau.debut);
  await formulaire.getByLabel("Heure de fin").fill(creneau.fin);
}

/** Remplit et envoie le formulaire de réservation, puis attend la confirmation. */
export async function reserverEtConfirmer(
  formulaire: Locator,
  creneau: { jour: string; debut: string; fin: string },
) {
  await remplirCreneau(formulaire, creneau);
  await formulaire.getByRole("button", { name: "Réserver" }).click();
  await expect(formulaire.getByRole("status")).toContainText(
    `de ${creneau.debut} à ${creneau.fin}`,
  );
}

/** Le message de refus d'un créneau déjà occupé, pour le créneau occupé donné. */
export function messageCreneauOccupe(
  jour: { libelle: string },
  debut: string,
  fin: string,
): string {
  return `Ce créneau est déjà occupé : ${jour.libelle}, de ${debut} à ${fin}. Choisissez un autre créneau.`;
}
