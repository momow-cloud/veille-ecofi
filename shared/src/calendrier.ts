/**
 * Calendrier des échéances : réunions de banques centrales, publications statistiques,
 * saisons de résultats, étapes budgétaires.
 *
 * Aucune source ne le publie en RSS (vérifié le 22/11/2026 : INSEE flux 5 figé, BLS bloqué),
 * et on ne scrape pas. Il est donc tenu à la main, une fois par an pour les banques centrales,
 * à partir des calendriers officiels (liens dans CALENDRIERS_OFFICIELS).
 *
 * Sans dépendance : le front l'importe via « @ecofi/shared/calendrier ».
 */
import type { Region } from './constantes.ts';

export const TYPES_ECHEANCE = ['banque-centrale', 'statistique', 'resultats', 'budget'] as const;
export type TypeEcheance = (typeof TYPES_ECHEANCE)[number];

export const LIBELLES_TYPES_ECHEANCE: Record<TypeEcheance, string> = {
  'banque-centrale': 'Banque centrale',
  statistique: 'Statistique',
  resultats: 'Résultats',
  budget: 'Budget',
};

export interface Echeance {
  /** AAAA-MM-JJ, jour de l'annonce (heure de Paris). */
  date: string;
  institution: string;
  libelle: string;
  type: TypeEcheance;
  zone: Region;
  /**
   * false tant que la date n'a pas été contrôlée sur le calendrier officiel. L'interface et le
   * briefing l'affichent « à vérifier ».
   */
  verifie: boolean;
}

/** Où contrôler les dates. */
export const CALENDRIERS_OFFICIELS: { institution: string; url: string }[] = [
  { institution: 'BCE', url: 'https://www.ecb.europa.eu/press/calendars/mgcgc/html/index.en.html' },
  { institution: 'Fed', url: 'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm' },
  { institution: 'Banque d’Angleterre', url: 'https://www.bankofengland.co.uk/monetary-policy/upcoming-mpc-dates' },
  { institution: 'Banque du Japon', url: 'https://www.boj.or.jp/en/mopo/mpmsche_minu/index.htm' },
  { institution: 'BNS', url: 'https://www.snb.ch/en/services-events/digital-services/event-schedule' },
  { institution: 'INSEE', url: 'https://www.insee.fr/fr/information/1405540' },
  { institution: 'Eurostat', url: 'https://ec.europa.eu/eurostat/news/release-calendar' },
  { institution: 'BLS', url: 'https://www.bls.gov/schedule/news_release/' },
];

/**
 * Saisies par Claude le 22/11/2026, de mémoire et par déduction des rythmes habituels :
 * TOUTES À VÉRIFIER. Seule la réunion du FOMC des 27-28 octobre 2026 est confirmée par le flux
 * de la Fed ; elle est passée et ne figure donc pas ici.
 */
export const ECHEANCES: Echeance[] = [
  { date: '2026-11-27', institution: 'INSEE', libelle: 'Inflation de novembre (estimation provisoire)', type: 'statistique', zone: 'france', verifie: false },
  { date: '2026-12-02', institution: 'Eurostat', libelle: 'Inflation de la zone euro en novembre (estimation rapide)', type: 'statistique', zone: 'zone-euro', verifie: false },
  { date: '2026-12-04', institution: 'BLS', libelle: 'Emploi américain de novembre (Employment Situation)', type: 'statistique', zone: 'etats-unis', verifie: false },
  { date: '2026-12-09', institution: 'Fed', libelle: 'Décision du FOMC (réunion des 8 et 9 décembre)', type: 'banque-centrale', zone: 'etats-unis', verifie: false },
  { date: '2026-12-10', institution: 'BLS', libelle: 'Inflation américaine de novembre (CPI)', type: 'statistique', zone: 'etats-unis', verifie: false },
  { date: '2026-12-10', institution: 'BNS', libelle: 'Appréciation trimestrielle de la situation économique et monétaire', type: 'banque-centrale', zone: 'royaume-uni-suisse', verifie: false },
  { date: '2026-12-17', institution: 'BCE', libelle: 'Décision de politique monétaire', type: 'banque-centrale', zone: 'zone-euro', verifie: false },
  { date: '2026-12-17', institution: 'Banque d’Angleterre', libelle: 'Décision du comité de politique monétaire', type: 'banque-centrale', zone: 'royaume-uni-suisse', verifie: false },
  { date: '2026-12-18', institution: 'Banque du Japon', libelle: 'Décision de politique monétaire', type: 'banque-centrale', zone: 'japon', verifie: false },
  { date: '2027-01-14', institution: 'Grandes banques américaines', libelle: 'Ouverture de la saison des résultats du 4e trimestre', type: 'resultats', zone: 'etats-unis', verifie: false },
];

/** Échéances du jour `debut` au jour `fin` inclus, triées par date. */
export function echeancesEntre(debut: string, fin: string, echeances: Echeance[] = ECHEANCES): Echeance[] {
  return echeances.filter((e) => e.date >= debut && e.date <= fin).sort((a, b) => a.date.localeCompare(b.date));
}

/** AAAA-MM-JJ décalé de `jours` (calcul en UTC, sans heure). */
export function decalerJour(date: string, jours: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}

/** Bloc pour un prompt : une ligne par échéance, « à vérifier » quand elle l'est. */
export function blocEcheances(echeances: Echeance[]): string {
  return echeances.map((e) => `- ${e.date} · ${e.institution} : ${e.libelle}${e.verifie ? '' : ' (date à vérifier)'}`).join('\n');
}
