// Le hachage des mots de passe : scrypt, fourni par Node.js, avec un sel aléatoire par mot de passe.
// L'empreinte porte l'algorithme et ses paramètres : « scrypt$N$r$p$sel$clé », en base64.
import {
  randomBytes,
  scrypt,
  type ScryptOptions,
  timingSafeEqual,
} from "node:crypto";

/** Réglages recommandés par l'OWASP pour scrypt (32 Mio de mémoire). */
const N = 2 ** 15;
const R = 8;
const P = 3;
const LONGUEUR_SEL = 16;
const LONGUEUR_CLE = 64;

function deriver(
  motDePasse: string,
  sel: Buffer,
  options: { N: number; r: number; p: number },
): Promise<Buffer> {
  const reglages: ScryptOptions = {
    ...options,
    maxmem: 128 * options.N * options.r * 2,
  };
  return new Promise((resoudre, rejeter) => {
    scrypt(motDePasse, sel, LONGUEUR_CLE, reglages, (erreur, cle) =>
      erreur ? rejeter(erreur) : resoudre(cle),
    );
  });
}

/** L'empreinte d'un mot de passe, à conserver à sa place. */
export async function hacherMotDePasse(motDePasse: string): Promise<string> {
  const sel = randomBytes(LONGUEUR_SEL);
  const cle = await deriver(motDePasse, sel, { N, r: R, p: P });
  return [
    "scrypt",
    N,
    R,
    P,
    sel.toString("base64"),
    cle.toString("base64"),
  ].join("$");
}

/** Vrai si le mot de passe correspond à l'empreinte. La comparaison se fait en temps constant. */
export async function verifierMotDePasse(
  motDePasse: string,
  empreinte: string,
): Promise<boolean> {
  const [algorithme, n, r, p, sel, cle] = empreinte.split("$");
  const options = { N: Number(n), r: Number(r), p: Number(p) };
  if (
    algorithme !== "scrypt" ||
    !Object.values(options).every(Number.isSafeInteger) ||
    !sel ||
    !cle
  ) {
    return false;
  }
  const attendue = Buffer.from(cle, "base64");
  if (attendue.length !== LONGUEUR_CLE) return false;
  try {
    const obtenue = await deriver(
      motDePasse,
      Buffer.from(sel, "base64"),
      options,
    );
    return timingSafeEqual(obtenue, attendue);
  } catch {
    // Des paramètres que scrypt refuse : l'empreinte n'est pas valable.
    return false;
  }
}
