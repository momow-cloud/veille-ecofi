/**
 * Relevé des séries (portail de données de la BCE, FRED, OFR, BRI, CFTC ; sans clé). Une requête par
 * série, sauf la BRI et la CFTC (tous les marchés d’un coup) ; une série en échec est sautée, les
 * autres partent quand même.
 */
import {
  ANNEES_HISTORIQUE_CFTC,
  DEBUT_HISTORIQUE_BRI,
  lireCsvBri,
  lireJsonCftc,
  lireCsvSerie,
  OBSERVATIONS_RECENTES,
  observationsAGarder,
  observationsMax,
  reduireAuxChangements,
  TOUTES_LES_SERIES,
  urlBri,
  urlCftc,
  urlSerie,
  type Observation,
  type Serie,
} from '@ecofi/shared';
import { AGENT_UTILISATEUR } from './collecte.ts';

export interface ResultatSerie {
  serie: Serie;
  observations: Observation[];
  erreur?: string;
}

export interface OptionsReleve {
  faireFetch?: typeof fetch;
  maintenant?: Date;
  /**
   * Attente avant le second essai. Le portail a des pannes passagères (503, ou page d'erreur
   * HTML servie en 200, constaté le 23/11/2026) : un second essai suffit le plus souvent.
   */
  attenteMs?: number;
  /**
   * Temps total accordé au relevé : passé ce délai, les séries restantes sont sautées (le job
   * de collecte a 10 minutes en tout ; un relevé complet prend environ 80 s, le 23/11/2026).
   */
  budgetMs?: number;
  /** Toute la série (une fois par jour) au lieu des observations récentes. */
  historique?: boolean;
}

/** Pour le taux directeur (série quotidienne) : trois ans suffisent à voir les derniers changements. */
function debutFenetre(maintenant: Date): string {
  return `${maintenant.getUTCFullYear() - 3}-01-01`;
}

async function essai(s: Serie, faireFetch: typeof fetch, maintenant: Date, historique: boolean): Promise<ResultatSerie> {
  try {
    const reponse = await faireFetch(urlSerie(s, debutFenetre(maintenant), historique, maintenant), {
      // Langue explicite : le `fetch` de Node envoie « Accept-Language: * », que l'API de l'OCDE refuse
      // par une erreur 500 (constaté le 26/11/2026 ; « fr » ou « en » passent).
      headers: { 'user-agent': AGENT_UTILISATEUR, accept: 'text/csv', 'accept-language': 'fr' },
      signal: AbortSignal.timeout(historique ? 60_000 : 30_000),
    });
    if (!reponse.ok) return { serie: s, observations: [], erreur: `HTTP ${reponse.status}` };
    const observations = observationsAGarder(s, lireCsvSerie(s, await reponse.text()), historique);
    return observations.length ? { serie: s, observations } : { serie: s, observations, erreur: 'aucune observation' };
  } catch (e) {
    return { serie: s, observations: [], erreur: e instanceof Error ? e.message : String(e) };
  }
}

export async function releverSerie(s: Serie, { faireFetch = fetch, maintenant = new Date(), attenteMs = 5_000, historique = false }: OptionsReleve = {}): Promise<ResultatSerie> {
  const premier = await essai(s, faireFetch, maintenant, historique);
  if (!premier.erreur || premier.erreur === 'aucune observation') return premier;
  await new Promise((r) => setTimeout(r, attenteMs));
  return essai(s, faireFetch, maintenant, historique);
}

/**
 * Séries d'un passage de collecte. Celles de la BCE et de l'OCDE (mensuelles) : une sur `total`, à tour de rôle (`numero`
 * de 0 à total − 1) ; dix-neuf d'un coup dépasseraient le temps du relevé, et des chiffres mensuels
 * relevés toutes les quatre heures au lieu de deux ne perdent rien. Celles de FRED et de l'OFR, rapides
 * (moins d'une seconde chacune) et quotidiennes : à chaque passage.
 */
export function seriesDuPassage(numero: number, total: number): Serie[] {
  const lentes = TOUTES_LES_SERIES.filter((s) => s.source === 'bce' || s.source === 'ocde');
  const tour = lentes.filter((_, i) => i % total === ((numero % total) + total) % total);
  return TOUTES_LES_SERIES.filter((s) => !lentes.includes(s) || tour.includes(s));
}

/**
 * Changements d'un taux directeur à envoyer. En relevé courant, la première valeur de la fenêtre
 * n'est pas un changement (c'est le bord de la fenêtre) : elle est retirée, et une banque sans
 * mouvement dans la fenêtre n'envoie rien (la base garde l'historique). En relevé historique, la
 * première valeur est le début des données de la BRI.
 */
export function changementsBri(s: Serie, obs: Observation[], historique: boolean): Observation[] {
  const reduits = reduireAuxChangements(obs);
  return (historique ? reduits : reduits.slice(1))
    .slice(-(historique ? observationsMax(s) : OBSERVATIONS_RECENTES))
    .map((o) => ({ periode: o.periode, valeur: Math.round(o.valeur * 10_000) / 10_000 }));
}

/** Les taux directeurs de toutes les banques centrales, d'un seul appel à la BRI. */
export async function releverBri(series: Serie[], { faireFetch = fetch, maintenant = new Date(), attenteMs = 5_000, historique = false }: OptionsReleve = {}): Promise<ResultatSerie[]> {
  // Relevé courant : un peu plus d'un an (268 Ko) ; historique : depuis 1999 (7 Mo, 2 s, le 26/11/2026).
  const depuis = historique ? DEBUT_HISTORIQUE_BRI : new Date(maintenant.getTime() - 400 * 86_400_000).toISOString().slice(0, 10);
  let echec = '';
  for (let essai = 0; essai < 2; essai++) {
    if (essai) await new Promise((r) => setTimeout(r, attenteMs));
    try {
      const reponse = await faireFetch(urlBri(depuis), { headers: { 'user-agent': AGENT_UTILISATEUR, accept: 'text/csv' }, signal: AbortSignal.timeout(90_000) });
      if (!reponse.ok) {
        echec = `HTTP ${reponse.status}`;
        continue;
      }
      const parPays = lireCsvBri(await reponse.text());
      return series.map((s) => ({ serie: s, observations: changementsBri(s, parPays.get(s.cle) ?? [], historique) }));
    } catch (e) {
      echec = e instanceof Error ? e.message : String(e);
    }
  }
  return series.map((s) => ({ serie: s, observations: [], erreur: echec }));
}

/**
 * Les positions de la CFTC sur tous les marchés, d'un seul appel. Relevé courant : huit semaines
 * (une révision tardive se corrige) ; historique : dix ans (1,7 Mo, 1,3 s, mesuré le 26/11/2026).
 */
export async function releverCftc(series: Serie[], { faireFetch = fetch, maintenant = new Date(), attenteMs = 5_000, historique = false }: OptionsReleve = {}): Promise<ResultatSerie[]> {
  const depuis = new Date(maintenant.getTime() - (historique ? ANNEES_HISTORIQUE_CFTC * 366 : 60) * 86_400_000).toISOString().slice(0, 10);
  let echec = '';
  for (let essai = 0; essai < 2; essai++) {
    if (essai) await new Promise((r) => setTimeout(r, attenteMs));
    try {
      const reponse = await faireFetch(urlCftc(depuis), { headers: { 'user-agent': AGENT_UTILISATEUR, accept: 'application/json' }, signal: AbortSignal.timeout(60_000) });
      if (!reponse.ok) {
        echec = `HTTP ${reponse.status}`;
        continue;
      }
      const parCode = lireJsonCftc(await reponse.json());
      return series.map((s) => {
        const observations = (parCode.get(s.cle) ?? []).slice(-observationsMax(s));
        return observations.length ? { serie: s, observations } : { serie: s, observations, erreur: 'aucune observation' };
      });
    } catch (e) {
      echec = e instanceof Error ? e.message : String(e);
    }
  }
  return series.map((s) => ({ serie: s, observations: [], erreur: echec }));
}

/** Les séries l'une après l'autre (le portail de la BCE bloque les rafales), puis la BRI et la CFTC d'un coup. */
export async function releverSeries(options: OptionsReleve & { series?: Serie[] } = {}): Promise<ResultatSerie[]> {
  // Le relevé historique est plus long : il a droit à huit minutes (son job en a douze).
  const fin = Date.now() + (options.budgetMs ?? (options.historique ? 480_000 : 150_000));
  const liste = options.series ?? TOUTES_LES_SERIES;
  const sortie: ResultatSerie[] = [];
  for (const s of liste.filter((x) => x.source !== 'bri' && x.source !== 'cftc')) {
    sortie.push(Date.now() < fin ? await releverSerie(s, options) : { serie: s, observations: [], erreur: 'temps du relevé dépassé' });
  }
  const depasse = (series: Serie[]) => series.map((s) => ({ serie: s, observations: [], erreur: 'temps du relevé dépassé' }));
  const bri = liste.filter((x) => x.source === 'bri');
  if (bri.length) sortie.push(...(Date.now() < fin ? await releverBri(bri, options) : depasse(bri)));
  const cftc = liste.filter((x) => x.source === 'cftc');
  if (cftc.length) sortie.push(...(Date.now() < fin ? await releverCftc(cftc, options) : depasse(cftc)));
  return sortie;
}
