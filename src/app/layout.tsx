import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "forge-resa",
  description: "Réservation de ressources : salles et matériel",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
