/**
 * Rattrapage des chronologies : la mémoire de Gemini s'arrête vers fin 2024 et la veille commence
 * en novembre 2026. Pour la période entre les deux, on relève mois par mois les titres de presse
 * d'une recherche RSS Google News datée (`after:` / `before:`), en français et en anglais, et
 * Gemini en tire les jalons (`promptRattrapage`). Titres et liens seulement, jamais d'article.
 */
import { parseFeed } from '@rowanmanning/feed-parser';
import type { TitreRattrapage } from '@ecofi/shared';
import { enParallele, telecharger } from './collecte.ts';

/** Premier et dernier mois du trou (inclus). */
export const DEBUT_TROU = '2024-11';
export const FIN_TROU = '2026-10';
const TITRES_PAR_MOIS_ET_LANGUE = 20;

/** Requêtes Google News par grand dossier (opérateurs OR et guillemets acceptés). */
export const REQUETES: Record<string, { fr: string; en: string }> = {
  'f-taux': { fr: 'BCE OR Fed taux directeurs', en: 'Fed OR ECB interest rate decision' },
  'f-dette-france': { fr: 'dette France OR "déficit public" OR budget OAT', en: 'France debt OR deficit OR budget OAT' },
  'f-tarifs': { fr: 'Trump droits de douane', en: 'Trump tariffs' },
  'f-chine': { fr: 'Chine économie déflation OR immobilier', en: 'China economy deflation OR property' },
  'f-credit-prive': { fr: '"crédit privé" OR "dette privée"', en: '"private credit"' },
  'f-ia': { fr: 'intelligence artificielle investissements OR "data centers" OR Nvidia', en: 'AI capex OR "data centers" OR Nvidia valuation' },
  'f-japon': { fr: '"Banque du Japon" OR yen taux', en: '"Bank of Japan" OR yen rates' },
  'f-energie': { fr: 'pétrole OPEP OR Brent OR "prix du gaz"', en: 'oil OPEC OR Brent OR "gas prices"' },
  'f-fed': { fr: 'Fed Powell Trump indépendance', en: 'Fed independence Powell Trump' },
};

/** Mois AAAA-MM de `debut` à `fin` inclus. */
export function moisEntre(debut = DEBUT_TROU, fin = FIN_TROU): string[] {
  const sortie: string[] = [];
  let [a, m] = debut.split('-').map(Number) as [number, number];
  const [af, mf] = fin.split('-').map(Number) as [number, number];
  while (a < af || (a === af && m <= mf)) {
    sortie.push(`${a}-${String(m).padStart(2, '0')}`);
    m++;
    if (m > 12) {
      m = 1;
      a++;
    }
  }
  return sortie;
}

function moisSuivant(mois: string): string {
  const [a, m] = mois.split('-').map(Number) as [number, number];
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`;
}

export function urlRecherche(requete: string, mois: string, langue: 'fr' | 'en'): string {
  const q = `${requete} after:${mois}-01 before:${moisSuivant(mois)}-01`;
  const region = langue === 'fr' ? 'hl=fr&gl=FR&ceid=FR:fr' : 'hl=en-US&gl=US&ceid=US:en';
  return `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&${region}`;
}

/** Titres d'un flux de recherche, rangés dans le mois demandé (Google déborde parfois de quelques jours). */
export function lireTitres(xml: string, mois: string, max = TITRES_PAR_MOIS_ET_LANGUE): TitreRattrapage[] {
  const sortie: TitreRattrapage[] = [];
  const vus = new Set<string>();
  for (const item of parseFeed(xml).items) {
    const brut = (item.title ?? '').replace(/\s+/g, ' ').trim();
    const date = (item.published ?? item.updated)?.toISOString().slice(0, 10);
    if (!brut || !item.url || !date || !date.startsWith(mois)) continue;
    // « Titre - Éditeur » : on coupe au dernier tiret entouré d'espaces (l'éditeur peut en contenir un : Ouest-France).
    const coupe = brut.match(/^(.+)\s[-–—]\s([^]{2,80})$/);
    const titre = (coupe?.[1] ?? brut).trim().slice(0, 300);
    const source = coupe?.[2]?.trim() ?? 'presse';
    const cle = titre.toLowerCase();
    if (vus.has(cle)) continue;
    vus.add(cle);
    sortie.push({ date, source, titre, lien: item.url });
    if (sortie.length >= max) break;
  }
  return sortie.sort((a, b) => a.date.localeCompare(b.date));
}

/** Titres de tout le trou pour un grand dossier ; un mois en échec reste vide. */
export async function releverTitres(front: string, faireFetch: typeof fetch = fetch): Promise<{ mois: string; titres: TitreRattrapage[] }[]> {
  const requete = REQUETES[front];
  if (!requete) return [];
  const taches = moisEntre().flatMap((mois) => (['fr', 'en'] as const).map((langue) => ({ mois, langue })));
  const resultats = await enParallele(taches, 4, async ({ mois, langue }) => {
    try {
      return { mois, titres: lireTitres(await telecharger(urlRecherche(requete[langue], mois, langue), faireFetch), mois) };
    } catch {
      return { mois, titres: [] };
    }
  });
  return moisEntre().map((mois) => ({ mois, titres: resultats.filter((r) => r.mois === mois).flatMap((r) => r.titres) }));
}
