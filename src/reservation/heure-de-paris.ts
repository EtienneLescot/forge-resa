// Les jours et les heures de l'application sont ceux de Paris,
// quel que soit le fuseau du serveur ou du navigateur.
const FUSEAU = "Europe/Paris";

const JOUR = /^(\d{4})-(\d{2})-(\d{2})$/;
const HEURE = /^(\d{2}):(\d{2})$/;

const partiesDeParis = new Intl.DateTimeFormat("en-US", {
  timeZone: FUSEAU,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const formatJour = new Intl.DateTimeFormat("fr-FR", {
  timeZone: FUSEAU,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const formatHeure = new Intl.DateTimeFormat("fr-FR", {
  timeZone: FUSEAU,
  hour: "2-digit",
  minute: "2-digit",
});

/** L'écart, en millisecondes, entre l'heure de Paris et l'heure UTC à un instant donné. */
function ecartAvecUtc(instant: number): number {
  const parties = Object.fromEntries(
    partiesDeParis
      .formatToParts(new Date(instant))
      .map(({ type, value }) => [type, Number(value)]),
  );
  const murale = Date.UTC(
    parties.year,
    parties.month - 1,
    parties.day,
    parties.hour,
    parties.minute,
  );
  return murale - instant;
}

/**
 * L'instant qui correspond à un jour (AAAA-MM-JJ) et une heure (HH:MM) à Paris,
 * ou null si le jour ou l'heure est illisible.
 */
export function instantDeParis(jour: string, heure: string): Date | null {
  const j = JOUR.exec(jour);
  const h = HEURE.exec(heure);
  if (!j || !h) return null;
  const [annee, mois, quantieme] = [Number(j[1]), Number(j[2]), Number(j[3])];
  const [heures, minutes] = [Number(h[1]), Number(h[2])];
  if (heures > 23 || minutes > 59) return null;
  const murale = Date.UTC(annee, mois - 1, quantieme, heures, minutes);
  const date = new Date(murale);
  if (date.getUTCMonth() !== mois - 1 || date.getUTCDate() !== quantieme) {
    return null;
  }
  const approche = murale - ecartAvecUtc(murale);
  return new Date(murale - ecartAvecUtc(approche));
}

/** Le jour à Paris, par exemple « mercredi 2 décembre 2026 ». */
export function formaterJour(instant: Date): string {
  return formatJour.format(instant);
}

/** L'heure à Paris, par exemple « 10:00 ». */
export function formaterHeure(instant: Date): string {
  return formatHeure.format(instant);
}

/** Le créneau en clair, par exemple « mercredi 2 décembre 2026, de 10:00 à 11:00 ». */
export function decrireCreneau(creneau: { debut: Date; fin: Date }): string {
  return `${formaterJour(creneau.debut)}, de ${formaterHeure(creneau.debut)} à ${formaterHeure(creneau.fin)}`;
}
