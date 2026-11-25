/**
 * Relevé des séries (portail de données de la BCE, FRED ; sans clé). Une requête par série ;
 * une série en échec est sautée, les autres partent quand même.
 */
import { lireCsvSerie, observationsAGarder, TOUTES_LES_SERIES, urlSerie, type Observation, type Serie } from '@ecofi/shared';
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
      headers: { 'user-agent': AGENT_UTILISATEUR, accept: 'text/csv' },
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
 * Séries d'un passage de collecte. Celles de la BCE : une sur `total`, à tour de rôle (`numero`
 * de 0 à total − 1) ; dix-neuf d'un coup dépasseraient le temps du relevé, et des chiffres mensuels
 * relevés toutes les quatre heures au lieu de deux ne perdent rien. Celles de FRED et de l'OFR, rapides
 * (moins d'une seconde chacune) et quotidiennes : à chaque passage.
 */
export function seriesDuPassage(numero: number, total: number): Serie[] {
  const bce = TOUTES_LES_SERIES.filter((s) => s.source === 'bce');
  const tour = bce.filter((_, i) => i % total === ((numero % total) + total) % total);
  return TOUTES_LES_SERIES.filter((s) => s.source !== 'bce' || tour.includes(s));
}

/** Les séries l'une après l'autre : le portail bloque les rafales. */
export async function releverSeries(options: OptionsReleve & { series?: Serie[] } = {}): Promise<ResultatSerie[]> {
  // Le relevé historique est plus long : il a droit à huit minutes (son job en a douze).
  const fin = Date.now() + (options.budgetMs ?? (options.historique ? 480_000 : 150_000));
  const sortie: ResultatSerie[] = [];
  for (const s of options.series ?? TOUTES_LES_SERIES) {
    sortie.push(Date.now() < fin ? await releverSerie(s, options) : { serie: s, observations: [], erreur: 'temps du relevé dépassé' });
  }
  return sortie;
}
