"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { creerCompte, MOTIFS_DE_REFUS, verifierIdentifiants } from "./comptes";
import { adresseDeRetour, type EtatDuCompte } from "./etat-du-compte";
import { connecter, deconnecter } from "./session-courante";

function champ(formData: FormData, nom: string): string {
  const valeur = formData.get(nom);
  return typeof valeur === "string" ? valeur : "";
}

/** Crée le compte, connecte la personne, puis la ramène à la page d'où elle venait. */
export async function creerUnCompte(
  _etatPrecedent: EtatDuCompte,
  formData: FormData,
): Promise<EtatDuCompte> {
  const valeurs = {
    nom: champ(formData, "nom"),
    email: champ(formData, "email"),
  };
  const resultat = await creerCompte(getDb(), {
    ...valeurs,
    motDePasse: champ(formData, "motDePasse"),
  });
  if (!resultat.cree) {
    return { statut: "refusee", message: resultat.motif, valeurs };
  }
  await connecter(resultat.compte);
  redirect(adresseDeRetour(champ(formData, "retour")));
}

/** Connecte la personne, puis la ramène à la page d'où elle venait. Un seul message de refus. */
export async function seConnecter(
  _etatPrecedent: EtatDuCompte,
  formData: FormData,
): Promise<EtatDuCompte> {
  const email = champ(formData, "email");
  const compte = await verifierIdentifiants(getDb(), {
    email,
    motDePasse: champ(formData, "motDePasse"),
  });
  if (!compte) {
    return {
      statut: "refusee",
      message: MOTIFS_DE_REFUS.connexionRefusee,
      valeurs: { nom: "", email },
    };
  }
  await connecter(compte);
  redirect(adresseDeRetour(champ(formData, "retour")));
}

/** Déconnecte la personne et rafraîchit la page où elle se trouve. */
export async function seDeconnecter(): Promise<void> {
  await deconnecter();
  refresh();
}
