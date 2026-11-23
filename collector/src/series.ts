/**
 * Relevé des séries de la BCE (portail de données, sans clé). Une requête par série ;
 * une série en échec est sautée, les autres partent quand même.
 */
import { observationsAGarder, SERIES, urlSerie, lireCsvBce, type Observation, type Serie } from '@ecofi/shared';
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
}

/** Pour le taux directeur (série quotidienne) : trois ans suffisent à voir les derniers changements. */
function debutFenetre(maintenant: Date): string {
  return `${maintenant.getUTCFullYear() - 3}-01-01`;
}

async function essai(s: Serie, faireFetch: typeof fetch, maintenant: Date): Promise<ResultatSerie> {
  try {
    const reponse = await faireFetch(urlSerie(s, debutFenetre(maintenant)), {
      headers: { 'user-agent': AGENT_UTILISATEUR, accept: 'text/csv' },
      signal: AbortSignal.timeout(30_000),
    });
    if (!reponse.ok) return { serie: s, observations: [], erreur: `HTTP ${reponse.status}` };
    const observations = observationsAGarder(s, lireCsvBce(await reponse.text()));
    return observations.length ? { serie: s, observations } : { serie: s, observations, erreur: 'aucune observation' };
  } catch (e) {
    return { serie: s, observations: [], erreur: e instanceof Error ? e.message : String(e) };
  }
}

export async function releverSerie(s: Serie, { faireFetch = fetch, maintenant = new Date(), attenteMs = 5_000 }: OptionsReleve = {}): Promise<ResultatSerie> {
  const premier = await essai(s, faireFetch, maintenant);
  if (!premier.erreur || premier.erreur === 'aucune observation') return premier;
  await new Promise((r) => setTimeout(r, attenteMs));
  return essai(s, faireFetch, maintenant);
}

/** Les séries l'une après l'autre : le portail bloque les rafales. */
export async function releverSeries(options: OptionsReleve = {}): Promise<ResultatSerie[]> {
  const sortie: ResultatSerie[] = [];
  for (const s of SERIES) sortie.push(await releverSerie(s, options));
  return sortie;
}
