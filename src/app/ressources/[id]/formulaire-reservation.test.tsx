import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ETAT_VIERGE } from "@/reservation/etat-du-formulaire";
import {
  ChampsDeReservation,
  FormulaireReservation,
} from "./formulaire-reservation";

describe("formulaire de réservation", () => {
  it("[reservation/reserver-sous-son-compte] présente un champ libellé pour le jour et les heures, sans champ pour le nom", () => {
    const html = renderToStaticMarkup(
      <FormulaireReservation
        action={() => Promise.resolve(ETAT_VIERGE)}
        titre="titre-reserver"
      />,
    );
    expect(html).toContain('aria-labelledby="titre-reserver"');
    for (const [id, libelle] of [
      ["jour", "Jour"],
      ["debut", "Heure de début"],
      ["fin", "Heure de fin"],
    ]) {
      expect(html).toContain(`<label for="${id}">${libelle}</label>`);
      expect(html).toContain(`id="${id}"`);
    }
    expect(html).not.toContain('name="nom"');
    expect(html).toContain(">Réserver</button>");
  });

  it("affiche le motif d'un refus et garde les valeurs saisies", () => {
    const html = renderToStaticMarkup(
      <ChampsDeReservation
        enCours={false}
        etat={{
          statut: "refusee",
          message: "L'heure de fin doit être après l'heure de début.",
          valeurs: {
            jour: "2026-12-02",
            debut: "11:00",
            fin: "10:00",
          },
        }}
      />,
    );
    expect(html).toContain(
      '<p role="alert" class="refus">L&#x27;heure de fin doit être après l&#x27;heure de début.</p>',
    );
    expect(html).toContain('value="11:00"');
    expect(html).toContain('value="2026-12-02"');
  });

  it("affiche la confirmation d'une réservation et désactive le bouton pendant l'envoi", () => {
    const html = renderToStaticMarkup(
      <ChampsDeReservation
        enCours
        etat={{ statut: "enregistree", message: "Réservation enregistrée." }}
      />,
    );
    expect(html).toContain(
      '<p role="status" class="confirmation">Réservation enregistrée.</p>',
    );
    expect(html).toContain("disabled");
    expect(html).toContain("Réservation en cours…");
  });
});
