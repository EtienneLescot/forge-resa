import type { Metadata } from "next";
import { Suspense } from "react";
import { seDeconnecter } from "@/auth/actions";
import { compteConnecte } from "@/auth/session-courante";
import { BandeauDeConnexion } from "./bandeau";
import "./globals.css";

export const metadata: Metadata = {
  title: "forge-resa",
  description: "Réservation de ressources : salles et matériel",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <body>
        <header>
          <Suspense fallback={null}>
            <Bandeau />
          </Suspense>
        </header>
        {children}
      </body>
    </html>
  );
}

async function Bandeau() {
  const compte = await compteConnecte();
  return <BandeauDeConnexion compte={compte} deconnexion={seDeconnecter} />;
}
