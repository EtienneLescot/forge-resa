import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { comptes } from "@/db/schema";
import { hacherMotDePasse, verifierMotDePasse } from "./mots-de-passe";

/** Ce qu'on sait d'une personne connectée : rien de plus que son identifiant et son nom. */
export interface CompteConnecte {
  id: number;
  nom: string;
}

export interface DemandeDeCompte {
  nom: string;
  email: string;
  motDePasse: string;
}

export interface Identifiants {
  email: string;
  motDePasse: string;
}

export type ResultatDeCreation =
  { cree: true; compte: CompteConnecte } | { cree: false; motif: string };

export const NOM_MAX = 100;
export const EMAIL_MAX = 254;
export const MOT_DE_PASSE_MIN = 12;
export const MOT_DE_PASSE_MAX = 256;

export const MOTIFS_DE_REFUS = {
  nomManquant: "Indiquez votre nom.",
  nomTropLong: `Le nom ne doit pas dépasser ${NOM_MAX} caractères.`,
  nomTrompeur: "Le nom ne doit contenir que des caractères visibles.",
  emailInvalide: "Indiquez une adresse e-mail valide.",
  motDePasseTropCourt: `Le mot de passe doit faire au moins ${MOT_DE_PASSE_MIN} caractères.`,
  motDePasseTropLong: `Le mot de passe ne doit pas dépasser ${MOT_DE_PASSE_MAX} caractères.`,
  emailDejaPris:
    "Un compte existe déjà avec cette adresse e-mail. Connectez-vous.",
  connexionRefusee: "Adresse e-mail ou mot de passe incorrect.",
} as const;

/**
 * Les caractères qui permettraient à un nom affiché d'en imiter un autre : caractères de contrôle,
 * caractères de mise en forme invisibles (espace sans largeur, marques et contrôles de direction
 * d'écriture), séparateurs de ligne et de paragraphe.
 */
const CARACTERES_TROMPEURS = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;

/** L'adresse telle qu'elle est enregistrée et comparée : sans espaces autour, en minuscules. */
export function normaliserEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Une adresse plausible : une partie locale, une arobase, un domaine avec un point, sans espace. */
export function emailPlausible(email: string): boolean {
  if (email.length > EMAIL_MAX || /\s/.test(email)) return false;
  const parties = email.split("@");
  if (parties.length !== 2) return false;
  const [locale, domaine] = parties;
  const points = domaine.split(".");
  return locale.length > 0 && points.length > 1 && points.every(Boolean);
}

function motifSurLeMotDePasse(motDePasse: string): string | null {
  const longueur = [...motDePasse].length;
  if (longueur < MOT_DE_PASSE_MIN) return MOTIFS_DE_REFUS.motDePasseTropCourt;
  if (longueur > MOT_DE_PASSE_MAX) return MOTIFS_DE_REFUS.motDePasseTropLong;
  return null;
}

function motifSurLaDemande(nom: string, email: string, motDePasse: string) {
  if (!nom) return MOTIFS_DE_REFUS.nomManquant;
  if (nom.length > NOM_MAX) return MOTIFS_DE_REFUS.nomTropLong;
  if (CARACTERES_TROMPEURS.test(nom)) return MOTIFS_DE_REFUS.nomTrompeur;
  if (!emailPlausible(email)) return MOTIFS_DE_REFUS.emailInvalide;
  return motifSurLeMotDePasse(motDePasse);
}

/**
 * Crée un compte. Refuse, avec un motif lisible, un nom manquant, une adresse invalide ou déjà prise,
 * un mot de passe trop court ou trop long. Le mot de passe n'est conservé que sous forme d'empreinte.
 */
export async function creerCompte(
  db: Db,
  demande: DemandeDeCompte,
): Promise<ResultatDeCreation> {
  const nom = demande.nom.trim();
  const email = normaliserEmail(demande.email);
  const motif = motifSurLaDemande(nom, email, demande.motDePasse);
  if (motif) return { cree: false, motif };
  const empreinteMotDePasse = await hacherMotDePasse(demande.motDePasse);
  const [compte] = await db
    .insert(comptes)
    .values({ nom, email, empreinteMotDePasse })
    .onConflictDoNothing({ target: comptes.email })
    .returning({ id: comptes.id, nom: comptes.nom });
  if (!compte) return { cree: false, motif: MOTIFS_DE_REFUS.emailDejaPris };
  return { cree: true, compte };
}

let empreinteFactice: Promise<string> | undefined;

/** Une empreinte qui ne correspond à aucun mot de passe connu, pour vérifier quand même une adresse inconnue. */
function uneEmpreinteFactice(): Promise<string> {
  empreinteFactice ??= hacherMotDePasse(randomBytes(32).toString("base64"));
  return empreinteFactice;
}

/**
 * Le compte qui correspond à ces identifiants, ou rien. Une adresse inconnue coûte le même calcul
 * qu'un mauvais mot de passe, pour que le temps de réponse ne révèle pas si l'adresse a un compte.
 */
export async function verifierIdentifiants(
  db: Db,
  identifiants: Identifiants,
): Promise<CompteConnecte | null> {
  const [compte] = await db
    .select()
    .from(comptes)
    .where(eq(comptes.email, normaliserEmail(identifiants.email)));
  const empreinte =
    compte?.empreinteMotDePasse ?? (await uneEmpreinteFactice());
  const valide = await verifierMotDePasse(identifiants.motDePasse, empreinte);
  if (!compte || !valide) return null;
  return { id: compte.id, nom: compte.nom };
}
