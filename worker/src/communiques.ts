/**
 * Communiqués de politique monétaire lus à la demande sur le site de la BCE et de la Fed.
 *
 * Rien n'entre dans D1 : les listes et les paragraphes restent en mémoire dans le Worker (le
 * temps de vie de l'instance) et dans le cache du navigateur (en-têtes Cache-Control posés par la
 * route). Le cache de Cloudflare (`caches.default`) ne marche pas sur une adresse workers.dev.
 *
 * Politesse : la BCE demande 5 s entre deux requêtes (`Crawl-delay` de son robots.txt) ; les
 * appels vers un même site passent l'un après l'autre, espacés d'autant. La Fed n'a pas de
 * robots.txt : 1 s entre deux appels.
 */
import {
  extraireCommunique,
  idCommuniqueValide,
  lireListeBce,
  lireListeFed,
  urlCommunique,
  urlListeCommuniques,
  type BanqueCommunique,
  type Communique,
  type EntreeCommunique,
  type LangueCommunique,
} from '@ecofi/shared';

const AGENT = 'Mozilla/5.0 (compatible; VeilleEcoFi/1.0; lecture ponctuelle de communiqués; +https://github.com/)';
const HEURE_MS = 3_600_000;

/** Délai entre deux appels au même site (modifiable pour les tests). */
export const ESPACEMENT_MS: Record<BanqueCommunique, number> = { bce: 5_000, fed: 1_000 };

export class ErreurCommunique extends Error {}

interface Entree<T> {
  valeur: T;
  expire: number;
}
const memoire = new Map<string, Entree<unknown>>();

/** Vide la mémoire (tests). */
export const viderMemoireCommuniques = () => {
  memoire.clear();
  for (const b of Object.keys(files) as BanqueCommunique[]) {
    files[b] = Promise.resolve();
    dernierAppel[b] = 0;
  }
};

async function memoise<T>(cle: string, dureeMs: number, calcul: () => Promise<T>): Promise<T> {
  const deja = memoire.get(cle);
  if (deja && deja.expire > Date.now()) return deja.valeur as T;
  const valeur = await calcul();
  memoire.set(cle, { valeur, expire: Date.now() + dureeMs });
  return valeur;
}

const files: Record<BanqueCommunique, Promise<unknown>> = { bce: Promise.resolve(), fed: Promise.resolve() };
const dernierAppel: Record<BanqueCommunique, number> = { bce: 0, fed: 0 };

/** Un appel à la fois par site, espacé du précédent. */
function lirePage(banque: BanqueCommunique, url: string): Promise<string> {
  const tour = files[banque].then(async () => {
    const attente = dernierAppel[banque] + ESPACEMENT_MS[banque] - Date.now();
    if (attente > 0) await new Promise((r) => setTimeout(r, attente));
    try {
      const reponse = await fetch(url, {
        headers: { 'user-agent': AGENT, accept: 'text/html', 'accept-language': 'en' },
        signal: AbortSignal.timeout(20_000),
      });
      if (!reponse.ok) throw new ErreurCommunique(`${new URL(url).host} a répondu ${reponse.status}`);
      return await reponse.text();
    } finally {
      dernierAppel[banque] = Date.now();
    }
  });
  files[banque] = tour.catch(() => undefined);
  return tour;
}

/** Communiqués d'une banque, du plus récent au plus ancien (BCE : l'année en cours et la précédente). */
export async function listerCommuniques(banque: BanqueCommunique, maintenant = new Date()): Promise<EntreeCommunique[]> {
  if (banque === 'fed') {
    const liste = await memoise('liste:fed', 6 * HEURE_MS, async () => lireListeFed(await lirePage('fed', urlListeCommuniques('fed', 0))));
    if (liste.length === 0) throw new ErreurCommunique('liste des communiqués de la Fed illisible');
    return liste;
  }
  const annee = maintenant.getUTCFullYear();
  // L'année passée ne change plus : gardée un mois.
  const courante = await memoise(`liste:bce:${annee}`, 6 * HEURE_MS, async () => lireListeBce(await lirePage('bce', urlListeCommuniques('bce', annee))));
  const passee = await memoise(`liste:bce:${annee - 1}`, 720 * HEURE_MS, async () => lireListeBce(await lirePage('bce', urlListeCommuniques('bce', annee - 1))));
  const liste = [...courante, ...passee];
  if (liste.length === 0) throw new ErreurCommunique('liste des communiqués de la BCE illisible');
  return liste;
}

/** Date d'un communiqué, tirée de son identifiant. */
const dateDe = (banque: BanqueCommunique, id: string) =>
  banque === 'fed' ? `${id.slice(0, 4)}-${id.slice(4, 6)}-${id.slice(6, 8)}` : `20${id.slice(0, 2)}-${id.slice(2, 4)}-${id.slice(4, 6)}`;

/** Un communiqué, découpé en paragraphes. Un texte publié ne change plus : gardé une semaine en mémoire. */
export async function lireCommunique(banque: BanqueCommunique, id: string, langue: LangueCommunique): Promise<Communique> {
  if (!idCommuniqueValide(banque, id)) throw new ErreurCommunique('identifiant de communiqué invalide');
  const url = urlCommunique(banque, id, langue);
  return memoise(`texte:${url}`, 168 * HEURE_MS, async () => {
    const paragraphes = extraireCommunique(banque, await lirePage(banque, url));
    if (paragraphes.length === 0) throw new ErreurCommunique('texte du communiqué introuvable sur la page');
    return { banque, id, date: dateDe(banque, id), langue, url, paragraphes };
  });
}
